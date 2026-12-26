import 'package:material_ui/material_ui.dart';

import '../../config.dart';
import '../../data/sample.dart';
import '../../state.dart';
import '../text.dart';
import '../theme.dart';
import '../widgets.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) => PageBody(
    title: tr('Settings'),
    children: const [
      CardGrid([
        Cell.half(_KeyCard()),
        Cell.half(_LookCard()),
        Cell.half(_AlertsCard()),
        Cell.half(_SampleCard()),
      ]),
    ],
  );
}

class _Titled extends StatelessWidget {
  const _Titled(this.title, this.children);
  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Panel(
    padding: 20,
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: fredoka(19, context.c.headline)),
        const SizedBox(height: 12),
        ...children,
      ],
    ),
  );
}

class _KeyCard extends StatelessWidget {
  const _KeyCard();

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    Widget permission(String name) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        children: [
          Icon(Icons.radio_button_unchecked_rounded, size: 19, color: c.soft),
          const SizedBox(width: 10),
          Expanded(child: Text(name, style: nunito(14, c.text))),
          Text(tr('not tested'), style: nunito(13, c.soft)),
        ],
      ),
    );
    return _Titled(tr('Roblox key'), [
      Text(
        tr(
          'Stays only on this device, in its secure storage. The app can only read, never change your game.',
        ),
        style: nunito(14, c.soft),
      ),
      const SizedBox(height: 14),
      // Locked on purpose: this version has no secure storage yet, so it must
      // not be possible to type a real key.
      Container(
        width: double.infinity,
        padding: const EdgeInsets.all(15),
        decoration: BoxDecoration(
          color: c.raised,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Row(
          children: [
            Icon(Icons.lock_rounded, size: 18, color: c.soft),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                tr('Locked in the sample version'),
                style: nunito(15, c.soft),
              ),
            ),
          ],
        ),
      ),
      const SizedBox(height: 12),
      permission(tr('Your game counters')),
      permission(tr('Live servers')),
      permission(tr('Roblox numbers')),
      const SizedBox(height: 12),
      Wrap(
        spacing: 10,
        runSpacing: 10,
        children: [
          BigButton(
            tr('Create key'),
            icon: Icons.open_in_new_rounded,
            onTap: () => _createKey(context),
          ),
          BigButton(tr('Test key'), onTap: null),
          BigButton(tr('Delete key'), onTap: null),
        ],
      ),
    ]);
  }

  void _createKey(BuildContext context) {
    final steps = [
      tr(
        'Roblox opens in your browser with three read permissions already chosen.',
      ),
      tr('Check that only your game and only "read" are selected.'),
      tr('Give the key a name and press "Save & Generate key".'),
      tr('Copy the key and paste it here in the app. Show it to nobody.'),
    ];
    showSheet(
      context,
      title: tr('Create key'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (final (i, s) in steps.indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Text('${i + 1}. $s', style: nunito(15, context.c.text)),
            ),
          const SizedBox(height: 6),
          Tag(tr('The browser opens here once the real data is connected')),
          const SizedBox(height: 12),
          SelectableText(
            '${createKeyLink()}',
            style: nunito(11, context.c.soft),
          ),
        ],
      ),
    );
  }
}

class _LookCard extends StatelessWidget {
  const _LookCard();

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final state = AppScope.of(context);
    return _Titled(tr('Look and language'), [
      Text(tr('Look'), style: nunito(14, c.soft)),
      const SizedBox(height: 7),
      Choice(
        options: {
          ThemeMode.dark: tr('Black'),
          ThemeMode.light: tr('Cream'),
          ThemeMode.system: tr('Like my device'),
        },
        selected: state.themeMode,
        onChanged: state.setTheme,
      ),
      const SizedBox(height: 18),
      Text(tr('Language'), style: nunito(14, c.soft)),
      const SizedBox(height: 7),
      Choice(
        options: const {'en': 'English'},
        selected: 'en',
        onChanged: (_) {},
      ),
      const SizedBox(height: 8),
      Text(tr('German comes in a later step.'), style: nunito(13, c.soft)),
    ]);
  }
}

class _AlertsCard extends StatelessWidget {
  const _AlertsCard();

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final state = AppScope.of(context);
    return _Titled(tr('Alerts'), [
      Text(
        tr(
          'With the app closed, Android checks about every 15 minutes, sometimes later.',
        ),
        style: nunito(14, c.soft),
      ),
      const SizedBox(height: 6),
      for (final a in Alert.values)
        MergeSemantics(
          child: InkWell(
            borderRadius: BorderRadius.circular(12),
            onTap: () => state.toggleAlert(a),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 7),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          tr(a.title),
                          style: nunito(15, c.text, weight: FontWeight.w700),
                        ),
                        Text(tr(a.text), style: nunito(13, c.soft)),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Switch(
                    value: state.alertsOn.contains(a),
                    onChanged: (_) => state.toggleAlert(a),
                    activeThumbColor: c.onAccent,
                    activeTrackColor: c.pink,
                  ),
                ],
              ),
            ),
          ),
        ),
      const SizedBox(height: 8),
      BigButton(
        tr('Show a sample sale'),
        icon: Icons.sell_rounded,
        quiet: true,
        onTap: () => showSaleBanner(
          context,
          tr('Cha-ching! 2 new sales'),
          tr('1 × +2 minutes, 1 × Game pass'),
        ),
      ),
    ]);
  }
}

class _SampleCard extends StatelessWidget {
  const _SampleCard();

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    return _Titled(tr('Try the sample version'), [
      Text(
        tr(
          'See how the app looks in special situations. This card is only in the sample version.',
        ),
        style: nunito(14, context.c.soft),
      ),
      const SizedBox(height: 12),
      Choice(
        options: {
          Scenario.normal: tr('Normal'),
          Scenario.testDone: tr('Test finished'),
          Scenario.brokenSource: tr('Something broken'),
          Scenario.offline: tr('No internet'),
          Scenario.empty: tr('No data'),
        },
        selected: state.scenario,
        onChanged: state.setScenario,
      ),
    ]);
  }
}
