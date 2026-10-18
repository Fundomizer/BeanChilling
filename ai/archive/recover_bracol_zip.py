"""The BRACOL zip served by Mendeley has no central directory (confirmed via
raw byte inspection: 1407 local file headers, zero central-directory records,
no EOCD signature -- the archive was truncated server-side after the file
data but before the directory that normal zip tools require).

Local headers here declare real compressed/uncompressed sizes up front
(general-purpose flag bit 3 unset), so the archive can still be walked
sequentially without the central directory. This recovers whatever prefix
of entries is intact and stops cleanly at the truncation point.
"""
import struct
import sys
import zlib
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
ZIP_PATH = HERE / "bracol.zip"
OUT_DIR = HERE / "raw_arabica"

LOCAL_SIG = b"PK\x03\x04"


def main():
    data = ZIP_PATH.read_bytes()
    off = 0
    n_files = 0
    n_dirs = 0
    n_failed = 0
    while off + 4 <= len(data) and data[off:off + 4] == LOCAL_SIG:
        header = data[off:off + 30]
        if len(header) < 30:
            break
        (sig, ver, flag, method, mtime, mdate, crc, csize, usize, nlen, elen) = \
            struct.unpack("<IHHHHHIIIHH", header)
        name_start = off + 30
        name = data[name_start:name_start + nlen].decode("utf-8", "replace")
        data_start = name_start + nlen + elen

        if flag & 0x8:
            # data descriptor present -- sizes weren't known up front.
            # Not expected here (checked bit 3 is 0 for BRACOL), bail if seen.
            print(f"unexpected streaming entry at {off}: {name}", file=sys.stderr)
            break

        data_end = data_start + csize
        if data_end > len(data):
            print(f"truncated at entry {n_files + n_dirs}: {name} "
                  f"(need {data_end}, have {len(data)})")
            break

        dest = OUT_DIR / name
        if name.endswith("/"):
            dest.mkdir(parents=True, exist_ok=True)
            n_dirs += 1
        else:
            dest.parent.mkdir(parents=True, exist_ok=True)
            raw = data[data_start:data_end]
            try:
                if method == 0:
                    content = raw
                elif method == 8:
                    content = zlib.decompress(raw, -15)
                else:
                    raise ValueError(f"unsupported method {method}")
                dest.write_bytes(content)
                n_files += 1
            except Exception as e:
                n_failed += 1
                print(f"failed to extract {name}: {e}", file=sys.stderr)

        off = data_end

    print(f"recovered {n_files} files, {n_dirs} dirs, {n_failed} failed, "
          f"stopped at byte offset {off}/{len(data)}")


if __name__ == "__main__":
    main()
