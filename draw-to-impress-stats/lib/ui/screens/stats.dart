import 'package:material_ui/material_ui.dart';

import '../../data/catalog.dart';
import '../../data/logic.dart';
import '../../data/models.dart';
import '../charts.dart';
import '../detail.dart';
import '../scope.dart';
import '../text.dart';
import '../theme.dart';
import '../widgets.dart';

/// The five big numbers like on Roblox, and below them every other number.
class StatsScreen extends StatefulWidget {
  const StatsScreen({super.key});

  @override
  State<StatsScreen> createState() => _StatsScreenState();
}

class _StatsScreenState extends State<StatsScreen> {
  Section? _only;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    return PageBody(
      title: tr('Stats'),
      subtitle: tr('Tap a number to see everything about it'),
      action: Choice(
        options: {false: tr('Daily'), true: tr('Weekly')},
        selected: state.weekly,
        onChanged: state.setWeekly,
      ),
      children: [
        SourceView(
          source: state.data.official,
          name: tr('Roblox numbers'),
          builder: (o) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (state.loadingMore && o.waiting.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: _Progress(o.waiting.length),
                ),
              CardGrid([
                for (final (i, name) in mainFive.indexed)
                  Cell(
                    _MainCard(o, metricNamed(name), weekly: state.weekly),
                    tablet: i == 0 ? 4 : 2,
                    desktop: i < 2 ? 3 : 2,
                  ),
              ]),
              SectionTitle(
                tr('All numbers'),
                note: state.weekly
                    ? tr('the last 7 finished days')
                    : tr('the last finished day'),
              ),
              Choice<Section?>(
                options: {
                  null: tr('All'),
                  for (final s in Section.values) s: tr(s.title),
                },
                selected: _only,
                onChanged: (s) => setState(() => _only = s),
              ),
              const SizedBox(height: 12),
              CardGrid([
                for (final s in Section.values)
                  if (_only == null || _only == s)
                    Cell(
                      SectionCard(o, s, weekly: state.weekly),
                      tablet: 4,
                      desktop: _only == null ? 3 : 6,
                    ),
              ]),
            ],
          ),
        ),
      ],
    );
  }
}

class _Progress extends StatelessWidget {
  const _Progress(this.left);
  final int left;

  @override
  Widget build(BuildContext context) => Panel(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          tr('Getting the numbers, {n} to go', {'n': left}),
          style: nunito(14, context.c.text, weight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        Meter(1 - left / (metrics.length + splits.length + 12), height: 8),
      ],
    ),
  );
}

class _MainCard extends StatelessWidget {
  const _MainCard(this.o, this.m, {required this.weekly});
  final Official o;
  final Metric m;
  final bool weekly;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final weeks = weekly ? weeksOf(o, m) : const <WeekValue>[];
    final p = o.latest(m.name);
    final value = weekly ? weeks.firstOrNull?.value : p?.value;
    final change = weekly ? weekChange(weeks) : dayChange(o[m.name]);
    String show(double v) => formatUnit(m.unit, v);
    final slots = weekly
        ? [
            for (final w in weeks.reversed)
              Slot(dateShort(w.start), w.value, title: weekName(w)),
          ]
        : [
            for (final x
                in o[m.name].length <= 14
                    ? o[m.name]
                    : o[m.name].sublist(o[m.name].length - 14))
              Slot(
                dateShort(x.time),
                x.value,
                title: dateLong(x.time),
                unfinished: x.unfinished,
              ),
          ];
    return ChartCard(
      helpId: m.help,
      onTap: () => showMetric(context, m.name),
      value: value == null ? missing(o, m.name) : show(value),
      number: value,
      format: show,
      change: change,
      lowerIsBetter: m.lowerIsBetter,
      note: value == null
          ? null
          : weekly
          ? weekName(weeks.first)
          : dateLong(p!.time),
      chart: TimeChart(
        key: ValueKey(weekly),
        height: 140,
        kind: m.unit == Unit.share ? ChartKind.line : ChartKind.bars,
        color: m.section == Section.money ? c.gold : c.pink,
        format: show,
        axisFormat: m.unit == Unit.count || m.unit == Unit.robux
            ? compact
            : show,
        reference: switch (o.benchmarks[m.name]) {
          final b? => RefLine(tr('Similar games'), b.middle),
          null => null,
        },
        slots: slots,
      ),
    );
  }
}
