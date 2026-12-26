import 'package:material_ui/material_ui.dart' show IconData, Icons;

import '../data/models.dart';

/// Looks up a text. English is the key, German is added in a later step.
String tr(String english, [Map<String, Object> values = const {}]) {
  var text = _german[english] ?? english;
  values.forEach((k, v) => text = text.replaceAll('{$k}', '$v'));
  return text;
}

/// Filled in work step 5.
const Map<String, String> _german = {};

String whole(num n) {
  final digits = n.round().abs().toString();
  final out = StringBuffer(n < 0 ? '-' : '');
  for (var i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 == 0) out.write(',');
    out.write(digits[i]);
  }
  return out.toString();
}

/// Short form for chart axes: 1,200 -> 1.2K.
String compact(num n) {
  if (n.abs() >= 1e6) return '${_trim(n / 1e6)}M';
  if (n.abs() >= 1e4) return '${_trim(n / 1e3)}K';
  return n == n.roundToDouble() ? whole(n) : _trim(n);
}

String _trim(num n) => n.toStringAsFixed(1).replaceFirst(RegExp(r'\.0$'), '');

String percent(double share, {int digits = 0}) =>
    '${(share * 100).toStringAsFixed(digits)}%';

/// 432 seconds -> "7m 12s"; 98 hours -> "98h 5m".
String duration(num seconds) {
  final s = seconds.round();
  if (s >= 3600) return '${whole(s ~/ 3600)}h ${s % 3600 ~/ 60}m';
  if (s >= 60) return '${s ~/ 60}m ${(s % 60).toString().padLeft(2, '0')}s';
  return '${s}s';
}

String ago(DateTime at, DateTime now) {
  final d = now.difference(at);
  if (d.inMinutes < 1) return tr('just now');
  if (d.inMinutes < 60) return tr('{n} min ago', {'n': d.inMinutes});
  if (d.inHours < 48) return tr('{n} h ago', {'n': d.inHours});
  return tr('{n} days ago', {'n': d.inDays});
}

const _weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const _months = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', //
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

String dateShort(DateTime d) => '${d.day} ${tr(_months[d.month - 1])}';
String dateLong(DateTime d) =>
    '${tr(_weekdays[d.weekday - 1])}, ${dateShort(d)}';
String clock(DateTime d) =>
    '${d.hour.toString().padLeft(2, '0')}:${d.minute.toString().padLeft(2, '0')}';

String saleName(SaleKind k) => switch (k) {
  SaleKind.product => tr('Small product'),
  SaleKind.moreTime => tr('+2 minutes'),
  SaleKind.pass => tr('Game pass'),
};

IconData saleIcon(SaleKind k) => switch (k) {
  SaleKind.product => Icons.shopping_bag_rounded,
  SaleKind.moreTime => Icons.more_time_rounded,
  SaleKind.pass => Icons.workspace_premium_rounded,
};

enum Source {
  game('Your own game counters'),
  roblox('Official Roblox numbers'),
  public('The public Roblox page'),
  app('Collected by this app');

  const Source(this.label);
  final String label;
}

/// Title, one easy sentence and the source behind every "?".
class Help {
  const Help(this.title, this.text, this.source);
  final String title, text;
  final Source source;
}

const _g = Source.game, _r = Source.roblox;

const help = <String, Help>{
  'playing': Help(
    'Players now',
    'How many people are in your game at this moment.',
    Source.public,
  ),
  'servers': Help(
    'Servers',
    'Every running copy of your game, with how many of its 8 places are taken.',
    _g,
  ),
  'likes': Help(
    'Likes',
    'Thumbs up and thumbs down on your game page.',
    Source.public,
  ),
  'favorites': Help(
    'Favorites',
    'How many people saved your game with the star.',
    Source.public,
  ),
  'allvisits': Help(
    'All visits',
    'How often your game was opened since the very start.',
    Source.public,
  ),
  'sametime': Help(
    'Compared with yesterday',
    'Today until now, next to yesterday until the same time of day, so the comparison is fair.',
    Source.app,
  ),
  'visits': Help('Visits', 'How often somebody joined your game.', _g),
  'new': Help(
    'New players',
    'People who played your game for the first time.',
    _g,
  ),
  'time': Help(
    'Average time',
    'How long one visit lasts on average: all play time divided by all visits.',
    _g,
  ),
  'seconds': Help(
    'Play time',
    'The play time of all players added together.',
    _g,
  ),
  'peak': Help(
    'Most at once',
    'The most players that were in the game at the same time.',
    _g,
  ),
  'rounds': Help('Rounds', 'How many drawing rounds were played.', _g),
  'drawings': Help('Drawings', 'How many drawings were handed in.', _g),
  'products': Help(
    'Small products',
    'How many small products were bought.',
    _g,
  ),
  'moretime': Help(
    '+2 minutes',
    'How often somebody bought two more minutes to draw.',
    _g,
  ),
  'passes': Help('Game passes', 'How many game passes were bought.', _g),
  'gifts': Help('Daily gifts', 'How many daily gifts were taken.', _g),
  'earned': Help('Coins earned', 'All coins that players earned.', _g),
  'spent': Help('Coins spent', 'All coins that players spent.', _g),
  'invites': Help('Invites', 'How often the invite window was opened.', _g),
  'feedback': Help('Feedback', 'How often the feedback window was opened.', _g),
  'group': Help('Joined the group', 'How many players joined your group.', _g),
  'practice': Help('Practice', 'How often the practice page was used.', _g),
  'moved': Help(
    'Moved players',
    'Lonely players who were moved to a server with other people.',
    _g,
  ),
  'sales': Help(
    'Latest sales',
    'New sales the app noticed by looking at your counters again and again.',
    _g,
  ),
  'funnel': Help(
    'First visit',
    'How far new players get on their first visit. Every player counts once in their life.',
    _g,
  ),
  'roundflow': Help(
    'Inside a round',
    'How many players reach each part of a drawing round.',
    _r,
  ),
  'test': Help(
    'Loading screen test',
    'Half of the new players see the loading screen, half do not. This shows who stays longer.',
    _g,
  ),
  'robuxtoday': Help(
    'Robux today',
    'What players spent in your game today, hour by hour.',
    _r,
  ),
  'revenue': Help('Robux per day', 'The Robux your game made on each day.', _r),
  'buyers': Help(
    'Buyers',
    'How many different people bought something that day.',
    _r,
  ),
  'cvr': Help(
    'Share of buyers',
    'Of 100 players, how many bought something.',
    _r,
  ),
  'd1': Help(
    'Back the next day',
    'Of 100 new players, how many came back one day later.',
    _r,
  ),
  'd7': Help(
    'Back after a week',
    'Of 100 new players, how many came back seven days later.',
    _r,
  ),
  'impressions': Help(
    'People who saw your game',
    'How many people saw your game picture somewhere on Roblox.',
    _r,
  ),
  'playthrough': Help(
    'Saw it and played',
    'Of 100 times Roblox recommended your game on Home, how often somebody played.',
    _r,
  ),
  'bounce60': Help(
    'Left in the first minute',
    'Of 100 first plays from Home, how many ended within 60 seconds. Lower is better.',
    _r,
  ),
  'bounce180': Help(
    'Left after 1 to 3 minutes',
    'Of 100 first plays from Home, how many ended between 61 and 180 seconds. Lower is better.',
    _r,
  ),
  'dau': Help(
    'Players per day',
    'How many different people played that day, split into new and returning.',
    _r,
  ),
  'pcu': Help(
    'Most players at once',
    'The highest number of players at the same time, counted by Roblox.',
    _r,
  ),
  'session': Help(
    'Time per visit',
    'How long one visit lasts on average, counted by Roblox.',
    _r,
  ),
  'playtime': Help(
    'Time per player',
    'How many minutes one player plays per day, all visits together.',
    _r,
  ),
  'crash': Help(
    'Crashes',
    'How often the game closed by itself for players. Lower is better.',
    _r,
  ),
  'servercrash': Help(
    'Server crashes',
    'How often a whole server broke down.',
    _r,
  ),
  'fps': Help(
    'Smoothness',
    'How many pictures per second players see. 60 is very smooth.',
    _r,
  ),
  'broughtback': Help(
    'Rescued players',
    'How often a player fell out of the map and was brought back. This should stay near zero.',
    _r,
  ),
};
