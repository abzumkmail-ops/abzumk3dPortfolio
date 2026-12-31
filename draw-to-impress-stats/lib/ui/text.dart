import 'dart:ui' show PlatformDispatcher;

import 'package:material_ui/material_ui.dart' show IconData, Icons;

import '../data/catalog.dart';
import '../data/models.dart';
import 'german.dart';

/// "en" or "de". Starts with the language of the device.
String language = PlatformDispatcher.instance.locale.languageCode == 'de'
    ? 'de'
    : 'en';
bool get _de => language == 'de';

/// Looks up a text. The English text is the key.
String tr(String english, [Map<String, Object> values = const {}]) {
  var text = (_de ? german[english] : null) ?? english;
  values.forEach((k, v) => text = text.replaceAll('{$k}', '$v'));
  return text;
}

String whole(num n) {
  final digits = n.round().abs().toString();
  final out = StringBuffer(n < 0 ? '-' : '');
  for (var i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 == 0) out.write(_de ? '.' : ',');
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

String _point(String s) => _de ? s.replaceFirst('.', ',') : s;

String _trim(num n) =>
    _point(n.toStringAsFixed(1).replaceFirst(RegExp(r'\.0$'), ''));

/// Small numbers keep one digit, so 0.4 never looks like 0.
String number(num n) => n.abs() < 10 ? _trim(n) : whole(n);

String formatUnit(Unit unit, double v) => switch (unit) {
  Unit.count => number(v),
  Unit.share => percent(v, digits: 1),
  Unit.minutes => '${_point(v.toStringAsFixed(1))} min',
  Unit.seconds => duration(v),
  Unit.robux => 'R\$ ${number(v)}',
  Unit.days => tr('{n} days', {'n': _trim(v)}),
  Unit.millis => '${_trim(v)} ms',
  Unit.megabytes => '${whole(v)} MB',
};

String percent(double share, {int digits = 0}) =>
    '${_point((share * 100).toStringAsFixed(digits))}%';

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
  'last24': Help(
    'The last 24 hours',
    'How many players were in your game at the same time.',
    Source.app,
  ),
  'stability': Help(
    'Stability',
    'Looks at crashes, speed and memory of the last two hours and compares them with what is normal for your game. Yellow means keep an eye on it, red means do something.',
    _r,
  ),
  'changes': Help(
    'Since yesterday',
    'The last finished day compared with the day before. The biggest changes come first. Very small numbers are left out, because there one player already looks like a lot.',
    Source.app,
  ),
  'comeback': Help(
    'Coming back, day by day',
    'Of 100 new players, how many are back after 1, 2, 3 and more days.',
    _r,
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
  'revenue': Help('Robux', 'The Robux your game made on each day.', _r),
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
    'D1: back the next day',
    'Of 100 new players, how many came back one day later.',
    _r,
  ),
  'd7': Help(
    'D7: back after a week',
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
    'Players',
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
    'Average playtime',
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
  'mau': Help(
    'Players in 28 days',
    'How many different people played in the last 28 days.',
    _r,
  ),
  'sticky': Help(
    'Loyal players',
    'Of 100 people who played this month, how many play on one normal day. Higher is better.',
    _r,
  ),
  'hours': Help(
    'Hours played',
    'The play time of all players together, in hours, counted by Roblox.',
    _r,
  ),
  'sessions': Help(
    'Visits, by Roblox',
    'How often somebody joined, counted by Roblox.',
    _r,
  ),
  'd30': Help(
    'D30: back after a month',
    'Of 100 new players, how many came back 30 days later. This needs a game that is at least a month old.',
    _r,
  ),
  'clicks': Help(
    'Opened your game page',
    'How many people opened the page of your game.',
    _r,
  ),
  'plays': Help(
    'People who played',
    'How many people started your game after they saw it.',
    _r,
  ),
  'goodplays': Help(
    'Real players',
    'How many people played long enough for Roblox to count it as a good play.',
    _r,
  ),
  'ctr': Help(
    'Saw it and clicked',
    'Of 100 people who saw your game picture, how many clicked it.',
    _r,
  ),
  'clickcvr': Help(
    'Game page: clicked play',
    'The success of your game page, as Roblox measures it.',
    _r,
  ),
  'endcvr': Help(
    'Saw it and played, everywhere',
    'Of 100 people who saw your game anywhere on Roblox, how many played.',
    _r,
  ),
  'homeplay': Help(
    'First day from Home',
    'How long a player from Home plays on the first day.',
    _r,
  ),
  'homedays': Help(
    'Days in the first week',
    'On how many days a player from Home plays in days 2 to 7.',
    _r,
  ),
  'homefriends': Help(
    'With friends',
    'On how many days a player from Home plays together with friends on purpose.',
    _r,
  ),
  'crashcount': Help(
    'Number of crashes',
    'How often the game closed by itself for players.',
    _r,
  ),
  'oom': Help(
    'Out of memory',
    'How often the game closed because a device had no memory left.',
    _r,
  ),
  'fpslow': Help(
    'Slow devices',
    'Pictures per second on the slowest devices: 1 of 10 players sees even fewer.',
    _r,
  ),
  'serverfps': Help(
    'Server speed',
    'How fast your servers work. 60 is the best.',
    _r,
  ),
  'halfsession': Help(
    'Normal visit',
    'Half of all visits are longer than this, half are shorter.',
    _r,
  ),
  'reports': Help(
    'Reports',
    'How often players reported something in your game.',
    _r,
  ),
  'arppu': Help(
    'Robux per buyer',
    'How much one buyer spends on a day, on average.',
    _r,
  ),
  'arpu': Help(
    'Robux per player',
    'All Robux of a day divided by all players of that day.',
    _r,
  ),
  'byproduct': Help(
    'Best sellers',
    'Which products made the most Robux in the last 28 days.',
    _r,
  ),
  'bydevice': Help('Devices', 'What people play on, last 28 days.', _r),
  'bycountry': Help(
    'Countries',
    'Where your players come from, last 28 days.',
    _r,
  ),
  'byage': Help('Age', 'How old your players are, last 28 days.', _r),
  'bygender': Help(
    'Gender',
    'As players set it in their Roblox account, last 28 days.',
    _r,
  ),
  'bysource': Help(
    'How they found you',
    'Where on Roblox players started your game, last 28 days.',
    _r,
  ),
  'byfirststay': Help(
    'First visit length',
    'How long new players stayed on their first visit, last 28 days.',
    _r,
  ),
  'moneydevice': Help(
    'Robux by device',
    'On which devices people buy, last 28 days.',
    _r,
  ),
  'moneycountry': Help(
    'Robux by country',
    'In which countries people buy, last 28 days.',
    _r,
  ),
  'alltime': Help(
    'Since the start',
    'Everything your own counters collected since the first day.',
    _g,
  ),
  'goodcvr': Help(
    'Saw it and played for real',
    'Of 100 people who saw your game, how many had a good play.',
    _r,
  ),
  'homeplay7': Help(
    'Play time, days 2 to 7',
    'How long a player from Home plays in days 2 to 7, all together.',
    _r,
  ),
  'homeplay28': Help(
    'Play time, days 8 to 28',
    'How long a player from Home plays in days 8 to 28, all together.',
    _r,
  ),
  'homedays28': Help(
    'Play days, days 8 to 28',
    'On how many days a player from Home plays in days 8 to 28.',
    _r,
  ),
  'homefriends7': Help(
    'With friends, days 2 to 7',
    'On how many of these days a player from Home plays with friends on purpose.',
    _r,
  ),
  'homefriends28': Help(
    'With friends, days 8 to 28',
    'On how many of these days a player from Home plays with friends on purpose.',
    _r,
  ),
  'homegood': Help(
    'Good plays, first day',
    'How many good plays one player from Home has on the first day.',
    _r,
  ),
  'homegood7': Help(
    'Good plays, days 2 to 7',
    'How many good plays one player from Home has in these days.',
    _r,
  ),
  'homegood28': Help(
    'Good plays, days 8 to 28',
    'How many good plays one player from Home has in these days.',
    _r,
  ),
  'homespend': Help(
    'Buying days, first day',
    'How often a player from Home buys something on the first day.',
    _r,
  ),
  'homespend7': Help(
    'Buying days, days 2 to 7',
    'On how many of these days a player from Home buys something.',
    _r,
  ),
  'homespend28': Help(
    'Buying days, days 8 to 28',
    'On how many of these days a player from Home buys something.',
    _r,
  ),
  'homerobux': Help(
    'Robux, first day',
    'How much one player from Home spends on the first day.',
    _r,
  ),
  'homerobux7': Help(
    'Robux, days 2 to 7',
    'How much one player from Home spends in these days.',
    _r,
  ),
  'homerobux28': Help(
    'Robux, days 8 to 28',
    'How much one player from Home spends in these days.',
    _r,
  ),
  'fpsmid': Help(
    'Normal devices',
    'Pictures per second in the middle: half of the players see more, half see fewer.',
    _r,
  ),
  'fpshigh': Help(
    'Fast devices',
    'Pictures per second on fast devices: 1 of 10 players sees even more.',
    _r,
  ),
  'serverfpslow': Help(
    'Slowest servers',
    'The speed of the slowest servers: 1 of 10 is even slower. 60 is the best.',
    _r,
  ),
  'clientcpu': Help(
    'Work for the device',
    'How long a device needs for one picture. Below 16 ms is good.',
    _r,
  ),
  'servercpu': Help(
    'Work for the server',
    'How long a server needs for one step. Below 16 ms is good.',
    _r,
  ),
  'clientmem': Help(
    'Memory on devices',
    'How much memory your game needs on a device.',
    _r,
  ),
  'clientmemshare': Help(
    'Memory used',
    'How much of the memory of a device your game uses. Near 100% it crashes.',
    _r,
  ),
  'servermem': Help(
    'Memory on servers',
    'How much memory a server needs. If it only ever grows, something is not cleaned up.',
    _r,
  ),
  'servermemhigh': Help(
    'Fullest servers',
    'The memory of the fullest servers: 1 of 10 needs even more.',
    _r,
  ),
  'sessionavg': Help(
    'Visit length, average',
    'How long one visit lasts on average, measured by the servers.',
    _r,
  ),
  'sessionshort': Help(
    'Short visits',
    '1 of 10 visits is even shorter than this.',
    _r,
  ),
  'sessionlong': Help(
    'Long visits',
    '1 of 10 visits is even longer than this.',
    _r,
  ),
  'reportrate': Help(
    'Reporting players',
    'How many players reported something, for every 1,000 hours played.',
    _r,
  ),
  'bylanguage': Help(
    'Languages',
    'Which language your players use, last 28 days.',
    _r,
  ),
  'bysystem': Help(
    'Systems',
    'Android, iOS, Windows and so on, last 28 days.',
    _r,
  ),
  'moneysource': Help(
    'Robux by kind',
    'Where your Robux come from, last 28 days.',
    _r,
  ),
  'crashdevice': Help(
    'Crashes by device',
    'On which devices the game crashes, last 28 days.',
    _r,
  ),
  'events': Help(
    'Your own events',
    'Everything your game reports to Roblox itself, last 28 days.',
    _r,
  ),
};
