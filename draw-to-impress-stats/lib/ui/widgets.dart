import 'package:material_ui/material_ui.dart';

import '../data/catalog.dart';
import '../data/logic.dart' show dayChange;
import '../data/models.dart';
import '../data/roblox_api.dart' show Problem;
import 'scope.dart';
import 'charts.dart';
import 'detail.dart';
import 'motion.dart';
import 'text.dart';
import 'theme.dart';

// --- Layout -----------------------------------------------------------------

/// A card in the [CardGrid] and how many columns it takes.
/// The grid has 2 columns on a phone, 4 on a small window, 6 on a PC.
class Cell {
  const Cell(this.child, {this.phone = 2, this.tablet = 2, this.desktop = 2});
  const Cell.small(this.child) : phone = 1, tablet = 1, desktop = 1;
  const Cell.half(this.child) : phone = 2, tablet = 2, desktop = 3;
  const Cell.full(this.child) : phone = 2, tablet = 4, desktop = 6;

  /// Always alone in its row, so nothing has to have the same height.
  bool get isAlone => phone == 2 && tablet == 4 && desktop == 6;
  final Widget child;
  final int phone, tablet, desktop;
}

class CardGrid extends StatelessWidget {
  const CardGrid(this.cells, {super.key});
  final List<Cell> cells;
  static const gap = 12.0;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, box) {
      final columns = box.maxWidth < 620 ? 2 : (box.maxWidth < 1000 ? 4 : 6);
      int span(Cell c) => switch (columns) {
        2 => c.phone,
        4 => c.tablet,
        _ => c.desktop,
      };
      final rows = <List<Cell>>[];
      var used = columns;
      for (final cell in cells) {
        if (used + span(cell) > columns) {
          rows.add([]);
          used = 0;
        }
        rows.last.add(cell);
        used += span(cell);
      }
      return Column(
        children: [
          for (final (i, row) in rows.indexed)
            Padding(
              padding: EdgeInsets.only(top: i == 0 ? 0 : gap),
              child: Appear(
                order: i,
                child: row.first.isAlone
                    ? SizedBox(width: double.infinity, child: row.single.child)
                    : IntrinsicHeight(
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          spacing: gap,
                          children: [
                            for (final cell in row)
                              Expanded(flex: span(cell), child: cell.child),
                          ],
                        ),
                      ),
              ),
            ),
        ],
      );
    },
  );
}

/// One screen: big title, pull to refresh and the cards.
class PageBody extends StatelessWidget {
  const PageBody({
    super.key,
    required this.title,
    required this.children,
    this.subtitle,
    this.action,
  });
  final String title;
  final String? subtitle;
  final Widget? action;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final wide = MediaQuery.sizeOf(context).width >= 720;
    final side = wide ? 28.0 : 16.0;
    return RefreshIndicator(
      color: c.onAccent,
      backgroundColor: c.pink,
      onRefresh: AppScope.of(context).refresh,
      child: ListView(
        physics: const BouncingScrollPhysics(
          parent: AlwaysScrollableScrollPhysics(),
        ),
        padding: EdgeInsets.fromLTRB(side, wide ? 26 : 14, side, 28),
        children: [
          Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 1360),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Wrap(
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: 12,
                    runSpacing: 12,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(title, style: fredoka(30, c.headline)),
                          if (subtitle != null) ...[
                            const SizedBox(height: 3),
                            Text(subtitle!, style: nunito(14, c.soft)),
                          ],
                        ],
                      ),
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        spacing: 10,
                        children: [
                          if (action != null) Flexible(child: action!),
                          // A mouse cannot pull to refresh.
                          if (wide)
                            IconButton(
                              tooltip: tr('Refresh'),
                              onPressed: AppScope.of(context).refresh,
                              style: IconButton.styleFrom(
                                backgroundColor: c.raised,
                                foregroundColor: c.text,
                                fixedSize: const Size(46, 46),
                              ),
                              icon: const Icon(Icons.refresh_rounded),
                            ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  ...children,
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class SectionTitle extends StatelessWidget {
  const SectionTitle(this.text, {super.key, this.note});
  final String text;
  final String? note;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(4, 26, 4, 12),
    child: Wrap(
      spacing: 10,
      runSpacing: 2,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Text(text, style: fredoka(20, context.c.headline)),
        if (note != null) Text(note!, style: nunito(13, context.c.soft)),
      ],
    ),
  );
}

// --- Cards ------------------------------------------------------------------

class Panel extends StatelessWidget {
  const Panel({super.key, required this.child, this.padding = 16, this.onTap});
  final Widget child;
  final double padding;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final card = Material(
      color: c.card,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(22),
        side: BorderSide(color: c.line),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap == null
            ? null
            : () {
                tick();
                onTap!();
              },
        child: Padding(padding: EdgeInsets.all(padding), child: child),
      ),
    );
    return onTap == null ? card : Press(child: card);
  }
}

/// Card title with the "?" next to it.
class CardTitle extends StatelessWidget {
  const CardTitle(this.helpId, {super.key, this.title, this.trailing});
  final String helpId;
  final String? title;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Expanded(
        child: HelpLabel(
          helpId,
          text: title,
          maxLines: 1,
          style: nunito(14, context.c.soft, weight: FontWeight.w700),
        ),
      ),
      ?trailing,
    ],
  );
}

/// The name of a number followed by its "?".
class HelpLabel extends StatelessWidget {
  const HelpLabel(
    this.id, {
    super.key,
    required this.style,
    this.text,
    this.maxLines = 2,
  });
  final String id;
  final String? text;
  final TextStyle style;
  final int maxLines;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Flexible(
        child: Text(
          text ?? tr(help[id]!.title),
          maxLines: maxLines,
          overflow: TextOverflow.ellipsis,
          style: style,
        ),
      ),
      HelpButton(id),
    ],
  );
}

class HelpButton extends StatelessWidget {
  const HelpButton(this.id, {super.key});
  final String id;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Semantics(
      button: true,
      label: tr('What is {x}?', {'x': tr(help[id]!.title)}),
      excludeSemantics: true,
      child: InkResponse(
        radius: 20,
        onTap: () => showHelp(context, id),
        // The circle is small, but the area you can touch is bigger.
        child: Padding(
          padding: const EdgeInsets.all(7),
          child: Container(
            width: 17,
            height: 17,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: c.raised, shape: BoxShape.circle),
            child: Text(
              '?',
              style: nunito(11, c.soft, weight: FontWeight.w800),
            ),
          ),
        ),
      ),
    );
  }
}

void showHelp(BuildContext context, String id) {
  final h = help[id]!;
  showSheet(
    context,
    title: tr(h.title),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(tr(h.text), style: nunito(16, context.c.text)),
        const SizedBox(height: 16),
        Tag(tr('From: {x}', {'x': tr(h.source.label)})),
      ],
    ),
  );
}

/// Slides up on a phone, opens in the middle on a PC.
Future<void> showSheet(
  BuildContext context, {
  required String title,
  required Widget child,
}) {
  final c = context.c;
  final wide = MediaQuery.sizeOf(context).width >= 720;
  final body = SingleChildScrollView(
    padding: EdgeInsets.fromLTRB(22, wide ? 22 : 4, 22, 26),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(title, style: fredoka(22, c.headline)),
        const SizedBox(height: 14),
        child,
      ],
    ),
  );
  if (wide) {
    return showDialog(
      context: context,
      builder: (_) => Dialog(
        backgroundColor: c.card,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(26),
          side: BorderSide(color: c.line),
        ),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
          child: body,
        ),
      ),
    );
  }
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    showDragHandle: true,
    backgroundColor: c.card,
    shape: RoundedRectangleBorder(
      borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
      side: BorderSide(color: c.line),
    ),
    builder: (_) => body,
  );
}

/// One number: title, value, change and a tiny line.
class NumberCard extends StatelessWidget {
  const NumberCard({
    super.key,
    required this.helpId,
    required this.value,
    this.number,
    this.format,
    this.change,
    this.lowerIsBetter = false,
    this.note,
    this.spark,
    this.sparkColor,
    this.onTap,
  });
  final String helpId, value;

  /// With both, the number counts up. [value] is then only for no number.
  final double? number;
  final String Function(double)? format;
  final VoidCallback? onTap;

  /// Change in percent. Null hides it.
  final double? change;
  final bool lowerIsBetter;
  final String? note;
  final List<double>? spark;
  final Color? sparkColor;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Panel(
      padding: 14,
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CardTitle(helpId),
          const SizedBox(height: 2),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: number == null || format == null
                ? Text(value, style: fredoka(27, c.text))
                : Roll(number!, format!, style: fredoka(27, c.text)),
          ),
          const SizedBox(height: 7),
          if (change != null)
            Change(change!, lowerIsBetter: lowerIsBetter)
          else if (note == null)
            const SizedBox(height: 4),
          if (note != null) Text(note!, style: nunito(12, c.soft)),
          if (spark != null) ...[
            const Spacer(),
            const SizedBox(height: 8),
            Sparkline(spark!, color: sparkColor),
          ],
        ],
      ),
    );
  }
}

/// "+12%" with an arrow, so the meaning is never only a color.
class Change extends StatelessWidget {
  const Change(this.value, {super.key, this.lowerIsBetter = false});
  final double value;
  final bool lowerIsBetter;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final flat = value.abs() < .5;
    final good = lowerIsBetter ? value < 0 : value > 0;
    final color = flat ? c.soft : (good ? c.good : c.bad);
    return FittedBox(
      fit: BoxFit.scaleDown,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            flat
                ? Icons.remove_rounded
                : value > 0
                ? Icons.arrow_upward_rounded
                : Icons.arrow_downward_rounded,
            size: 15,
            color: color,
          ),
          const SizedBox(width: 2),
          Text(
            '${value > 0 && !flat ? '+' : ''}${value.round()}%',
            style: nunito(13, color, weight: FontWeight.w800),
          ),
        ],
      ),
    );
  }
}

class Tag extends StatelessWidget {
  const Tag(this.text, {super.key, this.icon, this.color});
  final String text;
  final IconData? icon;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: c.raised,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 14, color: color ?? c.soft),
            const SizedBox(width: 5),
          ],
          Flexible(
            child: Text(
              text,
              style: nunito(12, color ?? c.soft, weight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }
}

/// A chart with title, the newest finished value and a legend if needed.
class ChartCard extends StatelessWidget {
  const ChartCard({
    super.key,
    required this.helpId,
    required this.chart,
    this.value,
    this.number,
    this.format,
    this.change,
    this.lowerIsBetter = false,
    this.note,
    this.onTap,
  });
  final String helpId;
  final TimeChart chart;
  final String? value, note;
  final double? number, change;
  final String Function(double)? format;
  final bool lowerIsBetter;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final names = chart.names;
    return Panel(
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CardTitle(helpId),
          if (value != null)
            Wrap(
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 8,
              children: [
                number == null || format == null
                    ? Text(value!, style: fredoka(24, c.text))
                    : Roll(number!, format!, style: fredoka(24, c.text)),
                if (change != null)
                  Change(change!, lowerIsBetter: lowerIsBetter),
                if (note != null) Text(note!, style: nunito(12, c.soft)),
              ],
            ),
          if (names != null) ...[
            const SizedBox(height: 8),
            Legend([
              (names.$1, chart.color ?? c.pink),
              (names.$2, chart.secondColor ?? c.gold),
            ]),
          ],
          const SizedBox(height: 12),
          chart,
        ],
      ),
    );
  }
}

class Legend extends StatelessWidget {
  const Legend(this.entries, {super.key});
  final List<(String, Color)> entries;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 14,
    runSpacing: 4,
    children: [
      for (final (name, color) in entries)
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 10,
              height: 10,
              decoration: BoxDecoration(
                color: color,
                borderRadius: BorderRadius.circular(3),
              ),
            ),
            const SizedBox(width: 6),
            Flexible(child: Text(name, style: nunito(12, context.c.text))),
          ],
        ),
    ],
  );
}

/// A bar from 0 to 1 with rounded end.
class Meter extends StatelessWidget {
  const Meter(this.value, {super.key, this.color, this.height = 10});
  final double value;
  final Color? color;
  final double height;

  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(height / 2),
    child: SizedBox(
      width: double.infinity,
      height: height,
      child: Stack(
        children: [
          Positioned.fill(
            child: ColoredBox(color: context.c.soft.withValues(alpha: .2)),
          ),
          TweenAnimationBuilder<double>(
            tween: Tween(begin: 0, end: value.clamp(0, 1).toDouble()),
            duration: MediaQuery.disableAnimationsOf(context)
                ? Duration.zero
                : const Duration(milliseconds: 900),
            curve: Curves.easeOutCubic,
            builder: (_, v, bar) =>
                FractionallySizedBox(widthFactor: v, child: bar),
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: color ?? context.c.pink,
                borderRadius: BorderRadius.circular(4),
              ),
              child: const SizedBox.expand(),
            ),
          ),
        ],
      ),
    ),
  );
}

/// A few choices next to each other.
class Choice<T> extends StatelessWidget {
  const Choice({
    super.key,
    required this.options,
    required this.selected,
    required this.onChanged,
  });
  final Map<T, String> options;
  final T selected;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: c.raised,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Wrap(
        children: [
          for (final MapEntry(:key, :value) in options.entries)
            Semantics(
              button: true,
              selected: key == selected,
              child: InkWell(
                borderRadius: BorderRadius.circular(14),
                onTap: () {
                  tick();
                  onChanged(key);
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 220),
                  curve: Curves.easeOutCubic,
                  constraints: const BoxConstraints(minHeight: 38),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 15,
                    vertical: 9,
                  ),
                  decoration: BoxDecoration(
                    color: key == selected
                        ? c.pink
                        : c.pink.withValues(alpha: 0),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Text(
                    value,
                    style: nunito(
                      14,
                      key == selected ? c.onAccent : c.soft,
                      weight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class BigButton extends StatelessWidget {
  const BigButton(
    this.text, {
    super.key,
    required this.onTap,
    this.icon,
    this.quiet = false,
  });
  final String text;
  final IconData? icon;
  final VoidCallback? onTap;
  final bool quiet;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final off = onTap == null;
    final ink = off ? c.soft : (quiet ? c.text : c.onAccent);
    return Press(
      active: !off,
      child: Material(
        color: quiet || off ? c.raised : c.pink,
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: off
              ? null
              : () {
                  tick();
                  onTap!();
                },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                if (icon != null) ...[
                  Icon(icon, size: 19, color: ink),
                  const SizedBox(width: 8),
                ],
                Flexible(
                  child: Text(
                    text,
                    style: nunito(15, ink, weight: FontWeight.w800),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

// --- Loading problems -------------------------------------------------------

/// Shows the cards of one source, or a clear message if it did not load.
/// Never shows a wrong 0.
class SourceView<T> extends StatelessWidget {
  const SourceView({
    super.key,
    required this.source,
    required this.name,
    required this.builder,
  });
  final Loaded<T> source;
  final String name;
  final Widget Function(T) builder;

  @override
  Widget build(BuildContext context) {
    final value = source.value;
    if (value == null) {
      if (source.error == null) return LoadingCard(name);
      if (source.error == Problem.noKey.text) return const NoKeyCard();
      return ProblemCard(name: name, reason: source.error);
    }
    if (source.error == null) return builder(value);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Tag(
            tr('{why}. Saved numbers from {time}', {
              'why': tr(source.error!).replaceFirst(RegExp(r'\.$'), ''),
              'time': ago(source.at!, AppScope.of(context).now),
            }),
            icon: Icons.cloud_off_rounded,
            color: context.c.text,
          ),
        ),
        builder(value),
      ],
    );
  }
}

class LoadingCard extends StatelessWidget {
  const LoadingCard(this.name, {super.key});
  final String name;

  @override
  Widget build(BuildContext context) => Panel(
    child: Row(
      children: [
        SizedBox(
          width: 20,
          height: 20,
          child: CircularProgressIndicator(
            strokeWidth: 3,
            color: context.c.pink,
          ),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Text(
            tr('{x}: loading', {'x': name}),
            style: nunito(15, context.c.text),
          ),
        ),
      ],
    ),
  );
}

class NoKeyCard extends StatelessWidget {
  const NoKeyCard({super.key});

  @override
  Widget build(BuildContext context) => Panel(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(Icons.key_rounded, color: context.c.gold, size: 22),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                tr('Your Roblox key is missing'),
                style: fredoka(17, context.c.text),
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        Text(
          tr('Settings shows you how to make it. It takes two minutes.'),
          style: nunito(14, context.c.soft),
        ),
        const SizedBox(height: 14),
        BigButton(
          tr('Open settings'),
          icon: Icons.settings_rounded,
          onTap: AppScope.of(context).openSettings,
        ),
      ],
    ),
  );
}

class ProblemCard extends StatelessWidget {
  const ProblemCard({super.key, required this.name, this.reason});
  final String name;
  final String? reason;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.cloud_off_rounded, color: c.bad, size: 22),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  tr('{x} could not be loaded', {'x': name}),
                  style: fredoka(17, c.text),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(tr(reason ?? 'Unknown problem.'), style: nunito(14, c.soft)),
          const SizedBox(height: 14),
          BigButton(
            tr('Try again'),
            icon: Icons.refresh_rounded,
            quiet: true,
            onTap: AppScope.of(context).refresh,
          ),
        ],
      ),
    );
  }
}

// --- Sales ------------------------------------------------------------------

class SaleRow extends StatelessWidget {
  const SaleRow(this.sale, {super.key});
  final Sale sale;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: Palette.yellow.withValues(alpha: .18),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(saleIcon(sale.kind), size: 20, color: c.gold),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              saleName(sale.kind),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: nunito(15, c.text, weight: FontWeight.w700),
            ),
          ),
          Text(
            '× ${sale.count}',
            style: nunito(15, c.text, weight: FontWeight.w800),
          ),
          const SizedBox(width: 12),
          SizedBox(
            width: 76,
            child: Text(
              ago(sale.at, AppScope.of(context).now),
              textAlign: TextAlign.right,
              style: nunito(12, c.soft),
            ),
          ),
        ],
      ),
    );
  }
}

// --- Official numbers -------------------------------------------------------

/// What to say when there is no value: never a wrong 0.
String missing(Official o, String id) => tr(
  o.waiting.contains(id)
      ? 'Loading'
      : o.problems.contains(id)
      ? 'Not loaded'
      : 'No data yet',
);

/// One official number with its history as a tiny line.
class OfficialCard extends StatelessWidget {
  const OfficialCard(this.o, this.metric, this.helpId, {super.key, this.color});
  final Official o;
  final String metric, helpId;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final p = o.latest(metric);
    final line = [
      for (final x in o[metric])
        if (!x.unfinished) x.value,
    ];
    final m = metricNamed(metric);
    return NumberCard(
      helpId: helpId,
      onTap: () => showMetric(context, metric),
      value: missing(o, metric),
      number: p?.value,
      format: (v) => formatUnit(m.unit, v),
      change: dayChange(o[metric]),
      lowerIsBetter: m.lowerIsBetter,
      note: p == null ? null : dateLong(p.time),
      spark: line.length < 2 ? null : line,
      sparkColor: color,
    );
  }
}

/// A number divided into groups, as a list of bars.
class SplitCard extends StatelessWidget {
  const SplitCard(this.o, this.id, {super.key, this.color});
  final Official o;
  final String id;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final rows = o.splits[id] ?? const [];
    final unit = id == 'events'
        ? Unit.count
        : splits.firstWhere((s) => s.id == id).unit;
    final most = rows.isEmpty ? 1 : rows.first.count;
    final all = rows.fold<num>(0, (a, r) => a + r.count);
    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CardTitle(id),
          const SizedBox(height: 6),
          if (rows.isEmpty) Text(missing(o, id), style: nunito(14, c.soft)),
          for (final r in rows) ...[
            Padding(
              padding: const EdgeInsets.only(top: 7, bottom: 4),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      r.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: nunito(14, c.text, weight: FontWeight.w700),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    '${formatUnit(unit, r.count.toDouble())}  ·  ${percent(r.count / all)}',
                    style: nunito(13, c.soft),
                  ),
                ],
              ),
            ),
            Meter(r.count / most, color: color, height: 8),
          ],
        ],
      ),
    );
  }
}
