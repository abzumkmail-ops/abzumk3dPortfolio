import 'package:dti_stats/config.dart';
import 'package:dti_stats/data/logic.dart';
import 'package:dti_stats/data/models.dart';
import 'package:dti_stats/ui/text.dart';
import 'package:dti_stats/data/catalog.dart';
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

  group('stability', () {
    final end = DateTime.utc(2026, 12, 31, 12);
    Dashboard game(Map<String, List<double>> now, {int playing = 30}) =>
        Dashboard(
          game: const Loaded(),
          live: const Loaded(),
          public: Loaded(
            value: PublicNumbers(
              playing: playing,
              visits: 0,
              favorites: 0,
              likes: 0,
              dislikes: 0,
            ),
            at: end,
          ),
          official: Loaded(
            value: Official(
              series: const {},
              roundFlow: const [],
              benchmarks: const {},
              now: {
                for (final e in now.entries)
                  e.key: [
                    for (final (i, v) in e.value.indexed)
                      Point(
                        end.subtract(
                          Duration(minutes: 30 * (e.value.length - i)),
                        ),
                        v,
                      ),
                  ],
              },
            ),
          ),
          sales: const [],
          crowd: [Point(end.subtract(const Duration(minutes: 20)), 30)],
        );
    List<double> run(double before, double now) => [
      for (var i = 0; i < 20; i++) before,
      for (var i = 0; i < 4; i++) now,
    ];

    test('no data is no "all good"', () {
      expect(stabilityOf(game({})).level, isNull);
    });
    test('normal, slow and crashing', () {
      expect(
        stabilityOf(game({'ClientCrashRate15m': run(.01, .01)})).level,
        Level.good,
      );
      expect(
        stabilityOf(game({'ClientFpsAvg': run(55, 35)})).level,
        Level.watch,
      );
      final s = stabilityOf(
        game({
          'ClientCrashRate15m': run(.01, .09),
          'ClientCrashCount': run(1, 6),
        }),
      );
      expect(s.level, Level.bad);
      expect(s.at, end);
    });
    test('two crashes are no alarm', () {
      final s = stabilityOf(
        game({
          'ClientCrashRate15m': run(0, .2),
          'ClientCrashCount': [...run(0, 0), 2],
        }),
      );
      expect(s.level, Level.good);
    });
    test('half of the players gone', () {
      expect(stabilityOf(game({}, playing: 12)).playerDrop, (30, 12));
      expect(stabilityOf(game({}, playing: 20)).playerDrop, isNull);
    });
  });

  test('up and down: finished days only, no tiny numbers', () {
    Counters day(int d, Map<String, num> v, {bool open = false}) =>
        Counters(v, day: DateTime.utc(2026, 12, d), unfinished: open);
    final moves = movesOf(
      Dashboard(
        game: Loaded(
          value: GameStats(
            total: const Counters({}),
            days: [
              day(27, {'visits': 100, 'rounds': 80}),
              day(28, {'visits': 100, 'rounds': 80}),
              day(29, {'visits': 100, 'rounds': 80, 'passes': 1}),
              day(30, {'visits': 150, 'rounds': 30, 'passes': 6}),
              day(31, {'visits': 1}, open: true),
            ],
            today: null,
            yesterdaySameTime: null,
          ),
        ),
        live: const Loaded(),
        public: const Loaded(),
        official: const Loaded(),
        sales: const [],
      ),
    );
    expect([for (final m in moves) m.help], ['rounds', 'visits']);
    expect(moves.last.change, 50);
    expect(moves.first.isStrange, isTrue);
    expect(moves.last.isStrange, isFalse);
  });

  test('weeks: full weeks are compared, a short one is not', () {
    final m = metricNamed('DailyRevenue');
    Official o(int days) => Official(
      series: {
        m.name: [
          for (var i = 0; i < days; i++)
            Point(DateTime.utc(2026, 12, 1 + i), i < days - 7 ? 10 : 20),
          Point(DateTime.utc(2026, 12, 1 + days), 1, unfinished: true),
        ],
      },
      roundFlow: const [],
      benchmarks: const {},
    );
    final two = weeksOf(o(14), m);
    expect([for (final w in two) w.value], [140, 70]);
    expect(weekChange(two), 100);
    final short = weeksOf(o(10), m);
    expect(short.last.days, 3);
    expect(weekChange(short), isNull);
  });
}
