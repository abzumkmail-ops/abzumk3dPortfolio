import 'package:material_ui/material_ui.dart';

import '../../config.dart';
import '../../data/catalog.dart' show Unit;
import '../../data/logic.dart';
import '../../data/models.dart';
import '../scope.dart';
import '../charts.dart';
import '../detail.dart';
import '../motion.dart';
import '../text.dart';
import '../theme.dart';
import '../widgets.dart';

class LiveScreen extends StatelessWidget {
  const LiveScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final data = state.data;
    final at = data.game.at;
    final phone = MediaQuery.sizeOf(context).width < 720;
    final stability = Cell.full(StabilityCard(data));
    return PageBody(
      title: tr('Live'),
      subtitle: at == null
          ? null
          : tr('Updated {x}', {'x': ago(at, state.now)}),
      children: [
        // Players and servers always come first.
        CardGrid([
          Cell.half(_PlayersCard(data.public, data.live)),
          if (phone) stability,
          Cell.half(
            SourceView(
              source: data.public,
              name: tr('The Roblox page'),
              builder: _LikesCard.new,
            ),
          ),
          if (!phone) stability,
        ]),
        SectionTitle(
          tr('Today'),
          note: tr('compared with yesterday until {t} UTC', {
            't': clock(state.now),
          }),
        ),
        SourceView(
          source: data.game,
          name: tr('Your game counters'),
          builder: _Today.new,
        ),
        const SizedBox(height: 12),
        CardGrid([
          Cell.full(_ChangesCard(data)),
          Cell.half(_SalesCard(data.sales)),
          Cell.half(_CrowdCard(data.crowd)),
        ]),
      ],
    );
  }
}

class _PlayersCard extends StatelessWidget {
  const _PlayersCard(this.public, this.live);
  final Loaded<PublicNumbers> public;
  final Loaded<LiveServers> live;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final playing = public.value?.playing;
    final servers = live.value?.players;
    return Panel(
      padding: 20,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CardTitle(
            'playing',
            trailing: public.error == null && playing != null
                ? Tag(tr('live'), icon: Icons.circle, color: c.good)
                : null,
          ),
          if (playing != null)
            Roll(playing.toDouble(), whole, style: fredoka(76, c.text))
          else
            Text(
              tr(public.error == null ? 'Loading' : 'Not loaded'),
              style: fredoka(30, c.text),
            ),
          const SizedBox(height: 14),
          if (servers == null)
            live.error == null
                ? Text(tr('Loading'), style: nunito(14, c.soft))
                : _ServersProblem(live.error!)
          else if (servers.isEmpty)
            Text(
              tr('No server is running right now.'),
              style: nunito(14, c.soft),
            )
          else ...[
            Row(
              children: [
                Flexible(
                  child: Text(
                    tr('{n} servers, {p} full', {
                      'n': servers.length,
                      'p': percent(
                        servers.fold(0, (a, b) => a + b) /
                            (servers.length * seatsPerServer),
                      ),
                    }),
                    style: nunito(15, c.text, weight: FontWeight.w700),
                  ),
                ),
                const HelpButton('servers'),
              ],
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [for (final n in servers) _Server(n)],
            ),
          ],
        ],
      ),
    );
  }
}

/// One server as eight little seats.
class _Server extends StatelessWidget {
  const _Server(this.players);
  final int players;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Semantics(
      label: tr('{n} of {m} places taken', {'n': players, 'm': seatsPerServer}),
      child: Container(
        padding: const EdgeInsets.all(9),
        decoration: BoxDecoration(
          color: c.raised,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(
          spacing: 4,
          children: [
            for (var row = 0; row < 2; row++)
              Row(
                mainAxisSize: MainAxisSize.min,
                spacing: 4,
                children: [
                  for (var i = 0; i < seatsPerServer ~/ 2; i++)
                    Container(
                      width: 11,
                      height: 11,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: row * (seatsPerServer ~/ 2) + i < players
                            ? c.pink
                            : c.soft.withValues(alpha: .25),
                      ),
                    ),
                ],
              ),
            Text(
              '$players/$seatsPerServer',
              style: nunito(12, c.soft, weight: FontWeight.w800),
            ),
          ],
        ),
      ),
    );
  }
}

class _ServersProblem extends StatelessWidget {
  const _ServersProblem(this.reason);
  final String reason;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 10,
      children: [
        Row(
          children: [
            Icon(Icons.cloud_off_rounded, size: 20, color: c.bad),
            const SizedBox(width: 9),
            Expanded(
              child: Text(
                tr('Servers could not be loaded. {why}', {'why': tr(reason)}),
                style: nunito(14, c.text),
              ),
            ),
          ],
        ),
        // Without a key, trying again cannot help.
        if (AppScope.of(context).hasKey || AppScope.of(context).isSample)
          BigButton(
            tr('Try again'),
            quiet: true,
            onTap: AppScope.of(context).refresh,
          ),
      ],
    );
  }
}

class _LikesCard extends StatelessWidget {
  const _LikesCard(this.p);
  final PublicNumbers p;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final noVotes = p.likes + p.dislikes == 0;
    Widget line(String id, String value) => Row(
      children: [
        Expanded(child: HelpLabel(id, style: nunito(14, c.soft))),
        Text(value, style: nunito(16, c.text, weight: FontWeight.w800)),
      ],
    );
    return Panel(
      padding: 20,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const CardTitle('likes'),
          Wrap(
            spacing: 22,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              for (final (icon, color, n) in [
                (Icons.thumb_up_rounded, c.good, p.likes),
                (Icons.thumb_down_rounded, c.bad, p.dislikes),
              ])
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(icon, color: color, size: 21),
                    const SizedBox(width: 8),
                    Roll(n.toDouble(), whole, style: fredoka(30, c.text)),
                  ],
                ),
              if (!noVotes) Tag(tr('{p} like it', {'p': percent(p.likeShare)})),
            ],
          ),
          const SizedBox(height: 16),
          Meter(p.likes / likeGoal, color: c.goodFill),
          const SizedBox(height: 7),
          Text(
            p.likes >= likeGoal
                ? tr('Goal of {g} likes reached!', {'g': likeGoal})
                : tr('{n} more to reach {g} likes', {
                    'n': likeGoal - p.likes,
                    'g': likeGoal,
                  }),
            style: nunito(13, c.soft),
          ),
          const SizedBox(height: 10),
          Divider(color: c.line, height: 12),
          line('favorites', whole(p.favorites)),
          line('allvisits', whole(p.visits)),
        ],
      ),
    );
  }
}

class _Today extends StatelessWidget {
  const _Today(this.g);
  final GameStats g;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final t = g.today, y = g.yesterdaySameTime;
    if (t == null) {
      return Panel(
        child: Text(
          tr('The numbers of today are not here yet.'),
          style: nunito(15, c.text),
        ),
      );
    }
    List<double> spark(num? Function(Counters) f) => [
      for (final d
          in g.days
              .where((d) => !d.unfinished)
              .toList()
              .reversed
              .take(14)
              .toList()
              .reversed)
        (f(d) ?? 0).toDouble(),
    ];
    Widget card(String id, String field, {Color? color}) => NumberCard(
      helpId: id,
      value: whole(t[field]),
      number: t[field].toDouble(),
      format: whole,
      change: y == null ? null : changePercent(t[field], y[field]),
      spark: spark((d) => d[field]),
      sparkColor: color,
    );
    final time = t.secondsPerVisit;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (y == null)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Tag(
              tr('Still collecting: the comparison starts tomorrow'),
              icon: Icons.hourglass_bottom_rounded,
            ),
          ),
        CardGrid([
          Cell.small(card('visits', 'visits')),
          Cell.small(card('new', 'new')),
          Cell.small(
            NumberCard(
              helpId: 'time',
              value: tr('No visits'),
              number: time,
              format: duration,
              change: time == null
                  ? null
                  : changePercent(time, y?.secondsPerVisit),
              spark: spark((d) => d.secondsPerVisit),
            ),
          ),
          Cell.small(card('rounds', 'rounds')),
          Cell.small(card('drawings', 'drawings')),
          Cell.small(card('moretime', 'moretime', color: c.gold)),
        ]),
      ],
    );
  }
}

class _SalesCard extends StatelessWidget {
  const _SalesCard(this.sales);
  final List<Sale> sales;

  @override
  Widget build(BuildContext context) => Panel(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const CardTitle('sales'),
        const SizedBox(height: 4),
        if (sales.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 14),
            child: Text(
              tr('No sales noticed yet.'),
              style: nunito(14, context.c.soft),
            ),
          ),
        for (final s in sales.take(4)) SaleRow(s),
      ],
    ),
  );
}

/// The first thing you see: does the game run well right now?
class StabilityCard extends StatelessWidget {
  const StabilityCard(this.data, {super.key});
  final Dashboard data;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final s = stabilityOf(data);
    final o = data.official.value;
    final level = s.level;
    if (level == null) {
      return SourceView(
        source: data.official,
        name: tr('Stability'),
        builder: (o) => Panel(
          padding: 20,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const CardTitle('stability'),
              const SizedBox(height: 6),
              Text(
                missing(o, 'now.ClientCrashRate15m'),
                style: nunito(15, c.text),
              ),
            ],
          ),
        ),
      );
    }
    final strange = [
      for (final m in movesOf(data))
        if (m.isStrange) m,
    ];
    final (icon, color, title) = switch (level) {
      Level.good => (Icons.check_rounded, c.good, tr('Your game runs well')),
      Level.watch => (
        Icons.priority_high_rounded,
        c.warn,
        tr('Keep an eye on it'),
      ),
      Level.bad => (Icons.close_rounded, c.bad, tr('Your game has a problem')),
    };
    final now = AppScope.of(context).now;
    final at = s.at?.toLocal();
    return Panel(
      padding: 20,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CardTitle(
            'stability',
            trailing: Heartbeat(beat: data.public.at, color: color),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Container(
                width: 50,
                height: 50,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: color.withValues(alpha: .18),
                ),
                child: Icon(icon, size: 30, color: color),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: fredoka(23, c.text)),
                    if (at != null)
                      Text(
                        now.difference(s.at!) < const Duration(hours: 12)
                            ? tr('Measured until {t}', {'t': clock(at)})
                            : tr('Old numbers, measured until {t}', {
                                't': '${dateShort(at)}, ${clock(at)}',
                              }),
                        style: nunito(13, c.soft),
                      ),
                  ],
                ),
              ),
            ],
          ),
          if (s.playerDrop case (final before, final after)?)
            _Warning(
              c.bad,
              tr('Players fell from {a} to {b} in half an hour', {
                'a': before,
                'b': after,
              }),
            ),
          if (s.signals.isNotEmpty) ...[
            const SizedBox(height: 14),
            LayoutBuilder(
              builder: (context, box) {
                final columns = box.maxWidth >= 860
                    ? 6
                    : box.maxWidth >= 460
                    ? 3
                    : 2;
                final width =
                    (box.maxWidth - 8 * (columns - 1)) / columns - .01;
                return Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final x in s.signals)
                      SizedBox(width: width, child: _SignalTile(x)),
                  ],
                );
              },
            ),
          ],
          if (o != null && strange.isNotEmpty) ...[
            const SizedBox(height: 16),
            Text(
              tr('Unusual on the last finished day'),
              style: nunito(13, c.soft, weight: FontWeight.w700),
            ),
            for (final m in strange.take(4))
              _Warning(
                c.warn,
                tr('{x}: {a}, normal is {b}', {
                  'x': tr(help[m.help]!.title),
                  'a': formatUnit(m.unit, m.now),
                  'b': formatUnit(m.unit, m.usual!),
                }),
              ),
          ],
        ],
      ),
    );
  }
}

class _Warning extends StatelessWidget {
  const _Warning(this.color, this.text);
  final Color color;
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 9),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(Icons.warning_amber_rounded, size: 18, color: color),
        const SizedBox(width: 9),
        Expanded(
          child: Text(
            text,
            style: nunito(14, context.c.text, weight: FontWeight.w700),
          ),
        ),
      ],
    ),
  );
}

class _SignalTile extends StatelessWidget {
  const _SignalTile(this.s);
  final Signal s;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final (icon, color, word) = switch (s.level) {
      Level.good => (Icons.check_circle_rounded, c.good, tr('good')),
      Level.watch => (Icons.error_rounded, c.warn, tr('watch')),
      Level.bad => (Icons.cancel_rounded, c.bad, tr('bad')),
    };
    return Press(
      child: Material(
        color: c.raised,
        borderRadius: BorderRadius.circular(16),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () {
            tick();
            showMetric(context, s.metric);
          },
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 9),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(icon, size: 15, color: color, semanticLabel: word),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        tr(help[s.help]!.title),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: nunito(12, c.soft, weight: FontWeight.w700),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Flexible(
                      flex: 3,
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Roll(
                          s.now,
                          (v) => formatUnit(s.unit, v),
                          style: fredoka(21, c.text),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      flex: 4,
                      child: Sparkline(s.history, color: color, height: 22),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// What went up and what went down on the last finished day.
class _ChangesCard extends StatefulWidget {
  const _ChangesCard(this.data);
  final Dashboard data;

  @override
  State<_ChangesCard> createState() => _ChangesCardState();
}

class _ChangesCardState extends State<_ChangesCard> {
  bool _all = false;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final moves = movesOf(widget.data);
    final up = [
      for (final m in moves)
        if (m.isUp) m,
    ];
    final down = [
      for (final m in moves)
        if (!m.isUp) m,
    ];
    Widget list(String title, List<Move> list) => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: fredoka(17, c.headline)),
        const SizedBox(height: 4),
        if (list.isEmpty) Text(tr('Nothing'), style: nunito(14, c.soft)),
        for (final m in _all ? list : list.take(5)) _MoveRow(m),
      ],
    );
    return Panel(
      padding: 20,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const CardTitle('changes'),
          const SizedBox(height: 10),
          if (moves.isEmpty)
            Text(
              tr('This needs two finished days with enough players.'),
              style: nunito(14, c.soft),
            )
          else
            LayoutBuilder(
              builder: (context, box) {
                final a = list(tr('Went up'), up);
                final b = list(tr('Went down'), down);
                return box.maxWidth < 620
                    ? Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [a, const SizedBox(height: 16), b],
                      )
                    : Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(child: a),
                          const SizedBox(width: 32),
                          Expanded(child: b),
                        ],
                      );
              },
            ),
          if (up.length > 5 || down.length > 5) ...[
            const SizedBox(height: 14),
            BigButton(
              _all ? tr('Show less') : tr('Show all {n}', {'n': moves.length}),
              quiet: true,
              onTap: () => setState(() => _all = !_all),
            ),
          ],
        ],
      ),
    );
  }
}

class _MoveRow extends StatelessWidget {
  const _MoveRow(this.m);
  final Move m;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    String show(double v) =>
        m.unit == Unit.seconds ? duration(v) : formatUnit(m.unit, v);
    final row = Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  tr(help[m.help]!.title),
                  style: nunito(15, c.text, weight: FontWeight.w700),
                ),
                Text(
                  '${dateShort(m.day)}: ${tr('{a} to {b}', {'a': show(m.before), 'b': show(m.now)})}',
                  style: nunito(12, c.soft),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          Change(m.change, lowerIsBetter: m.lowerIsBetter),
        ],
      ),
    );
    final metric = m.metric;
    return metric == null
        ? row
        : Press(
            child: InkWell(
              borderRadius: BorderRadius.circular(12),
              onTap: () {
                tick();
                showMetric(context, metric);
              },
              child: row,
            ),
          );
  }
}

/// Players at the same time, collected every five minutes.
class _CrowdCard extends StatelessWidget {
  const _CrowdCard(this.points);
  final List<Point> points;

  @override
  Widget build(BuildContext context) {
    final now = AppScope.of(context).now;
    // One value every 15 minutes is enough for the eye.
    final quarters = <int, Point>{};
    for (final p in points) {
      if (now.difference(p.time) > const Duration(hours: 24)) continue;
      quarters[p.time.millisecondsSinceEpoch ~/ 900000] = p;
    }
    return ChartCard(
      helpId: 'last24',
      note: quarters.length < 3 ? tr('The app is still collecting this') : null,
      chart: TimeChart(
        kind: ChartKind.line,
        height: 170,
        format: whole,
        axisFormat: compact,
        slots: [
          if (quarters.length >= 3)
            for (final p in quarters.values)
              Slot(clock(p.time.toLocal()), p.value),
        ],
      ),
    );
  }
}
