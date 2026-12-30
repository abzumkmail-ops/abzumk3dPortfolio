import 'package:material_ui/material_ui.dart';

import 'config.dart';
import 'ui/scope.dart';
import 'ui/shell.dart';
import 'ui/theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final state = await createApp();
  runApp(StatsApp(state: state));
  await state.start();
}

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
