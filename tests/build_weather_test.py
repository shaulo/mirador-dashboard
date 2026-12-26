"""Generate standalone real-browser weather animation regression (no HA connection)."""
from pathlib import Path
import argparse
p=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--bundle',type=Path,default=p.parent/'dist/mirador-dashboard.js')
parser.add_argument('--output',type=Path,default=p/'weather-browser.html')
args=parser.parse_args()
prefix='''<!doctype html><meta charset="utf-8"><title>Mirador · prueba de climatología</title><style>body{font:16px system-ui;display:grid;grid-template-columns: minmax(320px,470px) 1fr;gap:24px;padding:12px;background:#ededed;color:#243244}#fixture{max-height:85vh;overflow:auto;background:white;padding:12px;--primary-text-color:#243244;--card-background-color:#fff;--secondary-text-color:#526272;--primary-color:#287eab}li{margin:8px 0}</style><div id="fixture" style="position:relative;height:360px;background:linear-gradient(#8da7bc,#ddd1b8)"></div><section><h1>Prueba de climatología</h1><p id="status">Ejecutando…</p><ol id="results"></ol></section><script>window.addEventListener("error",e=>document.querySelector("#status").textContent="Error: "+e.message);window.addEventListener("unhandledrejection",e=>document.querySelector("#status").textContent="Error: "+e.reason);</script><script type="module">'''
args.output.write_text(prefix+args.bundle.read_text()+'\n{\n'+(p/'weather-browser.js').read_text()+'\n}</script>')
print(args.output)
