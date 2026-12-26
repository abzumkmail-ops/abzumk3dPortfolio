import 'package:dti_stats/config.dart';
import 'package:dti_stats/data/logic.dart';
import 'package:dti_stats/data/models.dart';
import 'package:dti_stats/ui/text.dart';
import 'package:flutter_test/flutter_test.dart';

Counters groups(int nA, int nB, {required int a, required int b}) => Counters({
  'start1_with_n': nA,
  'start1_without_n': nB,
  for (final id in testRowIds) 'start1_with_$id': a,
  for (final id in testRowIds) 'start1_without_$id': b,
});

void main() {
  test('missing fields are 0, no visits gives no average', () {
    expect(const Counters({})['visits'], 0);
    expect(const Counters({}).secondsPerVisit, isNull);
    expect(const Counters({'visits': 4, 'seconds': 100}).secondsPerVisit, 25);
  });

  test('two share test matches a value worked out by hand', () {
    expect(twoShareTest(50, 100, 65, 100), closeTo(.0319, .0002));
    expect(twoShareTest(5, 10, 5, 10), closeTo(1, 1e-6));
    expect(twoShareTest(0, 0, 1, 2), isNull);
    expect(twoShareTest(0, 9, 0, 9), 1);
  });

  test('Holm is stricter than testing each row alone', () {
    expect(holm({'a': .01, 'b': .04, 'c': .03}), {'a'});
    expect(holm({'a': .01, 'b': .02, 'c': null}), {'a', 'b'});
  });

  test('no winner below 1,500 visits, even with a huge difference', () {
    final r = loadingScreenTest(groups(5000, 1499, a: 4500, b: 100));
    expect(r.enough, isFalse);
    expect(r.winner, isNull);
    expect(r.rows.every((x) => x.winner == null), isTrue);
  });

  test('winner only with a significant difference', () {
    expect(
      loadingScreenTest(groups(1500, 1500, a: 900, b: 600)).winner,
      Winner.withScreen,
    );
    expect(
      loadingScreenTest(groups(1500, 1500, a: 600, b: 900)).winner,
      Winner.withoutScreen,
    );
    expect(
      loadingScreenTest(groups(1500, 1500, a: 760, b: 750)).winner,
      isNull,
    );
  });

  test('biggest loss is where most players are lost', () {
    expect(
      biggestLoss(const [
        FunnelStep('a', 100),
        FunnelStep('b', 90),
        FunnelStep('c', 40),
        FunnelStep('d', 5),
      ]),
      2,
    );
    expect(biggestLoss(const []), isNull);
  });

  test('sales: only new ones, never on the first look', () {
    final at = DateTime.utc(2026);
    const before = Counters({'products': 5, 'passes': 2});
    const now = Counters({'products': 7, 'passes': 2, 'moretime': 1});
    expect(newSales(null, now, at), isEmpty);
    expect(
      [for (final s in newSales(before, now, at)) (s.kind, s.count)],
      [(SaleKind.product, 2), (SaleKind.moreTime, 1)],
    );
    expect(newSales(now, before, at), isEmpty);
  });

  test('create key link has exactly the three read permissions', () {
    final link = createKeyLink();
    expect(link.host, 'create.roblox.com');
    expect(link.queryParametersAll, {
      'prefill': ['1'],
      'scope': [
        'universe-datastores.objects:10793929789,Stats_v1:read',
        'memory-store.hash-map:10793929789:read',
        'universe.analytics:10793929789:read',
      ],
    });
  });

  test('numbers are easy to read', () {
    expect(whole(1234567), '1,234,567');
    expect(compact(12000), '12K');
    expect(compact(2.5), '2.5');
    expect(duration(432), '7m 12s');
    expect(duration(353100), '98h 5m');
  });
}
