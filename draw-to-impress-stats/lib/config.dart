/// Everything that is fixed about the game. No secrets belong in this file.
library;

const gameName = 'Draw to Impress';
const universeId = 10793929789;
const placeId = 115379227291949;
const seatsPerServer = 8;
const statsStore = 'Stats_v1';
const likeGoal = 100;

/// Both groups of the loading screen test need this many first visits.
const testMinimum = 1500;

/// First day of the game. There are no numbers before it.
final gameStart = DateTime.utc(2026, 12, 24);

/// Set to true if the counter `products` also counts "+2 minutes".
/// Otherwise one sale would be reported twice.
const moreTimeIsInProducts = false;

/// Opens Roblox's "create key" form with our three read permissions filled in.
///
/// Format: https://create.roblox.com/docs/en-us/cloud/auth/api-keys.md
/// ("Build prefill links"). The link never contains a key.
Uri createKeyLink() {
  final scopes = [
    'universe-datastores.objects:$universeId,${Uri.encodeComponent(statsStore)}:read',
    'memory-store.hash-map:$universeId:read',
    'universe.analytics:$universeId:read',
  ];
  final query = [
    'prefill=1',
    for (final s in scopes) 'scope=${Uri.encodeQueryComponent(s)}',
  ].join('&');
  return Uri.parse('https://create.roblox.com/dashboard/credentials?$query');
}
