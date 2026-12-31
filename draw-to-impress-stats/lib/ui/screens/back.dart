import 'package:material_ui/material_ui.dart';

import '../../data/catalog.dart';
import '../../data/logic.dart' show dayChange;
import '../../data/models.dart';
import '../scope.dart';
import '../charts.dart';
import '../detail.dart';
import '../text.dart';
import '../theme.dart';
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
        onTap: () => showMetric(context, metric),
        value: missing(o, metric),
        number: p?.value,
        format: format,
        change: dayChange(o[metric]),
        lowerIsBetter: metricNamed(metric).lowerIsBetter,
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
          Cell.full(_ComebackCard(o)),
        ]),
        SectionTitle(tr('How people find your game')),
        CardGrid([Cell.full(SectionCard(o, Section.found, weekly: false))]),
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
          Cell.full(SectionCard(o, Section.home, weekly: false)),
        ]),
      ],
    );
  }
}

/// How many new players are back after 1, 2, 3... days.
class _ComebackCard extends StatelessWidget {
  const _ComebackCard(this.o);
  final Official o;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final most = o.comeback.fold<num>(0, (a, s) => a > s.count ? a : s.count);
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const CardTitle('comeback'),
          const SizedBox(height: 6),
          if (o.comeback.isEmpty || most == 0)
            Text(missing(o, 'comeback'), style: nunito(14, c.soft))
          else
            for (final s in o.comeback.take(14))
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: Row(
                  children: [
                    SizedBox(
                      width: 72,
                      child: Text(
                        tr('Day {n}', {'n': s.name}),
                        style: nunito(14, c.text, weight: FontWeight.w700),
                      ),
                    ),
                    Expanded(child: Meter(s.count / most, height: 9)),
                    SizedBox(
                      width: 64,
                      child: Text(
                        percent(s.count.toDouble(), digits: 1),
                        textAlign: TextAlign.right,
                        style: nunito(14, c.text, weight: FontWeight.w800),
                      ),
                    ),
                  ],
                ),
              ),
        ],
      ),
    );
  }
}
