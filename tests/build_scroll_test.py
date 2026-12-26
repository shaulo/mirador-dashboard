"""Generate a standalone browser regression from the current built bundle."""
from pathlib import Path
import argparse
p=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--bundle',type=Path,default=p.parent/'dist/mirador-dashboard.js')
parser.add_argument('--output',type=Path,default=p/'scroll-browser.html')
args=parser.parse_args()
prefix='''<!doctype html><meta charset="utf-8"><title>Mirador · prueba scroll móvil</title><style>body{font:16px system-ui;display:flex;gap:24px;padding:12px;background:#ededed}#phone{width:390px;height:660px;overflow:auto;background:#18202a;color:#fff;--primary-text-color:#eee;--card-background-color:#202833;--secondary-text-color:#a1b0be;--primary-color:#5ba7dd;flex:none}li{margin:8px 0}</style><div id="phone"></div><section><h1>Prueba de scroll móvil</h1><p id="summary">Ejecutando…</p><ol id="results"></ol></section><script>window.addEventListener("error",e=>document.querySelector("#summary").textContent="Error: "+e.message);window.addEventListener("unhandledrejection",e=>document.querySelector("#summary").textContent="Error: "+e.reason);</script><script type="module">'''
test=(p/'scroll-browser.js').read_text()
args.output.write_text(prefix+args.bundle.read_text()+'\n{\n'+test+'\n}</script>')
print(args.output)
