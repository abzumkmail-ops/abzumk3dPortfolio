/// The result of loading one source.
///
/// Each source loads on its own, so one broken source never empties the screen.
/// [value] can be an older saved value while [error] says why it is not fresh.
class Loaded<T> {
  const Loaded({this.value, this.at, this.error});
  final T? value;
  final DateTime? at;
  final String? error;
}

/// One entry of the data store `Stats_v1`: `total` or one UTC day.
class Counters {
  const Counters(this.raw, {this.day, this.unfinished = false});

  final Map<String, num> raw;

  /// Midnight UTC of the day, or null for `total`.
  final DateTime? day;

  /// True for today: the day is still running.
  final bool unfinished;

  /// A missing field means 0 (this is how the game saves it).
  num operator [](String field) => raw[field] ?? 0;

  /// Average seconds per visit, or null if nobody visited.
  double? get secondsPerVisit =>
      this['visits'] == 0 ? null : this['seconds'] / this['visits'];
}

class GameStats {
  const GameStats({
    required this.total,
    required this.days,
    required this.today,
    required this.yesterdaySameTime,
  });

  final Counters total;

  /// Oldest first. A day that could not be loaded is left out.
  final List<Counters> days;

  /// Null when today's numbers are not here yet.
  final Counters? today;

  /// What yesterday's entry said at this time of day. The game does not save
  /// this, so the app collects it itself. Null until it has a full day.
  final Counters? yesterdaySameTime;
}

/// The memory store `Servers_v1`: players in each running server.
class LiveServers {
  const LiveServers(this.players);
  final List<int> players;
}

/// Numbers from the public Roblox page. They need no key.
class PublicNumbers {
  const PublicNumbers({
    required this.playing,
    required this.visits,
    required this.favorites,
    required this.likes,
    required this.dislikes,
  });
  final int playing, visits, favorites, likes, dislikes;

  Map<String, int> toJson() => {
    'playing': playing,
    'visits': visits,
    'favorites': favorites,
    'likes': likes,
    'dislikes': dislikes,
  };

  static PublicNumbers fromJson(Map<String, dynamic> j) => PublicNumbers(
    playing: j['playing'] as int,
    visits: j['visits'] as int,
    favorites: j['favorites'] as int,
    likes: j['likes'] as int,
    dislikes: j['dislikes'] as int,
  );

  double get likeShare => likes / (likes + dislikes);
}

/// One value of an official Roblox metric.
class Point {
  const Point(this.time, this.value, {this.unfinished = false});
  final DateTime time;
  final double value;
  final bool unfinished;
}

/// Seven days as one number.
class WeekValue {
  const WeekValue(this.start, this.end, this.value);

  /// First day, and the day after the last one.
  final DateTime start, end;
  final double value;
  int get days => end.difference(start).inDays;
}

class FunnelStep {
  const FunnelStep(this.name, this.count);
  final String name;
  final num count;
}

class Benchmark {
  const Benchmark({required this.middle, required this.top});

  /// Half of the similar games are below this.
  final double middle;

  /// Nine of ten similar games are below this.
  final double top;
}

/// Roblox's official numbers, keyed by the exact metric name.
class Official {
  const Official({
    required this.series,
    required this.roundFlow,
    required this.benchmarks,
    this.now = const {},
    this.weeks = const {},
    this.comeback = const [],
    this.splits = const {},
    this.waiting = const {},
    this.problems = const {},
  });
  final Map<String, List<Point>> series;
  final List<FunnelStep> roundFlow;

  /// The last 48 hours in steps of 30 minutes.
  final Map<String, List<Point>> now;

  /// Weeks that Roblox counted itself, newest first.
  final Map<String, List<WeekValue>> weeks;

  /// Of all new players, how many were back after 1, 2, 3... days.
  final List<FunnelStep> comeback;
  final Map<String, Benchmark> benchmarks;

  /// Numbers divided into groups, biggest first.
  final Map<String, List<FunnelStep>> splits;

  /// Not asked for yet.
  final Set<String> waiting;

  /// Metrics that could not be loaded and have no saved numbers.
  final Set<String> problems;

  List<Point> operator [](String metric) => series[metric] ?? const [];

  /// The newest value of a finished time bucket.
  Point? latest(String metric) {
    for (final p in this[metric].reversed) {
      if (!p.unfinished) return p;
    }
    return null;
  }
}

enum SaleKind { product, moreTime, pass }

/// Sales noticed between two looks at the counters.
class Sale {
  const Sale(this.kind, this.count, this.at);
  final SaleKind kind;
  final int count;
  final DateTime at;

  Map<String, Object> toJson() => {
    'kind': kind.name,
    'count': count,
    'at': at.toIso8601String(),
  };

  static Sale fromJson(Map<String, dynamic> j) => Sale(
    SaleKind.values.byName(j['kind'] as String),
    j['count'] as int,
    DateTime.parse(j['at'] as String),
  );
}

/// Everything the screens show.
class Dashboard {
  const Dashboard({
    required this.game,
    required this.live,
    required this.public,
    required this.official,
    required this.sales,
    this.crowd = const [],
  });
  final Loaded<GameStats> game;
  final Loaded<LiveServers> live;
  final Loaded<PublicNumbers> public;
  final Loaded<Official> official;
  final List<Sale> sales;

  /// Players at the same time, collected every 5 minutes by the watcher.
  final List<Point> crowd;
}
