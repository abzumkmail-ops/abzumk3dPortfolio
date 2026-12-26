import 'package:material_ui/material_ui.dart';

import 'config.dart';
import 'state.dart';
import 'ui/shell.dart';
import 'ui/theme.dart';

void main() => runApp(StatsApp(state: AppState()));

class StatsApp extends StatelessWidget {
  const StatsApp({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) => AppScope(
    state: state,
    child: ListenableBuilder(
      listenable: state,
      builder: (_, _) => MaterialApp(
        title: '$gameName Stats',
        debugShowCheckedModeBanner: false,
        theme: buildTheme(Brightness.light),
        darkTheme: buildTheme(Brightness.dark),
        themeMode: state.themeMode,
        home: const Shell(),
      ),
    ),
  );
}
