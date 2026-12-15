"""Create a zip archive of the Agrilink project excluding sensitive/unnecessary files."""
import os
import zipfile
from pathlib import Path

ROOT = Path(r"C:\Users\kiber\Desktop\Agrilink")
OUT = ROOT / "Agrilink-Project-Source.zip"

EXCLUDE_DIRS = {
    ".git",
    ".next",
    "node_modules",
    ".vercel",
    ".supabase",
    ".cache",
    "coverage",
    ".turbo",
    "__pycache__",
    ".idea",
    ".vscode",
    "dist",
    "build",
    ".DS_Store",
}

EXCLUDE_PATH_PARTS = {
    (".codeartsdoer", "temp"),
    (".codeartsdoer", ".codebase"),
    (".codeartsdoer", "mcp"),
    (".codeartsdoer", "rule"),
}

EXCLUDE_FILE_PATTERNS = (
    ".env",
    ".env.local",
    ".env.production",
    ".env.development",
    ".env.staging",
    ".env.test",
    ".env.example",
    ".env.example.local",
    ".env.*.local",
)

EXCLUDE_EXACT_FILES = {
    ".env",
    "Agrilink-Project-Source.zip",
    "Agrilink-Kenya-Documentation.pdf",
    "generate_pdf.py",
    "make_zip.py",
}

def should_exclude_dir(name):
    return name in EXCLUDE_DIRS

def should_exclude_file(name):
    if name in EXCLUDE_EXACT_FILES:
        return True
    for pat in EXCLUDE_FILE_PATTERNS:
        if pat.endswith("*.local"):
            if name.startswith(".env.") and name.endswith(".local"):
                return True
        elif name == pat:
            return True
    return False

count = 0
total_size = 0

with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if not should_exclude_dir(d)]
        for fn in filenames:
            if should_exclude_file(fn):
                continue
            full = Path(dirpath) / fn
            try:
                rel = full.relative_to(ROOT)
            except ValueError:
                continue
            rel_parts = rel.parts
            if any(rel_parts[:len(pat)] == pat for pat in EXCLUDE_PATH_PARTS):
                continue
            zf.write(full, rel.as_posix())
            count += 1
            total_size += full.stat().st_size

print(f"Zipped {count} files ({total_size:,} bytes uncompressed)")
print(f"Archive: {OUT}")
print(f"Archive size: {OUT.stat().st_size:,} bytes")