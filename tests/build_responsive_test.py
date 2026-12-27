"""Generate offline layout regression pages from the built resource."""
from pathlib import Path
p = Path(__file__).resolve().parent
bundle = (p.parent / 'dist/mirador-dashboard.js').read_text()
for stem in ('responsive-browser', 'lights-responsive-browser'):
    prefix = '<!doctype html><meta charset="utf-8"><title>Mirador · pruebas de anchura</title><style>body{margin:0;font:14px system-ui}#results{white-space:pre-wrap}</style><h1 id="summary">Ejecutando…</h1><p id="failures"></p><pre id="results"></pre><script>window.addEventListener("error",e=>document.getElementById("summary").textContent="ERROR: "+e.message);window.addEventListener("unhandledrejection",e=>document.getElementById("summary").textContent="ERROR: "+e.reason);</script><script type="module">'
    (p / (stem + '.html')).write_text(prefix + bundle + '\n{'+ (p / (stem + '.js')).read_text() + '\n}</script>')
