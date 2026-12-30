import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart' show PlatformException;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Where the key lives: Android Keystore or the secure storage of Windows.
abstract class KeyVault {
  Future<String?> read();
  Future<void> write(String key);
  Future<void> delete();
}

class SecureVault implements KeyVault {
  const SecureVault();
  static const _name = 'roblox_key';
  static const _box = FlutterSecureStorage();

  @override
  Future<String?> read() async {
    try {
      return await _box.read(key: _name);
    } on PlatformException {
      return null; // The storage was damaged: the key must be typed again.
    }
  }

  @override
  Future<void> write(String key) => _box.write(key: _name, value: key);
  @override
  Future<void> delete() => _box.delete(key: _name);
}

/// Saved numbers and settings, one small file on this device.
/// The key is never in here.
class SavedNumbers {
  SavedNumbers(this._file);
  final File _file;
  Map<String, dynamic> data = {};
  Future<void> _writing = Future.value();

  Future<void> load() async {
    try {
      data = jsonDecode(await _file.readAsString()) as Map<String, dynamic>;
    } on Object {
      data = {}; // First start, or a damaged file: begin fresh.
    }
  }

  /// Writes to a second file first, so a crash cannot destroy the old one.
  Future<void> save() => _writing = _writing.then((_) async {
    try {
      final next = File('${_file.path}.new');
      await next.writeAsString(jsonEncode(data), flush: true);
      await next.rename(_file.path);
    } on IOException {
      // Disk full or similar: the app still works, it only forgets.
    }
  });

  Map<String, dynamic> part(String name) =>
      data.putIfAbsent(name, () => <String, dynamic>{}) as Map<String, dynamic>;
}
