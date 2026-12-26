import 'package:material_ui/material_ui.dart';

import '../../data/models.dart';
import '../../state.dart';
import '../charts.dart';
import '../text.dart';
import '../theme.dart';
import '../widgets.dart';
import 'days.dart' show lastOf, slotsOf;

class MoneyScreen extends StatelessWidget {
  const MoneyScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final data = AppScope.of(context).data;
    return PageBody(
      title: tr('Money'),
      subtitle: tr('Robux and what players buy'),
      children: [
        SourceView(
          source: data.official,
          name: tr('Roblox numbers'),
          builder: _Robux.new,
        ),
        SectionTitle(
          tr('What was bought'),
          note: tr('today and since the start'),
        ),
        SourceView(
          source: data.game,
          name: tr('Your game counters'),
          builder: (g) => _Bought(g, data.sales),
        ),
      ],
    );
  }
}

class _Robux extends StatelessWidget {
  const _Robux(this.o);
  final Official o;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    final hours = o['ItemMonetizationRevenue'];
    final today = hours.fold(0.0, (a, p) => a + p.value);
    final week = lastOf(
      o['DailyRevenue'].where((p) => !p.unfinished).toList(),
      7,
    );
    final buyers = o.latest('PayingUsers'), cvr = o.latest('PayingUsersCVR');
    return CardGrid([
      Cell.half(
        ChartCard(
          helpId: 'robuxtoday',
          value: hours.isEmpty ? null : 'R\$ ${whole(today)}',
          note: tr('so far, by hour (UTC)'),
          chart: TimeChart(
            color: c.gold,
            format: (v) => 'R\$ ${whole(v)}',
            axisFormat: compact,
            slots: [
              for (final p in hours)
                Slot(
                  '${p.time.hour}h',
                  p.value,
                  title: '${clock(p.time)} UTC',
                  unfinished: p.unfinished,
                ),
            ],
          ),
        ),
      ),
      Cell.half(
        ChartCard(
          helpId: 'revenue',
          value: week.isEmpty
              ? null
              : 'R\$ ${whole(week.fold(0.0, (a, p) => a + p.value))}',
          note: tr('last 7 finished days together'),
          chart: TimeChart(
            color: c.gold,
            format: (v) => 'R\$ ${whole(v)}',
            axisFormat: compact,
            slots: slotsOf(lastOf(o['DailyRevenue'], 14)),
          ),
        ),
      ),
      Cell(
        NumberCard(
          helpId: 'buyers',
          value: buyers == null ? tr('no data') : whole(buyers.value),
          note: buyers == null ? null : dateLong(buyers.time),
          spark: [for (final p in o['PayingUsers']) p.value],
          sparkColor: c.gold,
        ),
        phone: 1,
        desktop: 3,
      ),
      Cell(
        NumberCard(
          helpId: 'cvr',
          value: cvr == null ? tr('no data') : percent(cvr.value, digits: 1),
          note: cvr == null ? null : dateLong(cvr.time),
          spark: [for (final p in o['PayingUsersCVR']) p.value],
          sparkColor: c.gold,
        ),
        phone: 1,
        desktop: 3,
      ),
    ]);
  }
}

class _Bought extends StatelessWidget {
  const _Bought(this.g, this.sales);
  final GameStats g;
  final List<Sale> sales;

  @override
  Widget build(BuildContext context) {
    final c = context.c;
    Cell card(String id, {int wide = 2}) => Cell(
      NumberCard(
        helpId: id,
        value: whole(g.today[id]),
        note: tr('{n} since the start', {'n': whole(g.total[id])}),
        spark: [
          for (final d in g.days)
            if (!d.unfinished) d[id].toDouble(),
        ],
        sparkColor: c.gold,
      ),
      phone: 1,
      tablet: wide - 1,
      desktop: wide,
    );
    return CardGrid([
      card('products'),
      card('moretime'),
      card('passes'),
      card('earned', wide: 3),
      card('spent', wide: 3),
      Cell.full(
        Panel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const CardTitle('sales'),
              if (sales.isEmpty)
                Text(tr('No sales noticed yet.'), style: nunito(14, c.soft)),
              for (final s in sales.take(3)) SaleRow(s),
            ],
          ),
        ),
      ),
    ]);
  }
}
