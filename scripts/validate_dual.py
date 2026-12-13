"""Verify preserved paths, assets, software policy and internal references for either static candidate."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import hashlib
import re
import sys

repo = Path(__file__).resolve().parent.parent
root = Path(sys.argv[1]).resolve()
kind = sys.argv[2]
prefix = sys.argv[3].rstrip("/") if len(sys.argv)>3 else ""
required = ["index","research","software","academic","professional-cv","conferences","cv","stories","projects","contact","bambaganaci","404"]
story_files = sorted((repo/"stories").glob("*.qmd"))
assert len(story_files)==19, "Expected 19 original stories"
required += ["stories/"+p.stem for p in story_files]
errors = []
portrait_name = "silas-bambil-portrait.jpeg"
portrait = repo/"assets"/portrait_name
portrait_bytes = portrait.read_bytes()
for asset in root.rglob("*"):
    if not asset.is_file(): continue
    if asset.name.lower() == portrait_name or (asset.stat().st_size == len(portrait_bytes) and asset.read_bytes() == portrait_bytes):
        errors.append("Excluded personal photograph in "+str(asset.relative_to(root)))
    if asset.suffix.lower() in (".html",".css",".js",".json",".xml",".svg"):
        if portrait_name in asset.read_text(encoding="utf-8",errors="replace").lower():
            errors.append("Excluded personal photograph reference in "+str(asset.relative_to(root)))
for route in required:
    if not (root/(route+".html")).is_file(): errors.append("Missing page: "+route)
for path in ("files/Silas_Bambil_PhD_CV.pdf","files/Silas_Bambil_Professional_CV.pdf"):
    p=root/path
    if not p.is_file() or p.read_bytes()!=(repo/path).read_bytes(): errors.append("CV mismatch: "+path)
for name in ("lmroman-regular-webfont.woff","lmroman-bold-webfont.woff"):
    p=root/"assets/fonts"/name
    if not p.is_file() or p.read_bytes()!=(repo/"assets/fonts"/name).read_bytes(): errors.append("Font mismatch: "+name)
if not (root/"stories.xml").is_file(): errors.append("Missing stories RSS")
class Inspector(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.ids=set(); self.refs=[]; self.h1=0; self.main=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if "id" in a:self.ids.add(a["id"])
        if tag=="h1":self.h1+=1
        if tag=="main":self.main=True
        if tag=="a" and "href" in a:self.refs.append(a["href"])
        if tag in ("img","script","source") and "src" in a:self.refs.append(a["src"])
        if tag=="link" and "href" in a:self.refs.append(a["href"])
        if tag=="img" and "alt" not in a:errors.append("Missing image alt: "+str(a.get("src")))
parsed={}
for p in root.rglob("*.html"):
    data=p.read_text(encoding="utf-8")
    if re.search("shiftadapt",data,re.I):errors.append("Excluded software in "+str(p.relative_to(root)))
    inspect=Inspector();inspect.feed(data);parsed[p.resolve()]=inspect
    if kind=="astro" and (not inspect.main or inspect.h1!=1):errors.append("Expected one h1 and main in "+str(p.relative_to(root)))
for p, inspect in parsed.items():
    for ref in inspect.refs:
        u=urlsplit(ref)
        if u.scheme or u.netloc:continue
        if u.path.startswith("/") and prefix and not u.path.startswith(prefix+"/"):
            errors.append(str(p.relative_to(root))+": link outside preview base "+ref);continue
        path=u.path[len(prefix):] if prefix and u.path.startswith(prefix+"/") else u.path
        target=(root/unquote(path.lstrip("/")) if path.startswith("/") else p.parent/unquote(path)) if path else p
        if target.is_dir():target=target/"index.html"
        target=target.resolve()
        if not target.is_relative_to(root):errors.append("Escaping link: "+ref);continue
        if not target.is_file():errors.append(str(p.relative_to(root))+": missing "+ref);continue
        if kind=="astro" and u.fragment and target in parsed and unquote(u.fragment) not in parsed[target].ids:
            errors.append(str(p.relative_to(root))+": missing anchor "+ref)
software=root/"software.html"
if software.is_file():
    s=software.read_text(encoding="utf-8").lower()
    if "bambaganaci" not in s or "ridgeshift" not in s:errors.append("Software page missing an approved package")
if errors:
    print("\n".join(errors));raise SystemExit(1)
print(f"PASS: {kind} — {len(required)} expected routes, 19 stories, 2 exact CVs, local fonts, RSS, approved software and internal links.")
