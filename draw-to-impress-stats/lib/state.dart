import 'dart:async';
import 'dart:io';

import 'package:material_ui/material_ui.dart';
import 'package:path_provider/path_provider.dart';

import 'data/alerts.dart';
import 'data/loader.dart';
import 'data/models.dart';
import 'data/roblox_api.dart';
import 'data/sample.dart';
import 'data/storage.dart';
import 'notify.dart';
import 'ui/text.dart' as text;
import 'watch.dart';

export 'data/alerts.dart' show Alert;
export 'notify.dart' show CashSound;

/// Place of the settings in the list of pages, see ui/shell.dart.
const settingsPage = 9;

/// The state of the whole app.
class AppState extends ChangeNotifier with WidgetsBindingObserver {
  AppState({
    required this.saved,
    required Loader this.loader,
    required this.vault,
    required this.notifier,
    required this.watcher,
    this.service = const WatchService(),
  }) : clock = loader.now {
    data = loader!.build();
    _readSettings();
  }

  /// Made-up numbers, for tests and pictures.
  AppState.sample({
    required this.clock,
    this.themeMode = ThemeMode.dark,
    Scenario scenario = Scenario.normal,
  }) : loader = null,
       saved = null,
       vault = null,
       notifier = null,
       watcher = null,
       service = const WatchService() {
    data = sampleDashboard(now, scenario);
  }

  final SavedNumbers? saved;
  final Loader? loader;
  final KeyVault? vault;
  final Notifier? notifier;

  /// Does the work of the service when the service is not running.
  final Watcher? watcher;
  final WatchService service;
  final DateTime Function() clock;
  DateTime get now => clock().toUtc();
  bool get isSample => loader == null;

  late Dashboard data;
  bool hasKey = false;
  bool loadingMore = false;

  /// The owner wants the service that looks every minute.
  bool watchOn = true;
  bool watching = false;
  bool mayStayAwake = true;
  DateTime? get lastLook =>
      watcher == null ? null : Watcher.lastLook(watcher!.folder);
  ThemeMode themeMode = ThemeMode.dark;
  int page = 0;
  int range = 14;

  /// Weeks and not days on the "Stats" page.
  bool weekly = false;
  final alertsOn = {...Alert.values};
  CashSound sound = CashSound.doodle;

  Timer? _timer;
  Future<void>? _running, _official;
  bool _closed = false;

  // --- Start, sleep and wake up ---------------------------------------------

  Future<void> start() async {
    WidgetsBinding.instance.addObserver(this);
    hasKey = (await vault!.read())?.isNotEmpty ?? false;
    _tick();
    unawaited(refresh());
    if (!hasKey || !watchOn) {
      await _checkService();
    } else {
      await _startWatching();
      if (!mayStayAwake && saved!.part('settings')['askedAwake'] != true) {
        _set('askedAwake', true);
        await service.askToStayAwake();
        await _checkService();
      }
    }
  }

  Future<void> _startWatching() async {
    await notifier!.allow();
    await service.start();
    await _checkService();
  }

  /// Until this is known, the app does not look for sales itself.
  bool _serviceKnown = false;

  Future<void> _checkService() async {
    watching = await service.running;
    mayStayAwake = await service.mayStayAwake;
    _serviceKnown = true;
    notifyListeners();
  }

  Future<void> setWatch(bool on) async {
    watchOn = on;
    _set('watch', on);
    on ? await _startWatching() : await service.stop();
    await _checkService();
  }

  Future<void> letStayAwake() async {
    await service.askToStayAwake();
    await _checkService();
  }

  void _tick() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 60), (_) => refresh());
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // On Windows the app goes on in a minimized window.
    if (!Platform.isAndroid) return;
    if (state == AppLifecycleState.paused) {
      _timer?.cancel();
      _timer = null;
    } else if (state == AppLifecycleState.resumed) {
      // Also after the question about the battery.
      if (hasKey) _checkService();
      if (_timer != null) return;
      _tick();
      refresh();
    }
  }

  @override
  void dispose() {
    _closed = true;
    _timer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  void _show() {
    if (_closed) return;
    data = loader!.build();
    notifyListeners();
  }

  /// Only for tests and pictures.
  void setScenario(Scenario s) {
    data = sampleDashboard(now, s);
    notifyListeners();
  }

  // --- Loading --------------------------------------------------------------

  Future<void> refresh() async {
    if (isSample) return;
    await (_running ??= _refresh().whenComplete(() => _running = null));
  }

  Future<void> _refresh() async {
    final l = loader!;
    await Future.wait([
      l.loadPublic().then((_) => _show()),
      l.loadGame().then((_) => _show()),
      l.loadServers().then((_) => _show()),
    ]);
    if (hasKey && _serviceKnown && !watching) await watcher!.look();
    await l.readWatcher(File('${watcher!.folder.path}/${Watcher.fileName}'));
    _show();
    await saved!.save();
    _official ??= _loadOfficial().whenComplete(() => _official = null);
  }

  Future<void> _loadOfficial() async {
    loadingMore = true;
    await loader!.loadOfficial(onStep: _show);
    loadingMore = false;
    _show();
    await saved!.save();
  }

  // --- The key --------------------------------------------------------------

  Future<void> saveKey(String key) async {
    await vault!.write(key.replaceAll(RegExp(r'\s'), ''));
    hasKey = true;
    loader!.newStart();
    _show();
    if (watchOn) {
      await _startWatching();
      if (!mayStayAwake) await letStayAwake();
    }
    unawaited(refresh());
  }

  Future<void> deleteKey() async {
    await vault!.delete();
    hasKey = false;
    loader!.newStart();
    await service.stop();
    watching = false;
    _show();
    unawaited(refresh());
  }

  Future<List<Problem?>> testKey() => loader!.testKey();

  // --- Settings -------------------------------------------------------------

  void _readSettings() {
    final s = saved!.part('settings');
    themeMode = ThemeMode.values.asNameMap()[s['theme']] ?? ThemeMode.dark;
    text.language = s['language'] as String? ?? text.language;
    watchOn = s['watch'] as bool? ?? true;
    weekly = s['weekly'] as bool? ?? false;
    final (on, chosen) = readAlertSettings(saved!);
    alertsOn
      ..clear()
      ..addAll(on);
    sound = chosen;
  }

  void _set(String name, Object value) {
    saved?.part('settings')[name] = value;
    saved?.save();
    notifyListeners();
  }

  void setTheme(ThemeMode m) {
    themeMode = m;
    _set('theme', m.name);
  }

  void setLanguage(String code) {
    text.language = code;
    _set('language', code);
  }

  void setPage(int p) {
    page = p;
    notifyListeners();
  }

  void openSettings() => setPage(settingsPage);

  void setWeekly(bool on) {
    weekly = on;
    _set('weekly', on);
  }

  void setRange(int days) {
    range = days;
    notifyListeners();
  }

  void toggleAlert(Alert a) {
    if (!alertsOn.remove(a)) {
      alertsOn.add(a);
      notifier?.allow();
    }
    _set('alertsOff', [
      for (final x in Alert.values)
        if (!alertsOn.contains(x)) x.name,
    ]);
  }

  void setSound(CashSound s) {
    sound = s;
    _set('sound', s.name);
  }

  void playSound() => notifier?.play(sound).ignore();

  /// Sends one real message, so the owner can hear it.
  Future<bool> testMessage() async {
    if (!await notifier!.allow()) return false;
    await notifier!.show(const News.test(), sound);
    return true;
  }
}

/// Puts the real app together.
Future<AppState> createApp() async {
  final folder = await getApplicationSupportDirectory();
  final saved = SavedNumbers(File('${folder.path}/numbers.json'));
  await saved.load();
  const vault = SecureVault();
  return AppState(
    saved: saved,
    vault: vault,
    notifier: Notifier(),
    watcher: Watcher.real(folder),
    loader: Loader(
      api: RobloxApi(readKey: vault.read),
      public: PublicApi(),
      saved: saved,
    ),
  );
}
