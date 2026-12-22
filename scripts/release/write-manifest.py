"""Write .github/release-manifest.json from committed Git objects.

Hashes the bytes of HEAD, exactly as .github/scripts/verify-source.py reads them, so Windows line endings in
the working tree cannot leak in. Files under .github/ are excluded, which also keeps the manifest from
describing itself. Commit all source first, run this, then commit the manifest on its own.
"""
import hashlib
import json
from pathlib import Path
import subprocess

MANIFEST = Path('.github/release-manifest.json')


def git(*args, **kwargs):
    return subprocess.run(['git', *args], check=True, capture_output=True, **kwargs).stdout


dirty = [line for line in git('status', '--porcelain', '--untracked-files=all').decode().splitlines() if line[3:] != MANIFEST.as_posix()]
if dirty:
    raise SystemExit('Commit or remove these paths first:\n' + '\n'.join(dirty))

paths = sorted(p for p in git('ls-tree', '-r', '-z', '--name-only', 'HEAD').decode().split('\0') if p and not p.startswith('.github/'))
objects = git('cat-file', '--batch', input=''.join(f'HEAD:{p}\n' for p in paths).encode())
manifest, at = {}, 0
for path in paths:
    end = objects.index(b'\n', at)
    _, kind, size = objects[at:end].split()
    assert kind == b'blob', path
    start = end + 1
    manifest[path] = hashlib.sha256(objects[start:start + int(size)]).hexdigest()
    at = start + int(size) + 1
MANIFEST.write_bytes((json.dumps(manifest, indent=2, ensure_ascii=False) + '\n').encode())
print(f'Wrote {len(manifest)} committed source digests')
