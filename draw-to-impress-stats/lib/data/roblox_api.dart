/// Talks to Roblox. Read only: there is no code here that could change the game.
library;

import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:http/http.dart' as http;

import '../config.dart';
import 'models.dart';

enum Problem {
  noKey('Add your Roblox key in Settings first.', 'no key'),
  offline('No internet.', 'no internet'),
  badKey(
    'Your key does not work. Roblox also switches keys off after 60 days '
        'without use. Create a new key in Settings.',
    'wrong key',
  ),
  noPermission(
    'Your key may not read this. Create a new key in Settings.',
    'not allowed',
  ),
  notFound('Roblox could not find these numbers.', 'not found'),
  tooMany('Too many requests. The app waits a little.', 'try again later'),
  robloxDown('Roblox has a problem right now.', 'Roblox has a problem'),
  strange(
    'Roblox sent an answer the app does not understand.',
    'unknown problem',
  );

  const Problem(this.text, this.short);
  final String text, short;
}

class ApiException implements Exception {
  const ApiException(this.problem);
  final Problem problem;

  /// Never contains the key, an address or an answer.
  @override
  String toString() => 'ApiException(${problem.name})';
}

typedef Json = Map<String, dynamic>;
typedef Wait = Future<void> Function(Duration);

/// Sends requests, waits and tries again when that makes sense.
abstract class _Sender {
  _Sender(this._client, this._wait, this._now);
  final http.Client _client;
  final Wait _wait;
  final DateTime Function() _now;

  /// Pauses after "too many requests", one for each Roblox service.
  final Map<String, DateTime> _pauseUntil = {};
  final Map<String, int> _pauses = {};

  void clearPause() => _pauseUntil.clear();

  Future<Map<String, String>> headers();

  Future<Json> send(String method, Uri url, [Json? body]) async {
    final head = await headers();
    final service = '${url.host}/${url.pathSegments.first}';
    for (var attempt = 1; ; attempt++) {
      if (_pauseUntil[service] case final until? when _now().isBefore(until)) {
        throw const ApiException(Problem.tooMany);
      }
      final http.Response r;
      try {
        final request = http.Request(method, url)
          // The key must never travel on to another address.
          ..followRedirects = false
          ..headers.addAll(head);
        if (body != null) {
          request.headers['content-type'] = 'application/json';
          request.body = jsonEncode(body);
        }
        r = await http.Response.fromStream(
          await _client.send(request).timeout(const Duration(seconds: 20)),
        ).timeout(const Duration(seconds: 20));
      } on TimeoutException {
        throw const ApiException(Problem.offline);
      } on IOException {
        throw const ApiException(Problem.offline);
      } on http.ClientException {
        throw const ApiException(Problem.offline);
      }

      switch (r.statusCode) {
        case 200 || 202:
          _pauses.remove(service);
          try {
            return jsonDecode(utf8.decode(r.bodyBytes)) as Json;
          } on Object {
            throw const ApiException(Problem.strange);
          }
        case 401:
          throw const ApiException(Problem.badKey);
        case 403:
          throw const ApiException(Problem.noPermission);
        case 404:
          throw const ApiException(Problem.notFound);
        case 429:
          final count = _pauses[service] ?? 0;
          final asked = int.tryParse(r.headers['retry-after'] ?? '');
          final seconds = asked ?? min(300, 4 * pow(2, count).toInt());
          _pauses[service] = min(count + 1, 8);
          _pauseUntil[service] = _now().add(
            Duration(seconds: min(seconds, 900)),
          );
          throw const ApiException(Problem.tooMany);
        case >= 500:
          if (attempt >= 3) throw const ApiException(Problem.robloxDown);
          await _wait(Duration(seconds: 2 * attempt));
        default:
          throw const ApiException(Problem.strange);
      }
    }
  }
}

/// The numbers that need the key. Only ever talks to apis.roblox.com.
class RobloxApi extends _Sender {
  RobloxApi({
    required this.readKey,
    http.Client? client,
    Wait? wait,
    DateTime Function()? now,
  }) : super(
         client ?? http.Client(),
         wait ?? Future<void>.delayed,
         now ?? DateTime.now,
       );

  final Future<String?> Function() readKey;

  static Uri _url(String path, [Map<String, String>? query]) =>
      Uri.https('apis.roblox.com', path, query);

  @override
  Future<Map<String, String>> headers() async {
    final key = await readKey();
    if (key == null || key.isEmpty) throw const ApiException(Problem.noKey);
    return {'x-api-key': key};
  }

  /// One entry of the game's own counters: `total` or `d2026-12-26`.
  Future<({Map<String, num> values, DateTime? savedAt})> entry(
    String id,
  ) async {
    final j = await send(
      'GET',
      _url(
        '/cloud/v2/universes/$universeId/data-stores/$statsStore/entries/$id',
      ),
    );
    final value = j['value'];
    if (value is! Map) throw const ApiException(Problem.strange);
    return (
      values: {
        for (final e in value.entries)
          if (e.value is num) '${e.key}': e.value as num,
      },
      savedAt: DateTime.tryParse('${j['revisionCreateTime']}')?.toUtc(),
    );
  }

  static const _servers =
      '/cloud/v2/universes/$universeId/memory-store/hash-maps/Servers_v1/items';

  Future<List<int>> servers() async {
    final keys = <String>{};
    String? page;
    // A page can be empty and still have a next one. The limit is only there
    // so that a broken answer can never keep the app busy forever.
    for (var i = 0; i < 100; i++) {
      final j = await send(
        'GET',
        _url(_servers, {'maxPageSize': '200', 'pageToken': ?page}),
      );
      for (final item in j['items'] as List? ?? const []) {
        keys.add('${(item as Map)['id']}');
      }
      final next = j['nextPageToken'];
      if (next is! String || next.isEmpty) break;
      page = next;
    }
    final all = keys.toList();
    final players = <int>[];
    for (var i = 0; i < all.length; i += 200) {
      final j = await send('POST', _url('$_servers:batchGet'), {
        'keys': all.sublist(i, min(i + 200, all.length)),
      });
      for (final item in j['items'] as List? ?? const []) {
        final value = (item as Map)['value'];
        if (value is Map && value['n'] is num) {
          players.add((value['n'] as num).toInt());
        }
      }
    }
    return players..sort((a, b) => b.compareTo(a));
  }

  Future<void> firstServerPage() =>
      send('GET', _url(_servers, {'maxPageSize': '1'}));

  /// One official metric. Returns the list `response.values`.
  Future<List<Json>> metric(
    String name, {
    required String granularity,
    required DateTime start,
    required DateTime end,
    String? breakdown,
    (String, String)? filter,
  }) async {
    return _analytics('metrics', {
      'metric': name,
      'granularity': granularity,
      'startTime': _time(start),
      'endTime': _time(end),
      if (breakdown != null) 'breakdown': [breakdown],
      if (filter != null)
        'filter': [
          {
            'dimension': filter.$1,
            'values': [filter.$2],
            'operation': 'In',
          },
        ],
    });
  }

  /// Which values a dimension can have, for example all custom events.
  Future<List<String>> dimensionValues(
    String metric,
    String dimension, {
    required DateTime start,
    required DateTime end,
  }) async {
    final values = await _analytics('dimension-values', {
      'metric': metric,
      'dimensions': [dimension],
      'startTime': _time(start),
      'endTime': _time(end),
    });
    return [
      for (final d in values)
        for (final v in d['values'] as List? ?? const [])
          '${(v as Map)['value']}',
    ];
  }

  Future<List<Json>> _analytics(String what, Json question) async {
    var j = await send(
      'POST',
      _url('/analytics-query-api/v1/universes/$universeId/$what'),
      question,
    );
    for (final seconds in [1, 2, 4, 8, 15, 30]) {
      if (j['done'] != false) break;
      await _wait(Duration(seconds: seconds));
      j = await send('GET', _url('/analytics-query-api/${j['path']}'));
    }
    if (j['done'] == false) throw const ApiException(Problem.robloxDown);
    if (j['error'] != null) throw const ApiException(Problem.strange);
    final values = (j['response'] as Map?)?['values'];
    return [for (final v in values as List? ?? const []) v as Json];
  }

  /// How similar games do, or null if Roblox has nothing to compare.
  Future<Benchmark?> benchmark(
    String name,
    DateTime start,
    DateTime end,
  ) async {
    final j = await send(
      'POST',
      _url('/analytics-benchmark/v1/universes/$universeId/benchmarks'),
      {'metric': name, 'startTime': _time(start), 'endTime': _time(end)},
    );
    double? newest(String percentile) {
      for (final v in (j['result'] as Map?)?['values'] as List? ?? const []) {
        final names = (v as Map)['breakdownValue'] as List? ?? const [];
        final fits = names.any(
          (b) =>
              (b as Map)['dimension'] == 'Percentile' &&
              b['value'] == percentile,
        );
        final points = v['dataPoints'] as List? ?? const [];
        if (fits && points.isNotEmpty) {
          return ((points.last as Map)['value'] as num?)?.toDouble();
        }
      }
      return null;
    }

    final middle = newest('50');
    if (middle == null) return null;
    return Benchmark(middle: middle, top: newest('90') ?? middle);
  }

  static String _time(DateTime t) =>
      '${t.toUtc().toIso8601String().split('.').first}Z';
}

/// The public page of the game. This class does not know the key at all.
class PublicApi extends _Sender {
  PublicApi({http.Client? client, Wait? wait, DateTime Function()? now})
    : super(
        client ?? http.Client(),
        wait ?? Future<void>.delayed,
        now ?? DateTime.now,
      );

  @override
  Future<Map<String, String>> headers() async => const {};

  Future<PublicNumbers> numbers() async {
    const query = {'universeIds': '$universeId'};
    final answers = await Future.wait([
      send('GET', Uri.https('games.roblox.com', '/v1/games', query)),
      send('GET', Uri.https('games.roblox.com', '/v1/games/votes', query)),
    ]);
    try {
      final game = (answers[0]['data'] as List).first as Map;
      final votes = (answers[1]['data'] as List).first as Map;
      return PublicNumbers(
        playing: (game['playing'] as num).toInt(),
        visits: (game['visits'] as num).toInt(),
        favorites: (game['favoritedCount'] as num).toInt(),
        likes: (votes['upVotes'] as num).toInt(),
        dislikes: (votes['downVotes'] as num).toInt(),
      );
    } on Object {
      throw const ApiException(Problem.strange);
    }
  }
}
