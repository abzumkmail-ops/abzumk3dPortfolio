import 'dart:math';

import 'package:material_ui/material_ui.dart';

import 'motion.dart';
import 'text.dart';
import 'theme.dart';

/// One place on the time axis.
class Slot {
  const Slot(
    this.label,
    this.value, {
    this.second = 0,
    this.title,
    this.unfinished = false,
  });

  /// Short text under the axis.
  final String label;

  /// Longer text for the tooltip.
  final String? title;
  final double? value;

  /// Stacked on top of [value], for charts with two parts.
  final double second;

  /// Drawn lighter: this day is not complete yet.
  final bool unfinished;
}

/// A horizontal line to compare with, for example "similar games".
class RefLine {
  const RefLine(this.label, this.value);
  final String label;
  final double value;
}

enum ChartKind { bars, line }

/// A small chart with its own tooltip. Tap or hover to read one value.
class TimeChart extends StatefulWidget {
  const TimeChart({
    super.key,
    required this.slots,
    required this.format,
    this.axisFormat,
    this.kind = ChartKind.bars,
    this.color,
    this.secondColor,
    this.names,
    this.reference,
    this.height = 168,
    this.onTap,
  });

  final List<Slot> slots;
  final String Function(double) format;
  final String Function(double)? axisFormat;
  final ChartKind kind;
  final Color? color, secondColor;

  /// Names of both parts of a stacked chart.
  final (String, String)? names;
  final RefLine? reference;
  final double height;
  final ValueChanged<int>? onTap;

  @override
  State<TimeChart> createState() => _TimeChartState();
}

class _TimeChartState extends State<TimeChart>
    with SingleTickerProviderStateMixin {
  int? _active;

  /// Draws the chart: bars grow, lines run from left to right.
  late final _grow = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 900),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _grow.value = 1;
    } else if (_grow.value == 0) {
      _grow.forward();
    }
  }

  @override
  void didUpdateWidget(TimeChart old) {
    super.didUpdateWidget(old);
    // The first numbers have arrived, or another range was chosen.
    if (old.slots.length != widget.slots.length &&
        !MediaQuery.disableAnimationsOf(context)) {
      _grow.forward(from: 0);
    }
  }

  @override
  void dispose() {
    _grow.dispose();
    super.dispose();
  }

  int? _slotAt(Offset p) {
    final box = context.findRenderObject()! as RenderBox;
    final plot = _ChartPainter.plotOf(box.size);
    if (widget.slots.isEmpty) return null;
    final i = ((p.dx - plot.left) / plot.width * widget.slots.length).floor();
    return i.clamp(0, widget.slots.length - 1);
  }

  void _show(int? i, {bool finger = false}) {
    if (i == _active) return;
    if (finger && i != null) tick();
    setState(() => _active = i);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final values = [
      for (final s in widget.slots)
        if (s.value != null) s.value! + s.second,
    ];
    if (values.isEmpty) {
      return SizedBox(
        height: widget.height,
        child: Center(
          child: Text(tr('No numbers yet'), style: nunito(14, c.soft)),
        ),
      );
    }
    return Semantics(
      label: [
        for (final s in widget.slots)
          if (s.value != null)
            '${s.title ?? s.label}: ${widget.format(s.value! + s.second)}',
      ].join(', '),
      child: MouseRegion(
        cursor: widget.onTap == null
            ? MouseCursor.defer
            : SystemMouseCursors.click,
        onHover: (e) => _show(_slotAt(e.localPosition)),
        onExit: (_) => _show(null),
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapUp: (d) {
            final i = _slotAt(d.localPosition);
            _show(i);
            if (i != null) widget.onTap?.call(i);
          },
          onHorizontalDragUpdate: (d) =>
              _show(_slotAt(d.localPosition), finger: true),
          child: CustomPaint(
            size: Size(double.infinity, widget.height),
            painter: _ChartPainter(
              grow: _grow,
              widget: widget,
              active: _active,
              c: c,
              color: widget.color ?? c.pink,
              second: widget.secondColor ?? c.gold,
            ),
          ),
        ),
      ),
    );
  }
}

class _ChartPainter extends CustomPainter {
  _ChartPainter({
    required this.grow,
    required this.widget,
    required this.active,
    required this.c,
    required this.color,
    required this.second,
  }) : super(repaint: grow);

  final Animation<double> grow;
  final TimeChart widget;
  final int? active;
  final Palette c;
  final Color color, second;

  static const _axis = 40.0;

  static Rect plotOf(Size s) =>
      Rect.fromLTRB(_axis, 14, s.width - 2, s.height - 22);

  static double _niceStep(double top) {
    final raw = top / 3;
    final power = pow(10, (log(raw) / ln10).floor()).toDouble();
    for (final m in [1, 2, 2.5, 5, 10]) {
      if (raw <= m * power) return m * power;
    }
    return 10 * power;
  }

  @override
  void paint(Canvas canvas, Size size) {
    final slots = widget.slots;
    final plot = plotOf(size);
    var top = widget.reference?.value ?? 0;
    for (final s in slots) {
      top = max(top, (s.value ?? 0) + s.second);
    }
    if (top <= 0) top = 1;
    final step = _niceStep(top);
    final scale = max(step * (top / step).ceil(), step);
    double y(double v) => plot.bottom - v / scale * plot.height;
    final slotWidth = plot.width / slots.length;
    double x(int i) => plot.left + slotWidth * (i + .5);

    final grid = Paint()
      ..color = c.line
      ..strokeWidth = 1;
    final axisFormat = widget.axisFormat ?? widget.format;
    for (var v = 0.0; v <= scale + step / 100; v += step) {
      canvas.drawLine(Offset(plot.left, y(v)), Offset(plot.right, y(v)), grid);
      _text(
        canvas,
        axisFormat(v),
        Offset(plot.left - 8, y(v)),
        nunito(11, c.soft),
        alignX: 1,
      );
    }

    // Date labels: as many as fit, always with the newest one.
    final every = max(1, (58 / slotWidth).ceil());
    for (var i = slots.length - 1; i >= 0; i -= every) {
      final half = _measure(slots[i].label, nunito(11, c.soft)).width / 2;
      final at = min(x(i), size.width - half);
      if (at - half < plot.left - 8) continue;
      _text(
        canvas,
        slots[i].label,
        Offset(at, size.height - 7),
        nunito(11, c.soft),
        alignX: .5,
      );
    }

    if (active case final i?) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(
            plot.left + slotWidth * i,
            plot.top,
            slotWidth,
            plot.height,
          ),
          const Radius.circular(6),
        ),
        Paint()..color = c.text.withValues(alpha: .07),
      );
    }

    widget.kind == ChartKind.bars
        ? _bars(canvas, slots, x, y, slotWidth, plot)
        : _line(canvas, slots, x, y, plot);

    if (widget.reference case final r?) {
      final paint = Paint()
        ..color = c.soft
        ..strokeWidth = 1.5;
      for (var dx = plot.left; dx < plot.right; dx += 10) {
        canvas.drawLine(
          Offset(dx, y(r.value)),
          Offset(min(dx + 6, plot.right), y(r.value)),
          paint,
        );
      }
      final style = nunito(11, c.text, weight: FontWeight.w700);
      final label = '${r.label} ${widget.format(r.value)}';
      final width = _measure(label, style).width;
      final at = Offset(plot.left + 4, y(r.value) - 10);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(at.dx - 3, at.dy - 8, width + 6, 16),
          const Radius.circular(4),
        ),
        Paint()..color = c.card.withValues(alpha: .85),
      );
      _text(canvas, label, at, style);
    }

    if (active case final i?) _tooltip(canvas, size, slots[i], x(i));
  }

  void _bars(
    Canvas canvas,
    List<Slot> slots,
    double Function(int) x,
    double Function(double) y,
    double slotWidth,
    Rect plot,
  ) {
    final width = min(24.0, max(2.0, slotWidth - max(2, slotWidth * .3)));
    for (final (i, s) in slots.indexed) {
      final v = s.value;
      if (v == null || v + s.second <= 0) continue;
      final alpha = s.unfinished ? .42 : 1.0;
      // Each bar starts a little after the one before.
      final late = slots.length < 2 ? 0.0 : i / (slots.length - 1) * .45;
      final t = Curves.easeOutCubic.transform(
        ((grow.value - late) / .55).clamp(0.0, 1.0),
      );
      if (t == 0) continue;
      void bar(double from, double to, Color col, {required bool round}) {
        if (to <= from) return;
        final bottomGap = from > 0 ? 2.0 : 0.0;
        final rect = Rect.fromLTRB(
          x(i) - width / 2,
          min(y(to), plot.bottom - 2),
          x(i) + width / 2,
          max(y(from) - bottomGap, y(to)),
        );
        final r = Radius.circular(round ? min(4, width / 2) : 0);
        canvas.drawRRect(
          RRect.fromRectAndCorners(rect, topLeft: r, topRight: r),
          Paint()..color = col.withValues(alpha: alpha),
        );
      }

      bar(0, v * t, color, round: s.second <= 0);
      bar(v * t, (v + s.second) * t, second, round: true);
    }
  }

  void _line(
    Canvas canvas,
    List<Slot> slots,
    double Function(int) x,
    double Function(double) y,
    Rect plot,
  ) {
    final path = Path();
    final late = Path();
    Offset? previous, first, lastSolid;
    for (final (i, s) in slots.indexed) {
      final v = s.value;
      if (v == null) continue;
      final p = Offset(x(i), y(v));
      if (previous == null) {
        first = p;
        path.moveTo(p.dx, p.dy);
        lastSolid = p;
      } else if (s.unfinished) {
        late.moveTo(previous.dx, previous.dy);
        late.lineTo(p.dx, p.dy);
      } else {
        path.lineTo(p.dx, p.dy);
        lastSolid = p;
      }
      previous = p;
    }
    if (first == null || lastSolid == null) return;

    canvas.save();
    final t = Curves.easeInOutCubic.transform(grow.value);
    canvas.clipRect(
      Rect.fromLTRB(0, 0, plot.left + (plot.width + 2) * t, plot.bottom + 4),
    );

    canvas.drawPath(
      Path.from(path)
        ..lineTo(lastSolid.dx, plot.bottom)
        ..lineTo(first.dx, plot.bottom)
        ..close(),
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [color.withValues(alpha: .22), color.withValues(alpha: 0)],
        ).createShader(plot),
    );
    Paint stroke(double alpha) => Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2
      ..strokeJoin = StrokeJoin.round
      ..strokeCap = StrokeCap.round
      ..color = color.withValues(alpha: alpha);
    canvas.drawPath(late, stroke(.42));
    canvas.drawPath(path, stroke(1));
    canvas.restore();

    void dot(Offset p) {
      canvas.drawCircle(p, 6, Paint()..color = c.card);
      canvas.drawCircle(p, 4, Paint()..color = color);
    }

    if (t == 1) dot(lastSolid);
    if (active case final i? when slots[i].value != null) {
      dot(Offset(x(i), y(slots[i].value!)));
    }
  }

  void _tooltip(Canvas canvas, Size size, Slot s, double atX) {
    final strong = nunito(13, c.text, weight: FontWeight.w800);
    final light = nunito(11, c.soft);
    final names = widget.names;
    final lines = <(String, TextStyle)>[
      (s.title ?? s.label, light),
      if (s.value == null)
        (tr('No number'), strong)
      else if (names != null) ...[
        ('${names.$1}: ${widget.format(s.value!)}', strong),
        ('${names.$2}: ${widget.format(s.second)}', strong),
      ] else
        (widget.format(s.value!), strong),
      if (s.unfinished) (tr('not complete yet'), light),
    ];
    final sizes = [for (final l in lines) _measure(l.$1, l.$2)];
    final w = sizes.map((s) => s.width).reduce(max) + 20;
    final h = sizes.fold(0.0, (a, s) => a + s.height) + 12;
    final left = (atX - w / 2).clamp(0.0, max(0.0, size.width - w)).toDouble();
    final box = RRect.fromRectAndRadius(
      Rect.fromLTWH(left, 0, w, h),
      const Radius.circular(10),
    );
    canvas.drawRRect(box, Paint()..color = c.raised);
    canvas.drawRRect(
      box,
      Paint()
        ..style = PaintingStyle.stroke
        ..color = c.line,
    );
    var dy = 6.0;
    for (final (i, l) in lines.indexed) {
      _text(canvas, l.$1, Offset(left + 10, dy + sizes[i].height / 2), l.$2);
      dy += sizes[i].height;
    }
  }

  Size _measure(String text, TextStyle style) => _layout(text, style).size;

  TextPainter _layout(String text, TextStyle style) => TextPainter(
    text: TextSpan(text: text, style: style),
    textDirection: TextDirection.ltr,
  )..layout();

  /// [at] is the vertical middle of the text.
  void _text(
    Canvas canvas,
    String text,
    Offset at,
    TextStyle style, {
    double alignX = 0,
  }) {
    final p = _layout(text, style);
    p.paint(canvas, at - Offset(p.width * alignX, p.height / 2));
  }

  @override
  bool shouldRepaint(_ChartPainter old) =>
      old.active != active || old.widget != widget || old.c != c;
}

/// A tiny line without axes, for the small number cards.
class Sparkline extends StatelessWidget {
  const Sparkline(this.values, {super.key, this.color, this.height = 26});
  final List<double> values;
  final Color? color;
  final double height;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: MediaQuery.disableAnimationsOf(context)
          ? Duration.zero
          : const Duration(milliseconds: 900),
      curve: Curves.easeInOutCubic,
      builder: (_, t, _) => CustomPaint(
        size: Size(double.infinity, height),
        painter: _SparkPainter(values, color ?? context.c.pink, t),
      ),
    ),
  );
}

class _SparkPainter extends CustomPainter {
  _SparkPainter(this.values, this.color, this.shown);
  final double shown;
  final List<double> values;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    if (values.length < 2) return;
    canvas.clipRect(Rect.fromLTWH(0, 0, size.width * shown, size.height));
    final low = values.reduce(min), high = values.reduce(max);
    final range = high == low ? 1 : high - low;
    final path = Path();
    for (final (i, v) in values.indexed) {
      final p = Offset(
        i / (values.length - 1) * (size.width - 4) + 2,
        size.height - 3 - (v - low) / range * (size.height - 6),
      );
      i == 0 ? path.moveTo(p.dx, p.dy) : path.lineTo(p.dx, p.dy);
    }
    canvas.drawPath(
      path,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2
        ..strokeJoin = StrokeJoin.round
        ..strokeCap = StrokeCap.round
        ..color = color,
    );
  }

  @override
  bool shouldRepaint(_SparkPainter old) =>
      old.values != values || old.color != color || old.shown != shown;
}
