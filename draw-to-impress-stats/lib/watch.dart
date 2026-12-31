import 'dart:io';
import 'dart:ui' show Color;

import 'package:flutter/services.dart' show MethodChannel;
import 'package:flutter_foreground_task/flutter_foreground_task.dart';
import 'package:path_provider/path_provider.dart';
import 'package:workmanager/workmanager.dart';

import 'data/alerts.dart';
import 'data/loader.dart';
import 'data/logic.dart';
import 'data/roblox_api.dart';
import 'data/storage.dart';
import 'notify.dart';
import 'ui/text.dart' as text;

/// Time between two messages, so that every sound can be heard.
const soundGap = Duration(milliseconds: 1900);

/// Looks for new sales and other news and sends the messages.
///
/// It has its own file, `watch.json`. The app reads that file but only the
/// watcher writes it, so the two can never overwrite each other. It can run in
/// three places, but only in one at a time: in the service that never sleeps,
/// in the open app if the service is off, and every 15 minutes as a safety net.
class Watcher {
  Watcher({
    required this.folder,
    required this.saved,
    required this.loader,
    required this.notifier,
    this.gap = soundGap,
  });

  factory Watcher.real(Directory folder) {
    final saved = SavedNumbers(File('${folder.path}/$fileName'));
    return Watcher(
      folder: folder,
      saved: saved,
      notifier: Notifier(),
      loader: Loader(
        api: RobloxApi(readKey: const SecureVault().read),
        public: PublicApi(),
        saved: saved,
      ),
    );
  }

  static const fileName = 'watch.json';

  final Directory folder;
  final SavedNumbers saved;
  final Loader loader;
  final Notifier notifier;
  final Duration gap;
  bool _busy = false;

  File get _pulse => File('${folder.path}/pulse');

  /// When the watcher looked the last time, or null.
  static DateTime? lastLook(Directory folder) {
    try {
      return File('${folder.path}/pulse').lastModifiedSync().toUtc();
    } on IOException {
      return null;
    }
  }

  Future<void> look() async {
    if (_busy) return;
    _busy = true;
    try {
      // The app may have changed the settings, or another watcher the numbers.
      final app = SavedNumbers(File('${folder.path}/numbers.json'));
      await app.load();
      await saved.load();
      if (saved.data.isEmpty) {
        // First start after the update: go on where the app stopped.
        for (final part in ['alerts', 'sales', 'looks']) {
          if (app.data[part] case final old?) saved.data[part] = old;
        }
      }
      text.language =
          app.part('settings')['language'] as String? ?? text.language;
      final (on, sound) = readAlertSettings(app);

      await _pulse.writeAsString('looked', flush: true);
      await loader.loadGame(history: false);
      if (loader.publicIsOlderThan(const Duration(minutes: 5))) {
        await loader.loadPublic();
      }
      await tellNews(loader, saved, notifier, on, sound, gap: gap);
      await loader.loadOfficial(only: {'ClientCrashRate15m'});
      await saved.save();
    } finally {
      _busy = false;
    }
  }

  /// One line for the silent message that Android shows for the service.
  String get summary {
    final d = loader.build();
    final today = d.game.value?.today;
    return [
      if (d.public.value case final p?)
        text.tr('{n} players', {'n': p.playing}),
      if (today != null) text.tr('{n} sales today', {'n': salesIn(today)}),
      text.tr('checked {t}', {'t': text.clock(DateTime.now())}),
    ].join('  ·  ');
  }
}

(Set<Alert>, CashSound) readAlertSettings(SavedNumbers app) {
  final s = app.part('settings');
  final off = (s['alertsOff'] as List? ?? const []).toSet();
  return (
    {
      for (final a in Alert.values)
        if (!off.contains(a.name)) a,
    },
    CashSound.values.asNameMap()[s['sound']] ?? CashSound.doodle,
  );
}

/// Compares with the last look and shows a message for everything new.
Future<void> tellNews(
  Loader loader,
  SavedNumbers saved,
  Notifier notifier,
  Set<Alert> on,
  CashSound sound, {
  Duration gap = soundGap,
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

// --- The service that never sleeps (Android) --------------------------------

/// Switches the service on and off. Tests use an own version of this class.
class WatchService {
  const WatchService();

  bool get possible => Platform.isAndroid;

  Future<bool> get running async =>
      possible && await FlutterForegroundTask.isRunningService;

  /// False if Android may put the app to sleep.
  Future<bool> get mayStayAwake async =>
      !possible || await FlutterForegroundTask.isIgnoringBatteryOptimizations;

  Future<void> askToStayAwake() async {
    if (possible) {
      await const MethodChannel('dti/battery').invokeMethod<bool>('ask');
    }
  }

  Future<void> start() async {
    if (!possible) return;
    FlutterForegroundTask.init(
      androidNotificationOptions: AndroidNotificationOptions(
        channelId: 'watcher',
        channelName: text.tr('Watcher, always silent'),
        onlyAlertOnce: true,
      ),
      iosNotificationOptions: const IOSNotificationOptions(),
      foregroundTaskOptions: ForegroundTaskOptions(
        eventAction: ForegroundTaskEventAction.repeat(60 * 1000),
        autoRunOnBoot: true,
        autoRunOnMyPackageReplaced: true,
      ),
    );
    if (!await FlutterForegroundTask.isRunningService) {
      await FlutterForegroundTask.startService(
        serviceId: 7001,
        serviceTypes: [ForegroundServiceTypes.specialUse],
        notificationTitle: text.tr('Watching your game'),
        notificationText: text.tr('Looks for new sales every minute'),
        notificationIcon: const NotificationIcon(
          metaDataName: 'dti.watch_icon',
          backgroundColor: Color(0xFFF2638B),
        ),
        callback: watchMain,
      );
    }
    // Safety net if a phone stops the service anyway.
    await Workmanager().initialize(backgroundMain);
    await Workmanager().registerPeriodicTask(
      'check',
      'check',
      frequency: const Duration(minutes: 15),
      constraints: Constraints(networkType: NetworkType.connected),
      existingWorkPolicy: ExistingPeriodicWorkPolicy.update,
    );
  }

  Future<void> stop() async {
    if (!possible) return;
    await FlutterForegroundTask.stopService();
    await Workmanager().cancelAll();
  }
}

@pragma('vm:entry-point')
void watchMain() => FlutterForegroundTask.setTaskHandler(_Handler());

class _Handler extends TaskHandler {
  Watcher? _watcher;

  @override
  Future<void> onStart(DateTime timestamp, TaskStarter starter) async {
    _watcher = Watcher.real(await getApplicationSupportDirectory());
    await _look();
  }

  @override
  void onRepeatEvent(DateTime timestamp) => _look();

  Future<void> _look() async {
    final w = _watcher;
    if (w == null) return;
    try {
      await w.look();
      await FlutterForegroundTask.updateService(
        notificationTitle: text.tr('Watching your game'),
        notificationText: w.summary,
      );
    } on Exception {
      // Whatever went wrong this time, try again in a minute.
    }
  }

  @override
  Future<void> onDestroy(DateTime timestamp, bool isTimeout) async {}
}

/// Runs about every 15 minutes, but only does something if the service died.
@pragma('vm:entry-point')
void backgroundMain() {
  Workmanager().executeTask((_, _) async {
    final folder = await getApplicationSupportDirectory();
    final last = Watcher.lastLook(folder);
    if (last != null &&
        DateTime.now().difference(last) < const Duration(minutes: 3)) {
      return true;
    }
    await Watcher.real(folder).look();
    return true;
  });
}
