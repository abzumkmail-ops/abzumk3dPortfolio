/// Pure calculations. No network and no widgets, so they are easy to test.
library;

import 'dart:math';

import '../config.dart';
import 'catalog.dart';
import 'models.dart';

const firstVisitSteps = [
  'Joined',
  'Loaded',
  'Started a round',
  'Handed in a drawing',
  'Voted',
  'Saw the results',
  'Started round two',
];

List<FunnelStep> firstVisitFunnel(Counters total) => [
  for (var i = 0; i < firstVisitSteps.length; i++)
    FunnelStep(firstVisitSteps[i], total['step${i + 1}']),
];

/// Index of the step where most players were lost on the way to it, or null.
int? biggestLoss(List<FunnelStep> steps) {
  int? worst;
  num most = 0;
  for (var i = 1; i < steps.length; i++) {
    final lost = steps[i - 1].count - steps[i].count;
    if (lost > most) {
      most = lost;
      worst = i;
    }
  }
  return worst;
}

/// Change in percent, or null when there is nothing fair to compare with.
double? changePercent(num now, num? before) =>
    before == null || before == 0 ? null : (now - before) / before * 100;

// --- Loading screen test ----------------------------------------------------

enum Winner { withScreen, withoutScreen }

/// One compared row. [a] is the group with the screen, [b] the one without.
class TestRow {
  const TestRow(this.id, this.a, this.b, this.pValue, this.winner);
  final String id;
  final double? a, b;
  final double? pValue;

  /// Set only when the difference is significant.
  final Winner? winner;
}

class TestResult {
  const TestResult({
    required this.visitsWith,
    required this.visitsWithout,
    required this.rows,
    required this.averageWith,
    required this.averageWithout,
    required this.openWith,
    required this.openWithout,
    required this.winner,
  });
  final int visitsWith, visitsWithout;
  final List<TestRow> rows;
  final double? averageWith, averageWithout, openWith, openWithout;
  final Winner? winner;

  bool get enough => min(visitsWith, visitsWithout) >= testMinimum;
}

const testRowIds = [
  'opened', '30', '60', '120', '180', '300', '600', //
  'step3', 'step4', 'step6',
];

/// Compares both groups.
///
/// Ten rows are tested at once, so by pure luck one could look "significant".
/// The Holm method corrects for that: 95 % sure for all rows together.
/// An overall winner needs at least one real difference and none against it.
TestResult loadingScreenTest(Counters total) {
  num v(String group, String field) => total['start1_${group}_$field'];
  final nA = v('with', 'n').toInt(), nB = v('without', 'n').toInt();
  final enough = min(nA, nB) >= testMinimum;
  double? share(num x, int n) => n == 0 ? null : x / n;

  final p = <String, double?>{
    for (final id in testRowIds)
      id: twoShareTest(v('with', id), nA, v('without', id), nB),
  };
  final significant = enough ? holm(p) : const <String>{};

  final rows = [
    for (final id in testRowIds)
      () {
        final a = share(v('with', id), nA), b = share(v('without', id), nB);
        return TestRow(
          id,
          a,
          b,
          p[id],
          significant.contains(id)
              ? (a! > b! ? Winner.withScreen : Winner.withoutScreen)
              : null,
        );
      }(),
  ];
  final winners = {for (final r in rows) ?r.winner};

  double? average(String g, String sum, String count) =>
      v(g, count) == 0 ? null : v(g, sum) / v(g, count);

  return TestResult(
    visitsWith: nA,
    visitsWithout: nB,
    rows: rows,
    averageWith: average('with', 'sec', 'n'),
    averageWithout: average('without', 'sec', 'n'),
    openWith: average('with', 'opensec', 'opened'),
    openWithout: average('without', 'opensec', 'opened'),
    winner: winners.length == 1 ? winners.single : null,
  );
}

/// Two-sided test: how likely is a difference this big by pure luck?
double? twoShareTest(num xA, int nA, num xB, int nB) {
  if (nA == 0 || nB == 0) return null;
  final pool = (xA + xB) / (nA + nB);
  final se = sqrt(pool * (1 - pool) * (1 / nA + 1 / nB));
  if (se.isNaN || se == 0) return 1;
  final z = ((xA / nA) - (xB / nB)).abs() / se;
  return 2 * (1 - _normalCdf(z));
}

/// Holm-Bonferroni: the ids that stay significant when testing many at once.
Set<String> holm(Map<String, double?> pValues, {double alpha = 0.05}) {
  final sorted = [
    for (final e in pValues.entries)
      if (e.value != null) (e.key, e.value!),
  ]..sort((a, b) => a.$2.compareTo(b.$2));
  final result = <String>{};
  for (var i = 0; i < sorted.length; i++) {
    if (sorted[i].$2 > alpha / (sorted.length - i)) break;
    result.add(sorted[i].$1);
  }
  return result;
}

/// Abramowitz & Stegun 26.2.17, error below 1e-7. For z >= 0.
double _normalCdf(double z) {
  final t = 1 / (1 + 0.2316419 * z);
  const c = [0.319381530, -0.356563782, 1.781477937, -1.821255978, 1.330274429];
  var sum = 0.0, power = t;
  for (final k in c) {
    sum += k * power;
    power *= t;
  }
  return 1 - exp(-z * z / 2) / sqrt(2 * pi) * sum;
}

// --- Sales ------------------------------------------------------------------

/// Finds new sales by comparing two looks at the entry `total`.
///
/// [before] is null on the very first look: then nothing is reported, because
/// old sales are not news. A counter that went down is ignored.
List<Sale> newSales(Counters? before, Counters now, DateTime at) {
  if (before == null) return const [];
  int more(String field) => max(0, (now[field] - before[field]).toInt());
  final time = more('moretime');
  final products = more('products') - (moreTimeIsInProducts ? time : 0);
  return [
    if (products > 0) Sale(SaleKind.product, products, at),
    if (time > 0) Sale(SaleKind.moreTime, time, at),
    if (more('passes') > 0) Sale(SaleKind.pass, more('passes'), at),
  ];
}

/// How many things were bought, in one entry.
int salesIn(Counters c) =>
    (c['products'] + c['passes'] + (moreTimeIsInProducts ? 0 : c['moretime']))
        .toInt();

// --- Weeks ------------------------------------------------------------------

/// Weeks of a metric, newest first. They are counted back from the last
/// finished day, so a half week is never compared with a full one.
List<WeekValue> weeksOf(Official o, Metric m) {
  if (m.week == Week.ask) return o.weeks[m.name] ?? const [];
  final done = [
    for (final p in o[m.name])
      if (!p.unfinished) p,
  ];
  if (done.isEmpty) return const [];
  final result = <WeekValue>[];
  var end = done.last.time.add(const Duration(days: 1));
  while (end.isAfter(done.first.time) && result.length < 8) {
    var start = end.subtract(const Duration(days: 7));
    if (start.isBefore(done.first.time)) start = done.first.time;
    final values = [
      for (final p in done)
        if (!p.time.isBefore(start) && p.time.isBefore(end)) p.value,
    ];
    if (values.isNotEmpty) {
      final sum = values.reduce((a, b) => a + b);
      result.add(
        WeekValue(start, end, m.week == Week.sum ? sum : sum / values.length),
      );
    }
    end = start;
  }
  return result;
}

/// Change of the newest week in percent. Null if one week is not full.
double? weekChange(List<WeekValue> weeks) =>
    weeks.length < 2 || weeks[0].days < 7 || weeks[1].days < 7
    ? null
    : changePercent(weeks[0].value, weeks[1].value);

/// Change of the last finished day compared with the day before.
double? dayChange(List<Point> points) {
  final done = [
    for (final p in points)
      if (!p.unfinished) p,
  ];
  if (done.length < 2) return null;
  final a = done[done.length - 1], b = done[done.length - 2];
  if (a.time.difference(b.time).inDays != 1) return null;
  return changePercent(a.value, b.value);
}

// --- What went up and down --------------------------------------------------

/// One number that is different from the day before.
class Move {
  const Move({
    required this.help,
    required this.unit,
    required this.day,
    required this.before,
    required this.now,
    required this.usual,
    this.metric,
    this.lowerIsBetter = false,
  });
  final String help;
  final Unit unit;
  final DateTime day;
  final double before, now;

  /// The middle value of the days before. Null with fewer than 3 days.
  final double? usual;

  /// Null for the game's own counters.
  final String? metric;
  final bool lowerIsBetter;

  double get change => (now - before) / before * 100;
  bool get isUp => now > before;
  bool get isGood => isUp != lowerIsBetter;

  /// Much worse than on a normal day.
  bool get isStrange {
    final u = usual;
    if (u == null || u <= 0) return false;
    return lowerIsBetter ? now > u * 2 : now < u * .6;
  }
}

double _middle(List<double> values) {
  final v = [...values]..sort();
  final i = v.length ~/ 2;
  return v.length.isOdd ? v[i] : (v[i - 1] + v[i]) / 2;
}

const _movingCounters = [
  'visits', 'new', 'peak', 'rounds', 'drawings', 'products', 'moretime', //
  'passes', 'gifts', 'group', 'invites',
];

/// Every number of the last finished day that changed, biggest change first.
List<Move> movesOf(Dashboard d) {
  final moves = <Move>[];
  void add(
    String help,
    Unit unit,
    List<(DateTime, double)> days, {
    String? metric,
    bool lowerIsBetter = false,
  }) {
    if (days.length < 2) return;
    final (day, now) = days.last;
    final (dayBefore, before) = days[days.length - 2];
    if (day.difference(dayBefore).inDays != 1) return;
    // From 1 to 3 is not "+200%", it is luck.
    final small = unit == Unit.count && max(now, before) < 10;
    if (before <= 0 || small || (now - before).abs() / before < .01) return;
    final earlier = [for (final (_, v) in days.reversed.skip(1).take(7)) v];
    moves.add(
      Move(
        help: help,
        unit: unit,
        day: day,
        before: before,
        now: now,
        usual: earlier.length < 3 ? null : _middle(earlier),
        metric: metric,
        lowerIsBetter: lowerIsBetter,
      ),
    );
  }

  if (d.game.value case final g?) {
    final done = [
      for (final x in g.days)
        if (!x.unfinished) x,
    ];
    for (final f in _movingCounters) {
      add(f, Unit.count, [for (final x in done) (x.day!, x[f].toDouble())]);
    }
    add('time', Unit.seconds, [
      for (final x in done)
        if (x.secondsPerVisit case final s?) (x.day!, s),
    ]);
  }
  if (d.official.value case final o?) {
    for (final m in metrics) {
      add(
        m.help,
        m.unit,
        [
          for (final p in o[m.name])
            if (!p.unfinished) (p.time, p.value),
        ],
        metric: m.name,
        lowerIsBetter: m.lowerIsBetter,
      );
    }
  }
  double size(Move m) => m.now <= 0 ? 99 : log(m.now / m.before).abs();
  return moves..sort((a, b) => size(b).compareTo(size(a)));
}

// --- Is the game stable right now? ------------------------------------------

enum Level { good, watch, bad }

/// One technical number of the last two hours.
class Signal {
  const Signal({
    required this.help,
    required this.metric,
    required this.unit,
    required this.level,
    required this.now,
    required this.usual,
    required this.history,
  });
  final String help, metric;
  final Unit unit;
  final Level level;
  final double now;

  /// What is normal for this game. Null if there is too little to compare.
  final double? usual;
  final List<double> history;
}

class Stability {
  const Stability(this.signals, this.playerDrop, this.at);
  final List<Signal> signals;

  /// Players before and now, if more than half left within half an hour.
  final (int, int)? playerDrop;

  /// End of the newest measured half hour.
  final DateTime? at;

  Level? get level {
    if (signals.isEmpty && playerDrop == null) return null;
    if (playerDrop != null) return Level.bad;
    return Level.values[signals.map((s) => s.level.index).reduce(max)];
  }
}

Stability stabilityOf(Dashboard d) {
  final signals = <Signal>[];
  DateTime? at;
  final o = d.official.value;

  List<double> done(String metric) => [
    for (final p in o?.now[metric] ?? const <Point>[])
      if (!p.unfinished) p.value,
  ];

  /// [judge] gets the last two hours and what is normal in two hours.
  void check(
    String metric,
    Level Function(double now, double? usual) judge, {
    bool sum = false,
  }) {
    final all = done(metric);
    if (all.isEmpty) return;
    double together(List<double> v) =>
        v.reduce((a, b) => a + b) / (sum ? 1 : v.length);
    final cut = max(0, all.length - 4);
    final now = together(all.sublist(cut));
    final before = all.sublist(0, cut);
    final usual = before.length < 6
        ? null
        : together(before) * (sum ? 4 / before.length : 1);
    final m = metricNamed(metric);
    signals.add(
      Signal(
        help: m.help,
        metric: metric,
        unit: m.unit,
        level: judge(now, usual),
        now: now,
        usual: usual,
        // One point for two hours: calmer to look at.
        history: [
          for (var i = all.length % 4; i + 4 <= all.length; i += 4)
            together(all.sublist(i, i + 4)),
        ],
      ),
    );
    final end = o!.now[metric]!
        .lastWhere((p) => !p.unfinished)
        .time
        .add(const Duration(minutes: 30));
    if (at == null || end.isAfter(at!)) at = end;
  }

  final crashes = done('ClientCrashCount');
  final fewCrashes =
      crashes.isNotEmpty &&
      crashes.reversed.take(4).fold(0.0, (a, b) => a + b) < 3;
  check('ClientCrashRate15m', (now, usual) {
    // One or two crashes can be a single bad phone.
    if (fewCrashes) return Level.good;
    final higher = usual == null || now > usual * 1.5;
    if (now > .1 || (now > .05 && higher)) return Level.bad;
    return now > .02 && higher ? Level.watch : Level.good;
  });
  check(
    'ServerCrashCount',
    (now, _) => now >= 3
        ? Level.bad
        : now >= 1
        ? Level.watch
        : Level.good,
    sum: true,
  );
  check(
    'ClientFpsAvg',
    (now, usual) => now < 20
        ? Level.bad
        : now < 30 || (usual != null && now < usual * .75)
        ? Level.watch
        : Level.good,
  );
  check(
    'ServerFrameRateAvg',
    (now, _) => now < 40
        ? Level.bad
        : now < 54
        ? Level.watch
        : Level.good,
  );
  check(
    'OomUnexpectedExits',
    (now, usual) =>
        now >= 5 && usual != null && now > usual * 2 ? Level.watch : Level.good,
    sum: true,
  );
  check(
    'ClientMemoryUsagePercentageAvg',
    (now, _) => now > .9 ? Level.watch : Level.good,
  );

  (int, int)? drop;
  final playing = d.public.error == null ? d.public.value?.playing : null;
  if (playing != null && d.public.at != null) {
    final before = [
      for (final p in d.crowd)
        if (d.public.at!.difference(p.time) <= const Duration(minutes: 30))
          p.value.toInt(),
    ];
    final most = before.isEmpty ? 0 : before.reduce(max);
    if (most >= 10 && playing * 2 < most) drop = (most, playing);
  }
  return Stability(signals, drop, at);
}
