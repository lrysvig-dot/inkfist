#!/usr/bin/env python3
"""Run this before publishing: python3 tools/stamp.py
It gives the game's files a new version tag when any of them changed, so that every browser loads the newest game and never an old saved copy."""
import hashlib, pathlib, re
home = pathlib.Path(__file__).resolve().parent.parent
page = home / 'index.html'
text = re.sub(r'((?:href|src)="(?:js|assets|style)[^"?]*)\?v=\w*"', r'\1"', page.read_text())
bare = re.sub(r"window\.BUILD = '\w*'", "window.BUILD = ''", text)
files = sorted([*home.glob('js/*.js'), *home.glob('assets/*.js'), home / 'style.css'])
tag = hashlib.sha1(bare.encode() + b''.join(f.read_bytes() for f in files)).hexdigest()[:8]
text = re.sub(r'((?:href|src)="(?:js|assets|style)[^"]*)"', rf'\1?v={tag}"', bare).replace("window.BUILD = ''", f"window.BUILD = '{tag}'")
page.write_text(text)
(home / 'version.txt').write_text(tag + '\n')
print(tag)
