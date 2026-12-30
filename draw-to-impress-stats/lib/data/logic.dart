/// Pure calculations. No network and no widgets, so they are easy to test.
library;

import 'dart:math';

import '../config.dart';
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
