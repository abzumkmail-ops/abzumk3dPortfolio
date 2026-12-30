import 'package:material_ui/material_ui.dart';

import '../../config.dart';
import '../../data/logic.dart';
import '../../data/models.dart';
import '../scope.dart';
import '../charts.dart';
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
    return PageBody(
      title: tr('Live'),
      subtitle: at == null
          ? null
          : tr('Updated {x}', {'x': ago(at, state.now)}),
      children: [
        CardGrid([
          Cell.half(_PlayersCard(data.public, data.live)),
          Cell.half(
            SourceView(
              source: data.public,
              name: tr('The Roblox page'),
              builder: _LikesCard.new,
            ),
          ),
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
          Cell.half(_SalesCard(data.sales)),
          Cell.half(
            SourceView(
              source: data.official,
              name: tr('Game health'),
              builder: _HealthCard.new,
            ),
          ),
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
          Text(
            playing != null
                ? whole(playing)
                : tr(public.error == null ? 'Loading' : 'Not loaded'),
            style: fredoka(playing == null ? 30 : 76, c.text),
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
                    Text(whole(n), style: fredoka(30, c.text)),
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
      value: field == 'seconds' ? duration(t[field]) : whole(t[field]),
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
              value: time == null ? tr('No visits') : duration(time),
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

class _HealthCard extends StatelessWidget {
  const _HealthCard(this.o);
  final Official o;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    Widget row(String id, String metric, String Function(double) f) {
      final p = o.latest(metric);
      return Row(
        children: [
          Expanded(
            flex: 3,
            child: HelpLabel(
              id,
              style: nunito(15, c.text, weight: FontWeight.w700),
            ),
          ),
          Expanded(
            flex: 2,
            child: p == null
                ? const SizedBox()
                : Sparkline([for (final x in o[metric]) x.value], height: 24),
          ),
          SizedBox(
            width: 84,
            child: Text(
              p == null ? missing(o, metric) : f(p.value),
              textAlign: TextAlign.right,
              style: nunito(16, c.text, weight: FontWeight.w800),
            ),
          ),
        ],
      );
    }

    final day = o.latest('ClientCrashRate15m')?.time;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 9,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  tr('Game health'),
                  style: nunito(14, c.soft, weight: FontWeight.w700),
                ),
              ),
              if (day != null) Tag(dateLong(day)),
            ],
          ),
          row('crash', 'ClientCrashRate15m', (v) => percent(v, digits: 1)),
          row('servercrash', 'ServerCrashCount', whole),
          row('fps', 'ClientFpsAvg', whole),
          row('broughtback', 'BroughtBack', whole),
        ],
      ),
    );
  }
}
