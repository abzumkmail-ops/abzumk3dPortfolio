import 'package:material_ui/material_ui.dart';

import '../../data/catalog.dart';
import '../../data/models.dart';
import '../scope.dart';
import '../charts.dart';
import '../text.dart';
import '../widgets.dart';
import 'days.dart' show slotsOf;

class BackScreen extends StatelessWidget {
  const BackScreen({super.key});

  @override
  Widget build(BuildContext context) => PageBody(
    title: tr('Coming back'),
    subtitle: tr('Do players return, and does Roblox show your game?'),
    children: [
      SourceView(
        source: AppScope.of(context).data.official,
        name: tr('Roblox numbers'),
        builder: _Charts.new,
      ),
    ],
  );
}

class _Charts extends StatelessWidget {
  const _Charts(this.o);
  final Official o;

  @override
  Widget build(BuildContext context) {
    ChartCard card(
      String id,
      String metric,
      String Function(double) format, {
      ChartKind kind = ChartKind.line,
      String Function(double)? axis,
    }) {
      final p = o.latest(metric);
      return ChartCard(
        helpId: id,
        value: p == null ? missing(o, metric) : format(p.value),
        note: p == null ? null : dateLong(p.time),
        chart: TimeChart(
          kind: kind,
          format: format,
          axisFormat: axis,
          reference: switch (o.benchmarks[metric]) {
            final b? => RefLine(tr('Similar games'), b.middle),
            null => null,
          },
          slots: slotsOf(o[metric]),
        ),
      );
    }

    String one(double v) => percent(v, digits: 1);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        CardGrid([
          Cell.half(card('d1', 'ForwardD1Retention', one)),
          Cell.half(card('d7', 'ForwardD7Retention', one)),
        ]),
        SectionTitle(tr('How people find your game')),
        CardGrid(sectionCells(o, Section.found)),
        SectionTitle(
          tr('Recommended on Home'),
          note: tr('the pale end of a line is not complete yet'),
        ),
        CardGrid([
          Cell.half(
            card(
              'impressions',
              'UniqueUsersWithImpressions',
              whole,
              kind: ChartKind.bars,
              axis: compact,
            ),
          ),
          Cell.half(card('playthrough', 'RFYPlayThroughRate', one)),
          Cell.half(card('bounce60', 'RFYDuration0To60', percent)),
          Cell.half(card('bounce180', 'RFYDuration61To180', percent)),
          ...sectionCells(o, Section.home),
        ]),
      ],
    );
  }
}
