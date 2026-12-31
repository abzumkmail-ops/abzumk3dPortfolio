import 'package:material_ui/material_ui.dart';

import '../../data/catalog.dart';
import '../../data/models.dart';
import '../charts.dart';
import '../detail.dart';
import '../scope.dart';
import '../text.dart';
import '../widgets.dart';
import 'days.dart' show slotsOf;
import 'live.dart' show StabilityCard;

/// How the game ran in the last 48 hours, in steps of 30 minutes.
class HealthScreen extends StatelessWidget {
  const HealthScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final data = AppScope.of(context).data;
    return PageBody(
      title: tr('Stability'),
      subtitle: tr('The last 48 hours, every half hour'),
      children: [
        SourceView(
          source: data.official,
          name: tr('Roblox numbers'),
          builder: (o) => CardGrid([
            Cell.full(StabilityCard(data)),
            for (final name in pulses) Cell.half(_chart(context, o, name)),
            Cell.half(SplitCard(o, 'crashdevice')),
            Cell.half(SplitCard(o, 'events')),
            Cell.half(_chart(context, o, 'BroughtBack')),
          ]),
        ),
      ],
    );
  }

  Widget _chart(BuildContext context, Official o, String name) {
    final m = metricNamed(name);
    final half = o.now[name];
    final points = half ?? o[name];
    final done = [
      for (final p in points)
        if (!p.unfinished) p,
    ];
    String show(double v) => formatUnit(m.unit, v);
    return ChartCard(
      helpId: m.help,
      onTap: () => showMetric(context, name),
      value: done.isEmpty
          ? missing(o, half == null ? name : 'now.$name')
          : show(done.last.value),
      number: done.lastOrNull?.value,
      format: show,
      note: done.isEmpty
          ? null
          : half == null
          ? dateLong(done.last.time)
          : tr('at {t}', {'t': clock(done.last.time.toLocal())}),
      chart: TimeChart(
        kind: m.week == Week.sum ? ChartKind.bars : ChartKind.line,
        format: show,
        axisFormat: m.unit == Unit.count ? compact : show,
        slots: half == null ? slotsOf(points) : halfHours(points),
      ),
    );
  }
}

List<Slot> halfHours(List<Point> points) => [
  for (final p in points)
    Slot(
      clock(p.time.toLocal()),
      p.value,
      title: '${dateShort(p.time.toLocal())}, ${clock(p.time.toLocal())}',
      unfinished: p.unfinished,
    ),
];
