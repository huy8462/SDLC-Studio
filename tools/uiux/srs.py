"""Đọc bộ SRS (Markdown) để lấy danh mục SCR, bảng trường, bảng ERR và danh sách UC.
SRS là nguồn duy nhất: prototype không tự khai báo tên màn hình, tên trường hay thông báo lỗi."""
import re, pathlib, unicodedata

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRS_DIR = ROOT / "docs" / "SRS"


def slug(s):
    s = s.replace("đ", "d").replace("Đ", "D")
    s = unicodedata.normalize("NFD", s)
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def _cells(line):
    return [c.strip() for c in line.strip().strip("|").split("|")]


def _tables(text):
    """Trả (dòng văn bản ngay trước bảng, tiêu đề cột, các dòng)."""
    lines = text.split("\n")
    i = 0
    while i < len(lines):
        if lines[i].startswith("|") and i + 1 < len(lines) and re.match(r"^\|[-| :]+\|$", lines[i + 1]):
            j = i - 1
            while j >= 0 and not lines[j].strip():
                j -= 1
            lead = lines[j].strip() if j >= 0 else ""
            head = _cells(lines[i])
            rows = []
            k = i + 2
            while k < len(lines) and lines[k].startswith("|"):
                rows.append(_cells(lines[k]))
                k += 1
            yield lead, head, rows
            i = k
        else:
            i += 1


def _phase(doc, num):
    if doc in ("01", "02"):
        return 1
    if doc in ("03", "04"):
        return 2
    if doc == "05":
        return 3
    if doc == "06":
        return 2 if num in (57, 58, 59) else 3
    return 4


def _levels(perm):
    """Tách cột Quyền theo dấu chấm phẩy (DDD-04 mục 5.1)."""
    out = []
    for part in perm.split(";"):
        part = part.strip()
        if not part:
            continue
        if ":" in part:
            verbs, subj = part.split(":", 1)
            verbs = [v.strip().lower() for v in verbs.split(",")]
        elif "chỉ xem" in part:
            verbs, subj = [], part
        else:
            verbs, subj = ["*"], part
        out.append({"text": part, "verbs": verbs, "subject": subj.strip(), "state": "role-" + slug(subj)})
    return out


def load():
    scr, fields, err, uc = {}, {}, {}, {}
    for path in sorted(SRS_DIR.glob("SRS-0*.md")):
        doc = path.name[4:6]
        text = path.read_text(encoding="utf-8")
        for lead, head, rows in _tables(text):
            if head[:3] == ["Mã", "Tên", "Mục đích và nội dung chính"]:
                for r in rows:
                    num = int(r[0][4:])
                    scr[r[0]] = {"code": r[0], "name": r[1], "purpose": r[2], "fr": r[3], "perm": r[4],
                                 "phase": int(r[5]) if len(r) > 5 else _phase(doc, num),
                                 "doc": path.name, "levels": _levels(r[4])}
            elif head[:2] == ["STT", "Trường"] and lead.startswith("SCR-"):
                codes = re.findall(r"SCR-\d+", lead.split(",")[0] if " và " not in lead else lead)
                title = lead.rstrip(":")
                for c in codes:
                    fields.setdefault(c, []).append({"title": title, "doc": path.name, "rows": [
                        {"name": r[1], "type": r[2], "req": r[3], "default": r[4], "note": r[5]} for r in rows]})
            elif head[:3] == ["Mã", "Điều kiện phát sinh", "Thông báo cho người dùng"]:
                for r in rows:
                    err[r[0]] = {"code": r[0], "cond": r[1], "msg": r[2], "react": r[3], "action": r[4],
                                 "screens": re.findall(r"SCR-\d+", r[5]), "all": "Mọi màn hình" in r[5], "doc": path.name}
            elif head[:3] == ["Mã", "Tên", "Tác nhân"] and rows and rows[0][0].startswith("UC-"):
                for r in rows:
                    uc[r[0]] = {"code": r[0], "name": r[1], "actor": r[2], "fr": r[4], "doc": path.name}
    return {"scr": scr, "fields": fields, "err": err, "uc": uc}


def field_names(data, code):
    return [r["name"] for t in data["fields"].get(code, []) for r in t["rows"]]


def errs_of(data, code):
    return [e for e in data["err"].values() if code in e["screens"]]


if __name__ == "__main__":
    d = load()
    print(len(d["scr"]), "SCR;", len(d["fields"]), "SCR có bảng trường;", len(d["err"]), "ERR;", len(d["uc"]), "UC")
    for c, s in d["scr"].items():
        print(c, s["phase"], [l["state"] for l in s["levels"]], [(l["verbs"]) for l in s["levels"]], field_names(d, c)[:3])
