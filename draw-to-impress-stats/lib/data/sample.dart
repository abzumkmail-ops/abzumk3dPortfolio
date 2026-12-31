/// Made-up numbers to show the look of the app. Nothing here is real.
library;

import 'dart:math';

import 'catalog.dart';
import 'models.dart';

/// What the sample data should pretend.
enum Scenario { normal, problem, testDone, brokenSource, offline, empty }

Dashboard sampleDashboard(DateTime nowUtc, Scenario scenario) {
  final now = nowUtc.toUtc();
  final today = DateTime.utc(now.year, now.month, now.day);
  final partOfDay = now.difference(today).inMinutes / 1440;

  Counters day(int ago, {double part = 1, bool unfinished = false}) {
    final rnd = Random(ago * 7919 + 13);
    final date = today.subtract(Duration(days: ago));
    final weekend = date.weekday >= 6 ? 1.35 : 1.0;
    final growth = 1.0 - ago * 0.013;
    double wobble(double by) => 1 + (rnd.nextDouble() - .5) * by;
    final visits = 940 * weekend * growth * wobble(.22) * part;
    final fresh = visits * .58 * wobble(.08);
    return Counters(
      {
        'visits': visits.round(),
        'new': fresh.round(),
        'seconds': (visits * (412 + (30 - ago) * 2.4) * wobble(.1)).round(),
        'peak': (31 * weekend * growth * wobble(.2)).round(),
        'rounds': (visits * .47 * wobble(.1)).round(),
        'drawings': (visits * 1.62 * wobble(.1)).round(),
        'products': (visits * .016 * wobble(.5)).round(),
        'moretime': (visits * .011 * wobble(.5)).round(),
        'passes': (visits * .004 * wobble(.7)).round(),
        'gifts': (visits * .33).round(),
        'earned': (visits * 148 * wobble(.1)).round(),
        'spent': (visits * 121 * wobble(.1)).round(),
        'invites': (visits * .052).round(),
        'feedback': (visits * .013).round(),
        'group': (visits * .031).round(),
        'practice': (visits * .12).round(),
        'moved': (visits * .024).round(),
        'step1': fresh.round(),
        'step2': (fresh * .931).round(),
        'step3': (fresh * .742).round(),
        'step4': (fresh * .655).round(),
        'step5': (fresh * .611).round(),
        'step6': (fresh * .574).round(),
        'step7': (fresh * .398).round(),
      },
      day: date,
      unfinished: unfinished,
    );
  }

  final days = [
    for (var ago = 29; ago > 0; ago--) day(ago),
    day(0, part: partOfDay, unfinished: true),
  ];

  final total = <String, num>{};
  for (final d in days) {
    d.raw.forEach((k, v) {
      total[k] = k == 'peak' ? max(total[k] ?? 0, v) : (total[k] ?? 0) + v;
    });
  }
  total.addAll(_loadingTest(done: scenario == Scenario.testDone));

  final saved = now.subtract(const Duration(minutes: 2));
  final game = Loaded(
    value: GameStats(
      total: Counters(total),
      days: days,
      today: days.last,
      yesterdaySameTime: day(1, part: partOfDay),
    ),
    at: saved,
  );
  const public = PublicNumbers(
    playing: 37,
    visits: 24816,
    favorites: 1342,
    likes: 87,
    dislikes: 9,
  );
  const servers = LiveServers([8, 8, 7, 6, 5, 3]);
  final official = _official(today, now, problem: scenario == Scenario.problem);
  final sales = [
    Sale(SaleKind.moreTime, 1, now.subtract(const Duration(minutes: 6))),
    Sale(SaleKind.pass, 1, now.subtract(const Duration(minutes: 24))),
    Sale(SaleKind.product, 2, now.subtract(const Duration(minutes: 51))),
    Sale(SaleKind.moreTime, 1, now.subtract(const Duration(minutes: 98))),
  ];

  final crowd = [
    for (var i = 288; i >= 0; i--)
      Point(
        now.subtract(Duration(minutes: 5 * i)),
        (24 + 13 * sin((288 - i) / 288 * 2 * pi - 1.4) + i % 5).roundToDouble(),
      ),
  ];

  switch (scenario) {
    case Scenario.normal || Scenario.testDone || Scenario.problem:
      return Dashboard(
        game: game,
        live: Loaded(value: servers, at: now),
        public: Loaded(value: public, at: now),
        official: Loaded(value: official, at: now),
        sales: sales,
        crowd: crowd,
      );
    case Scenario.brokenSource:
      return Dashboard(
        game: game,
        live: const Loaded(error: 'Your key may not read the live servers.'),
        public: Loaded(value: public, at: now),
        official: const Loaded(error: 'Roblox did not answer in time.'),
        sales: sales,
      );
    case Scenario.offline:
      final at = now.subtract(const Duration(hours: 3, minutes: 12));
      const why = 'No internet';
      return Dashboard(
        game: Loaded(value: game.value, at: at, error: why),
        live: const Loaded(error: 'Live players need internet.'),
        public: Loaded(value: public, at: at, error: why),
        official: Loaded(value: official, at: at, error: why),
        sales: sales,
      );
    case Scenario.empty:
      return Dashboard(
        game: Loaded(
          value: GameStats(
            total: const Counters({}),
            days: [
              for (var ago = 29; ago >= 0; ago--)
                Counters(
                  const {},
                  day: today.subtract(Duration(days: ago)),
                  unfinished: ago == 0,
                ),
            ],
            today: Counters(const {}, day: today, unfinished: true),
            yesterdaySameTime: null,
          ),
          at: saved,
        ),
        live: Loaded(value: const LiveServers([]), at: now),
        public: Loaded(
          value: const PublicNumbers(
            playing: 0,
            visits: 0,
            favorites: 0,
            likes: 0,
            dislikes: 0,
          ),
          at: now,
        ),
        official: Loaded(
          value: const Official(series: {}, roundFlow: [], benchmarks: {}),
          at: now,
        ),
        sales: const [],
      );
  }
}

Map<String, num> _loadingTest({required bool done}) {
  Map<String, num> group(String name, int n, List<double> shares) => {
    'start1_${name}_n': n,
    'start1_${name}_sec': n * (name == 'with' ? 431 : 402),
    for (final (i, f) in const [
      '30', '60', '120', '180', '300', '600', //
      'opened', 'step3', 'step4', 'step6',
    ].indexed)
      'start1_${name}_$f': (n * shares[i]).round(),
    'start1_${name}_opensec':
        (n * shares[6]).round() * (name == 'with' ? 7.8 : 11.6),
  };
  return {
    ...group('with', done ? 3140 : 1212, const [
      .925, .861, .748, .662, .489, .241, .962, .779, .684, .598, //
    ]),
    ...group('without', done ? 3095 : 1187, const [
      .884, .812, .701, .621, .462, .229, .921, .722, .637, .561, //
    ]),
  };
}

Official _official(DateTime today, DateTime now, {bool problem = false}) {
  List<Point> daily(
    int seed,
    double from,
    double to, {
    double wobble = .1,
    int lateDays = 1,
    int count = 30,
  }) {
    final rnd = Random(seed);
    return [
      for (var i = 0; i < count; i++)
        Point(
          today.subtract(Duration(days: count - i)),
          (from + (to - from) * i / count) *
              (1 + (rnd.nextDouble() - .5) * wobble),
          unfinished: i >= count - lateDays,
        ),
    ];
  }

  final hourly = Random(99);
  const middle = {
    Unit.count: 420.0,
    Unit.share: .12,
    Unit.minutes: 11.0,
    Unit.seconds: 260.0,
    Unit.robux: 61.0,
    Unit.days: 1.4,
    Unit.millis: 9.0,
    Unit.megabytes: 1450.0,
  };
  return Official(
    series: {
      for (final (i, m) in metrics.indexed)
        m.name: daily(40 + i, middle[m.unit]! * .8, middle[m.unit]!),
      'DailyActiveUsers.new': daily(1, 320, 520, wobble: .3),
      'DailyActiveUsers.returning': daily(2, 90, 205, wobble: .25),
      'PeakConcurrentPlayers': daily(3, 19, 38, wobble: .3, count: 28),
      'AveragePlayTimeMinutesPerDAU': daily(4, 9.1, 12.4),
      'AverageSessionLengthMinutes': daily(5, 6.7, 8.3),
      'ForwardD1Retention': daily(6, .058, .083, wobble: .2, lateDays: 2),
      'ForwardD7Retention': daily(7, .011, .017, wobble: .3, lateDays: 8),
      'DailyRevenue': daily(8, 420, 910, wobble: .5),
      'PayingUsers': daily(9, 5, 12, wobble: .4),
      'PayingUsersCVR': daily(10, .012, .017, wobble: .3),
      'ItemMonetizationRevenue': [
        for (var h = 0; h <= now.hour; h++)
          Point(
            today.add(Duration(hours: h)),
            (18 + 34 * sin(h / 24 * pi) + hourly.nextInt(42)).roundToDouble(),
            unfinished: h == now.hour,
          ),
      ],
      'RFYPlayThroughRate': daily(11, .021, .031, wobble: .15, lateDays: 2),
      'RFYDuration0To60': daily(12, .34, .26, lateDays: 2),
      'RFYDuration61To180': daily(13, .24, .2, lateDays: 2),
      'UniqueUsersWithImpressions': daily(14, 9200, 16400, wobble: .25),
      'ClientCrashRate15m': daily(15, .011, .007, wobble: .3, count: 28),
      'ServerCrashCount': [
        for (var i = 28; i > 0; i--)
          Point(
            today.subtract(Duration(days: i)),
            i == 11 ? 1 : 0,
            unfinished: i == 1,
          ),
      ],
      'ClientFpsAvg': daily(16, 54, 57, wobble: .04, count: 28),
      'BroughtBack': [
        for (var i = 28; i > 0; i--)
          Point(
            today.subtract(Duration(days: i)),
            (i % 6 == 0
                    ? 2
                    : i % 4 == 0
                    ? 1
                    : 0)
                .toDouble(),
            unfinished: i == 1,
          ),
      ],
    },
    // The real app asks Roblox for these names. These are placeholders.
    roundFlow: const [
      FunnelStep('Started drawing', 9120),
      FunnelStep('Handed in a drawing', 8240),
      FunnelStep('Voted', 7710),
      FunnelStep('Saw the results', 7290),
    ],
    now: {
      for (final (i, (name, usual)) in const [
        ('ClientCrashRate15m', .008),
        ('ClientCrashCount', 1.0),
        ('ServerCrashCount', 0.0),
        ('ClientFpsAvg', 56.0),
        ('ServerFrameRateAvg', 59.0),
        ('OomUnexpectedExits', 1.0),
        ('ClientMemoryUsagePercentageAvg', .54),
        ('PeakConcurrentPlayers', 24.0),
      ].indexed)
        name: () {
          final rnd = Random(70 + i);
          final end = now.subtract(Duration(minutes: now.minute % 30));
          final whole = metricNamed(name).week == Week.sum;
          return [
            for (var h = 94; h >= 0; h--)
              Point(end.subtract(Duration(minutes: 30 * h)), () {
                final trouble =
                    problem && h < 5 && name.startsWith('ClientCrash');
                final v =
                    usual * (trouble ? 9 : 1) * (.9 + rnd.nextDouble() * .2);
                return whole ? (v * rnd.nextInt(3)).roundToDouble() : v;
              }(), unfinished: h == 0),
          ];
        }(),
    },
    weeks: {
      for (final m in metrics)
        if (m.week == Week.ask)
          m.name: [
            for (var w = 0; w < 4; w++)
              WeekValue(
                today.subtract(Duration(days: 8 + 7 * w)),
                today.subtract(Duration(days: 1 + 7 * w)),
                m.name == 'DailyActiveUsers'
                    ? 3820 - 290.0 * w
                    : middle[m.unit]! * (1 - w * .04),
              ),
          ],
    },
    comeback: const [
      FunnelStep('1', .078), FunnelStep('2', .046), FunnelStep('3', .034), //
      FunnelStep('4', .027), FunnelStep('5', .022), FunnelStep('6', .018), //
      FunnelStep('7', .016),
    ],
    splits: {
      for (final MapEntry(key: id, value: names) in _groupNames.entries)
        id: [
          for (final (i, name) in names.indexed)
            FunnelStep(name, 5200 ~/ (i + 1.4)),
        ],
    },
    benchmarks: const {
      'ForwardD1Retention': Benchmark(middle: .067, top: .128),
      'ForwardD7Retention': Benchmark(middle: .014, top: .036),
      'AverageSessionLengthMinutes': Benchmark(middle: 7.6, top: 14.1),
      'AveragePlayTimeMinutesPerDAU': Benchmark(middle: 10.9, top: 21.5),
    },
  );
}

const _devices = ['Phone', 'Computer', 'Tablet', 'Console'];
const _countries = ['Country A', 'Country B', 'Country C', 'Country D'];
const _groupNames = {
  'byproduct': ['+2 minutes', 'VIP pass', 'Coin bag'],
  'bydevice': _devices,
  'bycountry': _countries,
  'byage': ['9 to 12', '13 to 15', '16 to 17', '18 and older'],
  'bygender': ['Female', 'Male', 'Unknown'],
  'bysource': ['Home', 'Search', 'Friends', 'Other'],
  'byfirststay': ['0 to 1 min', '1 to 3 min', '3 to 10 min', 'over 10 min'],
  'moneydevice': _devices,
  'moneycountry': _countries,
  'crashdevice': _devices,
  'bylanguage': ['Language A', 'Language B', 'Language C'],
  'bysystem': ['Android', 'iOS', 'Windows', 'macOS'],
  'moneysource': ['Products', 'Passes', 'Private servers'],
  'events': ['BroughtBack', 'Event B', 'Event C'],
};
