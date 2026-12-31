import 'dart:io';

import 'package:dti_stats/data/catalog.dart';
import 'package:dti_stats/data/models.dart';
import 'package:dti_stats/data/roblox_api.dart';
import 'package:dti_stats/data/storage.dart';
import 'package:dti_stats/state.dart';
import 'package:dti_stats/ui/text.dart' show help;
import 'package:dti_stats/watch.dart';
import 'package:flutter_test/flutter_test.dart';

import 'fake_roblox.dart';

void main() {
  late Setup s;
  setUp(() => s = Setup());

  test('the key only goes to apis.roblox.com, in one header', () async {
    await Future.wait([
      s.loader.loadGame(),
      s.loader.loadServers(),
      s.loader.loadPublic(),
    ]);
    await s.loader.loadOfficial();
    await s.saved.save();
    expect(s.roblox.asked.length, greaterThan(50));
    for (final r in s.roblox.asked) {
      final isPublic = r.url.host == 'games.roblox.com';
      expect(isPublic || r.url.host == 'apis.roblox.com', isTrue);
      expect(r.headers['x-api-key'], isPublic ? isNull : testKey);
      expect(r.followRedirects, isFalse);
      expect('${r.url}${r.body}', isNot(contains(testKey)));
      // Reading only: POST is used for two kinds of questions.
      expect(['GET', 'POST'], contains(r.method));
      if (r.method == 'POST') {
        expect(
          r.url.path,
          matches(r'(batchGet|metrics|benchmarks|dimension-values)$'),
        );
      }
    }
    final file = File('${s.folder.path}/numbers.json').readAsStringSync();
    expect(file, isNot(contains(testKey)));
  });

  test('counters: a missing day is 0, old days are asked only once', () async {
    s.roblox.days['2026-12-30'] = {'visits': 4, 'seconds': 400};
    await s.loader.loadGame();
    final g = s.loader.build().game.value!;
    expect(g.days, hasLength(7));
    expect(g.today!['visits'], 4);
    expect(g.today!.unfinished, isTrue);
    expect(g.days.first['visits'], 0);
    expect(g.days.first.unfinished, isFalse);

    s.roblox.asked.clear();
    await s.loader.loadGame();
    expect(s.roblox.asked, hasLength(2)); // total and today
  });

  test('live servers: empty pages and double keys', () async {
    await s.loader.loadServers();
    expect(s.loader.build().live.value!.players, [8, 3]);
  });

  test('official numbers: waits for 202, marks late days', () async {
    await s.loader.loadOfficial(only: {'PayingUsersCVR', 'DailyActiveUsers'});
    expect(s.roblox.polls, 3);
    final o = s.loader.build().official.value!;
    expect(o.latest('PayingUsersCVR')!.value, closeTo(.07, 1e-9));
    expect(o['PayingUsersCVR'].last.unfinished, isTrue);
    expect(o['DailyActiveUsers.new'].first.value, 7);
    expect(o.waiting, contains('DailyRevenue'));
  });

  test('never more than 30 official questions a minute', () async {
    final start = s.time;
    await s.loader.loadOfficial();
    final asked = s.roblox.asked.where((r) => r.url.path.endsWith('metrics'));
    final minutes = s.time.difference(start).inSeconds / 60;
    expect(asked.length / minutes, lessThan(30));
  });

  test('wrong key and missing permission say so, saved numbers stay', () async {
    await s.loader.loadGame();
    s.roblox.broken['Stats_v1'] = 401;
    await s.loader.loadGame();
    var game = s.loader.build().game;
    expect(game.error, Problem.badKey.text);
    expect(game.value!.total['visits'], 10);
    s.roblox.broken['Stats_v1'] = 403;
    await s.loader.loadGame();
    game = s.loader.build().game;
    expect(game.error, Problem.noPermission.text);
    expect(await s.loader.testKey(), [Problem.noPermission, null, null]);
  });

  test('no internet: saved numbers survive a restart', () async {
    await s.loader.loadGame();
    await s.loader.loadPublic();
    await s.saved.save();
    final again = Setup();
    again.roblox.offline = true;
    again.saved = SavedNumbers(File('${s.folder.path}/numbers.json'));
    await again.saved.load();
    await again.loader.loadGame();
    await again.loader.loadPublic();
    final d = again.loader.build();
    expect(d.game.value!.total['visits'], 10);
    expect(d.game.error, 'No internet.');
    expect(d.public.value!.playing, 27);
  });

  test('without any data there is no wrong 0', () async {
    s.roblox.offline = true;
    await s.loader.loadGame();
    await s.loader.loadServers();
    final d = s.loader.build();
    expect(d.game.value, isNull);
    expect(d.live.value, isNull);
    expect(d.game.error, isNotNull);
  });

  test('waits after 429, and only for that part of Roblox', () async {
    s.roblox.broken['Stats_v1'] = 429;
    await s.loader.loadGame();
    final before = s.roblox.asked.length;
    await s.loader.loadGame();
    expect(s.roblox.asked.length, before);
    s.roblox.broken.clear();
    s.time = s.time.add(const Duration(minutes: 6));
    await s.loader.loadGame();
    expect(s.loader.build().game.error, isNull);
  });

  test('yesterday at the same time comes from earlier looks', () async {
    s.roblox.days['2026-12-30'] = {'visits': 40};
    await s.loader.loadGame();
    expect(s.loader.build().game.value!.yesterdaySameTime, isNull);
    s.time = s.time.add(const Duration(days: 1, minutes: 5));
    s.roblox.days['2026-12-31'] = {'visits': 55};
    await s.loader.loadGame();
    expect(s.loader.build().game.value!.yesterdaySameTime!['visits'], 40);
  });

  group('the watcher', () {
    late FakeNotifier phone;
    Watcher watcher() {
      final file = File('${s.folder.path}/${Watcher.fileName}');
      s.saved = SavedNumbers(file);
      return Watcher(
        folder: s.folder,
        saved: s.saved,
        loader: s.makeLoader(),
        notifier: phone,
        gap: Duration.zero,
      );
    }

    setUp(() => phone = FakeNotifier());

    test('tells a sale once, also after a restart', () async {
      await watcher().look();
      expect(phone.shown, isEmpty);
      s.time = s.time.add(const Duration(minutes: 1));
      s.roblox.total = {...s.roblox.total, 'products': 2};
      await watcher().look();
      await watcher().look();
      expect(phone.shown, hasLength(1));
      expect(Watcher.lastLook(s.folder), isNotNull);
    });

    test('takes over from the old app: nothing twice, nothing lost', () async {
      // The old app knew 1 product. Another one was sold since then.
      await s.loader.loadGame();
      await tellNews(
        s.loader,
        s.saved,
        phone,
        {...Alert.values},
        CashSound.doodle,
        gap: Duration.zero,
      );
      await s.saved.save();
      s.roblox.total = {...s.roblox.total, 'products': 2};
      await watcher().look();
      expect(phone.shown, hasLength(1));
    });

    test('obeys the settings of the app', () async {
      s.saved.part('settings')
        ..['alertsOff'] = ['sales']
        ..['sound'] = 'jackpot';
      await s.saved.save();
      final app = s.saved;
      await watcher().look();
      s.roblox.total = {...s.roblox.total, 'products': 2, 'peak': 50};
      await watcher().look();
      expect(phone.shown.map((x) => x.$1.alert), [Alert.record]);
      expect(phone.shown.single.$2, CashSound.jackpot);
      expect(app.data.keys, ['settings']); // It never writes into that file.
    });

    test('a minute without news costs few questions', () async {
      final w = watcher();
      await w.look();
      s.roblox.asked.clear();
      s.time = s.time.add(const Duration(minutes: 1));
      await w.look();
      expect(s.roblox.asked.length, lessThanOrEqualTo(2));
    });

    test('the app shows what the watcher found', () async {
      final app = s.loader;
      final w = watcher();
      await w.look();
      s.roblox.total = {...s.roblox.total, 'passes': 1};
      await w.look();
      await app.readWatcher(File('${s.folder.path}/${Watcher.fileName}'));
      expect(app.build().sales.single.kind, SaleKind.pass);
      expect(app.build().crowd, isNotEmpty);
    });
  });

  group('messages', () {
    late FakeNotifier phone;
    setUp(() => phone = FakeNotifier());
    Future<void> look() async {
      await s.loader.loadGame();
      await s.loader.loadPublic();
      await tellNews(
        s.loader,
        s.saved,
        phone,
        {...Alert.values},
        CashSound.doodle,
        gap: Duration.zero,
      );
    }

    test('every single sale gets its own message, once', () async {
      await look();
      expect(phone.shown, isEmpty); // Old sales are no news.
      s.roblox.total = {...s.roblox.total, 'products': 3, 'passes': 1};
      s.roblox.days['2026-12-30'] = {'products': 5, 'passes': 1};
      await look();
      expect(phone.shown.map((x) => x.$1.sale), [
        SaleKind.product,
        SaleKind.product,
        SaleKind.pass,
      ]);
      expect(phone.shown.map((x) => x.$1.number), [4, 5, 6]);
      expect(phone.shown.map((x) => x.$2).toSet(), {CashSound.doodle});
      expect(s.loader.build().sales, hasLength(2));
      await look();
      expect(phone.shown, hasLength(3));
    });

    test('very many sales: 25 messages, the last one names the rest', () async {
      await look();
      s.roblox.total = {...s.roblox.total, 'products': 101};
      await look();
      expect(phone.shown, hasLength(25));
      expect(phone.shown.last.$1.more, 75);
    });

    test('a new record is told, saved numbers are no news', () async {
      await look();
      s.roblox.total = {...s.roblox.total, 'peak': 9, 'products': 2};
      s.roblox.offline = true;
      await look();
      expect(phone.shown, isEmpty);
      s.roblox.offline = false;
      await look();
      expect(phone.shown.map((x) => x.$1.alert), [Alert.sales, Alert.record]);
    });
  });

  test('every official number has a help text and a real place', () {
    expect({for (final m in metrics) m.name}, hasLength(metrics.length));
    for (final s in splits) {
      expect(help.keys, contains(s.id));
    }
    for (final m in metrics) {
      expect(help.keys, contains(m.help));
    }
  });
}
