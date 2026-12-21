#!/bin/bash
# Turn each sub-pack folder (holding only models.js) into a full viewer + exporter: copies the kit and shapes.js in.
# usage: ./setup.sh <kit dir> [pack folder ...]
KIT=$1; shift
cd "$(dirname "$0")"
for P in "${@:-$(ls -d [0-9][0-9]_*)}"; do
  for f in export.js fbx-writer.js fish-build.js golem-build.js icons.js index.html main.js zip.js; do cp "$KIT/$f" "$P/$f"; done
  mkdir -p "$P/textures" && cp "$KIT/textures/block.png" "$P/textures/block.png"
  cp shapes.js "$P/shapes.js"
  # 4-digit ids (0001..1000) and the optional second icon angle
  sed -i "s/padStart(2, '0')/padStart(4, '0')/" "$P/export.js" "$P/main.js"
  sed -i "s|{ yaw: Math.PI / 2, pitch: .04 }\];|{ yaw: Math.PI / 2, pitch: .04, ...(def.view2 \|\| {}) }];|" "$P/icons.js"
done
