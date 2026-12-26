// Takes the preview pictures:  flutter test tool/pictures_test.dart
// They are saved in the folder "pictures".
import 'dart:io';
import 'dart:ui' as ui;

import 'package:dti_stats/data/sample.dart';
import 'package:dti_stats/main.dart';
import 'package:dti_stats/state.dart';
import 'package:dti_stats/ui/theme.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import '../test/helpers.dart';

void main() {
  setUpAll(loadFonts);
  const phone = Size(412, 915), pc = Size(1440, 960);

  void picture(
    String name,
    Size size, {
    int page = 0,
    ThemeMode mode = ThemeMode.dark,
    Scenario scenario = Scenario.normal,
    double scroll = 0,
    Future<void> Function(WidgetTester)? act,
    Widget Function(AppState)? show,
  }) {
    testWidgets(name, (t) async {
      debugDisableShadows = false;
      t.view.devicePixelRatio = 2;
      t.view.physicalSize = size * 2;
      if (size == phone) {
        t.view.padding = const FakeViewPadding(top: 68, bottom: 32);
      }
      addTearDown(t.view.reset);
      final state = sampleState(mode: mode)
        ..setPage(page)
        ..setScenario(scenario);
      final key = GlobalKey();
      await t.pumpWidget(
        RepaintBoundary(
          key: key,
          child: show?.call(state) ?? StatsApp(state: state),
        ),
      );
      await t.pumpAndSettle();
      if (scroll > 0) {
        await t.drag(find.byType(ListView).first, Offset(0, -scroll));
        await t.pumpAndSettle();
      }
      await act?.call(t);
      final box =
          key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
      await t.runAsync(() async {
        final image = await box.toImage(pixelRatio: 2);
        final png = await image.toByteData(format: ui.ImageByteFormat.png);
        File('pictures/$name.png')
          ..createSync(recursive: true)
          ..writeAsBytesSync(png!.buffer.asUint8List());
      });
      debugDisableShadows = true;
    });
  }

  picture('phone-1-live', phone);
  picture('phone-2-live-scrolled', phone, scroll: 640);
  picture('phone-3-days', phone, page: 1);
  picture('phone-4-money', phone, page: 2);
  picture('phone-5-funnel', phone, page: 3);
  picture('phone-6-test', phone, page: 4);
  picture('phone-7-coming-back', phone, page: 5);
  picture('phone-8-settings', phone, page: 6, scroll: 620);
  picture('phone-9-live-cream', phone, mode: ThemeMode.light);
  picture(
    'phone-10-sale-in-app',
    phone,
    page: 6,
    scroll: 900,
    act: (t) async {
      await t.tap(find.text('Show a sample sale'));
      await t.pump();
      await t.pump(const Duration(seconds: 1));
    },
  );
  picture('phone-11-sale-lockscreen', phone, show: (_) => const _LockScreen());
  picture('phone-12-problem', phone, scenario: Scenario.brokenSource);

  picture('pc-1-live', pc);
  picture('pc-2-days', pc, page: 1);
  picture('pc-3-money', pc, page: 2);
  picture('pc-4-funnel', pc, page: 3);
  picture('pc-5-test-finished', pc, page: 4, scenario: Scenario.testDone);
  picture('pc-6-coming-back', pc, page: 5);
  picture('pc-7-settings', pc, page: 6);
  picture('pc-8-live-cream', pc, mode: ThemeMode.light);
}

/// A drawing of how the notification will look. Android draws the real one,
/// so it will differ a little from phone to phone.
class _LockScreen extends StatelessWidget {
  const _LockScreen();

  @override
  Widget build(BuildContext context) {
    Widget note(String title, String text, String when, {String? big}) =>
        Container(
          margin: const EdgeInsets.fromLTRB(14, 0, 14, 10),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: const Color(0xFF1E1A20),
            borderRadius: BorderRadius.circular(26),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: Palette.yellow,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: const Icon(
                  Icons.sell_rounded,
                  size: 21,
                  color: Color(0xFF2B1D05),
                ),
              ),
              const SizedBox(width: 13),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Draw to Impress Stats  ·  $when',
                      style: nunito(12, Palette.black.soft),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      title,
                      style: nunito(16, Colors.white, weight: FontWeight.w800),
                    ),
                    Text(text, style: nunito(14, const Color(0xFFDDD3DB))),
                    if (big != null)
                      Text(big, style: nunito(14, Palette.black.soft)),
                  ],
                ),
              ),
            ],
          ),
        );
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: buildTheme(Brightness.dark),
      home: Scaffold(
        body: SafeArea(
          child: Column(
            children: [
              const SizedBox(height: 60),
              Text(
                '15:20',
                style: nunito(84, Colors.white).copyWith(height: 1),
              ),
              const SizedBox(height: 6),
              Text(
                'Saturday, 26 December',
                style: nunito(17, Palette.black.soft),
              ),
              const SizedBox(height: 46),
              note(
                'Cha-ching! 2 new sales',
                '1 × +2 minutes, 1 × Game pass',
                'now',
                big: 'Today so far: 24 sales',
              ),
              note('Cha-ching! 1 new sale', '1 × Small product', '31 min ago'),
              const Spacer(),
              Text(
                'Drawing of the idea, with made-up numbers',
                style: nunito(12, Palette.black.soft),
              ),
              const SizedBox(height: 14),
            ],
          ),
        ),
      ),
    );
  }
}
