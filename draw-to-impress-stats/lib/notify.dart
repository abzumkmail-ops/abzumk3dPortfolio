import 'dart:io';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/services.dart' show PlatformException;
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:material_ui/material_ui.dart' show Color;

import 'config.dart';
import 'data/alerts.dart';
import 'ui/text.dart';

/// All made for this app, see tool/make_sounds.py.
/// One of them is used for every message, never the sound of the phone.
enum CashSound {
  doodle('doodle', 'Doodle, the sound of this app'),
  chaChing('cha_ching', 'Cha-ching'),
  coinDrop('coin_drop', 'Coin drop'),
  coinRain('coin_rain', 'Coin rain'),
  jackpot('jackpot', 'Jackpot'),
  moneyCounter('money_counter', 'Money counter'),
  shopBell('shop_bell', 'Shop bell');

  const CashSound(this.file, this.title);
  final String file, title;
}

/// Title and text of a message.
(String, String) wordsFor(News n) => switch (n.alert) {
  Alert.sales => (
    tr('Cha-ching! {x} sold', {'x': saleName(n.sale!)}),
    [
      if (n.isTest) tr('Only a test, not a real sale.'),
      if (n.number > 0) tr('Sale number {n} today', {'n': n.number}),
      if (n.more > 0) tr('and {n} more sales', {'n': n.more}),
    ].join(', '),
  ),
  Alert.drop => (
    tr('Players drop'),
    tr('Only {n} players are left in the game.', {'n': n.number}),
  ),
  Alert.crashes => (
    tr('More crashes'),
    tr('The crash rate went up to {p}.', {
      'p': percent(n.number / 1000, digits: 1),
    }),
  ),
  Alert.record => (
    tr('New record!'),
    tr('{n} players at the same time.', {'n': n.number}),
  ),
  Alert.testReady => (
    tr('The loading screen test is ready'),
    tr('Both groups have enough visits. Look who wins.'),
  ),
  Alert.likes => (
    tr('{n} likes!', {'n': n.number}),
    tr('You reached your like goal.'),
  ),
};

/// Shows messages. Tests use an own version of this class.
class Notifier {
  final _plugin = FlutterLocalNotificationsPlugin();
  AudioPlayer? _player;
  Future<void>? _ready;

  Future<void> _start() => _ready ??= _plugin.initialize(
    settings: const InitializationSettings(
      android: AndroidInitializationSettings('ic_sale'),
      windows: WindowsInitializationSettings(
        appName: '$gameName Stats',
        appUserModelId: 'DrawToImpress.Stats',
        guid: '5b0d3c8e-6b1f-4a53-9a0e-2f7d1c94e6a1',
      ),
    ),
  );

  /// Asks Android for permission. True if messages are allowed.
  Future<bool> allow() async {
    if (!Platform.isAndroid) return true;
    await _start();
    final android = _plugin
        .resolvePlatformSpecificImplementation<
          AndroidFlutterLocalNotificationsPlugin
        >();
    return await android?.requestNotificationsPermission() ?? false;
  }

  Future<void> show(News n, CashSound sound) async {
    await _start();
    final (title, text) = wordsFor(n);
    final sale = n.alert == Alert.sales;
    try {
      await _plugin.show(
        // A new number each time, so no message replaces another one.
        id: DateTime.now().microsecondsSinceEpoch ~/ 1000 % 0x7fffffff,
        title: title,
        body: text,
        notificationDetails: NotificationDetails(
          // Android ties the sound to the channel: one channel per sound.
          android: AndroidNotificationDetails(
            '${sale ? 'sales' : 'alerts'}_${sound.file}',
            '${tr(sale ? 'Sales' : 'Alerts')}: ${tr(sound.title)}',
            importance: Importance.high,
            priority: Priority.high,
            color: const Color(0xFFF2638B),
            sound: RawResourceAndroidNotificationSound(sound.file),
          ),
          // Windows cannot play own sounds here, so the app plays it.
          windows: WindowsNotificationDetails(
            audio: WindowsNotificationAudio.silent(),
          ),
        ),
      );
      if (Platform.isWindows) await play(sound);
    } on PlatformException {
      // Not allowed or not possible: the app itself must go on.
    }
  }

  Future<void> play(CashSound sound) async {
    final player = _player ??= AudioPlayer();
    await player.stop();
    await player.play(AssetSource('sounds/${sound.file}.wav'));
  }
}
