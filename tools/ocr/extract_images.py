#!/usr/bin/env python3
"""Extract embedded JPEG page images from simple image-only PDFs (DCTDecode)."""
import re
import sys
from pathlib import Path


def extract(pdf_path: Path, out_dir: Path) -> None:
    data = pdf_path.read_bytes()
    out_dir.mkdir(parents=True, exist_ok=True)
    # Find all JPEG image objects: "/Filter /DCTDecode ... stream\r\n<bytes>\r\nendstream"
    count = 0
    for m in re.finditer(rb'/Subtype\s*/Image.*?/Filter\s*/DCTDecode', data, re.S):
        # find the following stream keyword
        stream_m = re.compile(rb'stream\r?\n').search(data, m.end())
        if not stream_m:
            continue
        start = stream_m.end()
        end = data.find(b'endstream', start)
        if end < 0:
            continue
        jpeg = data[start:end].rstrip(b'\r\n')
        if not jpeg.startswith(b'\xff\xd8'):
            # sometimes a stray newline is consumed; trim leading whitespace
            jpeg = jpeg.lstrip(b'\r\n')
        if not jpeg.startswith(b'\xff\xd8'):
            continue
        count += 1
        out = out_dir / f'page-{count:02d}.jpg'
        out.write_bytes(jpeg)
        print(f'{pdf_path.name}: wrote {out.name} ({len(jpeg)} bytes)')
    if count == 0:
        print(f'{pdf_path.name}: NO JPEG images found', file=sys.stderr)


if __name__ == '__main__':
    pdf = Path(sys.argv[1])
    out = Path(sys.argv[2])
    extract(pdf, out)