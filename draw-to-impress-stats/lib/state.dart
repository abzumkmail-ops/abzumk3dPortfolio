import 'package:material_ui/material_ui.dart';

import 'data/models.dart';
import 'data/sample.dart';

enum Alert {
  sales('New sales', 'Cha-ching! Tells you what was bought.'),
  drop('Players drop', 'Players suddenly fall by more than half.'),
  crashes('More crashes', 'The crash rate goes up a lot.'),
  record('New record', 'More players at once than ever before.'),
  testReady('Test is ready', 'Both loading screen groups have 1,500 visits.'),
  likes('100 likes', 'Your like goal is reached.');

  const Alert(this.title, this.text);
  final String title, text;
}

/// The state of the whole app. In this version it only holds sample data.
class AppState extends ChangeNotifier {
  AppState({DateTime Function()? clock, this.themeMode = ThemeMode.dark})
    : clock = clock ?? DateTime.now {
    data = sampleDashboard(now, scenario);
  }

  final DateTime Function() clock;
  DateTime get now => clock().toUtc();

  late Dashboard data;
  Scenario scenario = Scenario.normal;
  ThemeMode themeMode;
  int page = 0;
  int range = 14;
  final alertsOn = {...Alert.values};

  Future<void> refresh() async {
    data = sampleDashboard(now, scenario);
    notifyListeners();
  }

  void setScenario(Scenario s) {
    scenario = s;
    refresh();
  }

  void setTheme(ThemeMode m) {
    themeMode = m;
    notifyListeners();
  }

  void setPage(int p) {
    page = p;
    notifyListeners();
  }

  void setRange(int days) {
    range = days;
    notifyListeners();
  }

  void toggleAlert(Alert a) {
    if (!alertsOn.remove(a)) alertsOn.add(a);
    notifyListeners();
  }
}

class AppScope extends InheritedNotifier<AppState> {
  const AppScope({super.key, required AppState state, required super.child})
    : super(notifier: state);

  static AppState of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<AppScope>()!.notifier!;
}
