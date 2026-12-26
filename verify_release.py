"""Verify the contents of an extracted Mirador release, without writing or connecting to HA."""
from pathlib import Path
import hashlib
import json
import sys

root = Path(__file__).resolve().parent
try:
    manifest = json.loads((root / 'release.json').read_text(encoding='utf-8'))
    if manifest.get('format') != 'mirador-release' or manifest.get('schema') != 1:
        raise ValueError('Formato de manifiesto no compatible')
    files = manifest['files']
    if not isinstance(files, dict) or not files or len(files) > 200:
        raise ValueError('Lista de archivos inválida')
    for name, metadata in files.items():
        path = (root / name).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            raise ValueError(f'No encontrado o ruta inválida: {name}')
        data = path.read_bytes()
        if len(data) != metadata['bytes'] or hashlib.sha256(data).hexdigest() != metadata['sha256']:
            raise ValueError(f'Archivo alterado o incompleto: {name}')
    print(f"Mirador {manifest['version']}: {len(files)} archivos verificados; recurso {manifest['resource']}")
except (OSError, ValueError, KeyError, TypeError) as exc:
    print(f'No se pudo verificar: {exc}', file=sys.stderr)
    sys.exit(1)
