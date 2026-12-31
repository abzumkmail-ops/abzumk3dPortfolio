import 'package:material_ui/material_ui.dart';

import '../../data/catalog.dart';
import '../../data/models.dart';
import '../detail.dart';
import '../scope.dart';
import '../text.dart';
import '../widgets.dart';

/// Who plays, from where, on what and how long.
class PlayersScreen extends StatelessWidget {
  const PlayersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final data = AppScope.of(context).data;
    return PageBody(
      title: tr('Players'),
      subtitle: tr('Who plays your game'),
      children: [
        SourceView(
          source: data.official,
          name: tr('Roblox numbers'),
          builder: (o) => CardGrid([
            Cell.half(SplitCard(o, 'bycountry')),
            Cell.half(SplitCard(o, 'bysource')),
            Cell(SplitCard(o, 'bydevice')),
            Cell(SplitCard(o, 'byage')),
            Cell(SplitCard(o, 'bygender'), tablet: 4),
            Cell.full(SplitCard(o, 'byfirststay')),
            Cell.half(SplitCard(o, 'bylanguage')),
            Cell.half(SplitCard(o, 'bysystem')),
            Cell.full(SectionCard(o, Section.players, weekly: false)),
          ]),
        ),
        SectionTitle(tr('Since the start')),
        SourceView(
          source: data.game,
          name: tr('Your game counters'),
          builder: (g) => _AllTime(g.total),
        ),
      ],
    );
  }
}

class _AllTime extends StatelessWidget {
  const _AllTime(this.t);
  final Counters t;

  @override
  Widget build(BuildContext context) => CardGrid([
    for (final id in const [
      'visits', 'new', 'seconds', 'peak', 'rounds', 'drawings', //
      'gifts', 'invites', 'feedback', 'group', 'practice', 'moved',
    ])
      Cell.small(
        NumberCard(
          helpId: id,
          value: id == 'seconds' ? duration(t[id]) : whole(t[id]),
        ),
      ),
  ]);
}
