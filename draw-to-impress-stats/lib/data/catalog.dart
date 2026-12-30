/// Every official Roblox number the app asks for.
/// Names: https://create.roblox.com/docs/en-us/cloud/guides/analytics/metrics.md
library;

enum Unit { count, share, minutes, seconds, robux, days }

/// Where a number is shown when it has no special place of its own.
enum Section { none, players, found, home, technical }

class Metric {
  const Metric(
    this.name,
    this.unit, {
    this.section = Section.none,
    this.help = '',
    this.technical = false,
    this.lateDays = 1,
    this.event,
  });
  final String name;
  final Unit unit;
  final Section section;

  /// Id of the text behind the "?".
  final String help;

  /// Roblox keeps these for 28 days only, but they are ready sooner.
  final bool technical;

  /// How many of the newest days are not complete yet.
  final int lateDays;

  /// Set when this is a custom event of the game, not a Roblox metric.
  final String? event;
}

const metrics = <Metric>[
  Metric('ClientCrashRate15m', Unit.share, technical: true),
  Metric('ServerCrashCount', Unit.count, technical: true),
  Metric('ClientFpsAvg', Unit.count, technical: true),
  Metric('BroughtBack', Unit.count, event: 'BroughtBack'),
  Metric('DailyRevenue', Unit.robux),
  Metric('PayingUsers', Unit.count),
  Metric('PayingUsersCVR', Unit.share),
  Metric('AverageRevenuePerPayingUser', Unit.robux),
  Metric('AverageRevenuePerUser', Unit.robux),
  Metric('PeakConcurrentPlayers', Unit.count, technical: true),
  Metric('AverageSessionLengthMinutes', Unit.minutes),
  Metric('AveragePlayTimeMinutesPerDAU', Unit.minutes),
  Metric('ForwardD1Retention', Unit.share, lateDays: 1),
  Metric('ForwardD7Retention', Unit.share, lateDays: 7),
  Metric('RFYPlayThroughRate', Unit.share),
  Metric('RFYDuration0To60', Unit.share),
  Metric('RFYDuration61To180', Unit.share),
  Metric('UniqueUsersWithImpressions', Unit.count),

  Metric(
    'MonthlyActiveUsers',
    Unit.count,
    section: Section.players,
    help: 'mau',
  ),
  Metric(
    'DauMauStickiness',
    Unit.share,
    section: Section.players,
    help: 'sticky',
  ),
  Metric(
    'TotalPlayTimeHours',
    Unit.count,
    section: Section.players,
    help: 'hours',
  ),
  Metric('Visits', Unit.count, section: Section.players, help: 'sessions'),
  Metric(
    'ForwardD30Retention',
    Unit.share,
    section: Section.players,
    help: 'd30',
    lateDays: 30,
  ),

  Metric(
    'UniqueUsersWithClicks',
    Unit.count,
    section: Section.found,
    help: 'clicks',
  ),
  Metric(
    'UniqueUsersWithPlaySessions',
    Unit.count,
    section: Section.found,
    help: 'plays',
  ),
  Metric(
    'QualifiedUniqueUsersWithPlaySessions',
    Unit.count,
    section: Section.found,
    help: 'goodplays',
  ),
  Metric('ImpressionCVR', Unit.share, section: Section.found, help: 'ctr'),
  Metric('ClickCVR', Unit.share, section: Section.found, help: 'clickcvr'),
  Metric('EndToEndCVR', Unit.share, section: Section.found, help: 'endcvr'),

  Metric(
    'RFYD1Playtime',
    Unit.minutes,
    section: Section.home,
    help: 'homeplay',
  ),
  Metric(
    'RFYD2To7PlayDays',
    Unit.days,
    section: Section.home,
    help: 'homedays',
    lateDays: 7,
  ),
  Metric(
    'RFYD1CoplayDays',
    Unit.days,
    section: Section.home,
    help: 'homefriends',
  ),

  Metric(
    'ClientCrashCount',
    Unit.count,
    section: Section.technical,
    help: 'crashcount',
    technical: true,
  ),
  Metric(
    'OomUnexpectedExits',
    Unit.count,
    section: Section.technical,
    help: 'oom',
    technical: true,
  ),
  Metric(
    'ClientFpsP10',
    Unit.count,
    section: Section.technical,
    help: 'fpslow',
    technical: true,
  ),
  Metric(
    'ServerFrameRateAvg',
    Unit.count,
    section: Section.technical,
    help: 'serverfps',
    technical: true,
  ),
  Metric(
    'SessionDurationSecondsP50',
    Unit.seconds,
    section: Section.technical,
    help: 'halfsession',
    technical: true,
  ),
  Metric(
    'TotalAbuseReports',
    Unit.count,
    section: Section.technical,
    help: 'reports',
  ),
];

Metric metricNamed(String name) => metrics.firstWhere((m) => m.name == name);

/// One number divided into groups, for example players by country.
class Split {
  const Split(
    this.id,
    this.metric,
    this.dimension, {
    this.unit = Unit.count,
    this.limit = 8,
  });
  final String id, metric, dimension;
  final Unit unit;
  final int limit;
}

const splits = <Split>[
  Split(
    'byproduct',
    'ItemMonetizationRevenue',
    'ProductKey',
    unit: Unit.robux,
    limit: 12,
  ),
  Split('bydevice', 'DailyActiveUsers', 'Platform'),
  Split('bycountry', 'DailyActiveUsers', 'Country', limit: 10),
  Split('byage', 'DailyActiveUsers', 'AgeGroupV2'),
  Split('bygender', 'DailyActiveUsers', 'Gender'),
  Split('bysource', 'DailyActiveUsers', 'AcquisitionSource'),
  Split(
    'byfirststay',
    'TotalSessionsEndedInBucket',
    'SessionTimeBucket',
    limit: 12,
  ),
  Split('moneydevice', 'DailyRevenue', 'Platform', unit: Unit.robux),
  Split('moneycountry', 'DailyRevenue', 'Country', unit: Unit.robux),
];

const compared = [
  'ForwardD1Retention',
  'ForwardD7Retention',
  'AverageSessionLengthMinutes',
  'AveragePlayTimeMinutesPerDAU',
];
