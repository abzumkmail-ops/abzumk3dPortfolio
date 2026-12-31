import 'dart:math';

import 'package:material_ui/material_ui.dart';

import '../data/catalog.dart';
import '../data/logic.dart';
import '../data/models.dart';
import 'charts.dart';
import 'motion.dart';
import 'scope.dart';
import 'text.dart';
import 'theme.dart';
import 'widgets.dart';

enum Step { half, day, week }

/// Everything about one number: chart, days, weeks, explanation.
void showMetric(BuildContext context, String metric) {
  final m = metricNamed(metric);
  showSheet(context, title: tr(help[m.help]!.title), child: _Detail(m));
}

class _Detail extends StatefulWidget {
  const _Detail(this.m);
  final Metric m;

  @override
  State<_Detail> createState() => _DetailState();
}

class _DetailState extends State<_Detail> {
  late Step _step = AppScope.read(context).weekly ? Step.week : Step.day;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final m = widget.m;
    final o = AppScope.of(context).data.official.value;
    if (o == null) return Text(tr('No data yet'), style: nunito(15, c.soft));
    final half = o.now[m.name] ?? const <Point>[];
    final values = switch (_step) {
      Step.half => [
        for (final p in half)
          (
            '${dateShort(p.time.toLocal())}, ${clock(p.time.toLocal())}',
            clock(p.time.toLocal()),
            p.value,
            p.unfinished,
          ),
      ],
      Step.day => [
        for (final p in o[m.name])
          (dateLong(p.time), dateShort(p.time), p.value, p.unfinished),
      ],
      Step.week => [
        for (final w in weeksOf(o, m).reversed)
          (weekName(w), dateShort(w.start), w.value, false),
      ],
    };
    String show(double v) => formatUnit(m.unit, v);
    final done = [
      for (final v in values)
        if (!v.$4) v.$3,
    ];
    final color = m.section == Section.money ? c.gold : c.pink;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(tr(help[m.help]!.text), style: nunito(15, c.text)),
        const SizedBox(height: 14),
        Choice(
          options: {
            if (half.isNotEmpty) Step.half: tr('Half hours'),
            Step.day: tr('Daily'),
            Step.week: tr('Weekly'),
          },
          selected: _step,
          onChanged: (s) => setState(() => _step = s),
        ),
        const SizedBox(height: 16),
        if (done.isNotEmpty)
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Flexible(
                child: FittedBox(
                  child: Roll(done.last, show, style: fredoka(38, c.text)),
                ),
              ),
              const SizedBox(width: 12),
              if ((_step == Step.week
                      ? weekChange(weeksOf(o, m))
                      : _step == Step.day
                      ? dayChange(o[m.name])
                      : null)
                  case final change?)
                Padding(
                  padding: const EdgeInsets.only(bottom: 5),
                  child: Change(change, lowerIsBetter: m.lowerIsBetter),
                ),
            ],
          ),
        const SizedBox(height: 10),
        TimeChart(
          key: ValueKey(_step),
          kind: _step == Step.half || m.unit == Unit.share
              ? ChartKind.line
              : ChartKind.bars,
          color: color,
          format: show,
          axisFormat: m.unit == Unit.count || m.unit == Unit.robux
              ? compact
              : show,
          height: 200,
          reference: switch (o.benchmarks[m.name]) {
            final b? => RefLine(tr('Similar games'), b.middle),
            null => null,
          },
          slots: [
            for (final (title, label, value, unfinished) in values)
              Slot(label, value, title: title, unfinished: unfinished),
          ],
        ),
        if (done.length > 1) ...[
          const SizedBox(height: 14),
          Row(
            children: [
              for (final (name, v) in [
                (tr('Highest'), done.reduce(max)),
                (tr('Average'), done.reduce((a, b) => a + b) / done.length),
                (tr('Lowest'), done.reduce(min)),
              ])
                Expanded(
                  child: Column(
                    children: [
                      Text(name, style: nunito(12, c.soft)),
                      FittedBox(
                        child: Text(
                          show(v),
                          style: nunito(16, c.text, weight: FontWeight.w800),
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
          const SizedBox(height: 14),
          for (final (title, _, value, unfinished) in values.reversed.take(
            _step == Step.half ? 12 : 31,
          ))
            Container(
              padding: const EdgeInsets.symmetric(vertical: 8),
              decoration: BoxDecoration(
                border: Border(top: BorderSide(color: c.line)),
              ),
              child: Row(
                children: [
                  Expanded(child: Text(title, style: nunito(14, c.text))),
                  if (unfinished)
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: Icon(
                        Icons.hourglass_bottom_rounded,
                        size: 14,
                        color: c.soft,
                        semanticLabel: tr('not complete yet'),
                      ),
                    ),
                  Text(
                    show(value),
                    style: nunito(15, c.text, weight: FontWeight.w800),
                  ),
                ],
              ),
            ),
        ],
        const SizedBox(height: 14),
        Tag(tr('From: {x}', {'x': tr(help[m.help]!.source.label)})),
      ],
    );
  }
}

/// "24 Dec to 30 Dec". A short week says how many days it has.
String weekName(WeekValue w) {
  final last = w.end.subtract(const Duration(days: 1));
  final name = '${dateShort(w.start)} – ${dateShort(last)}';
  return w.days >= 7 ? name : '$name (${tr('only {n} days', {'n': w.days})})';
}

/// One line in a list: name, tiny chart, value and change.
class MetricRow extends StatelessWidget {
  const MetricRow(this.o, this.m, {super.key, required this.weekly});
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
    final line = weekly
        ? [for (final w in weeks.reversed) w.value]
        : [
            for (final x in o[m.name])
              if (!x.unfinished) x.value,
          ];
    return Press(
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: () {
          tick();
          showMetric(context, m.name);
        },
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 4),
          child: Row(
            children: [
              Expanded(
                flex: 5,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      tr(help[m.help]!.title),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: nunito(15, c.text, weight: FontWeight.w700),
                    ),
                    if (value != null)
                      Text(
                        weekly ? weekName(weeks.first) : dateShort(p!.time),
                        style: nunito(12, c.soft),
                      ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                flex: 2,
                child: line.length < 2
                    ? const SizedBox()
                    : Sparkline(
                        line,
                        color: m.section == Section.money ? c.gold : null,
                      ),
              ),
              const SizedBox(width: 10),
              Expanded(
                flex: 3,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    if (value == null)
                      Text(missing(o, m.name), style: nunito(13, c.soft))
                    else
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Roll(
                          value,
                          (v) => formatUnit(m.unit, v),
                          style: nunito(17, c.text, weight: FontWeight.w800),
                        ),
                      ),
                    if (change != null)
                      Change(change, lowerIsBetter: m.lowerIsBetter),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// All numbers of one section as a list.
class SectionCard extends StatelessWidget {
  const SectionCard(this.o, this.section, {super.key, required this.weekly});
  final Official o;
  final Section section;
  final bool weekly;

  @override
  Widget build(BuildContext context) => Panel(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(tr(section.title), style: fredoka(18, context.c.headline)),
        const SizedBox(height: 6),
        for (final m in metrics)
          if (m.section == section) MetricRow(o, m, weekly: weekly),
      ],
    ),
  );
}
