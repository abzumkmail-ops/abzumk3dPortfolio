import 'dart:async';
import 'dart:io';

import 'package:material_ui/material_ui.dart';
import 'package:path_provider/path_provider.dart';
import 'package:workmanager/workmanager.dart';

import 'data/alerts.dart';
import 'data/loader.dart';
import 'data/models.dart';
import 'data/roblox_api.dart';
import 'data/sample.dart';
import 'data/storage.dart';
import 'notify.dart';
import 'ui/text.dart' as text;

export 'data/alerts.dart' show Alert;
export 'notify.dart' show CashSound;

/// Place of the settings in the list of pages, see ui/shell.dart.
const settingsPage = 8;

/// Time between two messages, so that every sound can be heard.
const _soundGap = Duration(milliseconds: 1900);

/// The state of the whole app.
class AppState extends ChangeNotifier with WidgetsBindingObserver {
  AppState({
    required this.saved,
    required Loader this.loader,
    required this.vault,
    required this.notifier,
    this.folder,
    this.inBackground = _registerBackground,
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
       folder = null,
       inBackground = null {
    data = sampleDashboard(now, scenario);
  }

  final SavedNumbers? saved;
  final Loader? loader;
  final KeyVault? vault;
  final Notifier? notifier;
  final Directory? folder;

  /// Switches the checks with the app closed on or off.
  final Future<void> Function(bool on)? inBackground;
  final DateTime Function() clock;
  DateTime get now => clock().toUtc();
  bool get isSample => loader == null;

  late Dashboard data;
  bool hasKey = false;
  bool loadingMore = false;
  ThemeMode themeMode = ThemeMode.dark;
  int page = 0;
  int range = 14;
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
    if (hasKey) unawaited(inBackground!(true));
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
      _openMark?.delete().ignore();
    } else if (state == AppLifecycleState.resumed && _timer == null) {
      _tick();
      // The check in the background may have saved newer numbers.
      saved!.load().then((_) => refresh());
    }
  }

  @override
  void dispose() {
    _closed = true;
    _timer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  /// This file is fresh while the app is open. The background check then
  /// does nothing, so no sale is reported twice.
  File? get _openMark => folder == null ? null : File('${folder!.path}/open');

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
    _openMark?.writeAsString('open').ignore();
    await Future.wait([
      l.loadPublic().then((_) => _show()),
      l.loadGame().then((_) => _show()),
      l.loadServers().then((_) => _show()),
    ]);
    await tellNews(l, saved!, notifier!, alertsOn, sound);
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
    await notifier!.allow();
    unawaited(inBackground!(true));
    unawaited(refresh());
  }

  Future<void> deleteKey() async {
    await vault!.delete();
    hasKey = false;
    loader!.newStart();
    await inBackground!(false);
    _show();
    unawaited(refresh());
  }

  Future<List<Problem?>> testKey() => loader!.testKey();

  // --- Settings -------------------------------------------------------------

  void _readSettings() {
    final s = saved!.part('settings');
    themeMode = ThemeMode.values.asNameMap()[s['theme']] ?? ThemeMode.dark;
    text.language = s['language'] as String? ?? text.language;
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

(Set<Alert>, CashSound) readAlertSettings(SavedNumbers saved) {
  final s = saved.part('settings');
  final off = (s['alertsOff'] as List? ?? const []).toSet();
  return (
    {
      for (final a in Alert.values)
        if (!off.contains(a.name)) a,
    },
    CashSound.values.asNameMap()[s['sound']] ?? CashSound.doodle,
  );
}

/// Looks for news and shows it. Used with the app open and closed.
Future<void> tellNews(
  Loader loader,
  SavedNumbers saved,
  Notifier notifier,
  Set<Alert> on,
  CashSound sound, {
  Duration gap = _soundGap,
}) async {
  final found = findNews(saved.part('alerts'), loader.build(), loader.now());
  loader.addSales(found.sales);
  // Save first: if Android stops the app now, nothing is reported twice.
  await saved.save();
  final news = found.news.where((n) => on.contains(n.alert)).toList();
  for (final (i, n) in news.indexed) {
    if (i > 0) await Future<void>.delayed(gap);
    await notifier.show(n, sound);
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
    folder: folder,
    loader: Loader(
      api: RobloxApi(readKey: vault.read),
      public: PublicApi(),
      saved: saved,
    ),
  );
}

const _task = 'check';

Future<void> _registerBackground(bool on) async {
  if (!Platform.isAndroid) return;
  await Workmanager().initialize(backgroundMain);
  if (!on) return Workmanager().cancelAll();
  await Workmanager().registerPeriodicTask(
    _task,
    _task,
    // Android allows nothing shorter.
    frequency: const Duration(minutes: 15),
    constraints: Constraints(networkType: NetworkType.connected),
    existingWorkPolicy: ExistingPeriodicWorkPolicy.keep,
  );
}

/// Runs about every 15 minutes while the app is closed.
@pragma('vm:entry-point')
void backgroundMain() {
  Workmanager().executeTask((_, _) async {
    final folder = await getApplicationSupportDirectory();
    final open = File('${folder.path}/open');
    if (open.existsSync() &&
        DateTime.now().difference(open.lastModifiedSync()) <
            const Duration(minutes: 3)) {
      return true;
    }
    final saved = SavedNumbers(File('${folder.path}/numbers.json'));
    await saved.load();
    text.language =
        saved.part('settings')['language'] as String? ?? text.language;
    final loader = Loader(
      api: RobloxApi(readKey: const SecureVault().read),
      public: PublicApi(),
      saved: saved,
    );
    await Future.wait([loader.loadGame(), loader.loadPublic()]);
    await loader.loadOfficial(only: {'ClientCrashRate15m'});
    final (on, sound) = readAlertSettings(saved);
    await tellNews(loader, saved, Notifier(), on, sound);
    return true;
  });
}
