/// Every official Roblox number the app asks for.
/// Names: https://create.roblox.com/docs/en-us/cloud/guides/analytics/metrics.md
library;

enum Unit { count, share, minutes, seconds, robux, days, millis, megabytes }

/// Groups on the "Stats" page.
enum Section {
  players('Players'),
  back('Coming back'),
  money('Money'),
  found('Found'),
  home('Home'),
  technical('Technical');

  const Section(this.title);
  final String title;
}

/// How seven days become one number.
enum Week {
  /// Add the days, for example Robux.
  sum,

  /// The average of the days.
  average,

  /// Ask Roblox, because one person can play on many days.
  ask,
}

class Metric {
  const Metric(
    this.name,
    this.help,
    this.unit,
    this.section, {
    this.week = Week.average,
    this.lateDays = 1,
    this.lowerIsBetter = false,
    this.often = false,
    this.event,
  });
  final String name;

  /// Id of the name and the text behind the "?".
  final String help;
  final Unit unit;
  final Section section;
  final Week week;

  /// How many of the newest days are not complete yet.
  final int lateDays;
  final bool lowerIsBetter;

  /// Asked for every hour. The others every three hours.
  final bool often;

  /// Set when this is a custom event of the game, not a Roblox metric.
  final String? event;

  /// Roblox keeps these for 28 days only.
  bool get technical => section == Section.technical && event == null;
}

/// The five big ones, in this order.
const mainFive = [
  'DailyActiveUsers',
  'AveragePlayTimeMinutesPerDAU',
  'ForwardD1Retention',
  'ForwardD7Retention',
  'DailyRevenue',
];

const _p = Section.players,
    _b = Section.back,
    _m = Section.money,
    _f = Section.found,
    _h = Section.home,
    _t = Section.technical;

const metrics = <Metric>[
  // The five big ones first, so they are there first.
  Metric(
    'DailyActiveUsers',
    'dau',
    Unit.count,
    _p,
    week: Week.ask,
    often: true,
  ),
  Metric(
    'AveragePlayTimeMinutesPerDAU',
    'playtime',
    Unit.minutes,
    _p,
    week: Week.ask,
    often: true,
  ),
  Metric('ForwardD1Retention', 'd1', Unit.share, _b, often: true),
  Metric('ForwardD7Retention', 'd7', Unit.share, _b, lateDays: 7, often: true),
  Metric(
    'DailyRevenue',
    'revenue',
    Unit.robux,
    _m,
    week: Week.sum,
    often: true,
  ),

  Metric(
    'AverageSessionLengthMinutes',
    'session',
    Unit.minutes,
    _p,
    week: Week.ask,
    often: true,
  ),
  Metric('PeakConcurrentPlayers', 'pcu', Unit.count, _p, often: true),
  Metric('Visits', 'sessions', Unit.count, _p, week: Week.sum, often: true),
  Metric('TotalPlayTimeHours', 'hours', Unit.count, _p, week: Week.sum),
  Metric('MonthlyActiveUsers', 'mau', Unit.count, _p),
  Metric('DauMauStickiness', 'sticky', Unit.share, _p),
  Metric('ForwardD30Retention', 'd30', Unit.share, _b, lateDays: 30),

  Metric('PayingUsers', 'buyers', Unit.count, _m, week: Week.ask, often: true),
  Metric('PayingUsersCVR', 'cvr', Unit.share, _m, week: Week.ask, often: true),
  Metric(
    'AverageRevenuePerPayingUser',
    'arppu',
    Unit.robux,
    _m,
    week: Week.ask,
  ),
  Metric('AverageRevenuePerUser', 'arpu', Unit.robux, _m, week: Week.ask),

  Metric(
    'UniqueUsersWithImpressions',
    'impressions',
    Unit.count,
    _f,
    often: true,
  ),
  Metric('UniqueUsersWithClicks', 'clicks', Unit.count, _f),
  Metric('UniqueUsersWithPlaySessions', 'plays', Unit.count, _f),
  Metric('QualifiedUniqueUsersWithPlaySessions', 'goodplays', Unit.count, _f),
  Metric('ImpressionCVR', 'ctr', Unit.share, _f),
  Metric('ClickCVR', 'clickcvr', Unit.share, _f),
  Metric('EndToEndCVR', 'endcvr', Unit.share, _f),
  Metric('QualifiedEndToEndCVR', 'goodcvr', Unit.share, _f),

  Metric('RFYPlayThroughRate', 'playthrough', Unit.share, _h, often: true),
  Metric('RFYDuration0To60', 'bounce60', Unit.share, _h, lowerIsBetter: true),
  Metric(
    'RFYDuration61To180',
    'bounce180',
    Unit.share,
    _h,
    lowerIsBetter: true,
  ),
  Metric('RFYD1Playtime', 'homeplay', Unit.minutes, _h),
  Metric('RFYD2To7Playtime', 'homeplay7', Unit.minutes, _h, lateDays: 7),
  Metric('RFYD8To28Playtime', 'homeplay28', Unit.minutes, _h, lateDays: 28),
  Metric('RFYD2To7PlayDays', 'homedays', Unit.days, _h, lateDays: 7),
  Metric('RFYD8To28PlayDays', 'homedays28', Unit.days, _h, lateDays: 28),
  Metric('RFYD1CoplayDays', 'homefriends', Unit.days, _h),
  Metric('RFYD2To7CoplayDays', 'homefriends7', Unit.days, _h, lateDays: 7),
  Metric('RFYD8To28CoplayDays', 'homefriends28', Unit.days, _h, lateDays: 28),
  Metric('RFYD1QualifiedPlaySessions', 'homegood', Unit.count, _h),
  Metric(
    'RFYD2To7QualifiedPlaySessions',
    'homegood7',
    Unit.count,
    _h,
    lateDays: 7,
  ),
  Metric(
    'RFYD8To28QualifiedPlaySessions',
    'homegood28',
    Unit.count,
    _h,
    lateDays: 28,
  ),
  Metric('RFYD1SpendDay', 'homespend', Unit.days, _h),
  Metric('RFYD2To7SpendDays', 'homespend7', Unit.days, _h, lateDays: 7),
  Metric('RFYD8To28SpendDays', 'homespend28', Unit.days, _h, lateDays: 28),
  Metric('RFYD1RobuxSpend', 'homerobux', Unit.robux, _h),
  Metric('RFYD2To7RobuxSpend', 'homerobux7', Unit.robux, _h, lateDays: 7),
  Metric('RFYD8To28RobuxSpend', 'homerobux28', Unit.robux, _h, lateDays: 28),

  Metric(
    'ClientCrashRate15m',
    'crash',
    Unit.share,
    _t,
    lowerIsBetter: true,
    often: true,
  ),
  Metric(
    'ClientCrashCount',
    'crashcount',
    Unit.count,
    _t,
    week: Week.sum,
    lowerIsBetter: true,
  ),
  Metric(
    'ServerCrashCount',
    'servercrash',
    Unit.count,
    _t,
    week: Week.sum,
    lowerIsBetter: true,
    often: true,
  ),
  Metric(
    'BroughtBack',
    'broughtback',
    Unit.count,
    _t,
    week: Week.sum,
    lowerIsBetter: true,
    often: true,
    event: 'BroughtBack',
  ),
  Metric(
    'OomUnexpectedExits',
    'oom',
    Unit.count,
    _t,
    week: Week.sum,
    lowerIsBetter: true,
  ),
  Metric('ClientFpsAvg', 'fps', Unit.count, _t, often: true),
  Metric('ClientFpsP10', 'fpslow', Unit.count, _t),
  Metric('ClientFpsP50', 'fpsmid', Unit.count, _t),
  Metric('ClientFpsP90', 'fpshigh', Unit.count, _t),
  Metric('ServerFrameRateAvg', 'serverfps', Unit.count, _t),
  Metric('ServerFrameRateP10', 'serverfpslow', Unit.count, _t),
  Metric('ClientCpuTimeAvg', 'clientcpu', Unit.millis, _t, lowerIsBetter: true),
  Metric('CpuTimeAvg', 'servercpu', Unit.millis, _t, lowerIsBetter: true),
  Metric(
    'ClientMemoryUsageAvg',
    'clientmem',
    Unit.megabytes,
    _t,
    lowerIsBetter: true,
  ),
  Metric(
    'ClientMemoryUsagePercentageAvg',
    'clientmemshare',
    Unit.share,
    _t,
    lowerIsBetter: true,
  ),
  Metric(
    'MemoryUsageAvg',
    'servermem',
    Unit.megabytes,
    _t,
    lowerIsBetter: true,
  ),
  Metric(
    'MemoryUsageP90',
    'servermemhigh',
    Unit.megabytes,
    _t,
    lowerIsBetter: true,
  ),
  Metric('SessionDurationSecondsAvg', 'sessionavg', Unit.seconds, _t),
  Metric('SessionDurationSecondsP10', 'sessionshort', Unit.seconds, _t),
  Metric('SessionDurationSecondsP50', 'halfsession', Unit.seconds, _t),
  Metric('SessionDurationSecondsP90', 'sessionlong', Unit.seconds, _t),
  Metric(
    'TotalAbuseReports',
    'reports',
    Unit.count,
    _t,
    week: Week.sum,
    lowerIsBetter: true,
  ),
  Metric(
    'UniqueAbuseReportSubmittersPer1000PlaytimeHours',
    'reportrate',
    Unit.count,
    _t,
    lowerIsBetter: true,
  ),
];

Metric metricNamed(String name) => metrics.firstWhere((m) => m.name == name);

/// Asked for in steps of 30 minutes, to see how the game runs right now.
const pulses = [
  'ClientCrashRate15m',
  'ClientCrashCount',
  'ServerCrashCount',
  'ClientFpsAvg',
  'ServerFrameRateAvg',
  'OomUnexpectedExits',
  'ClientMemoryUsagePercentageAvg',
  'PeakConcurrentPlayers',
];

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
  Split('bycountry', 'DailyActiveUsers', 'Country', limit: 10),
  Split('bysource', 'DailyActiveUsers', 'AcquisitionSource'),
  Split('bydevice', 'DailyActiveUsers', 'Platform'),
  Split('byage', 'DailyActiveUsers', 'AgeGroupV2'),
  Split('bygender', 'DailyActiveUsers', 'Gender'),
  Split('bylanguage', 'DailyActiveUsers', 'Locale'),
  Split('bysystem', 'DailyActiveUsers', 'OperatingSystem'),
  Split(
    'byfirststay',
    'TotalSessionsEndedInBucket',
    'SessionTimeBucket',
    limit: 12,
  ),
  Split('moneydevice', 'DailyRevenue', 'Platform', unit: Unit.robux),
  Split('moneycountry', 'DailyRevenue', 'Country', unit: Unit.robux),
  Split('moneysource', 'DailyRevenue', 'RevenueSource', unit: Unit.robux),
  Split('crashdevice', 'ClientCrashCount', 'Platform'),
];

const compared = [
  'ForwardD1Retention',
  'ForwardD7Retention',
  'AverageSessionLengthMinutes',
  'AveragePlayTimeMinutesPerDAU',
  'PayingUsersCVR',
  'RFYPlayThroughRate',
];
