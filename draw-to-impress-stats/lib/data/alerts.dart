import '../config.dart';
import 'logic.dart';
import 'models.dart';

enum Alert {
  sales('New sales', 'One message for every single sale.'),
  drop('Players drop', 'Players suddenly fall by more than half.'),
  crashes('More crashes', 'The crash rate goes up a lot.'),
  record('New record', 'More players at once than ever before.'),
  testReady('Test is ready', 'Both loading screen groups have 1,500 visits.'),
  likes('100 likes', 'Your like goal is reached.');

  const Alert(this.title, this.text);
  final String title, text;
}

/// One thing to tell the owner. The words are chosen where it is shown.
class News {
  const News(this.alert, {this.sale, this.number = 0, this.more = 0})
    : isTest = false;

  /// Sent by the button in the settings, so nobody takes it for a real sale.
  const News.test()
    : alert = Alert.sales,
      sale = SaleKind.moreTime,
      number = 0,
      more = 0,
      isTest = true;

  final bool isTest;
  final Alert alert;
  final SaleKind? sale;

  /// For a sale: which sale of today this is, 0 if unknown.
  /// For the others: players, crash rate in 1/10 %, and so on.
  final int number;

  /// Set on the last message if there were too many sales for single ones.
  final int more;
}

/// Android shows at most about 50 messages of one app.
const maxSaleMessages = 25;

/// Compares the numbers with the last look, which is kept in [memory].
/// The very first look only remembers: old things are no news.
({List<News> news, List<Sale> sales}) findNews(
  Map<String, dynamic> memory,
  Dashboard d,
  DateTime now,
) {
  final news = <News>[];
  var sales = const <Sale>[];

  // Only fresh numbers count, never saved ones.
  final game = d.game.error == null ? d.game.value : null;
  if (game != null) {
    final before = memory['total'] as Map?;
    sales = newSales(
      before == null
          ? null
          : Counters({
              for (final e in before.entries) '${e.key}': e.value as num,
            }),
      game.total,
      now,
    );
    memory['total'] = {
      for (final f in ['products', 'moretime', 'passes']) f: game.total[f],
    };

    final single = [
      for (final s in sales)
        for (var i = 0; i < s.count; i++) s.kind,
    ];
    final today = game.today == null ? 0 : salesIn(game.today!);
    final shown = single.take(maxSaleMessages).toList();
    for (final (i, kind) in shown.indexed) {
      final number = today - single.length + i + 1;
      final last = i == shown.length - 1;
      news.add(
        News(
          Alert.sales,
          sale: kind,
          number: number > 0 ? number : 0,
          more: last ? single.length - shown.length : 0,
        ),
      );
    }

    final peak = game.total['peak'].toInt();
    final record = memory['record'] as int?;
    if (record != null && peak > record) {
      news.add(News(Alert.record, number: peak));
    }
    memory['record'] = record == null || peak > record ? peak : record;

    final ready = loadingScreenTest(game.total).enough;
    if (ready && memory['testReady'] == false) {
      news.add(const News(Alert.testReady));
    }
    memory['testReady'] = ready || memory['testReady'] == true;
  }

  final public = d.public.error == null ? d.public.value : null;
  if (public != null) {
    final before = memory['playing'] as int?;
    if (before != null && before >= 10 && public.playing * 2 < before) {
      news.add(News(Alert.drop, number: public.playing));
    }
    memory['playing'] = public.playing;

    final reached = public.likes >= likeGoal;
    if (reached && memory['likes'] == false) {
      news.add(News(Alert.likes, number: public.likes));
    }
    memory['likes'] = reached || memory['likes'] == true;
  }

  final crashes = [
    for (final p in d.official.value?['ClientCrashRate15m'] ?? const <Point>[])
      if (!p.unfinished) p,
  ];
  if (crashes.length >= 4) {
    final newest = crashes.last;
    final day = newest.time.toIso8601String();
    final week = crashes.reversed.skip(1).take(7).map((p) => p.value).toList();
    final usual = week.reduce((a, b) => a + b) / week.length;
    if (memory['crashDay'] != null &&
        memory['crashDay'] != day &&
        newest.value > usual * 2 &&
        newest.value - usual > .005) {
      news.add(News(Alert.crashes, number: (newest.value * 1000).round()));
    }
    memory['crashDay'] = day;
  }
  return (news: news, sales: sales);
}
