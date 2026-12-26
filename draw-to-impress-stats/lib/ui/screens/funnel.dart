import 'package:material_ui/material_ui.dart';

import '../../data/logic.dart';
import '../../data/models.dart';
import '../../state.dart';
import '../text.dart';
import '../theme.dart';
import '../widgets.dart';

class FunnelScreen extends StatelessWidget {
  const FunnelScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final data = AppScope.of(context).data;
    return PageBody(
      title: tr('Funnel'),
      subtitle: tr('Where players stop'),
      children: [
        CardGrid([
          Cell.half(
            SourceView(
              source: data.game,
              name: tr('Your game counters'),
              builder: (g) => _FunnelCard('funnel', firstVisitFunnel(g.total)),
            ),
          ),
          Cell.half(
            SourceView(
              source: data.official,
              name: tr('Roblox numbers'),
              builder: (o) => _FunnelCard('roundflow', o.roundFlow),
            ),
          ),
        ]),
      ],
    );
  }
}

class _FunnelCard extends StatelessWidget {
  const _FunnelCard(this.helpId, this.steps);
  final String helpId;
  final List<FunnelStep> steps;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final start = steps.isEmpty ? 0 : steps.first.count;
    if (start == 0) {
      return Panel(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            CardTitle(helpId),
            const SizedBox(height: 10),
            Text(tr('No numbers yet'), style: nunito(14, c.soft)),
          ],
        ),
      );
    }
    final worst = biggestLoss(steps);
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CardTitle(
            helpId,
            trailing: Text(
              tr('{n} started', {'n': whole(start)}),
              style: nunito(13, c.soft),
            ),
          ),
          const SizedBox(height: 8),
          for (final (i, s) in steps.indexed) ...[
            if (i > 0)
              _Loss(
                lost: steps[i - 1].count - s.count,
                from: steps[i - 1].count,
                biggest: i == worst,
              ),
            Row(
              children: [
                Expanded(
                  child: Text(
                    '${i + 1}. ${tr(s.name)}',
                    style: nunito(15, c.text, weight: FontWeight.w700),
                  ),
                ),
                Text(whole(s.count), style: nunito(13, c.soft)),
                SizedBox(
                  width: 54,
                  child: Text(
                    percent(s.count / start),
                    textAlign: TextAlign.right,
                    style: nunito(16, c.text, weight: FontWeight.w800),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 5),
            Meter(s.count / start, height: 14),
          ],
        ],
      ),
    );
  }
}

class _Loss extends StatelessWidget {
  const _Loss({required this.lost, required this.from, required this.biggest});
  final num lost, from;
  final bool biggest;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final text = from == 0 || lost <= 0
        ? ''
        : tr('{n} lost here ({p})', {
            'n': whole(lost),
            'p': percent(lost / from),
          });
    if (!biggest) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(4, 5, 4, 9),
        child: Text(text, style: nunito(12, c.soft)),
      );
    }
    return Container(
      margin: const EdgeInsets.symmetric(vertical: 9),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: c.bad.withValues(alpha: .13),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          Icon(Icons.trending_down_rounded, color: c.bad, size: 19),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              '${tr('Biggest loss')}: $text',
              style: nunito(14, c.text, weight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }
}
