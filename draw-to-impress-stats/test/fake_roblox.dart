import 'dart:convert';
import 'dart:io';

import 'package:dti_stats/data/alerts.dart';
import 'package:dti_stats/data/loader.dart';
import 'package:dti_stats/data/roblox_api.dart';
import 'package:dti_stats/data/storage.dart';
import 'package:dti_stats/notify.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

const testKey = 'not-a-real-key';

/// Answers like Roblox does, without internet.
class FakeRoblox {
  final asked = <http.Request>[];
  bool offline = false;

  /// Status for paths that contain the text.
  final broken = <String, int>{};
  Map<String, Object> total = {'visits': 10, 'products': 1, 'peak': 5};
  final days = <String, Map<String, Object>>{};
  int polls = 0;

  late final client = MockClient((r) async {
    asked.add(r);
    if (offline) throw const SocketException('no internet');
    for (final e in broken.entries) {
      if ('${r.url}'.contains(e.key)) return http.Response('{}', e.value);
    }
    http.Response ok(Object j, [int status = 200]) =>
        http.Response(jsonEncode(j), status);
    final path = r.url.path;
    if (path.endsWith('/games')) {
      return ok({
        'data': [
          {'playing': 27, 'visits': 5791, 'favoritedCount': 40},
        ],
      });
    }
    if (path.endsWith('/votes')) {
      return ok({
        'data': [
          {'upVotes': 5, 'downVotes': 3},
        ],
      });
    }
    if (path.endsWith('/entries/total')) {
      return ok({'value': total, 'revisionCreateTime': '2026-12-30T11:58:00Z'});
    }
    if (path.contains('/entries/d')) {
      final day = days[path.split('/entries/d').last];
      return day == null ? http.Response('{}', 404) : ok({'value': day});
    }
    if (path.endsWith('items:batchGet')) {
      final keys = (jsonDecode(r.body) as Map)['keys'] as List;
      return ok({
        'items': [
          for (final k in keys)
            {
              'id': k,
              'value': {'n': k == 'a' ? 8 : 3},
            },
        ],
      });
    }
    if (path.endsWith('/items')) {
      // An empty page with a next page, then a key twice.
      return switch (r.url.queryParameters['pageToken']) {
        null => ok({'items': [], 'nextPageToken': '2'}),
        '2' => ok({
          'items': [
            {'id': 'a'},
            {'id': 'b'},
          ],
          'nextPageToken': '3',
        }),
        _ => ok({
          'items': [
            {'id': 'a'},
          ],
          'nextPageToken': '',
        }),
      };
    }
    final answer = {
      'done': true,
      'response': {
        'values': [
          {
            'breakdowns': [
              {'dimension': 'X', 'value': 'True', 'displayValue': 'New'},
            ],
            'dataPoints': [
              {'time': '2026-12-28T00:00:00Z', 'value': 7},
              {'time': '2026-12-29T00:00:00Z', 'value': 9},
            ],
          },
        ],
      },
    };
    if (path.contains('/operations/')) {
      return ++polls < 3
          ? ok({'done': false, 'path': 'v1/operations/1'}, 202)
          : ok(answer);
    }
    if (r.body.contains('PayingUsersCVR')) {
      return ok({'done': false, 'path': 'v1/operations/1'}, 202);
    }
    return ok(answer);
  });
}

class FakeVault implements KeyVault {
  String? key = testKey;
  @override
  Future<String?> read() async => key;
  @override
  Future<void> write(String k) async => key = k;
  @override
  Future<void> delete() async => key = null;
}

class FakeNotifier extends Notifier {
  final shown = <(News, CashSound)>[];
  @override
  Future<bool> allow() async => true;
  @override
  Future<void> show(News n, CashSound sound) async => shown.add((n, sound));
  @override
  Future<void> play(CashSound sound) async {}
}

class Setup {
  Setup() : folder = Directory.systemTemp.createTempSync('dti');
  final Directory folder;
  final roblox = FakeRoblox();
  final vault = FakeVault();
  DateTime time = DateTime.utc(2026, 12, 30, 12);
  late SavedNumbers saved = SavedNumbers(File('${folder.path}/numbers.json'));
  late Loader loader = makeLoader();

  Future<void> _wait(Duration d) async => time = time.add(d);

  Loader makeLoader() => Loader(
    api: RobloxApi(
      readKey: vault.read,
      client: roblox.client,
      wait: _wait,
      now: () => time,
    ),
    public: PublicApi(client: roblox.client, wait: _wait, now: () => time),
    saved: saved,
    now: () => time,
    wait: _wait,
  );
}
