"""Gộp các tệp en-*.txt (dạng "chỉ số|bản dịch", "=" là giữ nguyên) vào docs/UIUX/strings.json.
Chỉ số tính theo tools/uiux/i18n/keys.txt (mỗi dòng một chuỗi tiếng Việt).
Các tệp en-*.json là bản dịch theo khóa tiếng Việt, dùng cho chuỗi thêm sau."""
import glob, json, os
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.normpath(os.path.join(here, "..", "..", ".."))
keys = open(os.path.join(here, "keys.txt"), encoding="utf-8").read().split("\n")
path = os.path.join(root, "docs", "UIUX", "strings.json")
data = json.load(open(path, encoding="utf-8"))
n = 0
for f in sorted(glob.glob(os.path.join(here, "en-*.txt"))):
    for line in open(f, encoding="utf-8"):
        line = line.rstrip("\n")
        if not line.strip():
            continue
        idx, en = line.split("|", 1)
        k = keys[int(idx)]
        data[k] = k if en == "=" else en
        n += 1
for f in sorted(glob.glob(os.path.join(here, "en-*.json"))):
    data.update(json.load(open(f, encoding="utf-8")))
json.dump(data, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
print("merged", n, "of", len(data), "missing", sum(1 for v in data.values() if not v))
