"""Install a verified full browser bundle from a local folder or HTTPS registry."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
from urllib.request import urlopen
import zipfile

parser=argparse.ArgumentParser()
parser.add_argument("source",help="Version directory or HTTPS base URL")
parser.add_argument("sha256",help="Expected SHA-256 of installer.json from a trusted channel")
parser.add_argument("tag")
parser.add_argument("destination",type=Path)
args=parser.parse_args()


def fetch(name,expected):
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]+",name):
        raise ValueError("Invalid registry filename")
    if args.source.startswith("https://"):
        with urlopen(args.source.rstrip("/")+"/"+name,timeout=30) as response:
            if not response.url.startswith("https://"):
                raise ValueError("Insecure redirect")
            data=response.read(16*1024*1024)
    else:
        data=(Path(args.source)/name).read_bytes()
    if hashlib.sha256(data).hexdigest()!=expected:
        raise ValueError("Checksum mismatch for "+name)
    return data


index=json.loads(fetch("installer.json",args.sha256))
route=index["components"][args.tag]
with zipfile.ZipFile(io.BytesIO(fetch(index["archive"],index["sha256"]))) as bundle:
    if sorted(bundle.namelist())!=sorted(index["files"]) or route not in index["files"]:
        raise ValueError("Registry file list mismatch")
    if sum(f.file_size for f in bundle.infolist())>8*1024*1024:
        raise ValueError("Package exceeds budget")
    for name,digest in index["files"].items():
        if not all(re.fullmatch(r"[a-zA-Z0-9_-][\w.-]*",part) for part in name.split("/")):
            raise ValueError("Invalid path "+name)
        if hashlib.sha256(bundle.read(name)).hexdigest()!=digest:
            raise ValueError("Invalid file "+name)
    if json.loads(bundle.read("package.json"))["version"]!=index["version"]:
        raise ValueError("Version mismatch")
    args.destination.mkdir(parents=True,exist_ok=False)
    for name in bundle.namelist():
        path=args.destination/name
        path.parent.mkdir(parents=True,exist_ok=True)
        with path.open("xb") as file:
            file.write(bundle.read(name))
print("Installed",index["version"],"entry",route)
