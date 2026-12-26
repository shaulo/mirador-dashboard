"""Rebuild standalone frontend resource; no Home Assistant or network access."""
from pathlib import Path
import base64
import json

root = Path(__file__).resolve().parent
s = (root / 'src/mirador-dashboard.js').read_text()
# Stable order used in the original 0.7 build.
names = ['vistazo-consumos-equipos.jpg', 'power-atlas.png', 'printer-3d.jpg', 'vistazo-clima-anime.jpg', 'vistazo-consumos-electrodomesticos.jpg', 'luces-mirador.jpg', 'vistazo-navidad.jpg', 'microinverter.png']
assets = {name: 'data:image/' + ('png' if name.endswith('.png') else 'jpeg')
          + ';base64,' + base64.b64encode((root / 'dist/assets' / name).read_bytes()).decode()
          for name in names}
s = s.replace("const ATLAS = new URL('./assets/power-atlas.png', import.meta.url).href;",
              "const BUNDLED_ASSETS = " + json.dumps(assets, separators=(',', ':'))
              + ";\nconst ATLAS = BUNDLED_ASSETS['power-atlas.png'];")
s = s.replace("new URL('./assets/'+file,import.meta.url).href", "BUNDLED_ASSETS[file]")
s = s.replace("new URL('./assets/printer-3d.jpg',import.meta.url).href", "BUNDLED_ASSETS['printer-3d.jpg']")
s = s.replace("new URL('./assets/microinverter.png', import.meta.url).href", "BUNDLED_ASSETS['microinverter.png']")
assert 'import.meta' not in s
output = root / 'dist' / 'mirador-dashboard.js'
output.parent.mkdir(exist_ok=True)
output.write_text(s)
