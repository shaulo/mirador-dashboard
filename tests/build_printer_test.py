from pathlib import Path
p=Path(__file__).resolve().parent
head='''<!doctype html><meta charset="utf-8"><title>Mirador · vista previa impresora 3D</title><style>body{background:#121c24;color:#e5efee;font:15px system-ui;margin:0;padding:24px;display:grid;grid-template-columns:minmax(0,900px) minmax(230px,1fr);gap:24px;align-items:start}#fixture{--primary-text-color:#e5efee;--ha-card-background:#1d2b35;--secondary-text-color:#9eb5bf;--primary-color:#5cd9bd;min-width:0}h1{font-size:20px}li{margin:8px 0;color:#9be2cd;font-size:13px}@media(max-width:850px){body{grid-template-columns:1fr}}</style><div id="fixture"></div><section><h1>Mirador · Impresora 3D</h1><p id="summary">Ejecutando pruebas…</p><ol id="results"></ol></section><script>window.addEventListener("error",e=>document.querySelector("#summary").textContent="Error: "+e.message);window.addEventListener("unhandledrejection",e=>document.querySelector("#summary").textContent="Error: "+e.reason);</script><script type="module">'''
out=p/'printer-browser.html'
out.write_text(head+(p.parent/'dist/mirador-dashboard.js').read_text()+'\n{\n'+(p/'printer-browser.js').read_text()+'\n}</script>')
print(out)
