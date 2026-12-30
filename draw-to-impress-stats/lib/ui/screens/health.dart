import 'package:material_ui/material_ui.dart';

import '../../data/catalog.dart';
import '../../data/models.dart';
import '../charts.dart';
import '../scope.dart';
import '../text.dart';
import '../widgets.dart';
import 'days.dart' show slotsOf;

/// Crashes, speed and other technical numbers.
class HealthScreen extends StatelessWidget {
  const HealthScreen({super.key});

  @override
  Widget build(BuildContext context) => PageBody(
    title: tr('Health'),
    subtitle: tr('Does the game run well?'),
    children: [
      SourceView(
        source: AppScope.of(context).data.official,
        name: tr('Roblox numbers'),
        builder: _Cards.new,
      ),
    ],
  );
}

class _Cards extends StatelessWidget {
  const _Cards(this.o);
  final Official o;

  @override
  Widget build(BuildContext context) => CardGrid([
    for (final (metric, help, kind) in const [
      ('ClientCrashRate15m', 'crash', ChartKind.line),
      ('ClientFpsAvg', 'fps', ChartKind.line),
      ('ServerCrashCount', 'servercrash', ChartKind.bars),
      ('BroughtBack', 'broughtback', ChartKind.bars),
    ])
      Cell.half(_chart(metric, help, kind)),
    ...sectionCells(o, Section.technical),
  ]);

  Widget _chart(String metric, String help, ChartKind kind) {
    final p = o.latest(metric);
    String format(double v) => formatUnit(metricNamed(metric).unit, v);
    return ChartCard(
      helpId: help,
      value: p == null ? missing(o, metric) : format(p.value),
      note: p == null ? null : dateLong(p.time),
      chart: TimeChart(kind: kind, format: format, slots: slotsOf(o[metric])),
    );
  }
}
