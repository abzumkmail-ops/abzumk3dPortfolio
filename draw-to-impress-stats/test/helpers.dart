import 'dart:io';

import 'package:dti_stats/state.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

final sampleTime = DateTime.utc(2026, 12, 26, 15, 20);

AppState sampleState({ThemeMode mode = ThemeMode.dark}) =>
    AppState.sample(clock: () => sampleTime, themeMode: mode);

/// Without this, tests draw every letter as a box.
Future<void> loadFonts() async {
  Future<ByteData> file(String path) async =>
      ByteData.sublistView(await File(path).readAsBytes());
  await (FontLoader('Fredoka')
        ..addFont(file('assets/fonts/Fredoka-500.ttf'))
        ..addFont(file('assets/fonts/Fredoka-600.ttf')))
      .load();
  await (FontLoader('Nunito')
        ..addFont(file('assets/fonts/Nunito-500.ttf'))
        ..addFont(file('assets/fonts/Nunito-700.ttf'))
        ..addFont(file('assets/fonts/Nunito-800.ttf')))
      .load();
  final root = Platform.environment['FLUTTER_ROOT']!;
  await (FontLoader('MaterialIcons')..addFont(
        file(
          '$root/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf',
        ),
      ))
      .load();
}
