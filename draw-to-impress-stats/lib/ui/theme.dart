import 'package:material_ui/material_ui.dart';

/// Colors of the app. "Black" is made for phones with OLED screens,
/// "Cream" is the cozy look of the game.
class Palette extends ThemeExtension<Palette> {
  const Palette({
    required this.bg,
    required this.card,
    required this.raised,
    required this.line,
    required this.text,
    required this.soft,
    required this.headline,
    required this.pink,
    required this.gold,
    required this.good,
    required this.bad,
    required this.warn,
    required this.goodFill,
    required this.onAccent,
  });

  final Color bg, card, raised, line, text, soft, headline;

  /// Chart colors. Pink = players, gold = money or the second group.
  /// This pair is checked for color blindness on both backgrounds; pink next
  /// to green is not safe, so green only ever means "good", with an icon.
  final Color pink, gold;
  final Color good, bad, warn, goodFill, onAccent;

  static const black = Palette(
    bg: Color(0xFF000000),
    card: Color(0xFF121013),
    raised: Color(0xFF1E1A20),
    line: Color(0xFF29242C),
    text: Color(0xFFFAF5F8),
    soft: Color(0xFFA99EA8),
    headline: Color(0xFFFFFFFF),
    pink: Color(0xFFF2638B),
    gold: Color(0xFFC79420),
    good: Color(0xFF8FEA8F),
    bad: Color(0xFFFF8A7A),
    warn: Color(0xFFF8D77E),
    goodFill: Color(0xFF8FEA8F),
    onAccent: Color(0xFF1B0A11),
  );

  static const cream = Palette(
    bg: Color(0xFFFFFDF7),
    card: Color(0xFFFFFFFF),
    raised: Color(0xFFF8F1EC),
    line: Color(0xFFEFE5DF),
    text: Color(0xFF3F2C40),
    soft: Color(0xFF7A667B),
    headline: Color(0xFF6F4E71),
    pink: Color(0xFFF2638B),
    gold: Color(0xFFB07E10),
    good: Color(0xFF23793E),
    bad: Color(0xFFBF3B2B),
    warn: Color(0xFF946200),
    goodFill: Color(0xFF8FEA8F),
    onAccent: Color(0xFF1B0A11),
  );

  static const yellow = Color(0xFFF8D77E);

  @override
  Palette copyWith() => this;

  @override
  Palette lerp(Palette? other, double t) =>
      other == null || t < .5 ? this : other;
}

ThemeData buildTheme(Brightness brightness) {
  final dark = brightness == Brightness.dark;
  final p = dark ? Palette.black : Palette.cream;
  final base = ThemeData(
    brightness: brightness,
    fontFamily: 'Nunito',
    scaffoldBackgroundColor: p.bg,
    colorScheme: ColorScheme.fromSeed(
      seedColor: p.pink,
      brightness: brightness,
      primary: p.pink,
      onPrimary: p.onAccent,
      surface: p.card,
      onSurface: p.text,
    ),
    extensions: [p],
  );
  return base.copyWith(
    textTheme: base.textTheme.apply(bodyColor: p.text, displayColor: p.text),
    dividerColor: p.line,
  );
}

extension PaletteOf on BuildContext {
  Palette get c => Theme.of(this).extension<Palette>()!;
}

TextStyle fredoka(
  double size,
  Color color, {
  FontWeight weight = FontWeight.w600,
}) => TextStyle(
  fontFamily: 'Fredoka',
  fontSize: size,
  fontWeight: weight,
  color: color,
  height: 1.1,
);

TextStyle nunito(
  double size,
  Color color, {
  FontWeight weight = FontWeight.w500,
}) => TextStyle(
  fontFamily: 'Nunito',
  fontSize: size,
  fontWeight: weight,
  color: color,
  height: 1.35,
);
