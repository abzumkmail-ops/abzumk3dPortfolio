import 'package:material_ui/material_ui.dart';

import '../config.dart';
import 'motion.dart';
import 'scope.dart';
import 'screens/back.dart';
import 'screens/days.dart';
import 'screens/funnel.dart';
import 'screens/health.dart';
import 'screens/live.dart';
import 'screens/loading_test.dart';
import 'screens/money.dart';
import 'screens/players.dart';
import 'screens/settings.dart';
import 'screens/stats.dart';
import 'text.dart';
import 'theme.dart';
import 'widgets.dart';

class _Page {
  const _Page(this.name, this.icon, this.screen);
  final String name;
  final IconData icon;
  final Widget screen;
}

const _pages = [
  _Page('Live', Icons.sensors_rounded, LiveScreen()),
  _Page('Stats', Icons.insights_rounded, StatsScreen()),
  _Page('Money', Icons.paid_rounded, MoneyScreen()),
  _Page('Days', Icons.bar_chart_rounded, DaysScreen()),
  _Page('Funnel', Icons.filter_alt_rounded, FunnelScreen()),
  _Page('Test', Icons.science_rounded, LoadingTestScreen()),
  _Page('Coming back', Icons.replay_rounded, BackScreen()),
  _Page('Players', Icons.groups_rounded, PlayersScreen()),
  _Page('Stability', Icons.monitor_heart_rounded, HealthScreen()),
  _Page('Settings', Icons.settings_rounded, SettingsScreen()),
];

/// How many pages fit in the phone bar. The rest is behind "More".
const _onPhoneBar = 4;

class Shell extends StatelessWidget {
  const Shell({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final width = MediaQuery.sizeOf(context).width;
    final page = PageGlide(page: state.page, child: _pages[state.page].screen);
    final phone = width < 720;
    return Scaffold(
      body: SafeArea(
        bottom: !phone,
        child: Column(
          children: [
            if (state.isSample) const _SampleStrip(),
            Expanded(
              child: phone
                  ? page
                  : Row(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        _SideBar(narrow: width < 1000),
                        Expanded(child: page),
                      ],
                    ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: phone ? const _PhoneBar() : null,
    );
  }
}

class _SampleStrip extends StatelessWidget {
  const _SampleStrip();

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    color: Palette.yellow,
    padding: const EdgeInsets.symmetric(vertical: 4, horizontal: 12),
    child: Text(
      tr('SAMPLE DATA: these numbers are made up'),
      textAlign: TextAlign.center,
      style: nunito(12, const Color(0xFF2B1D05), weight: FontWeight.w800),
    ),
  );
}

class _PhoneBar extends StatelessWidget {
  const _PhoneBar();
  static const _pill = Size(58, 33);

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final state = AppScope.of(context);
    Widget item(String name, IconData icon, bool on, VoidCallback tap) =>
        Expanded(
          child: Semantics(
            button: true,
            selected: on,
            child: InkResponse(
              onTap: () {
                tick();
                tap();
              },
              radius: 40,
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SizedBox(
                      height: _pill.height,
                      child: AnimatedScale(
                        scale: on ? 1.08 : 1,
                        duration: const Duration(milliseconds: 320),
                        curve: Curves.easeOutBack,
                        child: Icon(
                          icon,
                          size: 23,
                          color: on ? c.onAccent : c.soft,
                        ),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      name,
                      maxLines: 1,
                      style: nunito(
                        12,
                        on ? c.text : c.soft,
                        weight: on ? FontWeight.w800 : FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );

    return DecoratedBox(
      decoration: BoxDecoration(
        color: c.bg,
        border: Border(top: BorderSide(color: c.line)),
      ),
      child: SafeArea(
        top: false,
        child: Stack(
          children: [
            Positioned.fill(
              child: SlidingPill(
                index: state.page.clamp(0, _onPhoneBar),
                count: _onPhoneBar + 1,
                size: _pill,
                top: 8,
              ),
            ),
            Row(
              children: [
                for (var i = 0; i < _onPhoneBar; i++)
                  item(
                    tr(_pages[i].name),
                    _pages[i].icon,
                    state.page == i,
                    () => state.setPage(i),
                  ),
                item(
                  tr('More'),
                  Icons.more_horiz_rounded,
                  state.page >= _onPhoneBar,
                  () => _more(context, state),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  void _more(BuildContext context, AppState state) {
    showSheet(
      context,
      title: tr('More'),
      child: Column(
        children: [
          for (var i = _onPhoneBar; i < _pages.length; i++)
            ListTile(
              contentPadding: const EdgeInsets.symmetric(horizontal: 4),
              leading: Icon(_pages[i].icon, color: context.c.pink),
              title: Text(
                tr(_pages[i].name),
                style: nunito(17, context.c.text, weight: FontWeight.w700),
              ),
              trailing: Icon(
                Icons.chevron_right_rounded,
                color: context.c.soft,
              ),
              onTap: () {
                tick();
                Navigator.pop(context);
                state.setPage(i);
              },
            ),
        ],
      ),
    );
  }
}

class _SideBar extends StatelessWidget {
  const _SideBar({required this.narrow});
  final bool narrow;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final state = AppScope.of(context);
    return Container(
      width: narrow ? 80 : 226,
      decoration: BoxDecoration(
        border: Border(right: BorderSide(color: c.line)),
      ),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(6, 12, 6, 24),
              child: Row(
                mainAxisAlignment: narrow
                    ? MainAxisAlignment.center
                    : MainAxisAlignment.start,
                children: [
                  Icon(Icons.brush_rounded, color: c.pink, size: 27),
                  if (!narrow) ...[
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(gameName, style: fredoka(18, c.headline)),
                    ),
                  ],
                ],
              ),
            ),
            for (final (i, p) in _pages.indexed)
              Padding(
                padding: const EdgeInsets.only(bottom: 4),
                child: Tooltip(
                  message: narrow ? tr(p.name) : '',
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 220),
                    curve: Curves.easeOutCubic,
                    decoration: BoxDecoration(
                      color: c.pink.withValues(alpha: state.page == i ? 1 : 0),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(16),
                      onTap: () => state.setPage(i),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 13,
                          vertical: 12,
                        ),
                        child: Row(
                          children: [
                            Icon(
                              p.icon,
                              size: 22,
                              color: state.page == i ? c.onAccent : c.soft,
                              semanticLabel: tr(p.name),
                            ),
                            if (!narrow) ...[
                              const SizedBox(width: 13),
                              Expanded(
                                child: Text(
                                  tr(p.name),
                                  style: nunito(
                                    15,
                                    state.page == i ? c.onAccent : c.text,
                                    weight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
