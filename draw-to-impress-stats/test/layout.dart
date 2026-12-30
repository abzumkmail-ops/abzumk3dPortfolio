import 'package:dti_stats/data/sample.dart';
import 'package:dti_stats/main.dart';
import 'package:dti_stats/state.dart';
import 'package:dti_stats/ui/text.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'helpers.dart';

/// Opens every screen in every situation and checks that everything fits.
void checkLayout(Map<String, Size> sizes) {
  setUpAll(loadFonts);
  for (final MapEntry(key: name, value: size) in sizes.entries) {
    for (final big in [1.0, 1.5]) {
      testWidgets('nothing overflows: $name, letters x$big', (t) async {
        t.view.devicePixelRatio = 1;
        t.view.physicalSize = size;
        t.platformDispatcher.textScaleFactorTestValue = big;
        addTearDown(t.view.reset);
        addTearDown(() => language = 'en');
        addTearDown(t.platformDispatcher.clearAllTestValues);
        final state = sampleState();
        await t.pumpWidget(StatsApp(state: state));
        for (final (i, s) in Scenario.values.indexed) {
          // German words are longer.
          state.setLanguage(i.isEven ? 'de' : 'en');
          for (var page = 0; page <= settingsPage; page++) {
            state
              ..setScenario(s)
              ..setPage(page);
            await t.pumpAndSettle();
            // Lists build lazily: scroll so that every card is laid out.
            final list = find.byType(ListView).first;
            for (var i = 0; i < 6; i++) {
              await t.drag(list, const Offset(0, -900));
              await t.pump();
            }
            await t.pumpAndSettle();
            expect(t.takeException(), isNull, reason: '$s, page $page');
          }
        }
      });
    }
  }
}
