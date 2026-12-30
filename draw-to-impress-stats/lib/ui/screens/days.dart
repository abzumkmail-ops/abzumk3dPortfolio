import 'package:material_ui/material_ui.dart';

import '../../data/catalog.dart';
import '../../data/models.dart';
import '../scope.dart';
import '../charts.dart';
import '../text.dart';
import '../theme.dart';
import '../widgets.dart';

class DaysScreen extends StatelessWidget {
  const DaysScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    return PageBody(
      title: tr('Days'),
      subtitle: tr('Tap a day to see all its numbers'),
      action: Choice(
        options: {
          for (final n in [7, 14, 30]) n: tr('{n} days', {'n': n}),
        },
        selected: state.range,
        onChanged: state.setRange,
      ),
      children: [
        SourceView(
          source: state.data.game,
          name: tr('Your game counters'),
          builder: (g) => _GameCharts(g, state.range),
        ),
        SectionTitle(
          tr('Counted by Roblox'),
          note: tr('can be a day or more late'),
        ),
        SourceView(
          source: state.data.official,
          name: tr('Roblox numbers'),
          builder: (o) => _OfficialCharts(o, state.range),
        ),
      ],
    );
  }
}

List<E> lastOf<E>(List<E> all, int n) =>
    all.length <= n ? all : all.sublist(all.length - n);

class _GameCharts extends StatelessWidget {
  const _GameCharts(this.g, this.range);
  final GameStats g;
  final int range;

  @override
  Widget build(BuildContext context) {
    final days = lastOf(g.days, range);
    ChartCard card(
      String id,
      num? Function(Counters) value,
      String Function(double) format, {
      String Function(double)? axis,
      bool average = false,
    }) {
      final finished = days.where((d) => !d.unfinished);
      final sum = finished.fold<num>(0, (a, d) => a + (value(d) ?? 0));
      final headline = average
          ? () {
              final visits = finished.fold<num>(0, (a, d) => a + d['visits']);
              final sec = finished.fold<num>(0, (a, d) => a + d['seconds']);
              return visits == 0 ? tr('No visits') : duration(sec / visits);
            }()
          : whole(finished.isEmpty ? 0 : sum / finished.length);
      return ChartCard(
        helpId: id,
        value: headline,
        note: average ? tr('per visit') : tr('per day, without today'),
        chart: TimeChart(
          format: format,
          axisFormat: axis,
          onTap: (i) => showDay(context, days[i]),
          slots: [
            for (final d in days)
              Slot(
                dateShort(d.day!),
                value(d)?.toDouble(),
                title: dateLong(d.day!),
                unfinished: d.unfinished,
              ),
          ],
        ),
      );
    }

    return CardGrid([
      Cell.half(card('new', (d) => d['new'], whole, axis: compact)),
      Cell.half(card('visits', (d) => d['visits'], whole, axis: compact)),
      Cell(
        card(
          'time',
          (d) => switch (d.secondsPerVisit) {
            final s? => s / 60,
            null => null,
          },
          (minutes) => duration(minutes * 60),
          axis: (minutes) => '${compact(minutes)}m',
          average: true,
        ),
      ),
      Cell(card('rounds', (d) => d['rounds'], whole, axis: compact)),
      Cell(card('drawings', (d) => d['drawings'], whole, axis: compact)),
    ]);
  }
}

class _OfficialCharts extends StatelessWidget {
  const _OfficialCharts(this.o, this.range);
  final Official o;
  final int range;

  @override
  Widget build(BuildContext context) {
    ChartCard card(
      String id,
      String metric,
      String Function(double) format, {
      ChartKind kind = ChartKind.line,
    }) {
      final latest = o.latest(metric);
      return ChartCard(
        helpId: id,
        value: latest == null ? missing(o, metric) : format(latest.value),
        note: latest == null ? null : dateLong(latest.time),
        chart: TimeChart(
          kind: kind,
          format: format,
          axisFormat: compact,
          reference: switch (o.benchmarks[metric]) {
            final b? => RefLine(tr('Similar games'), b.middle),
            null => null,
          },
          slots: slotsOf(lastOf(o[metric], range)),
        ),
      );
    }

    final fresh = lastOf(o['DailyActiveUsers.new'], range);
    final back = lastOf(o['DailyActiveUsers.returning'], range);
    String min(double v) => formatUnit(Unit.minutes, v);
    return CardGrid([
      Cell.half(
        ChartCard(
          helpId: 'dau',
          chart: TimeChart(
            format: whole,
            axisFormat: compact,
            names: (tr('New'), tr('Returning')),
            slots: [
              for (final (i, p) in fresh.indexed)
                Slot(
                  dateShort(p.time),
                  p.value,
                  second: back[i].value,
                  title: dateLong(p.time),
                  unfinished: p.unfinished,
                ),
            ],
          ),
        ),
      ),
      Cell.half(
        card('pcu', 'PeakConcurrentPlayers', whole, kind: ChartKind.bars),
      ),
      Cell.half(card('session', 'AverageSessionLengthMinutes', min)),
      Cell.half(card('playtime', 'AveragePlayTimeMinutesPerDAU', min)),
    ]);
  }
}

List<Slot> slotsOf(List<Point> points) => [
  for (final p in points)
    Slot(
      dateShort(p.time),
      p.value,
      title: dateLong(p.time),
      unfinished: p.unfinished,
    ),
];

/// All numbers of one day.
void showDay(BuildContext context, Counters d) {
  final c = context.c;
  const fields = [
    'visits', 'new', 'seconds', 'peak', 'rounds', 'drawings', //
    'products', 'moretime', 'passes', 'gifts', 'earned', 'spent',
    'invites', 'feedback', 'group', 'practice', 'moved',
  ];
  final perVisit = d.secondsPerVisit;
  final rows = [
    ('time', perVisit == null ? tr('No visits') : duration(perVisit)),
    for (final f in fields) (f, f == 'seconds' ? duration(d[f]) : whole(d[f])),
  ];
  showSheet(
    context,
    title: dateLong(d.day!),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (d.unfinished)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Tag(
              tr('This day is not over yet'),
              icon: Icons.hourglass_bottom_rounded,
            ),
          ),
        for (final (id, value) in rows)
          Container(
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: c.line)),
            ),
            child: Row(
              children: [
                Expanded(child: HelpLabel(id, style: nunito(15, c.text))),
                Text(value, style: nunito(16, c.text, weight: FontWeight.w800)),
              ],
            ),
          ),
      ],
    ),
  );
}
