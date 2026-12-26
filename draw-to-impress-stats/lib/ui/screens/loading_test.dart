import 'package:material_ui/material_ui.dart';

import '../../config.dart';
import '../../data/logic.dart';
import '../../data/models.dart';
import '../../state.dart';
import '../text.dart';
import '../theme.dart';
import '../widgets.dart';

const _rowNames = {
  'opened': 'Saw the game open',
  '30': 'Stayed 30 seconds',
  '60': 'Stayed 1 minute',
  '120': 'Stayed 2 minutes',
  '180': 'Stayed 3 minutes',
  '300': 'Stayed 5 minutes',
  '600': 'Stayed 10 minutes',
  'step3': 'Started drawing',
  'step4': 'Handed in a drawing',
  'step6': 'Saw the results',
};

class LoadingTestScreen extends StatelessWidget {
  const LoadingTestScreen({super.key});

  @override
  Widget build(BuildContext context) => PageBody(
    title: tr('Test'),
    subtitle: tr('Is the loading screen good or bad for new players?'),
    children: [
      SourceView(
        source: AppScope.of(context).data.game,
        name: tr('Your game counters'),
        builder: _Result.new,
      ),
    ],
  );
}

class _Result extends StatelessWidget {
  const _Result(this.g);
  final GameStats g;

  @override
  Widget build(BuildContext context) {
    final r = loadingScreenTest(g.total);
    return CardGrid([
      Cell(_Verdict(r), tablet: 4, desktop: 2),
      Cell(_Rows(r), tablet: 4, desktop: 4),
    ]);
  }
}

class _Verdict extends StatelessWidget {
  const _Verdict(this.r);
  final TestResult r;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final (icon, title, text) = !r.enough
        ? (
            Icons.hourglass_bottom_rounded,
            tr('Too early to tell'),
            tr('Both groups need {n} first visits.', {'n': whole(testMinimum)}),
          )
        : switch (r.winner) {
            Winner.withScreen => (
              Icons.emoji_events_rounded,
              tr('The loading screen wins'),
              tr('The difference is real, not luck. Keep the screen.'),
            ),
            Winner.withoutScreen => (
              Icons.emoji_events_rounded,
              tr('No loading screen wins'),
              tr('The difference is real, not luck. Remove the screen.'),
            ),
            null => (
              Icons.balance_rounded,
              tr('No clear winner'),
              tr('The groups are so close that it could be luck.'),
            ),
          };
    Widget group(String name, int n, Color color, double? avg, double? open) =>
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(child: Legend([(name, color)])),
                Text(
                  '${whole(n)} / ${whole(testMinimum)}',
                  style: nunito(14, c.text, weight: FontWeight.w800),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Meter(n / testMinimum, color: color),
            const SizedBox(height: 7),
            Text(
              tr('Stays {a} on average, sees the game after {b}', {
                'a': avg == null ? '?' : duration(avg),
                'b': open == null ? '?' : '${open.toStringAsFixed(1)}s',
              }),
              style: nunito(13, c.soft),
            ),
          ],
        );
    return Panel(
      padding: 20,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const CardTitle('test'),
          const SizedBox(height: 8),
          Row(
            children: [
              Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  color: Palette.yellow,
                  borderRadius: BorderRadius.circular(15),
                ),
                child: Icon(icon, color: const Color(0xFF2B1D05)),
              ),
              const SizedBox(width: 13),
              Expanded(child: Text(title, style: fredoka(21, c.text))),
            ],
          ),
          const SizedBox(height: 10),
          Text(text, style: nunito(15, c.soft)),
          const SizedBox(height: 22),
          group(
            tr('With screen'),
            r.visitsWith,
            c.pink,
            r.averageWith,
            r.openWith,
          ),
          const SizedBox(height: 18),
          group(
            tr('Without screen'),
            r.visitsWithout,
            c.gold,
            r.averageWithout,
            r.openWithout,
          ),
        ],
      ),
    );
  }
}

class _Rows extends StatelessWidget {
  const _Rows(this.r);
  final TestResult r;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    Widget bar(double? share, Color color, bool wins) => Row(
      children: [
        Expanded(child: Meter(share ?? 0, color: color, height: 11)),
        SizedBox(
          width: 52,
          child: Text(
            share == null ? '?' : percent(share),
            textAlign: TextAlign.right,
            style: nunito(14, c.text, weight: FontWeight.w800),
          ),
        ),
        SizedBox(
          width: 24,
          child: wins
              ? Icon(
                  Icons.check_circle_rounded,
                  size: 17,
                  color: c.good,
                  semanticLabel: tr('clearly better'),
                )
              : null,
        ),
      ],
    );
    return Panel(
      padding: 20,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 18,
            runSpacing: 6,
            children: [
              Legend([
                (tr('With screen'), c.pink),
                (tr('Without screen'), c.gold),
              ]),
              if (r.enough && r.rows.any((x) => x.winner != null))
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.check_circle_rounded, size: 14, color: c.good),
                    const SizedBox(width: 5),
                    Text(tr('clearly better'), style: nunito(12, c.text)),
                  ],
                ),
            ],
          ),
          for (final row in r.rows) ...[
            const SizedBox(height: 13),
            Text(
              tr(_rowNames[row.id]!),
              style: nunito(14, c.text, weight: FontWeight.w700),
            ),
            const SizedBox(height: 2),
            bar(row.a, c.pink, row.winner == Winner.withScreen),
            bar(row.b, c.gold, row.winner == Winner.withoutScreen),
          ],
        ],
      ),
    );
  }
}
