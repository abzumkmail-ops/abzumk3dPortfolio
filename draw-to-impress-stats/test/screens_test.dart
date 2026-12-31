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
    await t.pumpAndSettle();
    expect(find.text('Stability could not be loaded'), findsOneWidget);
    expect(find.text('Try again'), findsWidgets);
    expect(find.text('37'), findsOneWidget);
    expect(find.text('Drawings'), findsOneWidget);
  });

  testWidgets('tap a day, see its numbers', (t) async {
    t.view.devicePixelRatio = 1;
    t.view.physicalSize = const Size(412, 915);
    addTearDown(t.view.reset);
    final state = sampleState()..setPage(3);
    await t.pumpWidget(StatsApp(state: state));
    await t.pumpAndSettle();
    await t.tapAt(
      t.getTopRight(find.byType(TimeChart).first) + const Offset(-12, 80),
    );
    await t.pumpAndSettle();
    expect(find.text('Sat, 26 Dec'), findsOneWidget);
    expect(find.text('This day is not over yet'), findsOneWidget);
  });

  testWidgets('five big numbers, daily and weekly, with details', (t) async {
    t.view.devicePixelRatio = 1;
    t.view.physicalSize = const Size(412, 915);
    addTearDown(t.view.reset);
    final state = sampleState()..setPage(1);
    await t.pumpWidget(StatsApp(state: state));
    await t.pumpAndSettle();
    expect(find.text('Thu, 24 Dec'), findsWidgets);
    await t.tap(find.text('Weekly'));
    await t.pumpAndSettle();
    expect(state.weekly, isTrue);
    expect(find.text('3,820'), findsWidgets);
    await t.tap(find.text('3,820').first);
    await t.pumpAndSettle();
    expect(find.text('Highest'), findsOneWidget);
  });

  testWidgets('a problem is the first thing you see', (t) async {
    final state = sampleState()..setScenario(Scenario.problem);
    await t.pumpWidget(StatsApp(state: state));
    await t.pumpAndSettle();
    expect(find.text('Your game has a problem'), findsOneWidget);
    state.setScenario(Scenario.normal);
    await t.pumpAndSettle();
    expect(find.text('Your game runs well'), findsOneWidget);
  });

  testWidgets('"?" explains a number and names the source', (t) async {
    final state = sampleState();
    await t.pumpWidget(StatsApp(state: state));
    await t.pumpAndSettle();
    await t.tap(find.bySemanticsLabel('What is Players now?').first);
    await t.pumpAndSettle();
    expect(find.text('From: The public Roblox page'), findsOneWidget);
  });
}
