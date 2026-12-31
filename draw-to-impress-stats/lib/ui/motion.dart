/// All movement of the app. Nothing here runs forever, so a resting screen
/// costs no battery. With "remove animations" in Android everything stands still.
library;

import 'dart:async';

import 'package:flutter/services.dart' show HapticFeedback;
import 'package:material_ui/material_ui.dart';

import 'theme.dart';

Duration _time(BuildContext context, int ms) =>
    MediaQuery.disableAnimationsOf(context)
    ? Duration.zero
    : Duration(milliseconds: ms);

/// A tiny tick in the finger.
void tick() => unawaited(HapticFeedback.selectionClick());

/// Fades in and slides up once. A higher [order] starts a little later.
class Appear extends StatefulWidget {
  const Appear({super.key, required this.child, this.order = 0});
  final Widget child;
  final int order;

  @override
  State<Appear> createState() => _AppearState();
}

class _AppearState extends State<Appear> with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this);
  Animation<double>? _in;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_in != null) return;
    final wait = 55 * widget.order.clamp(0, 7), all = wait + 460;
    _c.duration = _time(context, all);
    _in = CurvedAnimation(
      parent: _c,
      curve: Interval(wait / all, 1, curve: Curves.easeOutCubic),
    );
    _c.forward();
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => FadeTransition(
    opacity: _in!,
    child: AnimatedBuilder(
      animation: _in!,
      builder: (_, child) => Transform.translate(
        offset: Offset(0, 22 * (1 - _in!.value)),
        child: child,
      ),
      child: widget.child,
    ),
  );
}

/// A number that counts to its value, and later from the old to the new one.
class Roll extends StatelessWidget {
  const Roll(this.value, this.format, {super.key, required this.style});
  final double value;
  final String Function(double) format;
  final TextStyle style;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
    tween: Tween(begin: 0, end: value),
    duration: _time(context, 850),
    curve: Curves.easeOutExpo,
    builder: (_, v, _) => Text(format(v), maxLines: 1, style: style),
  );
}

/// Gives in a little under the finger and springs back.
class Press extends StatefulWidget {
  const Press({super.key, required this.child, this.active = true});
  final Widget child;
  final bool active;

  @override
  State<Press> createState() => _PressState();
}

class _PressState extends State<Press> {
  bool _down = false;
  void _set(bool down) {
    if (widget.active && down != _down) setState(() => _down = down);
  }

  @override
  Widget build(BuildContext context) => Listener(
    onPointerDown: (_) => _set(true),
    onPointerUp: (_) => _set(false),
    onPointerCancel: (_) => _set(false),
    child: AnimatedScale(
      scale: _down ? .965 : 1,
      duration: _time(context, _down ? 90 : 320),
      curve: _down ? Curves.easeOut : Curves.easeOutBack,
      child: widget.child,
    ),
  );
}

/// Changes the page: the new one glides in from the side you tapped.
class PageGlide extends StatefulWidget {
  const PageGlide({super.key, required this.page, required this.child});
  final int page;
  final Widget child;

  @override
  State<PageGlide> createState() => _PageGlideState();
}

class _PageGlideState extends State<PageGlide> {
  double _from = 1;

  @override
  void didUpdateWidget(PageGlide old) {
    super.didUpdateWidget(old);
    if (old.page != widget.page) _from = widget.page > old.page ? 1 : -1;
  }

  @override
  Widget build(BuildContext context) => AnimatedSwitcher(
    duration: _time(context, 300),
    reverseDuration: _time(context, 130),
    switchInCurve: Curves.easeOutCubic,
    switchOutCurve: Curves.easeIn,
    transitionBuilder: (child, t) => FadeTransition(
      opacity: t,
      child: AnimatedBuilder(
        animation: t,
        builder: (_, inner) => Transform.translate(
          offset: Offset(
            child.key == ValueKey(widget.page) ? 36 * _from * (1 - t.value) : 0,
            0,
          ),
          child: inner,
        ),
        child: child,
      ),
    ),
    child: KeyedSubtree(key: ValueKey(widget.page), child: widget.child),
  );
}

/// The pink pill behind the chosen item. It stretches towards the new place
/// and then pulls itself together, like a drop.
class SlidingPill extends StatefulWidget {
  const SlidingPill({
    super.key,
    required this.index,
    required this.count,
    required this.size,
    required this.top,
  });
  final int index, count;
  final Size size;
  final double top;

  @override
  State<SlidingPill> createState() => _SlidingPillState();
}

class _SlidingPillState extends State<SlidingPill>
    with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this, value: 1);
  late int _from = widget.index;

  @override
  void didUpdateWidget(SlidingPill old) {
    super.didUpdateWidget(old);
    if (old.index == widget.index) return;
    _from = old.index;
    _c
      ..duration = _time(context, 460)
      ..forward(from: 0);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, box) => AnimatedBuilder(
      animation: _c,
      builder: (context, _) {
        final slot = box.maxWidth / widget.count;
        double left(int i) => slot * (i + .5) - widget.size.width / 2;
        final a = left(_from), b = left(widget.index);
        // The front edge runs ahead, the back edge follows.
        final front = Curves.easeOutCubic.transform(_c.value);
        final back = Curves.easeInOutCubicEmphasized.transform(_c.value);
        final right = b >= a;
        final l = a + (b - a) * (right ? back : front);
        final r = a + (b - a) * (right ? front : back) + widget.size.width;
        // Long means thin, so it looks like one piece of rubber.
        final thin = ((r - l) / widget.size.width - 1).clamp(0, 2) * 3.5;
        return Stack(
          children: [
            Positioned(
              left: l,
              width: r - l,
              top: widget.top + thin,
              height: widget.size.height - 2 * thin,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: context.c.pink,
                  borderRadius: BorderRadius.circular(widget.size.height / 2),
                ),
              ),
            ),
          ],
        );
      },
    ),
  );
}

/// Beats three times when [beat] changes: new numbers have arrived.
class Heartbeat extends StatefulWidget {
  const Heartbeat({super.key, required this.beat, required this.color});
  final Object? beat;
  final Color color;

  @override
  State<Heartbeat> createState() => _HeartbeatState();
}

class _HeartbeatState extends State<Heartbeat>
    with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _c.duration = _time(context, 2700);
    if (_c.value == 0) _c.forward();
  }

  @override
  void didUpdateWidget(Heartbeat old) {
    super.didUpdateWidget(old);
    if (old.beat != widget.beat) _c.forward(from: 0);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SizedBox(
    width: 20,
    height: 20,
    child: AnimatedBuilder(
      animation: _c,
      builder: (_, _) {
        final t = _c.isCompleted ? 0.0 : (_c.value * 3) % 1;
        return Stack(
          alignment: Alignment.center,
          children: [
            Container(
              width: 8 + 12 * t,
              height: 8 + 12 * t,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: widget.color.withValues(alpha: .45 * (1 - t)),
              ),
            ),
            Container(
              width: 8,
              height: 8,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: widget.color,
              ),
            ),
          ],
        );
      },
    ),
  );
}
