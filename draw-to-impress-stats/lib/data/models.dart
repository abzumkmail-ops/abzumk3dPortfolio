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
    required this.yesterdaySameTime,
  });

  final Counters total;

  /// Oldest first, the last one is today.
  final List<Counters> days;

  /// What yesterday's entry said at this time of day. The game does not save
  /// this, so the app collects it itself. Null until it has a full day.
  final Counters? yesterdaySameTime;

  Counters get today => days.last;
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
  double get likeShare => likes / (likes + dislikes);
}

/// One value of an official Roblox metric.
class Point {
  const Point(this.time, this.value, {this.unfinished = false});
  final DateTime time;
  final double value;
  final bool unfinished;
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
  });
  final Map<String, List<Point>> series;
  final List<FunnelStep> roundFlow;
  final Map<String, Benchmark> benchmarks;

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
}

/// Everything the screens show.
class Dashboard {
  const Dashboard({
    required this.game,
    required this.live,
    required this.public,
    required this.official,
    required this.sales,
  });
  final Loaded<GameStats> game;
  final Loaded<LiveServers> live;
  final Loaded<PublicNumbers> public;
  final Loaded<Official> official;
  final List<Sale> sales;
}
