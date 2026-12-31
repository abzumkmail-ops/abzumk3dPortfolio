import 'dart:io';

import 'package:dti_stats/data/alerts.dart';
import 'package:dti_stats/data/catalog.dart';
import 'package:dti_stats/data/logic.dart';
import 'package:dti_stats/data/roblox_api.dart';
import 'package:dti_stats/notify.dart';
import 'package:dti_stats/ui/german.dart';
import 'package:dti_stats/ui/text.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  tearDown(() => language = 'en');

  test('every text has a German version', () {
    final needed = {
      for (final h in help.values) ...[h.title, h.text],
      for (final a in Alert.values) ...[a.title, a.text],
      for (final p in Problem.values) ...[p.text, p.short],
      for (final s in CashSound.values) s.title,
      for (final s in Source.values) s.label,
      for (final s in Section.values) s.title,
      ...firstVisitSteps,
    };
    // Texts written directly in the code: tr('...'), also over two lines.
    final direct = RegExp(r"\btr\(\s*'((?:[^'\\]|\\.)*)'");
    for (final f in Directory('lib').listSync(recursive: true)) {
      if (f is! File || !f.path.endsWith('.dart')) continue;
      for (final m in direct.allMatches(f.readAsStringSync())) {
        needed.add(m[1]!);
      }
    }
    expect(needed.where((t) => !german.containsKey(t)), isEmpty);
    final gap = RegExp(r'\{\w+\}');
    Set<String> gaps(String s) => {for (final m in gap.allMatches(s)) m[0]!};
    for (final e in german.entries) {
      expect(gaps(e.value), gaps(e.key), reason: e.key);
    }
  });

  test('German numbers use the comma', () {
    language = 'de';
    expect(whole(1234567), '1.234.567');
    expect(percent(.123, digits: 1), '12,3%');
    expect(compact(2.5), '2,5');
  });
}
