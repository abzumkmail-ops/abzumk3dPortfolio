import 'package:flutter/services.dart' show Clipboard, ClipboardData;
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../config.dart';
import '../../data/roblox_api.dart' show Problem;
import '../motion.dart';
import '../scope.dart';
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
        Cell.half(_WatchCard()),
        Cell.half(_AlertsCard()),
        Cell.half(_SoundCard()),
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

class _KeyCard extends StatefulWidget {
  const _KeyCard();

  @override
  State<_KeyCard> createState() => _KeyCardState();
}

class _KeyCardState extends State<_KeyCard> {
  final _field = TextEditingController();
  List<Problem?>? _result;
  bool _busy = false;

  @override
  void dispose() {
    _field.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_field.text.trim().isEmpty) return;
    final state = AppScope.of(context);
    final key = _field.text;
    _field.clear();
    await state.saveKey(key);
    // A copied key should not stay in the clipboard.
    await Clipboard.setData(const ClipboardData(text: ''));
    if (mounted) await _test();
  }

  Future<void> _test() async {
    final state = AppScope.of(context);
    setState(() => _busy = true);
    final result = await state.testKey();
    if (!mounted) return;
    setState(() {
      _busy = false;
      _result = result;
    });
  }

  Future<void> _delete() async {
    final state = AppScope.of(context);
    await showSheet(
      context,
      title: tr('Delete the key from this device?'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            tr('To switch it off completely, also delete it at Roblox.'),
            style: nunito(15, context.c.text),
          ),
          const SizedBox(height: 16),
          BigButton(
            tr('Delete key'),
            icon: Icons.delete_rounded,
            onTap: () {
              Navigator.pop(context);
              state.deleteKey();
              setState(() => _result = null);
            },
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final state = AppScope.of(context);
    final result = _result;
    return _Titled(tr('Roblox key'), [
      Text(
        tr(
          'Stays only on this device, in its secure storage. The app can only read, never change your game.',
        ),
        style: nunito(14, c.soft),
      ),
      const SizedBox(height: 14),
      if (state.hasKey)
        Tag(tr('A key is saved'), icon: Icons.check_circle, color: c.good)
      else ...[
        BigButton(
          tr('1. Create key'),
          icon: Icons.open_in_new_rounded,
          onTap: () => _createKey(context),
        ),
        const SizedBox(height: 14),
        TextField(
          controller: _field,
          obscureText: true,
          autocorrect: false,
          enableSuggestions: false,
          style: nunito(15, c.text),
          onSubmitted: (_) => _save(),
          decoration: InputDecoration(
            hintText: tr('2. Paste the key here'),
            hintStyle: nunito(15, c.soft),
            prefixIcon: Icon(Icons.key_rounded, size: 19, color: c.soft),
            filled: true,
            fillColor: c.raised,
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(16),
              borderSide: BorderSide.none,
            ),
          ),
        ),
        const SizedBox(height: 14),
        BigButton(
          tr('3. Save and test'),
          icon: Icons.check_rounded,
          onTap: _save,
        ),
      ],
      const SizedBox(height: 12),
      for (final (i, name) in [
        tr('Your game counters'),
        tr('Live servers'),
        tr('Roblox numbers'),
      ].indexed)
        _Permission(name, tested: result != null, problem: result?[i]),
      if (result != null && result.every((p) => p == Problem.noPermission)) ...[
        const SizedBox(height: 8),
        Text(
          tr(
            'This key was made for something else. Delete it here and make one with "Create key".',
          ),
          style: nunito(14, c.bad, weight: FontWeight.w700),
        ),
      ],
      if (state.hasKey) ...[
        const SizedBox(height: 12),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            BigButton(
              _busy ? tr('Testing') : tr('Test key'),
              onTap: _busy ? null : _test,
            ),
            BigButton(tr('Delete key'), quiet: true, onTap: _delete),
          ],
        ),
      ],
    ]);
  }

  void _createKey(BuildContext context) {
    final steps = [
      tr(
        'Roblox opens in your browser. Sign in with the account that owns the group.',
      ),
      tr(
        'Three permissions are already chosen: data stores, memory stores and analytics. Check that all three say "read" and only your game is selected.',
      ),
      tr('Give the key a name, for example "Stats app".'),
      tr('Press "Save & Generate key" and copy the key.'),
      tr('Come back here and paste it. Show it to nobody, not even in a chat.'),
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
          const SizedBox(height: 4),
          Text(
            tr(
              'Not the group owner? Then your group role needs the rights to see the analytics and the data stores of the group games.',
            ),
            style: nunito(13, context.c.soft),
          ),
          const SizedBox(height: 16),
          BigButton(
            tr('Open Roblox'),
            icon: Icons.open_in_new_rounded,
            onTap: () => launchUrl(
              createKeyLink(),
              mode: LaunchMode.externalApplication,
            ),
          ),
        ],
      ),
    );
  }
}

class _Permission extends StatelessWidget {
  const _Permission(this.name, {required this.tested, this.problem});
  final String name;
  final bool tested;
  final Problem? problem;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final (icon, color, text) = switch ((tested, problem)) {
      (false, _) => (
        Icons.radio_button_unchecked_rounded,
        c.soft,
        tr('not tested'),
      ),
      (_, null) => (Icons.check_circle_rounded, c.good, tr('works')),
      (_, final p?) => (Icons.cancel_rounded, c.bad, tr(p.short)),
    };
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        children: [
          Icon(icon, size: 19, color: color),
          const SizedBox(width: 10),
          Expanded(child: Text(name, style: nunito(14, c.text))),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              text,
              textAlign: TextAlign.right,
              style: nunito(13, color, weight: FontWeight.w700),
            ),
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
        options: const {'en': 'English', 'de': 'Deutsch'},
        selected: language,
        onChanged: state.setLanguage,
      ),
    ]);
  }
}

/// The little helper that looks for sales every minute.
class _WatchCard extends StatelessWidget {
  const _WatchCard();

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final state = AppScope.of(context);
    if (!state.service.possible && !state.isSample) {
      return _Titled(tr('Watcher'), [
        Text(
          tr(
            'On the PC the app looks for sales every minute as long as it is open. A small window is enough.',
          ),
          style: nunito(14, c.soft),
        ),
      ]);
    }
    final last = state.lastLook;
    final works = state.watching && state.mayStayAwake;
    return _Titled(tr('Watcher'), [
      Text(
        tr(
          'Looks for new sales every minute, also when the app is closed. Android shows a small silent message for it.',
        ),
        style: nunito(14, c.soft),
      ),
      MergeSemantics(
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () => state.setWatch(!state.watchOn),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 10),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    tr('Always watch'),
                    style: nunito(15, c.text, weight: FontWeight.w700),
                  ),
                ),
                Switch(
                  value: state.watchOn,
                  onChanged: state.setWatch,
                  activeThumbColor: c.onAccent,
                  activeTrackColor: c.pink,
                ),
              ],
            ),
          ),
        ),
      ),
      if (state.watchOn && state.hasKey) ...[
        Tag(
          !state.watching
              ? tr('The watcher is not running')
              : !state.mayStayAwake
              ? tr('Android may put the watcher to sleep')
              : last == null
              ? tr('The watcher is running')
              : tr('Runs, last look {x}', {'x': ago(last, state.now)}),
          icon: works ? Icons.check_circle : Icons.warning_amber_rounded,
          color: works ? c.good : c.warn,
        ),
        if (!state.mayStayAwake) ...[
          const SizedBox(height: 12),
          BigButton(
            tr('Never put it to sleep'),
            icon: Icons.battery_charging_full_rounded,
            onTap: state.letStayAwake,
          ),
        ],
      ],
      const SizedBox(height: 10),
      Text(
        tr(
          'Still too late? Some phones, for example Samsung and Xiaomi, have an own battery list. Set this app to "Not restricted" there.',
        ),
        style: nunito(13, c.soft),
      ),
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
          'Your game saves its counters about every 2 minutes. So a message comes about 1 to 3 minutes after the sale.',
        ),
        style: nunito(14, c.soft),
      ),
      const SizedBox(height: 6),
      for (final a in Alert.values)
        MergeSemantics(
          child: InkWell(
            borderRadius: BorderRadius.circular(12),
            onTap: () {
              tick();
              state.toggleAlert(a);
            },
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
    ]);
  }
}

class _SoundCard extends StatelessWidget {
  const _SoundCard();

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final state = AppScope.of(context);
    return _Titled(tr('Sound'), [
      Text(
        tr('One sound for every message. Tap one to hear and choose it.'),
        style: nunito(14, c.soft),
      ),
      const SizedBox(height: 8),
      for (final s in CashSound.values)
        Semantics(
          button: true,
          selected: s == state.sound,
          child: InkWell(
            borderRadius: BorderRadius.circular(12),
            onTap: () => state
              ..setSound(s)
              ..playSound(),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 2),
              child: Row(
                children: [
                  Icon(
                    s == state.sound
                        ? Icons.radio_button_checked_rounded
                        : Icons.radio_button_unchecked_rounded,
                    size: 21,
                    color: s == state.sound ? c.pink : c.soft,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      tr(s.title),
                      style: nunito(15, c.text, weight: FontWeight.w700),
                    ),
                  ),
                  Icon(Icons.volume_up_rounded, size: 19, color: c.soft),
                ],
              ),
            ),
          ),
        ),
      const SizedBox(height: 12),
      BigButton(
        tr('Send a test message'),
        icon: Icons.notifications_active_rounded,
        onTap: () async {
          final messenger = ScaffoldMessenger.of(context);
          if (await state.testMessage()) return;
          messenger.showSnackBar(
            SnackBar(
              content: Text(
                tr(
                  'Messages are blocked. Allow them in the settings of your phone: Apps, Draw to Impress Stats, Notifications.',
                ),
              ),
            ),
          );
        },
      ),
    ]);
  }
}
