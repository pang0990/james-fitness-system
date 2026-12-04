#!/usr/bin/env python3
"""Import the existing JFS visual asset ZIP locally. No network or Git writes."""
import hashlib, json, pathlib, sys, zipfile

FILES = {
    "VIS-003": "VIS-003-strength.webp",
    "VIS-004": "VIS-004-daily-ritual.webp",
    "VIS-005": "VIS-005-environment.webp",
    "VIS-006": "VIS-006-performance.webp",
    "VIS-007": "VIS-007-recovery.webp",
    "VIS-008": "VIS-008-lifestyle.webp",
    "VIS-011": "VIS-011-empty-nutrition.webp",
    "VIS-012": "VIS-012-empty-workout.webp",
    "VIS-013": "VIS-013-empty-search.webp",
    "VIS-014": "VIS-014-empty-onboarding.webp",
    "VIS-015": "VIS-015-empty-calendar.webp",
    "VIS-016": "VIS-016-banner-desktop.webp",
    "VIS-017": "VIS-017-banner-mobile.webp",
}
def main():
    if len(sys.argv) not in (2,3):
        raise SystemExit("Usage: python3 scripts/import-brand-visuals.py <asset.zip> [app-source-root]")
    root=pathlib.Path(sys.argv[2]).resolve() if len(sys.argv)==3 else pathlib.Path(__file__).resolve().parents[1]
    dest=root/"public"/"brand"/"rc03"
    index=root/"src"/"content"/"brand-visuals.json"
    prepared={}
    with zipfile.ZipFile(sys.argv[1]) as z:
        records=json.loads(z.read("manifest.json"))
        by_id={r["id"]:r for r in records}
        if len(records)!=len(FILES) or set(by_id)!=set(FILES):
            raise ValueError("Unexpected asset manifest")
        for key, filename in FILES.items():
            record=by_id[key]
            if record["file"]!=filename: raise ValueError("Filename mismatch: "+key)
            info=z.getinfo(filename)
            if info.file_size>300000: raise ValueError("Oversized asset: "+key)
            data=z.read(filename)
            if data[:4]!=b"RIFF" or data[8:12]!=b"WEBP": raise ValueError("Not WebP: "+key)
            if len(data)!=record["web_bytes"] or hashlib.sha256(data).hexdigest()!=record["sha256"]:
                raise ValueError("Integrity check failed: "+key)
            output=dest/filename
            if output.exists() and output.read_bytes()!=data:
                raise ValueError("Refusing to overwrite different existing file: "+filename)
            prepared[key]=(filename,data)
    mapping={key:"/brand/rc03/"+name for key,(name,_) in prepared.items()}
    dest.mkdir(parents=True,exist_ok=True)
    index.parent.mkdir(parents=True,exist_ok=True)
    if index.exists() and json.loads(index.read_text()) not in ({},mapping):
        raise ValueError("Refusing to overwrite another visual index")
    for filename,data in prepared.values():
        (dest/filename).write_bytes(data)
    index.write_text(json.dumps(mapping,indent=2)+"\n")
    print("Verified and imported",len(mapping),"brand assets; no Git push or deployment.")
if __name__=="__main__":
    main()
