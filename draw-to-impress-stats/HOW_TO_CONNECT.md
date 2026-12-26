# Draw to Impress Stats: how to connect the real data

This file is for the person (or AI) who finishes the app. It holds everything
needed: what to ask the owner for, every request, the rules, and how to build.
API facts were checked against the live Roblox docs on 26 Dec 2026. If the docs changed,
the docs win. Points marked **CHECK** are not confirmed yet.

## 1. Where the project stands

| Part | State |
|---|---|
| All 7 screens, phone and PC layout, black and cream look | done, with sample data |
| Calculations (funnel, test winner, new sales) with tests | done: `lib/data/logic.dart` |
| "Create key" link | built and tested: `lib/config.dart` |
| Sale sound | made: `assets/sounds/cha_ching.wav`, not wired up |
| Real data, key storage, saved numbers | **to do** (sections 4 to 7) |
| Notifications and background checks | **to do** (section 8) |
| German | **to do**: fill `_german` in `lib/ui/text.dart` |
| `.apk` | builds; the sample version was made on 26 Dec 2026 |
| `.exe` | **to do** (section 9), never built so far |

Get the owner's OK on the look before connecting data.

## 2. What the owner has to provide

1. **OK on the look.**
2. **An answer:** does the counter `products` already include `moretime`
   ("+2 minutes")? If yes, subtract it, or one sale is reported twice.
3. **A Roblox API key, typed by the owner into the finished app.**
   Nobody else needs it. Do not ask for it in a chat, mail or file. If you
   need to test with real data, the owner can run your build, or make a second
   key on a separate account and delete it afterwards.
4. **An account with the right group role** (the game belongs to a group). A
   key can only do what the account that made it can do. The group owner can do
   everything. Any other account needs a role with:
   - *Analytics*: view the analytics of the group's games
   - *Data stores*: view the data stores of the group's games
   - Memory stores: the docs name no role. **CHECK** with "Test key". If only
     this one fails, the role probably needs "edit" rights for the game.

   Roblox recommends a separate account with only these rights.

The key needs exactly these permissions, limited to the game:

| Permission | Operation | Limited to |
|---|---|---|
| `universe-datastores.objects` | read | universe `10793929789`, store `Stats_v1` |
| `memory-store.hash-map` | read | universe `10793929789` |
| `universe.analytics` | read | universe `10793929789` |

## 3. Rules that must not be broken

- **Read only.** The app never writes to the game. The only `POST`s allowed are
  the four queries below (`items:batchGet`, `metrics`, `dimension-values`,
  `benchmarks`). Do not change the game.
- The key goes only to `https://apis.roblox.com`, only in the header
  `x-api-key`. Never to `games.roblox.com`. Turn off automatic redirects for
  these requests, so the key cannot travel to another address.
- The key is never in code, logs, error messages, screenshots, crash reports or
  normal files. Never print request headers.
- No server, no cloud database, no accounts, no tracking.
- Never show a wrong 0. "Not loaded" and "0" are different things.
- One broken source must not empty the screen.

## 4. Where to plug in

Every screen reads one object, `Dashboard` (`lib/data/models.dart`). It has one
`Loaded<T>` per source: `value`, `at` (time of the numbers) and `error`.

- `value` set, `error` null: normal
- `value` set, `error` set: old numbers with a note "Saved numbers from ..."
- `value` null: a card with the reason and "Try again"

So: write one class per source that returns a `Loaded<T>`, and let
`AppState.refresh()` in `lib/state.dart` load all four at the same time instead
of calling `sampleDashboard`. The screens need no change. Afterwards remove
`lib/data/sample.dart` from the app (keep it for tests), the yellow strip in
`shell.dart`, and the "Try the sample version" card in `settings.dart`.

Packages that fit (newest versions on 26 Dec 2026): `http` 1.7.0,
`flutter_secure_storage` 11.2.0, `flutter_local_notifications` 23.2.0,
`workmanager` 0.10.11 (Android only), `url_launcher` 6.3.3,
`path_provider` 2.1.7.

## 5. The requests

`U` = `10793929789`. Header for 5.1 to 5.4: `x-api-key`, and
`Content-Type: application/json` when there is a body.

### 5.1 Game counters -> `GameStats`

```
GET https://apis.roblox.com/cloud/v2/universes/U/data-stores/Stats_v1/entries/total
GET https://apis.roblox.com/cloud/v2/universes/U/data-stores/Stats_v1/entries/d2026-12-26
```

- Counters are in `value`. `revisionCreateTime` says when the game last saved:
  use it for "updated x minutes ago".
- Days are **UTC** dates.
- `404` on a day = that day is all 0. `404` on `total` = a problem, show it.
- A missing field = 0. Field list: `showDay` in `lib/ui/screens/days.dart`.
- First start: load 30 days, a few at a time. Later only `total`, today, and
  yesterday until 10 minutes after midnight UTC. Older days never change: save
  them forever.
- **Same time yesterday:** the game does not save this. Save a copy of today's
  entry at every refresh and background check. Use yesterday's copy closest to
  the time now, at most 20 minutes away. Otherwise pass
  `yesterdaySameTime: null`; the screen then says it is still collecting.

### 5.2 Live servers -> `LiveServers`

```
GET  https://apis.roblox.com/cloud/v2/universes/U/memory-store/hash-maps/Servers_v1/items?maxPageSize=200[&pageToken=...]
POST https://apis.roblox.com/cloud/v2/universes/U/memory-store/hash-maps/Servers_v1/items:batchGet
     {"keys": ["...", "..."]}
```

- Follow `nextPageToken` until there is none. A page can be empty and still have
  a next one. `maxPageSize` is 1 if you leave it out.
- Remove double keys, then ask for at most 200 keys per `batchGet`.
- The number is `items[].value.n`. Expired keys are simply missing.
- These calls share the game's own memory store quota: at most once a minute.

### 5.3 Official numbers -> `Official`

```
POST https://apis.roblox.com/analytics-query-api/v1/universes/U/metrics
{"metric": "DailyRevenue", "granularity": "OneDay",
 "startTime": "2026-11-26T00:00:00Z", "endTime": "2026-12-26T00:00:00Z"}
```

- `endTime` is **not** included.
- `"done": false` (HTTP 202): `GET https://apis.roblox.com/analytics-query-api/{path}`
  with the `path` from the answer, until `done` is true. Wait 1, 2, 4, 8 seconds
  and stop after about a minute.
- Result: `response.values[].dataPoints[]` with `time`, `value`, sometimes
  `status` (`Projected` = not final, `NotStatisticallySignificant`).
- An answer can be `done: true` with an `error` inside. Always check for it.

| Key in `Official.series` | `metric` | Granularity | Extra | History |
|---|---|---|---|---|
| `DailyActiveUsers.new`, `.returning` | `DailyActiveUsers` | OneDay | `breakdown: ["IsNewUser"]` | 4 years |
| `PeakConcurrentPlayers` | same | OneDay | | 28 days |
| `AveragePlayTimeMinutesPerDAU` | same | OneDay | | 4 years |
| `AverageSessionLengthMinutes` | same | OneDay | | 4 years |
| `ForwardD1Retention`, `ForwardD7Retention` | same | OneDay | | 4 years |
| `DailyRevenue`, `PayingUsers`, `PayingUsersCVR` | same | OneDay | | 4 years |
| `ItemMonetizationRevenue` | same | OneHour | today only | 4 years |
| `RFYPlayThroughRate`, `RFYDuration0To60`, `RFYDuration61To180` | same | OneDay | | 4 years |
| `UniqueUsersWithImpressions` | same | OneDay | | 4 years |
| `ClientCrashRate15m`, `ServerCrashCount`, `ClientFpsAvg` | same | OneDay | | 28 days |
| `BroughtBack` | `CustomEventCount` | OneDay | filter below | 4 years |

```
"filter": [{"dimension": "CustomEventName", "values": ["BroughtBack"], "operation": "In"}]
```

**Funnel `RoundFlow`** -> `Official.roundFlow`. Funnel metrics only work with
granularity `None`:

```
{"metric": "FunnelUserTotalCount", "granularity": "None",
 "breakdown": ["FunnelStep"],
 "filter": [{"dimension": "FunnelName", "values": ["RoundFlow"], "operation": "In"}],
 "startTime": "...90 days ago...", "endTime": "...today..."}
```

Take the step names from `breakdowns[].displayValue` (or `value`), sort by the
step number in `value`. Do not type the names in by hand.

- **Unfinished days:** set `unfinished: true` on the current day, on points with
  status `Projected`, on the last day of D1 and the last 7 days of D7 (those
  players had no chance to come back yet), and on the newest day until it stops
  changing between two loads on different days.
- A day that is missing in the answer stays missing. Do not write 0.
- Load these at most once an hour, `ItemMonetizationRevenue` every 15 minutes.
- **CHECK** the raw `IsNewUser` values with
  `POST .../universes/U/dimension-values`
  `{"metric": "DailyActiveUsers", "dimensions": ["IsNewUser"], "startTime": ..., "endTime": ...}`
- **CHECK** the units. The app expects shares as `0.083` for 8.3 %. The docs
  show retention like this, but do not say it for `PayingUsersCVR`, the `RFY...`
  metrics and `ClientCrashRate15m`. Compare each with the Creator Dashboard.
- **CHECK** the rate limits of this API: the guide does not list them.

### 5.4 Similar games -> `Official.benchmarks` (experimental at Roblox)

```
POST https://apis.roblox.com/analytics-benchmark/v1/universes/U/benchmarks
{"metric": "ForwardD1Retention",
 "startTime": "2026-12-01T00:00:00Z", "endTime": "2026-12-24T00:00:00Z"}
```

- Here `endTime` **is** included. Times must be midnight UTC.
- `result.values[]`: find `breakdownValue` with dimension `Percentile`, `50` is
  `middle`, `90` is `top`. Use the newest point.
- No data for a metric: leave it out, the line then disappears. If this API
  fails, never show an error for the whole card.

### 5.5 Public numbers -> `PublicNumbers` (no key!)

```
GET https://games.roblox.com/v1/games?universeIds=U
GET https://games.roblox.com/v1/games/votes?universeIds=U
```

Fields: `data[0].playing`, `.visits`, `.favoritedCount`, and
`data[0].upVotes`, `.downVotes`. Confirmed with real answers on 26 Dec 2026.
Use a separate HTTP client that does not know the key at all.

### 5.6 The game is very new

Roblox says the game was created on **24 Dec 2026** (`created` in 5.5). So:

- Do not show days before that date as 0. Leave them out.
- Day 7 numbers cannot exist before about 1 Jan 2027, and Day 1 and "similar
  games" may be empty for a while. The charts then say "No numbers yet".
- Few players make percent changes jump a lot. That is normal.

## 6. Errors

| Answer | Meaning | What the app says |
|---|---|---|
| no connection, timeout | offline | "No internet", show saved numbers |
| 401 | key wrong, expired or switched off. Analytics also uses it for a missing permission | "Your key does not work any more" |
| 403 | permission missing (Benchmarks also: wrong key) | name the permission |
| 404 | see 5.1 | |
| 429 | too many requests | wait `retry-after` seconds, or 2, 4, 8 ... up to 5 minutes |
| 500, 503, 504 | Roblox has a problem | try 3 times, then saved numbers |

Roblox switches a key off after **60 days without use**. When a key that worked
before gives 401, say: "Roblox switches keys off after 60 days without use. Open
your keys on Roblox, turn 'Enable Key' off and on again, or create a new key."

## 7. The key in the app

- Save it with `flutter_secure_storage`. Put `android:allowBackup="false"` in
  the Android manifest, so it never lands in a cloud backup.
- After saving, never show it again, only "Key saved".
- **Test key** makes three small requests and shows each result alone:
  entry `total` (5.1), first page of `Servers_v1` (5.2), one day of
  `DailyActiveUsers` (5.3).
- **Delete key** removes it from the secure storage and stops background checks.
- **Create key** opens `createKeyLink()` in the browser. **CHECK** once that all
  three permissions arrive in the form.

## 8. Notifications

### New sales, in the style of Shopify

1. Load `total`. Compare `products`, `moretime` and `passes` with the last look
   (`newSales` in `logic.dart` does this, with tests).
2. Save the new counters **before** showing the message, so nothing is reported
   twice, even if the phone stops the app.
3. The very first look only saves. Old sales are no news.
4. One message for everything new:
   title `Cha-ching! 2 new sales`, text `1 × +2 minutes, 1 × Game pass`,
   last line `Today so far: 24 sales`.
5. Own Android channel "New sales" with `cha_ching.wav` (copy it to
   `android/app/src/main/res/raw/`), small icon = price tag, color `#F8D77E`.
6. App open: use `showSaleBanner` from `widgets.dart` and refresh the list.

The counters say **how many** were sold, not who bought or which product. Robux
come only from `ItemMonetizationRevenue`, per hour. Do not invent a Robux amount
for a single sale.

**How fast:** app open = about 1 to 3 minutes (the game saves every 2 minutes).
Phone with the app closed = about 15 minutes, sometimes much later, because
Android decides. PC = only while the app runs. Really instant messages would need
a server or a change in the game, and the owner wants neither.

### Other alerts

| Alert | Rule (suggestion) |
|---|---|
| Players drop | less than half of the look before, and the look before had at least 10 |
| More crashes | newest finished `ClientCrashRate15m` is twice the average of the 7 days before |
| New record | `total.peak` is higher than the saved record |
| Test is ready | both groups reach 1,500, once |
| 100 likes | likes reach 100, once |

Android: `workmanager`, every 15 minutes, only with internet. Android 13 and
newer must ask for `POST_NOTIFICATIONS`; ask when the first alert is switched on.
`flutter_local_notifications` needs "core library desugaring" in Gradle.
Tell the owner to allow background use for the app in the battery settings.

## 9. Run and build

Flutter 3.50.4 was used.

```
flutter pub get
flutter test                          # calculations and all screens
flutter test tool/pictures_test.dart  # new preview pictures in "pictures"
flutter run -d windows                # or a connected phone
flutter build apk --release
flutter build windows --release
```

- The Android release needs `<uses-permission android:name="android.permission.INTERNET"/>`
  in `android/app/src/main/AndroidManifest.xml`. Without it only debug works.
- Make a signing key for Android once and keep it safe. Without the same key,
  updates cannot be installed over the old app. Never commit it. The sample
  `.apk` used a throwaway test key: remove that app before installing yours.
- The `.exe` can only be built on Windows. Give the owner the whole folder
  `build/windows/x64/runner/Release`, not only the `.exe`.
- `flutter_secure_storage` needs the optional "C++ ATL" part of Visual Studio
  Build Tools. On Windows it saves with Credential Manager / DPAPI.
- No Windows PC with Visual Studio? GitHub Actions can build both
  (`windows-latest` and `ubuntu-latest`).

## 10. Before you say "done"

- [ ] `total` and today match `/stats` in the game: visits, new players, rounds,
      drawings, products, passes (both can differ by a few minutes)
- [ ] Wrong key, missing permission, no internet, a day without data
- [ ] Very small and very large window
- [ ] A test sale arrives once, with sound, with the app open and closed
- [ ] The key is nowhere in the project, the logs or the built files
- [ ] Tested on a real phone and a real Windows PC. Say so if not.

## Roblox docs

- Keys: https://create.roblox.com/docs/en-us/cloud/auth/api-keys.md
- Hash maps: https://create.roblox.com/docs/en-us/cloud/guides/memory-stores/hash-map.md
- Analytics: https://create.roblox.com/docs/en-us/cloud/guides/analytics.md
- Metric names: https://create.roblox.com/docs/en-us/cloud/guides/analytics/metrics.md
- Benchmarks: https://create.roblox.com/docs/en-us/cloud/guides/analytics/benchmarks.md
