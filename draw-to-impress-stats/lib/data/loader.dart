import 'dart:math';

import '../config.dart';
import 'catalog.dart';
import 'models.dart';
import 'roblox_api.dart';
import 'storage.dart';

/// Loads every source on its own, keeps the answers in [saved] and builds the
/// [Dashboard] from there. So the app shows the same thing online and offline.
class Loader {
  Loader({
    required this.api,
    required this.public,
    required this.saved,
    DateTime Function()? now,
    Future<void> Function(Duration)? wait,
  }) : now = now ?? (() => DateTime.now().toUtc()),
       _wait = wait ?? Future<void>.delayed;

  final RobloxApi api;
  final PublicApi public;
  final SavedNumbers saved;
  final DateTime Function() now;
  final Future<void> Function(Duration) _wait;

  final Map<String, Problem> _errors = {};
  final Map<String, DateTime> _failedAt = {};
  Loaded<LiveServers> _servers = const Loaded();
  DateTime? _lastAnalytics;

  DateTime get _today => _dayOf(now());
  static DateTime _dayOf(DateTime t) => DateTime.utc(t.year, t.month, t.day);
  static String _dayId(DateTime d) => d.toIso8601String().substring(0, 10);

  Future<void> _try(String source, Future<void> Function() load) async {
    try {
      await load();
      _errors.remove(source);
    } on ApiException catch (e) {
      _errors[source] = e.problem;
    }
  }

  // --- The game's own counters ----------------------------------------------

  Future<void> loadGame() => _try('game', () async {
    final time = now(), today = _today;
    final days = saved.part('days');

    Future<void> day(DateTime d) async {
      Map<String, num> values;
      try {
        values = (await api.entry('d${_dayId(d)}')).values;
      } on ApiException catch (e) {
        // No entry for a day means that nothing happened on that day.
        if (e.problem != Problem.notFound) rethrow;
        values = const {};
      }
      days[_dayId(d)] = {
        'v': values,
        // Servers save every 2 minutes, so wait a bit after midnight.
        'done': time.isAfter(d.add(const Duration(days: 1, minutes: 10))),
      };
    }

    final total = await api.entry('total');
    saved.data['total'] = {
      'v': total.values,
      'at': (total.savedAt ?? time).toIso8601String(),
    };
    await day(today);
    _remember(time, days[_dayId(today)]['v'] as Map);

    final missing = <DateTime>[
      for (
        var d = today.subtract(const Duration(days: 1));
        !d.isBefore(gameStart) && missingLimit(d, today);
        d = d.subtract(const Duration(days: 1))
      )
        if ((days[_dayId(d)] as Map?)?['done'] != true) d,
    ];
    for (var i = 0; i < missing.length; i += 4) {
      await Future.wait(missing.skip(i).take(4).map(day));
    }
  });

  static bool missingLimit(DateTime d, DateTime today) =>
      today.difference(d).inDays < 400;

  /// Keeps what today's counters said at this time of day, for tomorrow.
  void _remember(DateTime time, Map values) {
    final looks = saved.part('looks');
    final keep = {
      _dayId(_today),
      _dayId(_today.subtract(const Duration(days: 1))),
    };
    looks.removeWhere((day, _) => !keep.contains(day));
    final list = looks.putIfAbsent(_dayId(_today), () => <dynamic>[]) as List;
    final minute = time.hour * 60 + time.minute;
    if (list.isEmpty || minute - (list.last as List)[0] >= 10) {
      list.add([minute, values]);
    }
  }

  Counters? _yesterdaySameTime() {
    final yesterday = _today.subtract(const Duration(days: 1));
    final list = saved.part('looks')[_dayId(yesterday)] as List? ?? const [];
    final minute = now().hour * 60 + now().minute;
    List? best;
    for (final look in list.cast<List>()) {
      final away = ((look[0] as int) - minute).abs();
      if (away <= 20 &&
          (best == null || away < ((best[0] as int) - minute).abs())) {
        best = look;
      }
    }
    return best == null ? null : Counters(_numbers(best[1]), day: yesterday);
  }

  static Map<String, num> _numbers(Object? j) => {
    for (final e in (j as Map? ?? const {}).entries) '${e.key}': e.value as num,
  };

  Loaded<GameStats> _game() {
    final total = saved.data['total'] as Map?;
    final error = _errors['game']?.text;
    if (total == null) return Loaded(error: error);
    final days = saved.part('days');
    final ids = days.keys.toList()..sort();
    final list = [
      for (final id in ids)
        Counters(
          _numbers(days[id]['v']),
          day: DateTime.parse('${id}T00:00:00Z'),
          unfinished: days[id]['done'] != true,
        ),
    ];
    final last = list.isEmpty ? null : list.last;
    return Loaded(
      value: GameStats(
        total: Counters(_numbers(total['v'])),
        days: list,
        today: last?.day == _today ? last : null,
        yesterdaySameTime: _yesterdaySameTime(),
      ),
      at: DateTime.parse(total['at'] as String),
      error: error,
    );
  }

  // --- Live and public ------------------------------------------------------

  Future<void> loadServers() async {
    try {
      _servers = Loaded(value: LiveServers(await api.servers()), at: now());
    } on ApiException catch (e) {
      // Old live numbers would be wrong, so they are not kept.
      _servers = Loaded(error: e.problem.text);
    }
  }

  Future<void> loadPublic() => _try('public', () async {
    final p = await public.numbers();
    saved.data['public'] = {'v': p.toJson(), 'at': now().toIso8601String()};
  });

  Loaded<PublicNumbers> _public() {
    final j = saved.data['public'] as Map?;
    final error = _errors['public']?.text;
    if (j == null) return Loaded(error: error);
    return Loaded(
      value: PublicNumbers.fromJson(j['v'] as Map<String, dynamic>),
      at: DateTime.parse(j['at'] as String),
      error: error,
    );
  }

  // --- Roblox's official numbers --------------------------------------------

  /// Roblox allows 30 questions a minute. The app stays a little below.
  Future<List<Json>> _ask(
    String metric, {
    required String granularity,
    required DateTime start,
    required DateTime end,
    String? breakdown,
    (String, String)? filter,
  }) async {
    if (_lastAnalytics case final last?) {
      final rest = const Duration(milliseconds: 2300) - now().difference(last);
      if (rest > Duration.zero) await _wait(rest);
    }
    _lastAnalytics = now();
    return api.metric(
      metric,
      granularity: granularity,
      start: start,
      end: end,
      breakdown: breakdown,
      filter: filter,
    );
  }

  DateTime _from(int days) {
    final d = _today.subtract(Duration(days: days));
    return d.isBefore(gameStart) ? gameStart : d;
  }

  bool _due(String id, Duration every) {
    final failed = _failedAt[id];
    if (failed != null &&
        now().difference(failed) < const Duration(minutes: 10)) {
      return false;
    }
    final at = (saved.part('official')[id] as Map?)?['at'] as String?;
    return at == null || now().difference(DateTime.parse(at)) >= every;
  }

  void _keep(String id, Object value) {
    _failedAt.remove(id);
    saved.part('official')[id] = {'at': now().toIso8601String(), 'v': value};
  }

  static const _hour = Duration(hours: 1);

  /// Loads what is old. [onStep] is called after each answer, so the screen
  /// fills up bit by bit: the first time takes about two minutes.
  Future<void> loadOfficial({void Function()? onStep, Set<String>? only}) =>
      _try('official', () async {
        final jobs = <(String, Duration, Future<Object?> Function())>[
          ('ItemMonetizationRevenue', const Duration(minutes: 15), _todayRobux),
          ('DailyActiveUsers', _hour, _newAndReturning),
          for (final m in metrics) (m.name, _hour, () => _daily(m)),
          ('RoundFlow', _hour, _roundFlow),
          for (final s in splits)
            (s.id, const Duration(hours: 3), () => _split(s)),
          for (final name in compared)
            ('similar.$name', const Duration(hours: 24), () => _similar(name)),
        ];
        for (final (id, every, load) in jobs) {
          if (only != null && !only.contains(id)) continue;
          if (!_due(id, every)) continue;
          try {
            final value = await load();
            if (value != null) _keep(id, value);
          } on ApiException catch (e) {
            switch (e.problem) {
              case Problem.tooMany:
                return; // The rest follows with the next refresh.
              case Problem.robloxDown || Problem.strange || Problem.notFound:
                _failedAt[id] = now(); // Only this number has a problem.
              case _:
                rethrow; // No internet or a bad key: all others fail as well.
            }
          }
          onStep?.call();
        }
      });

  List _points(List<Json> values, {required int lateDays}) {
    if (values.isEmpty) return const [];
    return [
      for (final p in values.first['dataPoints'] as List? ?? const [])
        if ((p as Map)['value'] is num)
          [
            p['time'],
            p['value'],
            p['status'] == 'Projected' ||
                _today.difference(DateTime.parse('${p['time']}')).inDays <=
                    lateDays,
          ],
    ];
  }

  Future<Object?> _daily(Metric m) async {
    final start = _from(m.technical ? 27 : 60);
    if (!start.isBefore(_today)) return const [];
    return _points(
      await _ask(
        m.event == null ? m.name : 'CustomEventCount',
        granularity: 'OneDay',
        start: start,
        end: _today,
        filter: m.event == null ? null : ('CustomEventName', m.event!),
      ),
      lateDays: m.technical ? 0 : m.lateDays,
    );
  }

  Future<Object?> _todayRobux() async {
    final end = now();
    if (end.difference(_today).inMinutes < 5) return const [];
    final values = await _ask(
      'ItemMonetizationRevenue',
      granularity: 'OneHour',
      start: _today,
      end: end,
    );
    final hour = DateTime.utc(end.year, end.month, end.day, end.hour);
    return [
      for (final p in _points(values, lateDays: -1))
        [p[0], p[1], !DateTime.parse('${p[0]}').isBefore(hour)],
    ];
  }

  Future<Object?> _newAndReturning() async {
    final start = _from(60);
    if (!start.isBefore(_today)) return const {'new': [], 'old': []};
    final values = await _ask(
      'DailyActiveUsers',
      granularity: 'OneDay',
      start: start,
      end: _today,
      breakdown: 'IsNewUser',
    );
    final result = {'new': const [], 'old': const []};
    for (final v in values) {
      final b = _breakdown(v);
      final name = '${b?['displayValue'] ?? ''} ${b?['value'] ?? ''}'
          .toLowerCase();
      final isNew =
          RegExp(r'\b(true|1|yes|new)\b').hasMatch(name) &&
          !name.contains('return');
      result[isNew ? 'new' : 'old'] = _points([v], lateDays: 1);
    }
    return result;
  }

  static Map? _breakdown(Json v) {
    final list = v['breakdowns'] as List? ?? const [];
    return list.isEmpty ? null : list.first as Map;
  }

  List _groups(List<Json> values) => [
    for (final v in values)
      if ((v['dataPoints'] as List? ?? const []).isNotEmpty)
        [
          '${_breakdown(v)?['displayValue'] ?? _breakdown(v)?['value'] ?? '?'}',
          ((v['dataPoints'] as List).first as Map)['value'] ?? 0,
          '${_breakdown(v)?['value'] ?? ''}',
        ],
  ];

  Future<Object?> _roundFlow() async {
    final start = _from(90);
    if (!start.isBefore(_today)) return const [];
    final steps = _groups(
      await _ask(
        'FunnelUserTotalCount',
        granularity: 'None',
        start: start,
        end: _today,
        breakdown: 'FunnelStep',
        filter: ('FunnelName', 'RoundFlow'),
      ),
    );
    int number(dynamic s) =>
        int.tryParse(RegExp(r'\d+').firstMatch('${s[2]}')?[0] ?? '') ?? 999;
    return steps..sort((a, b) => number(a).compareTo(number(b)));
  }

  Future<Object?> _split(Split s) async {
    final start = _from(28);
    if (!start.isBefore(_today)) return const [];
    final rows = _groups(
      await _ask(
        s.metric,
        granularity: 'None',
        start: start,
        end: _today,
        breakdown: s.dimension,
      ),
    )..sort((a, b) => (b[1] as num).compareTo(a[1] as num));
    return rows.where((r) => (r[1] as num) > 0).take(s.limit).toList();
  }

  /// This part of Roblox is experimental, so a problem here stays silent.
  Future<Object?> _similar(String name) async {
    try {
      final b = await api.benchmark(
        name,
        _from(30),
        _today.subtract(const Duration(days: 1)),
      );
      return b == null ? const [] : [b.middle, b.top];
    } on ApiException {
      return const [];
    }
  }

  Loaded<Official> _official() {
    final all = saved.part('official');
    final error = _errors['official']?.text;
    if (all.isEmpty) return Loaded(error: error);
    List value(String id) => ((all[id] as Map?)?['v'] as List?) ?? const [];
    List<Point> points(List raw) => [
      for (final p in raw.cast<List>())
        Point(
          DateTime.parse('${p[0]}').toUtc(),
          (p[1] as num).toDouble(),
          unfinished: p[2] == true,
        ),
    ];

    final dau = (all['DailyActiveUsers'] as Map?)?['v'] as Map?;
    final fresh = {
      for (final p in points(dau?['new'] as List? ?? [])) p.time: p,
    };
    final old = {for (final p in points(dau?['old'] as List? ?? [])) p.time: p};
    final dates = {...fresh.keys, ...old.keys}.toList()..sort();
    List<Point> aligned(Map<DateTime, Point> from) => [
      for (final d in dates)
        from[d] ?? Point(d, 0, unfinished: (fresh[d] ?? old[d])!.unfinished),
    ];

    // Yesterday's hours must not look like today.
    final robux = points(value('ItemMonetizationRevenue'));
    return Loaded(
      value: Official(
        series: {
          for (final m in metrics) m.name: points(value(m.name)),
          'DailyActiveUsers.new': aligned(fresh),
          'DailyActiveUsers.returning': aligned(old),
          'ItemMonetizationRevenue': [
            for (final p in robux)
              if (_dayOf(p.time) == _today) p,
          ],
        },
        roundFlow: [
          for (final s in value('RoundFlow').cast<List>())
            FunnelStep('${s[0]}', s[1] as num),
        ],
        splits: {
          for (final s in splits)
            s.id: [
              for (final r in value(s.id).cast<List>())
                FunnelStep('${r[0]}', r[1] as num),
            ],
        },
        benchmarks: {
          for (final name in compared)
            if (value('similar.$name') case [final num middle, final num top])
              name: Benchmark(middle: middle.toDouble(), top: top.toDouble()),
        },
        waiting: {
          for (final id in [
            'ItemMonetizationRevenue', 'DailyActiveUsers', 'RoundFlow', //
            ...metrics.map((m) => m.name),
            ...splits.map((s) => s.id),
          ])
            if (all[id] == null && !_failedAt.containsKey(id)) id,
        },
        problems: {
          for (final id in _failedAt.keys)
            if (all[id] == null) id,
        },
      ),
      at: [
        for (final v in all.values) DateTime.parse((v as Map)['at'] as String),
      ].reduce((a, b) => a.isAfter(b) ? a : b),
      error: error,
    );
  }

  // --------------------------------------------------------------------------

  Dashboard build() => Dashboard(
    game: _game(),
    live: _servers,
    public: _public(),
    official: _official(),
    sales: [
      for (final s in (saved.data['sales'] as List? ?? const []).reversed)
        Sale.fromJson(s as Map<String, dynamic>),
    ],
  );

  void addSales(List<Sale> sales) {
    if (sales.isEmpty) return;
    final list = [
      ...saved.data['sales'] as List? ?? const [],
      for (final s in sales) s.toJson(),
    ];
    saved.data['sales'] = list.sublist(max(0, list.length - 200));
  }

  /// Forgets errors, for example after a new key was saved.
  void newStart() {
    _errors.clear();
    _failedAt.clear();
    _servers = const Loaded();
    api.clearPause();
  }

  /// Three small questions, one for each permission. Null means it works.
  Future<List<Problem?>> testKey() async {
    api.clearPause();
    Future<Problem?> check(Future<Object?> Function() ask) async {
      try {
        await ask();
        return null;
      } on ApiException catch (e) {
        return e.problem;
      }
    }

    return Future.wait([
      check(() => api.entry('total')),
      check(() async {
        await api.firstServerPage();
        return null;
      }),
      check(
        () => api.metric(
          'DailyActiveUsers',
          granularity: 'OneDay',
          start: gameStart,
          end: gameStart.add(const Duration(days: 1)),
        ),
      ),
    ]);
  }
}
