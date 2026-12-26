import 'package:dti_stats/data/sample.dart';
import 'package:dti_stats/main.dart';
import 'package:dti_stats/ui/charts.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'helpers.dart';

void main() {
  setUpAll(loadFonts);

  testWidgets('one broken source does not empty the screen', (t) async {
    t.view.devicePixelRatio = 1;
    t.view.physicalSize = const Size(1440, 1400);
    addTearDown(t.view.reset);
    final state = sampleState()..setScenario(Scenario.brokenSource);
    await t.pumpWidget(StatsApp(state: state));
    expect(find.text('Game health could not be loaded'), findsOneWidget);
    expect(find.text('Try again'), findsWidgets);
    expect(find.text('37'), findsOneWidget);
    expect(find.text('Drawings'), findsOneWidget);
  });

  testWidgets('tap a day, see its numbers', (t) async {
    t.view.devicePixelRatio = 1;
    t.view.physicalSize = const Size(412, 915);
    addTearDown(t.view.reset);
    final state = sampleState()..setPage(1);
    await t.pumpWidget(StatsApp(state: state));
    await t.tapAt(
      t.getTopRight(find.byType(TimeChart).first) + const Offset(-12, 80),
    );
    await t.pumpAndSettle();
    expect(find.text('Sat, 26 Dec'), findsOneWidget);
    expect(find.text('This day is not over yet'), findsOneWidget);
  });

  testWidgets('sale message drops in and goes away', (t) async {
    t.view.devicePixelRatio = 1;
    t.view.physicalSize = const Size(1440, 1400);
    addTearDown(t.view.reset);
    final state = sampleState()..setPage(6);
    await t.pumpWidget(StatsApp(state: state));
    await t.tap(find.text('Show a sample sale'));
    await t.pump();
    await t.pump(const Duration(seconds: 1));
    expect(find.text('Cha-ching! 2 new sales'), findsOneWidget);
    await t.pumpAndSettle();
    expect(find.text('Cha-ching! 2 new sales'), findsNothing);
  });

  testWidgets('"?" explains a number and names the source', (t) async {
    final state = sampleState();
    await t.pumpWidget(StatsApp(state: state));
    await t.tap(find.bySemanticsLabel('What is Players now?').first);
    await t.pumpAndSettle();
    expect(find.text('From: The public Roblox page'), findsOneWidget);
  });
}
