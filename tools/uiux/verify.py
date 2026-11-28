#!/usr/bin/env python3
"""Rà soát tĩnh kiểu cổng 4 trên docs/UIUX (không cần trình duyệt).

    python3 tools/uiux/verify.py

Thực hiện phần tĩnh của CHK-S4-01, 02, 03, 04, 05, 10, 11 theo DDD-04 mục 8 và đo độ phủ chuỗi song ngữ (NFR-05).
Phần cần trình duyệt (bấm luồng, ảnh chụp, khả năng truy cập) do capture.js thực hiện. Mã thoát 1 khi có vi phạm loại Chặn."""
import json, pathlib, re, sys, html

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import srs

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs" / "UIUX"
PROTO = OUT / "prototype"
D = srs.load()
viol = {}


def bad(chk, msg):
    viol.setdefault(chk, []).append(msg)


def norm(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()


screens = {}
cur = None
for line in (OUT / "screens.yaml").read_text(encoding="utf-8").split("\n"):
    m = re.match(r"\s+- scr: (SCR-\d+)", line)
    if m:
        cur = {"scr": m.group(1)}
        continue
    m = re.match(r"\s+(state|file|noDataLoad): (.*)", line)
    if m and cur is not None:
        cur[m.group(1)] = m.group(2)
        if m.group(1) == "noDataLoad":
            screens.setdefault(cur["scr"], {})[cur["state"]] = cur

# CHK-S4-01: đủ tập trạng thái của BR-S4-21
for code, s in D["scr"].items():
    have = screens.get(code, {})
    nodata = any(v["noDataLoad"] == "true" for v in have.values())
    req = (["default", "error"] if nodata else ["default", "loading", "empty", "error"]) + [l["state"] for l in s["levels"]]
    for st in req:
        if st not in have or not (OUT / have[st]["file"]).exists():
            bad("CHK-S4-01", f"{code}: thiếu trạng thái {st}")

# CHK-S4-02, 03, 05 (HTML), 10
tokens = set(re.findall(r"--([a-z0-9-]+):", (PROTO / "assets" / "tokens.css").read_text(encoding="utf-8")))
COLOR_PROPS = re.compile(r"^(color|background(-color)?|border(-[a-z-]+)?|fill|stroke|box-shadow|outline)$")
FONT_PROPS = re.compile(r"^(font-size|font|line-height)$")
SPACE_PROPS = re.compile(r"^(margin(-[a-z]+)?|padding(-[a-z]+)?|gap|row-gap|column-gap)$")
COLOR_LIT = re.compile(r"#[0-9a-fA-F]{3,8}\b|\b(rgb|rgba|hsl|hsla)\(|\b(white|black|red|green|blue|gray|grey|yellow|orange|purple)\b")
NUM = re.compile(r"(?<![\w-])(\d*\.?\d+)(px|rem|em|%|pt)?(?![\w-])")


def check_decl(where, prop, val):
    for v in re.findall(r"var\(--([a-z0-9-]+)", val):
        if v not in tokens:
            bad("CHK-S4-05", f"{where}: biến --{v} không có trong tokens.json")
    plain = re.sub(r"var\([^)]*\)", "", val)
    if COLOR_PROPS.match(prop) and COLOR_LIT.search(plain):
        bad("CHK-S4-05", f"{where}: {prop}: {val} (màu viết trực tiếp)")
    if FONT_PROPS.match(prop) or SPACE_PROPS.match(prop):
        for n, unit in NUM.findall(plain):
            if float(n) != 0:
                bad("CHK-S4-05", f"{where}: {prop}: {val} (giá trị viết trực tiếp)")
                break


def check_css(where, css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    for prop, val in re.findall(r"([a-z-]+)\s*:\s*([^;{}]+);", css):
        check_decl(where, prop, val.strip())


check_css("proto.css", (PROTO / "assets" / "proto.css").read_text(encoding="utf-8"))
nfiles = 0
for f in sorted(PROTO.glob("SCR-*/*.html")):
    nfiles += 1
    text = f.read_text(encoding="utf-8")
    rel = f.relative_to(PROTO).as_posix()
    m = re.search(r'<main[^>]* data-scr="([^"]+)" data-state="([^"]+)"', text)
    if not m or m.group(1) not in D["scr"] or not D["scr"][m.group(1)]["fr"].strip():
        bad("CHK-S4-02", f"{rel}: không mang mã SCR hợp lệ của SRS")
        continue
    code, state = m.groups()
    if code != f.parent.name or state != f.stem:
        bad("CHK-S4-02", f"{rel}: data-scr hoặc data-state lệch tên tệp")
    if state == "default":
        a = {x.strip().lower() for x in srs.field_names(D, code)}
        b = {html.unescape(x).strip().lower() for x in re.findall(r'data-field="([^"]*)"', text)}
        if a - b:
            bad("CHK-S4-03", f"{code}: trường thiếu {sorted(a - b)}")
        if b - a:
            bad("CHK-S4-03", f"{code}: trường thừa {sorted(b - a)}")
    for st in re.findall(r'style="([^"]*)"', text):
        check_css(rel, st + ";")
    if re.search(r'(src|href)="https?://', text):
        bad("CHK-S4-05", f"{rel}: nạp tài nguyên từ mạng")
    for ecode, inner in re.findall(r'data-err="([^"]+)"[^>]*>(.*?)</span>', text, flags=re.S):
        want = re.sub(r",\s*kèm .*$", "", D["err"][ecode]["msg"]) if ecode in D["err"] else None
        if want is None or norm(inner) != norm(want):
            bad("CHK-S4-10", f"{rel}: thông báo của {ecode} không khớp bảng ERR")
    if state == "error" and "data-err=" not in text:
        bad("CHK-S4-10", f"{rel}: trạng thái lỗi không có thông báo ERR")

# CHK-S4-04 (phần tĩnh): mỗi cạnh có liên kết data-action tới đúng đích
nflows = nedges = 0
uc = None
for line in (OUT / "flows.yaml").read_text(encoding="utf-8").split("\n"):
    m = re.match(r"\s+- uc: (UC-[\d.]+)", line)
    if m:
        uc = m.group(1)
        nflows += 1
        if uc not in D["uc"]:
            bad("CHK-S4-04", f"{uc}: UC không có trong SRS")
        continue
    m = re.match(r'\s+- \{from: (SCR-\d+), to: (SCR-\d+), action: (".*")\}', line)
    if m:
        nedges += 1
        a, b, act = m.group(1), m.group(2), json.loads(m.group(3))
        text = (PROTO / a / "default.html").read_text(encoding="utf-8")
        if not re.search(r'<a [^>]*data-action="' + re.escape(html.escape(act)) + r'" href="\.\./' + b + r'/default\.html"', text):
            bad("CHK-S4-04", f"{uc}: {a} không có liên kết «{act}» tới {b}")
for u in D["uc"]:
    if f"uc: {u}\n" not in (OUT / "flows.yaml").read_text(encoding="utf-8"):
        bad("CHK-S4-04", f"{u}: chưa có luồng màn hình")

strings = json.loads((OUT / "strings.json").read_text(encoding="utf-8"))
missing_en = [k for k, v in strings.items() if not v]
proposed = json.loads((OUT / "proposed-fields.json").read_text(encoding="utf-8"))

BLOCK = ["CHK-S4-01", "CHK-S4-02", "CHK-S4-03", "CHK-S4-04", "CHK-S4-05"]
print("Rà soát tĩnh cổng 4 trên docs/UIUX")
for chk in BLOCK + ["CHK-S4-10"]:
    v = viol.get(chk, [])
    kind = "Chặn" if chk in BLOCK else "Gắn cờ"
    print(f"  {chk} ({kind}): {'ĐẠT' if not v else str(len(v)) + ' vi phạm'}")
    for x in v[:15]:
        print("     -", x)
nstates = sum(len(v) for v in screens.values())
print(f"  CHK-S4-11 (Thống kê): {len(screens)} SCR, {nstates} thiết kế, {nfiles} tệp màn hình, {nflows} luồng, {nedges} cạnh")
print(f"  NFR-05: {len(strings) - len(missing_en)} trên {len(strings)} chuỗi giao diện có tiếng Anh")
print(f"  Trường đề xuất chờ CR trên SRS: {sum(len(v) for v in proposed.values())} trường trên {len(proposed)} SCR")
sys.exit(1 if any(viol.get(c) for c in BLOCK) else 0)
