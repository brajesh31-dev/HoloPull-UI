"""Build byte-stable release archives from the package allowlist."""
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import tarfile
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
pkg = json.loads(Path("package.json").read_bytes())
version = pkg["version"]
prefix = "holopull-"+version
output = ROOT/"dist"/version
output.mkdir(parents=True,exist_ok=True)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def archive(files):
    tar, web = io.BytesIO(), io.BytesIO()
    with tarfile.open(fileobj=tar,mode="w",format=tarfile.USTAR_FORMAT) as t, zipfile.ZipFile(web,"w") as z:
        for name, data in sorted(files.items()):
            entry = tarfile.TarInfo("package/"+name)
            entry.size = len(data)
            t.addfile(entry,io.BytesIO(data))
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    packed=io.BytesIO()
    with gzip.GzipFile(fileobj=packed,mode="wb",mtime=0) as f:
        f.write(tar.getvalue())
    return {prefix+".tgz":packed.getvalue(),prefix+".zip":web.getvalue()}


def stage():
    with tempfile.TemporaryDirectory() as folder:
        root=Path(folder)/"site"
        subprocess.run(["node","build.mjs"],check=True,env={**os.environ,"PREVIEW_DIR":str(root)})
        files={}
        for path in root.rglob("*"):
            if not path.is_file() or path.name in (".holopull-stage",".nojekyll","version.json"):
                continue
            key=path.relative_to(root).as_posix()
            assert key=="package.json" or any(key==f or f.endswith("/") and key.startswith(f) for f in pkg["files"]), key
            assert not any(part.startswith(".") or part=="node_modules" for part in path.parts[len(root.parts):])
            data=path.read_bytes()
            if path.suffix not in (".png",".webp",".wav"):
                data=data.replace(b"\r\n",b"\n")
            files[key]=data
        assert sum(map(len,files.values())) < 8*1024*1024
        assert max(map(len,files.values())) < 2*1024*1024
        assert files["LICENSE"] and files["engine/holopull-engine.js"]
        for entry in json.loads(files["registry.json"]).values():
            assert entry["slug"]+"/index.html" in files
        return files


files=stage()
artifacts=archive(files)
assert artifacts==archive(stage()), "Non-repeatable build"
with zipfile.ZipFile(io.BytesIO(artifacts[prefix+".zip"])) as zipfile_in:
    assert {key:zipfile_in.read(key) for key in zipfile_in.namelist()}==files
with tarfile.open(fileobj=io.BytesIO(artifacts[prefix+".tgz"])) as tar_in:
    assert {member.name.removeprefix("package/"):tar_in.extractfile(member).read() for member in tar_in}==files
registry={"version":version,"archive":prefix+".zip","sha256":digest(artifacts[prefix+".zip"]),
          "components":{key:value["slug"]+"/index.html" for key,value in json.loads(files["registry.json"]).items()},
          "files":{key:digest(data) for key,data in sorted(files.items())}}
artifacts["installer.json"]=(json.dumps(registry,indent=2)+"\n").encode()
checksums=""
for name,data in artifacts.items():
    (output/name).write_bytes(data)
    checksums+=digest(data)+"  "+name+"\n"
(output/"SHA256SUMS").write_bytes(checksums.encode())
print(len(files),"package files",sum(map(len,files.values())),"bytes")
print(checksums)
