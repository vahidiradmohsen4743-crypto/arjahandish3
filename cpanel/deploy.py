#!/usr/bin/env python3
"""Upload the built site (dist/) and the PHP API to the cPanel host over FTP.

Usage:
    npm run build
    python3 cpanel/deploy.py

Reads credentials from .env.local (Username, Password) and uploads to
public_html, public_html/api/index.php and public_html/.htaccess. On the first
run it also creates /home/arjaha/arja-config.php (outside the web root) with
GITHUB_TOKEN from .env.local if it does not exist yet.
"""

from __future__ import annotations

import ftplib
import io
import json
import os
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CPANEL_DIR = pathlib.Path(__file__).resolve().parent
FTP_HOST = os.environ.get("CPANEL_FTP_HOST", "185.49.104.52")
GITHUB_REPO = "vahidiradmohsen4743-crypto/arjahandish3"
STORAGE_BRANCH = "storage-data"


def read_env() -> dict[str, str]:
    env: dict[str, str] = {}
    path = ROOT / ".env.local"
    if not path.is_file():
        return env
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        env[key] = value
    return env


def ensure_dir(ftp: ftplib.FTP, name: str) -> None:
    try:
        ftp.mkd(name)
    except ftplib.error_perm as error:
        if not str(error).startswith("550"):
            raise


def upload_file(ftp: ftplib.FTP, base: pathlib.Path, relative: str, data: bytes | None = None) -> None:
    parts = relative.split("/")
    home = ftp.pwd()
    try:
        for directory in parts[:-1]:
            ensure_dir(ftp, directory)
            ftp.cwd(directory)
        payload = data if data is not None else (base / relative).read_bytes()
        ftp.storbinary("STOR " + parts[-1], io.BytesIO(payload))
    finally:
        ftp.cwd(home)


def main() -> int:
    env = read_env()
    username = os.environ.get("Username") or env.get("Username")
    password = os.environ.get("Password") or env.get("Password")
    if not username or not password:
        print("Username/Password are missing (project secrets or .env.local).", file=sys.stderr)
        return 1

    dist = ROOT / "dist"
    if not (dist / "index.html").is_file():
        print("dist/index.html is missing; run `npm run build` first.", file=sys.stderr)
        return 1

    ftp = ftplib.FTP()
    ftp.connect(FTP_HOST, 21, timeout=30)
    ftp.login(username, password)
    ftp.set_pasv(True)

    # Config for the PHP API lives outside public_html.
    names = ftp.nlst()
    if "arja-config.php" not in names:
        token = env.get("GITHUB_TOKEN", "")
        if token:
            config = (
                "<?php\nreturn [\n"
                "  'GITHUB_TOKEN' => " + json.dumps(token) + ",\n"
                "  'GITHUB_REPO' => '" + GITHUB_REPO + "',\n"
                "  'STORAGE_BRANCH' => '" + STORAGE_BRANCH + "',\n"
                "];\n"
            )
            upload_file(ftp, ROOT, "arja-config.php", config.encode("utf-8"))
            print("created arja-config.php next to public_html")

    ftp.cwd("public_html")
    api_root = CPANEL_DIR / "public_html"

    files = [path.relative_to(dist).as_posix() for path in sorted(dist.rglob("*")) if path.is_file()]
    files += [".htaccess", "api/index.php"]
    for relative in files:
        if relative in (".htaccess", "api/index.php"):
            upload_file(ftp, api_root, relative)
        else:
            upload_file(ftp, dist, relative)
    print(f"uploaded {len(files)} files to public_html")

    ftp.quit()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
