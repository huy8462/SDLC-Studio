#!/usr/bin/env python3
"""Sinh prototype của giai đoạn 4 vào docs/UIUX từ đặc tả màn hình trong tools/uiux/screens/.

    python3 tools/uiux/gen.py

Kết quả: tokens.css, prototype/<SCR>/<trạng thái>.html, prototype/index.html, flows.yaml, screens.yaml,
strings.json (bổ sung khóa còn thiếu) và prototype/assets/strings.en.js. Không sửa tay các tệp sinh ra."""
import json, pathlib, re, shutil, sys, importlib

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import srs, ui
from ui import e, t

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs" / "UIUX"
PROTO = OUT / "prototype"
DATA = srs.load()
SCR = DATA["scr"]

SCREENS = {}     # mã SCR -> đặc tả
LINKS = {}       # mã SCR -> {(thao tác, đích)} ở trạng thái mặc định
STAGE_OF = {}    # mã SCR -> số giai đoạn (để mở nhóm điều hướng)

STAGES = [
    (1, "Thị trường và BRD", "green", ["SCR-25", "SCR-26", "SCR-27", "SCR-28", "SCR-29"]),
    (2, "Nghiệp vụ và SRS", "yellow", ["SCR-06", "SCR-31", "SCR-32", "SCR-33", "SCR-34", "SCR-35", "SCR-36", "SCR-37"]),
    (3, "Kỹ thuật: TSD, DDD", "green", ["SCR-39", "SCR-40", "SCR-41", "SCR-42", "SCR-43", "SCR-44", "SCR-45", "SCR-46"]),
    (4, "UI/UX và prototype", "green", ["SCR-47", "SCR-48", "SCR-49", "SCR-50", "SCR-51", "SCR-52"]),
    (5, "Lập trình", "green", ["SCR-53", "SCR-54", "SCR-55"]),
    (6, "Kiểm thử SIT, UAT", "green", ["SCR-57", "SCR-58", "SCR-59", "SCR-60", "SCR-61", "SCR-62", "SCR-63", "SCR-64"]),
    (7, "Hạ tầng và go-live", "blue", ["SCR-65", "SCR-66", "SCR-67", "SCR-68", "SCR-69", "SCR-70", "SCR-71", "SCR-72", "SCR-73"]),
    (8, "Vận hành và hướng dẫn", "yellow", ["SCR-74", "SCR-75", "SCR-76", "SCR-77", "SCR-78", "SCR-79", "SCR-80"]),
]
NAV = [
    ("Dự án", ["SCR-04"]),
    ("Tài liệu", ["SCR-07", "SCR-08", "SCR-09"]),
    ("Cổng và truy vết", ["SCR-10", "SCR-11", "SCR-12", "SCR-13", "SCR-14", "SCR-15"]),
    ("Tác tử và báo cáo", ["SCR-22", "SCR-17", "SCR-18", "SCR-23"]),
    ("Cấu hình", ["SCR-05", "SCR-19", "SCR-20", "SCR-21", "SCR-56"]),
]
for n, _, _, codes in STAGES:
    for c in codes:
        STAGE_OF[c] = n
NAV_TARGETS = [c for _, cs in NAV for c in cs] + [c for s in STAGES for c in s[3]]
STATE_LABEL = {"default": "Mặc định", "loading": "Đang tải", "empty": "Rỗng", "error": "Lỗi"}


def screen(code, sk="table", shell="project", narrow=False, empty=None, err=None, err_detail="", nodata=None):
    """Khai báo thiết kế của một SCR.
    empty: (tiêu đề, giải thích, (nhãn nút, SCR đích) hoặc None). err: mã ERR hiện ở trạng thái lỗi.
    nodata: lý do màn hình không tải dữ liệu (bỏ trạng thái đang tải và rỗng, BR-S4-21)."""
    def deco(fn):
        SCREENS[code] = dict(code=code, fn=fn, sk=sk, shell=shell, narrow=narrow, empty=empty, err=err,
                             err_detail=err_detail, nodata=nodata)
        return fn
    return deco


class Ctx:
    def __init__(self, code, state, caps):
        self.code, self.state, self.caps = code, state, caps
        self.denied = False
        self._head = ""
        self.links = set()

    def can(self, verb):
        if self.caps is None or "*" in self.caps or verb.lower() in self.caps:
            return True
        self.denied = True
        return False

    def link(self, action, to, label=None, cls="btn", ok=True):
        """Phần tử chuyển màn hình: <a data-action> theo quy ước DDD-04 mục 2.2."""
        label = action if label is None else label
        if not ok:
            return ui.btn(label, cls.replace("btn", "").strip(), ok=False)
        self.links.add((action, to))
        return f'<a class="{cls}" data-action="{e(action)}" href="../{to}/default.html">{t(label)}</a>'

    def clink(self, code_text, to, action=None):
        """Mã định danh bấm được."""
        action = action or f"Mở {code_text}"
        self.links.add((action, to))
        return f'<a class="code" data-action="{e(action)}" href="../{to}/default.html">{e(code_text)}</a>'

    def btn(self, label, kind="", verb=None, sm=False):
        return ui.btn(label, kind, ok=True if verb is None else self.can(verb), sm=sm)

    def head(self, sub="", actions="", title=None, crumbs=None):
        s = SCR[self.code]
        cr = ""
        if crumbs:
            cr = '<div class="crumbs">' + " / ".join(crumbs) + "</div>"
        subh = f'<p class="sub">{t(sub)}</p>' if sub else ""
        act = f'<div class="row">{actions}</div>' if actions else ""
        self._head = f'<div class="ph"><div>{cr}<h1>{t(title or s["name"])}</h1>{subh}</div>{act}</div>'
        return ""

    def err_msg(self, code):
        return DATA["err"][code]["msg"]


def err_text(code):
    """Thông báo hiển thị: bỏ phần chỉ dẫn 'kèm ...' của SRS (đó là dữ liệu đính kèm, không phải câu chữ)."""
    return re.sub(r",\s*kèm .*$", "", DATA["err"][code]["msg"])


def states_of(code):
    sp = SCREENS[code]
    st = ["default"] if sp["nodata"] else ["default", "loading", "empty"]
    st.append("error")
    for lv in SCR[code]["levels"]:
        if lv["state"] not in st:
            st.append(lv["state"])
    return st


def state_label(code, state):
    if state in STATE_LABEL:
        return t(STATE_LABEL[state])
    lv = next(l for l in SCR[code]["levels"] if l["state"] == state)
    return t("Quyền") + ": " + e(lv["text"])


LOGO = ('<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="dg-box" x="2" y="2" width="20" height="20" rx="5" stroke-width="0"/>'
        '<path class="dg-line" d="M7 8h10M7 12h6M7 16h8" stroke-width="2" stroke-linecap="round"/>'
        '<circle class="dg-head" cx="17.5" cy="15.5" r="2.5"/></svg>')


def nav_html(cur, add):
    def item(c, extra=""):
        a = "Điều hướng: " + SCR[c]["name"]
        add((a, c))
        curattr = ' aria-current="page"' if c == cur else ""
        return f'<li><a data-action="{e(a)}" href="../{c}/default.html"{curattr}><span>{t(SCR[c]["name"])}</span>{extra}</a></li>'
    out = []
    grp = NAV[0]
    out.append(f'<h2>{t(grp[0])}</h2><ul>{"".join(item(c) for c in grp[1])}</ul>')
    out.append(f'<h2>{t("Giai đoạn")}</h2>')
    cur_stage = STAGE_OF.get(cur)
    for n, name, tone, codes in STAGES:
        op = " open" if n == cur_stage else ""
        out.append(f'<details{op}><summary><span class="n">{n}</span><span class="lbl">{t(name)}</span>'
                   f'<span class="dot t-{tone}"></span></summary><ul>{"".join(item(c) for c in codes)}</ul></details>')
    for grp in NAV[1:]:
        out.append(f'<h2>{t(grp[0])}</h2><ul>{"".join(item(c) for c in grp[1])}</ul>')
    return f'<nav class="nav" aria-label="{t("Điều hướng dự án")}">{"".join(out)}</nav>'


def protobar(code, state):
    s = SCR[code]
    pills = "".join(
        f'<a href="{st}.html"{" aria-current=\"page\"" if st == state else ""}>{state_label(code, st)}</a>' for st in states_of(code))
    fts = srs.field_names(DATA, code)
    errs = srs.errs_of(DATA, code)
    spec = (f'<ul><li><strong>{e(code)}</strong> {t(s["name"])}</li>'
            f'<li>{t("Mục đích")}: {e(s["purpose"])}</li>'
            f'<li>FR: <span class="mono">{e(s["fr"])}</span></li>'
            f'<li>{t("Quyền")}: {e(s["perm"])} · {t("Pha")} {s["phase"]}</li>'
            + (f'<li>{t("Bảng trường")}: {e("; ".join(fts))}</li>' if fts else "")
            + (f'<li>{t("Mã lỗi")}: <span class="mono">{e(", ".join(x["code"] for x in errs))}</span></li>' if errs else "")
            + f'<li><a href="../../../SRS/{s["doc"]}">{t("Mở đặc tả trong SRS")}</a></li></ul>')
    return (f'<aside class="protobar" aria-label="{t("Thanh prototype")}"><span>{t("Prototype")}</span>'
            f'<span><strong>{e(code)}</strong> <span>{t(s["name"])}</span></span>'
            f'<span class="pb-states">{pills}</span><span class="pb-grow"></span>'
            f'<details><summary>{t("Đặc tả")}</summary><div class="pb-pop">{spec}</div></details>'
            f'<a href="../index.html">{t("Mục lục")}</a>'
            f'<button type="button" class="btn sm" data-lang-toggle title="{t("Đổi ngôn ngữ giao diện")}">VI / EN</button></aside>')


def header(code, state, add):
    role = t("Đủ vai trò")
    if state.startswith("role-"):
        role = e(next(l for l in SCR[code]["levels"] if l["state"] == state)["subject"])
    sp = SCREENS[code]
    add(("Điều hướng: Danh sách dự án", "SCR-02"))
    brand = f'<a class="brand" data-action="Điều hướng: Danh sách dự án" href="../SCR-02/default.html" aria-label="{t("SDLC Studio, về danh sách dự án")}">{LOGO}<span>SDLC Studio</span></a>'
    if sp["shell"] == "none":
        return f'<header class="hdr">{brand}<span class="grow"></span></header>'
    proj = search = agent = burger = ""
    if sp["shell"] == "project":
        add(("Điều hướng: Tổng quan dự án (thanh trên)", "SCR-04"))
        add(("Điều hướng: Tra cứu mã (thanh trên)", "SCR-14"))
        add(("Điều hướng: Tác tử đang chạy (thanh trên)", "SCR-22"))
        burger = f'<label class="btn sm burger" for="navtoggle">{t("Mục")}</label>'
        proj = (f'<a class="proj" data-action="Điều hướng: Tổng quan dự án (thanh trên)" href="../SCR-04/default.html">'
                f'<span class="code">SDLC-STUDIO</span><span>SDLC Studio</span></a>')
        sid = ui.uid("q")
        search = (f'<div class="search"><label class="vh" for="{sid}">{t("Tra cứu theo mã")}</label>'
                  f'<input id="{sid}" type="search" placeholder="{t("Nhập mã: FR-S4-01, SCR-47...")}">'
                  f'<a class="btn sm" data-action="Điều hướng: Tra cứu mã (thanh trên)" href="../SCR-14/default.html">{t("Tra cứu")}</a></div>')
        agent = (f'<a class="badge t-violet" data-action="Điều hướng: Tác tử đang chạy (thanh trên)" href="../SCR-22/default.html">'
                 f'{t("1 tác tử đang chạy")}</a>')
    user = f'<span class="user"><span class="avatar" aria-hidden="true">MA</span><span class="uname">Minh An · <span class="dim">{role}</span></span></span>'
    return f'<header class="hdr">{burger}{brand}{proj}<span class="grow"></span>{search}{agent}{user}</header>'


def render(code, state):
    sp, s = SCREENS[code], SCR[code]
    ui.reset_ids()
    ui.PROPOSED.clear()
    caps = None
    if state.startswith("role-"):
        caps = set(next(l for l in s["levels"] if l["state"] == state)["verbs"])
    c = Ctx(code, state, caps)
    body = sp["fn"](c)
    if not c._head:
        c.head()
    proposed = list(ui.PROPOSED)
    parts = [c._head]
    if state == "loading":
        parts.append(f'<p class="vh" role="status">{t("Đang tải dữ liệu")}</p>' + ui.skeleton(sp["sk"]))
    elif state == "empty":
        title, desc, act = sp["empty"]
        a = c.link(act[0], act[1], cls="btn primary") if act else ""
        parts.append(ui.empty(title, desc, a))
    else:
        if state == "error":
            code_e = sp["err"]
            er = DATA["err"][code_e]
            detail = f'<span>{e(sp["err_detail"])}</span>' if sp["err_detail"] else ""
            parts.append(
                f'<div class="alert t-red" role="alert"><span class="a-t" data-err="{code_e}">{t(err_text(code_e))}</span>{detail}'
                f'<span>{t("Cách xử lý")}: <span>{t(er["action"])}</span>. <span class="mono">{code_e}</span></span></div>')
        if c.denied:
            lv = next(l for l in s["levels"] if l["state"] == state)
            parts.append(ui.alert("yellow", "Một số thao tác trên màn hình này cần quyền khác", "",
                                  raw=f'<span>{t("Bạn đang xem với quyền")}: {e(lv["text"])}. {t("Các nút bị khóa cần quyền")}: {e(s["perm"])}.</span>'))
        parts.append(body)
        if state == "error":
            others = [x for x in srs.errs_of(DATA, code) if x["code"] != sp["err"]]
            if others:
                rows = [[ui.code(x["code"]), f'<span data-err="{x["code"]}">{t(err_text(x["code"]))}</span>', t(x["cond"]), t(x["action"])] for x in others]
                parts.append(ui.card("Ghi chú thiết kế: các thông báo lỗi khác của màn hình này",
                                     ui.table(["Mã", "Thông báo", "Khi nào", "Cách xử lý"], rows), flush=True))
    links = set(c.links)
    add = links.add
    hdr = header(code, state, add)
    nav = nav_html(code, add) if sp["shell"] == "project" else ""
    main_cls = ' class="narrow"' if sp["narrow"] else ""
    main = f'<main{main_cls} data-scr="{code}" data-state="{state}"><div class="inner">{"".join(parts)}</div></main>'
    appcls = "app" if sp["shell"] == "project" else "app bare"
    doc = (f'<!doctype html>\n<html lang="vi">\n<head>\n<meta charset="utf-8">\n'
           f'<meta name="viewport" content="width=device-width, initial-scale=1">\n'
           f'<title>{e(code)} {e(s["name"])} ({e(state)}) · SDLC Studio prototype</title>\n'
           f'<link rel="stylesheet" href="../assets/tokens.css">\n<link rel="stylesheet" href="../assets/proto.css">\n'
           f'<script src="../assets/strings.en.js" defer></script>\n<script src="../assets/proto.js" defer></script>\n</head>\n<body>\n'
           f'{protobar(code, state)}\n<input type="checkbox" id="navtoggle" aria-label="{t("Mở thanh điều hướng")}">\n{hdr}\n'
           f'<div class="{appcls}">{nav}{main}</div>\n</body>\n</html>\n')
    fields = re.findall(r'data-field="([^"]*)"', body)
    return doc, links, [ui._html.unescape(f) for f in fields], proposed


def tokens_css():
    tok = json.loads((OUT / "tokens.json").read_text(encoding="utf-8"))
    lines = []

    def walk(node, path):
        if isinstance(node, dict) and "$value" in node:
            v = node["$value"]
            if isinstance(v, str):
                m = re.fullmatch(r"\{([a-z0-9.\-]+)\}", v)
                if m:
                    v = f"var(--{m.group(1).replace('.', '-')})"
            name = "-".join(path)
            name = re.sub(r"^typography-", "", name)
            lines.append(f"  --{name}: {v};")
        elif isinstance(node, dict):
            for k, v in node.items():
                if not k.startswith("$"):
                    walk(v, path + [k])
    for grp in ("color", "typography", "spacing", "radius", "shadow", "size"):
        walk(tok[grp], [grp])
    css = "/* Sinh từ tokens.json bằng tools/uiux/gen.py. Không sửa tay (DDD-04 mục 2.1). */\n:root {\n" + "\n".join(lines) + "\n}\n"
    (PROTO / "assets" / "tokens.css").write_text(css, encoding="utf-8")
    return tok


def yq(s):
    return json.dumps(s, ensure_ascii=False)


def main():
    for mod in ("core_a", "core_b", "s1_s2", "s3_s4", "s5_s6", "s7_s8"):
        importlib.import_module("screens." + mod)
    import flows as flowspec
    missing = [c for c in SCR if c not in SCREENS]
    if missing:
        print("CHƯA THIẾT KẾ:", ", ".join(missing))
    tokens_css()
    for d in PROTO.glob("SCR-*"):
        shutil.rmtree(d)
    designs, proposals = [], {}
    for code in sorted(SCREENS, key=lambda c: int(c[4:])):
        (PROTO / code).mkdir(parents=True, exist_ok=True)
        for st in states_of(code):
            doc, links, fields, proposed = render(code, st)
            (PROTO / code / f"{st}.html").write_text(doc, encoding="utf-8")
            if st == "default":
                LINKS[code] = links
                dfields = fields
                if proposed:
                    proposals[code] = proposed
            designs.append((code, st))
        SCREENS[code]["fields"] = dfields
    # screens.yaml
    y = ["# Sinh bằng tools/uiux/gen.py. Danh sách thiết kế theo cặp (SCR, trạng thái): thực thể ScreenDesign của DDD-04.", "screens:"]
    for code, st in designs:
        sp = SCREENS[code]
        y.append(f"  - scr: {code}\n    state: {st}\n    file: prototype/{code}/{st}.html\n    fields: [{', '.join(yq(f) for f in sp['fields'])}]"
                 f"\n    noDataLoad: {'true' if sp['nodata'] else 'false'}" + (f"\n    noDataLoadReason: {yq(sp['nodata'])}" if sp["nodata"] else ""))
    (OUT / "screens.yaml").write_text("\n".join(y) + "\n", encoding="utf-8")
    # flows.yaml
    bad = []
    y = ["# Sinh bằng tools/uiux/gen.py từ tools/uiux/flows.py. Một luồng màn hình cho mỗi UC: thực thể ScreenFlow của DDD-04.", "flows:"]
    flows = flowspec.parse({c: v['name'] for c, v in SCR.items()})
    for ucode in sorted(DATA["uc"], key=lambda u: [int(x) for x in u[3:].split(".")]):
        if ucode not in flows:
            bad.append(f"{ucode}: chưa có luồng")
            continue
        nodes, edges = flows[ucode]
        y.append(f"  - uc: {ucode}\n    name: {yq(DATA['uc'][ucode]['name'])}\n    nodes: [{', '.join(nodes)}]\n    edges:" + (" []" if not edges else ""))
        for a, act, b in edges:
            y.append(f"      - {{from: {a}, to: {b}, action: {yq(act)}}}")
            if (act, b) not in LINKS.get(a, ()):
                bad.append(f"{ucode}: {a} không có liên kết data-action={act!r} tới {b}")
    (OUT / "flows.yaml").write_text("\n".join(y) + "\n", encoding="utf-8")
    index(flows)
    # chuỗi giao diện
    sj = OUT / "strings.json"
    cur = json.loads(sj.read_text(encoding="utf-8")) if sj.exists() else {}
    allstr = {k: cur.get(k, "") for k in sorted(ui.STRINGS)}
    sj.write_text(json.dumps(allstr, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    en = {k: v for k, v in allstr.items() if v}
    (PROTO / "assets" / "strings.en.js").write_text(
        "/* Sinh từ strings.json bằng tools/uiux/gen.py. Không sửa tay. */\nwindow.SDLC_STRINGS_EN = " + json.dumps(en, ensure_ascii=False) + ";\n", encoding="utf-8")
    (OUT / "proposed-fields.json").write_text(json.dumps(proposals, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(SCREENS)} SCR, {len(designs)} thiết kế, {len(flows)} luồng, {len(allstr)} chuỗi ({len(allstr) - len(en)} chưa có tiếng Anh)")
    for b in bad:
        print("LỖI LUỒNG:", b)
    return 1 if bad or missing else 0


def index(flows):
    groups = [("Lõi dùng chung và nền tảng web", [c for c in SCREENS if int(c[4:]) <= 23])]
    for n, name, _, codes in STAGES:
        groups.append((f"Giai đoạn {n}", [c for c in sorted(SCREENS, key=lambda c: int(c[4:])) if STAGE_OF.get(c) == n and c != "SCR-06"] + ([] if n != 5 else ["SCR-56"])))
    groups = [(g, [c for c in cs if c in SCREENS]) for g, cs in groups]
    out = []
    for title, codes in groups:
        rows = []
        for c in sorted(set(codes), key=lambda c: int(c[4:])):
            sts = "".join(f'<a href="{c}/{st}.html">{state_label(c, st)}</a>' for st in states_of(c))
            rows.append([f'<a class="code" href="{c}/default.html">{c}</a>', t(SCR[c]["name"]), f'<span class="mono">{e(SCR[c]["fr"])}</span>',
                         str(SCR[c]["phase"]), f'<div class="states">{sts}</div>'])
        out.append(f"<h2>{t(title)}</h2>" + ui.table(["Mã", "Màn hình", "FR", "Pha", "Trạng thái thiết kế"], rows))
    frows = []
    for u in sorted(flows, key=lambda u: [int(x) for x in u[3:].split(".")]):
        nodes, edges = flows[u]
        path = " → ".join([nodes[0]] + [f"{e(act)} → {b}" for a, act, b in edges]) if edges else nodes[0]
        frows.append([ui.code(u), t(DATA["uc"][u]["name"]), f'<a href="{nodes[0]}/default.html">{t("Bắt đầu")}</a>', f'<span class="dim">{path}</span>'])
    nstates = sum(len(states_of(c)) for c in SCREENS)
    doc = (f'<!doctype html>\n<html lang="vi">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
           f'<title>SDLC Studio Prototype</title>\n<link rel="stylesheet" href="assets/tokens.css">\n<link rel="stylesheet" href="assets/proto.css">\n'
           f'<script src="assets/strings.en.js" defer></script>\n<script src="assets/proto.js" defer></script>\n</head>\n<body>\n<div class="idx">\n'
           f'<div class="ph"><div><div class="crumbs"><span>{t("Giai đoạn 4: thiết kế UI/UX và prototype")}</span></div><h1>{t("Prototype SDLC Studio")}</h1>'
           f'<p class="sub">{t("Prototype bấm được của nền tảng web SDLC Studio, dựng từ bộ SRS đã ký. Mỗi màn hình mang mã SCR và có đủ các trạng thái thiết kế. Toàn bộ dữ liệu là dữ liệu mẫu.")}</p></div>'
           f'<div class="row"><a class="btn primary" href="SCR-04/default.html">{t("Mở prototype")}</a>'
           f'<button type="button" class="btn" data-lang-toggle>VI / EN</button></div></div>'
           f'<div class="grid g4">{ui.stat("Màn hình", len(SCREENS), "theo danh mục SCR của SRS")}{ui.stat("Thiết kế theo trạng thái", nstates, "mặc định, đang tải, rỗng, lỗi, theo quyền")}'
           f'{ui.stat("Luồng màn hình", len(flows), "mỗi UC một luồng")}{ui.stat("Ngôn ngữ giao diện", 2, "tiếng Việt, tiếng Anh")}</div>'
           + "".join(out) + f'<h2>{t("Luồng màn hình theo UC")}</h2>' + ui.table(["UC", "Tên", "Màn hình đầu", "Đường đi"], frows)
           + "\n</div>\n</body>\n</html>\n")
    (PROTO / "index.html").write_text(doc, encoding="utf-8")


if __name__ == "__main__":
    import gen as G      # dùng một bản mô-đun duy nhất để các tệp screens/ đăng ký vào đúng chỗ
    sys.exit(G.main())
