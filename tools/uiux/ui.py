"""Thành phần giao diện của prototype. Mỗi hàm trả một chuỗi HTML chỉ dùng lớp của proto.css.
Chuỗi giao diện đi qua t() để ghi vào danh mục chuỗi song ngữ (NFR-05)."""
import html as _html

STRINGS = set()      # mọi chuỗi giao diện tiếng Việt
_uid = [0]


def e(s):
    return _html.escape(str(s), quote=True)


def t(s):
    """Chuỗi giao diện: ghi nhận để dịch."""
    s = str(s)
    if s.strip():
        STRINGS.add(s.strip())
    return e(s)


def uid(prefix="f"):
    _uid[0] += 1
    return f"{prefix}{_uid[0]}"


def reset_ids():
    _uid[0] = 0


def badge(text, tone="gray", plain=False):
    return f'<span class="badge t-{tone}{" plain" if plain else ""}">{t(text)}</span>'


def code(c):
    return f'<span class="code">{e(c)}</span>'


def codes(cs):
    if isinstance(cs, str):
        cs = [x.strip() for x in cs.split(",")]
    return " ".join(code(c) for c in cs)


def btn(label, kind="", ok=True, sm=False):
    cls = "btn" + (f" {kind}" if kind else "") + (" sm" if sm else "")
    if not ok:
        return (f'<button type="button" class="{cls}" aria-disabled="true" '
                f'title="{t("Bạn không có quyền thực hiện thao tác này")}">{t(label)}</button>')
    return f'<button type="button" class="{cls}">{t(label)}</button>'


def row(*items, cls=""):
    return f'<div class="row{" " + cls if cls else ""}">' + "".join(items) + "</div>"


def stack(*items, cls=""):
    return f'<div class="stack{" " + cls if cls else ""}">' + "".join(items) + "</div>"


def grid(*items, cls=""):
    return f'<div class="grid{" " + cls if cls else ""}">' + "".join(items) + "</div>"


def split(main, aside, wide=False):
    return f'<div class="split{" wide-aside" if wide else ""}"><div class="stack">{main}</div><div class="stack">{aside}</div></div>'


def card(title, body, extra="", flush=False, h=2):
    head = f'<div class="card-h"><h{h}>{t(title)}</h{h}>{extra}</div>' if title else ""
    return f'<section class="card">{head}<div class="card-b{" flush" if flush else ""}">{body}</div></section>'


def stat(label, value, hint="", tone=""):
    hint_html = f'<span class="h">{t(hint)}</span>' if hint else ""
    return f'<div class="stat"><span class="l">{t(label)}</span><span class="v">{e(value)}</span>{hint_html}</div>'


def table(heads, rows, caption="", rowcls=None, label=""):
    """heads: tên cột; tên kết thúc bằng '#' là cột số. rows: danh sách ô (HTML)."""
    ths, nums = [], []
    for h in heads:
        num = h.endswith("#")
        nums.append(num)
        ths.append(f'<th scope="col"{" class=\"num\"" if num else ""}>{t(h.rstrip("#"))}</th>')
    body = []
    for i, r in enumerate(rows):
        cls = (rowcls or {}).get(i, "")
        tds = "".join(f'<td{" class=\"num\"" if nums[j] else ""}>{c}</td>' for j, c in enumerate(r))
        body.append(f'<tr{" class=\"" + cls + "\"" if cls else ""}>{tds}</tr>')
    cap = f"<caption>{t(caption)}</caption>" if caption else ""
    aria = f' aria-label="{t(label)}"' if label else ""
    return (f'<div class="tbl-wrap" tabindex="0" role="region"{aria if label else " aria-label=\"" + t("Bảng dữ liệu") + "\""}>'
            f'<table class="tbl">{cap}<thead><tr>{"".join(ths)}</tr></thead><tbody>{"".join(body)}</tbody></table></div>')


def tabs(items, active=0, label="Phần của màn hình"):
    """items: tên, hoặc (tên, số đếm)."""
    out = []
    for i, it in enumerate(items):
        name, cnt = (it, None) if isinstance(it, str) else it
        cur = ' aria-current="true"' if i == active else ""
        c = f'<span class="cnt">{e(cnt)}</span>' if cnt is not None else ""
        out.append(f'<a href="#"{cur}><span>{t(name)}</span>{c}</a>')
    return f'<nav class="tabs" aria-label="{t(label)}">{"".join(out)}</nav>'


def alert(tone, title, text="", attrs="", raw=""):
    body = f"<span>{t(text)}</span>" if text else ""
    return f'<div class="alert t-{tone}" role="{"alert" if tone == "red" else "status"}"{attrs}><span class="a-t">{t(title)}</span>{body}{raw}</div>'


def kv(pairs):
    return '<dl class="kv">' + "".join(f"<dt>{t(k)}</dt><dd>{v}</dd>" for k, v in pairs) + "</dl>"


def timeline(items):
    """items: (tone, tiêu đề HTML, thời điểm, mô tả HTML)."""
    out = []
    for tone, title, when, text in items:
        out.append(f'<li class="t-{tone}"><div>{title}</div><div class="when">{e(when)}</div>{f"<div>{text}</div>" if text else ""}</li>')
    return f'<ol class="tl">{"".join(out)}</ol>'


def prog(pct, tone="", label="Tiến độ"):
    return (f'<div class="prog{" t-" + tone if tone else ""}" role="progressbar" aria-label="{t(label)}" aria-valuemin="0" '
            f'aria-valuemax="100" aria-valuenow="{pct}"><span style="width:{pct}%"></span></div>')


def empty(title, desc, action=""):
    icon = ('<svg viewBox="0 0 48 48" aria-hidden="true"><rect class="dg-box alt" x="8" y="6" width="32" height="36" rx="3"/>'
            '<path class="dg-line" d="M15 17h18M15 24h18M15 31h10" stroke-width="2"/></svg>')
    return f'<div class="empty">{icon}<h2>{t(title)}</h2><p>{t(desc)}</p>{action}</div>'


def skeleton(kind="table"):
    def bars(ws):
        return "".join(f'<span class="sk {w}"></span>' for w in ws)
    if kind == "form":
        blocks = "".join(f'<div class="stack tight">{bars(["w30"])}<span class="sk h" style="width:100%"></span></div>' for _ in range(5))
        return f'<div class="card" aria-hidden="true"><div class="card-b">{blocks}</div></div>'
    if kind == "dash":
        tiles = "".join(f'<div class="stat">{bars(["w50"])}<span class="sk h"></span>{bars(["w70"])}</div>' for _ in range(4))
        return f'<div class="grid g4" aria-hidden="true">{tiles}</div><div class="card" aria-hidden="true"><div class="card-b">{bars(["w90", "w70", "w90", "w50", "w70"])}</div></div>'
    if kind == "doc":
        return (f'<div class="doc" aria-hidden="true"><div class="toc">{bars(["w70", "w90", "w50", "w70", "w90"])}</div>'
                f'<div class="card"><div class="card-b"><span class="sk h"></span>{bars(["w90", "w90", "w70", "w90", "w50", "w90", "w70"])}</div></div></div>')
    rows = "".join(f'<div class="row" style="flex-wrap:nowrap">{bars(["w30", "w50", "w30"])}</div>' for _ in range(7))
    return (f'<div class="row" aria-hidden="true"><span class="sk w30"></span><span class="sk w30"></span></div>'
            f'<div class="card" aria-hidden="true"><div class="card-b">{rows}</div></div>')


# ---------- Biểu mẫu ----------

def _wrap(label, inner, req, hint, err, attr, fid, group=False):
    star = f' <span class="req" aria-hidden="true">*</span>' if req else ""
    hint_html = f'<span class="hint" id="{fid}-h">{t(hint)}</span>' if hint else ""
    err_html = f'<span class="err" id="{fid}-e">{err}</span>' if err else ""
    cls = "field invalid" if err else "field"
    if group:
        return f'<fieldset class="{cls}"{attr}><legend>{t(label)}{star}</legend>{inner}{hint_html}{err_html}</fieldset>'
    return f'<div class="{cls}"{attr}><label for="{fid}">{t(label)}{star}</label>{inner}{hint_html}{err_html}</div>'


def field(label, kind="text", value="", options=None, req=False, hint="", err="", ro=False, srs=None, checked=None, ph=""):
    """Một trường biểu mẫu.
    srs: tên trường trong bảng trường của SRS (ghi vào data-field); '?' là trường thiết kế đề xuất, SRS chưa có bảng trường
    (ghi vào data-field-proposed, chờ CR trên SRS theo BR-S4-05); None là điều khiển không phải trường dữ liệu (bộ lọc)."""
    fid = uid()
    if srs == "?":
        attr = f' data-field-proposed="{e(label)}"'
        PROPOSED.append(label)
    elif srs:
        attr = f' data-field="{e(srs if isinstance(srs, str) else label)}"'
    else:
        attr = ""
    dis = " disabled" if ro else ""
    rq = ' aria-required="true"' if req else ""
    desc = f' aria-describedby="{fid}-h"' if hint else ""
    if err:
        desc = f' aria-describedby="{fid}-e" aria-invalid="true"'
    php = f' placeholder="{t(ph)}"' if ph else ""
    options = options or []
    if kind in ("text", "password", "number", "date", "datetime", "search"):
        ty = {"datetime": "text", "date": "text"}.get(kind, kind)
        inner = f'<input id="{fid}" type="{ty}" value="{e(value)}"{php}{dis}{rq}{desc}>'
    elif kind == "textarea":
        inner = f'<textarea id="{fid}"{php}{dis}{rq}{desc}>{e(value)}</textarea>'
    elif kind == "select":
        opts = "".join(f'<option{" selected" if o == value else ""}>{t(o)}</option>' for o in options)
        inner = f'<select id="{fid}"{dis}{rq}{desc}>{opts}</select>'
    elif kind in ("radio", "checks"):
        ty = "radio" if kind == "radio" else "checkbox"
        sel = value if isinstance(value, (list, tuple, set)) else [value]
        name = uid("g")
        inner = '<div class="opts">' + "".join(
            f'<label class="opt"><input type="{ty}" name="{name}"{" checked" if o in sel else ""}{dis}><span>{t(o)}</span></label>'
            for o in options) + "</div>"
        return _wrap(label, inner, req, hint, err, attr, fid, group=True)
    elif kind == "check":
        inner = f'<label class="opt"><input id="{fid}" type="checkbox"{" checked" if value else ""}{dis}><span>{t(label)}</span></label>'
        hint_html = f'<span class="hint">{t(hint)}</span>' if hint else ""
        return f'<div class="field"{attr}>{inner}{hint_html}</div>'
    elif kind == "multi":
        chips = "".join(f'<span class="code">{e(v)} ✕</span>' for v in (value or []))
        inner = f'<div class="chips">{chips}<input id="{fid}" type="text" style="border:0;min-height:0;flex:1 1 6rem;width:auto"{php}{dis}{rq}{desc}></div>'
    elif kind == "file":
        files = "".join(f'<span class="code">{e(v)}</span>' for v in (value or []))
        inner = (f'<div class="file"><input id="{fid}" type="file" class="vh"{dis}><span class="btn sm" aria-hidden="true">{t("Chọn tệp")}</span>'
                 f'{files or "<span class=dim>" + t("Chưa có tệp") + "</span>"}</div>')
    elif kind == "static":
        inner = f'<div id="{fid}" class="row">{value}</div>'
        star = f' <span class="req" aria-hidden="true">*</span>' if req else ""
        hint_html = f'<span class="hint">{t(hint)}</span>' if hint else ""
        return f'<div class="field"{attr}><span class="lbl">{t(label)}{star}</span>{inner}{hint_html}</div>'
    else:
        raise ValueError(kind)
    return _wrap(label, inner, req, hint, err, attr, fid)


PROPOSED = []   # trường đề xuất của màn hình đang dựng


def form(*items, actions=""):
    act = f'<div class="form-actions">{actions}</div>' if actions else ""
    return f'<div class="form">{"".join(items)}{act}</div>'


def fgrid(*items):
    return f'<div class="fgrid">{"".join(items)}</div>'


def toolbar(*items):
    return f'<div class="toolbar">{"".join(items)}</div>'


# ---------- Sơ đồ ----------

def diagram(rows, links=None, w=170, h=46, title="Sơ đồ"):
    """Sơ đồ khối đơn giản. rows: danh sách hàng; mỗi hàng là danh sách (id, nhãn, [lớp], [nhãn phụ]).
    links: (id đi, id đến, [nhãn]). Mặc định nối liên tiếp trong từng hàng."""
    gx, gy, pad = 46, 44, 12
    pos, boxes = {}, []
    width = pad * 2 + max(len(r) for r in rows) * (w + gx) - gx
    for ri, r in enumerate(rows):
        for ci, n in enumerate(r):
            nid, lbl = n[0], n[1]
            cls = n[2] if len(n) > 2 else ""
            sub = n[3] if len(n) > 3 else ""
            x, y = pad + ci * (w + gx), pad + ri * (h + gy)
            pos[nid] = (x, y)
            ty = y + (h / 2 + 4 if not sub else h / 2 - 3)
            boxes.append(f'<rect class="dg-box {cls}" x="{x}" y="{y}" width="{w}" height="{h}" rx="6"/>'
                         f'<text class="dg-text b" x="{x + w / 2}" y="{ty}" text-anchor="middle">{e(lbl)}</text>'
                         + (f'<text class="dg-text d" x="{x + w / 2}" y="{y + h / 2 + 13}" text-anchor="middle">{e(sub)}</text>' if sub else ""))
    if links is None:
        links = [(r[i][0], r[i + 1][0]) for r in rows for i in range(len(r) - 1)]
    lines = []
    for ln in links:
        a, b = ln[0], ln[1]
        lbl = ln[2] if len(ln) > 2 else ""
        (x1, y1), (x2, y2) = pos[a], pos[b]
        if y1 == y2:
            sx, sy, ex, ey = (x1 + w, y1 + h / 2, x2, y2 + h / 2) if x2 > x1 else (x1, y1 + h / 2, x2 + w, y2 + h / 2)
            d = -7 if x2 > x1 else 7
            head = f'<path class="dg-head" d="M{ex} {ey} l{d} -4 v8 z"/>'
        else:
            sx, sy, ex, ey = (x1 + w / 2, y1 + h, x2 + w / 2, y2) if y2 > y1 else (x1 + w / 2, y1, x2 + w / 2, y2 + h)
            d = -7 if y2 > y1 else 7
            head = f'<path class="dg-head" d="M{ex} {ey} l-4 {d} h8 z"/>'
        lines.append(f'<path class="dg-line" stroke-width="1.5" d="M{sx} {sy} L{ex} {ey}"/>{head}'
                     + (f'<text class="dg-text d" x="{(sx + ex) / 2}" y="{(sy + ey) / 2 - 5}" text-anchor="middle">{e(lbl)}</text>' if lbl else ""))
    height = pad * 2 + len(rows) * (h + gy) - gy
    return (f'<div class="diagram" tabindex="0" role="region" aria-label="{t(title)}"><svg role="img" aria-label="{t(title)}" width="{width}" height="{height}" '
            f'viewBox="0 0 {width} {height}">{"".join(lines)}{"".join(boxes)}</svg></div>')


def src(text):
    return f'<pre class="src" tabindex="0">{e(text)}</pre>'


def note(text):
    return f'<p class="dim">{t(text)}</p>'


def h2(text):
    return f"<h2>{t(text)}</h2>"


def p(text):
    return f"<p>{e(text)}</p>"


def ok(v=True):
    return badge("Đạt", "green") if v else badge("Không đạt", "red")
