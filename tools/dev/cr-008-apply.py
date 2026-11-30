"""Áp đề xuất của yêu cầu thay đổi số 8 lên tệp nguồn chưa chuyển (.md). Chỉ chạy sau khi chủ sản phẩm duyệt. Dùng: python3 tools/dev/cr-008-apply.py <repo>"""
import re, sys, os
R = sys.argv[1]
def P(p): return os.path.join(R, p)
def rd(p): return open(P(p), encoding='utf8').read()
def wr(p, s): open(P(p), 'w', encoding='utf8').write(s)

SRS = {k: f'docs/SRS/{v}.md' for k, v in {
 'COR': 'SRS-00-loi-va-nen-tang-web', 'S1': 'SRS-01-nghien-cuu-thi-truong-va-brd',
 'S2': 'SRS-02-phan-tich-nghiep-vu-va-srs', 'S3': 'SRS-03-danh-gia-ky-thuat-tsd-ddd',
 'S4': 'SRS-04-thiet-ke-ui-ux-va-prototype', 'S5': 'SRS-05-lap-trinh',
 'S6': 'SRS-06-kiem-thu-sit-uat', 'S7': 'SRS-07-ha-tang-performance-pentest-go-live',
 'S8': 'SRS-08-tai-lieu-van-hanh-va-huong-dan-su-dung'}.items()}
FR_FILE = lambda fr: SRS['COR'] if re.match(r'FR-(PRJ|DOC|TRC|GAT|PUB|CHG|AIC|EVL)-', fr) else SRS[fr.split('-')[1]]

# 1. FR dẫn tới BR, API (quy ước sẵn có: mã đặt trong ngoặc ở cuối câu phát biểu FR)
FR_ADD = {
 'FR-PUB-07': ['BR-COR-08'], 'FR-GAT-13': ['BR-COR-26'], 'FR-AIC-05': ['BR-COR-27'],
 'FR-AIC-01': ['API-01'], 'FR-PRJ-02': ['API-02'],
 'FR-S1-04': ['BR-S1-01', 'BR-S1-22'], 'FR-S1-12': ['BR-S1-03', 'BR-S1-04'],
 'FR-S1-16': ['BR-S1-05'], 'FR-S1-06': ['BR-S1-23'],
 'FR-S2-04': ['BR-S2-01'], 'FR-S2-06': ['BR-S2-02'], 'FR-S2-07': ['BR-S2-03'],
 'FR-S2-08': ['BR-S2-04'], 'FR-S2-09': ['BR-S2-04'], 'FR-S2-02': ['BR-S2-05'], 'FR-S2-13': ['BR-S2-23'],
 'FR-S3-06': ['BR-S3-01', 'BR-S3-02', 'BR-S3-24'], 'FR-S3-09': ['BR-S3-03'], 'FR-S3-05': ['BR-S3-04'],
 'FR-S3-03': ['BR-S3-05', 'BR-S3-22'], 'FR-S3-01': ['BR-S3-06'],
 'FR-S4-06': ['BR-S4-01', 'BR-S4-02'], 'FR-S4-04': ['BR-S4-03'], 'FR-S4-01': ['BR-S4-04'],
 'FR-S4-09': ['BR-S4-05', 'BR-S4-06', 'BR-S4-23'], 'FR-S4-08': ['BR-S4-24'],
 'FR-S5-06': ['BR-S5-01', 'BR-S5-21'], 'FR-S5-17': ['BR-S5-02'], 'FR-S5-08': ['BR-S5-03', 'API-09'],
 'FR-S5-09': ['BR-S5-04'], 'FR-S5-15': ['BR-S5-05', 'BR-S5-23'], 'FR-S5-07': ['BR-S5-06'],
 'FR-S5-20': ['BR-S5-09'], 'FR-S5-01': ['BR-S5-22'], 'FR-S5-10': ['BR-S5-24', 'API-09'], 'FR-S5-19': ['BR-S5-27'],
 'FR-S6-06': ['BR-S6-01'], 'FR-S6-10': ['BR-S6-02', 'BR-S6-25'], 'FR-S6-11': ['BR-S6-06'],
 'FR-S6-12': ['BR-S6-07'], 'FR-S6-08': ['BR-S6-24'],
 'FR-S7-05': ['BR-S7-04'], 'FR-S7-11': ['BR-S7-07'], 'FR-S7-07': ['BR-S7-21', 'BR-S7-22', 'API-12'],
 'FR-S7-04': ['API-11'],
 'FR-S8-16': ['BR-S8-01', 'BR-S8-24'], 'FR-S8-03': ['BR-S8-02'], 'FR-S8-08': ['BR-S8-03'],
 'FR-S8-04': ['BR-S8-05'], 'FR-S8-06': ['BR-S8-06'], 'FR-S8-05': ['BR-S8-24'],
 'FR-S8-10': ['BR-S8-25'], 'FR-S8-12': ['BR-S8-26'],
}
def cells(line): return line.strip()[1:-1].split('|')
def join(c): return '|' + '|'.join(c) + '|'
for fr, codes in FR_ADD.items():
    f = FR_FILE(fr); s = rd(f).split('\n')
    hit = [i for i, l in enumerate(s) if l.startswith(f'| {fr} |')]
    assert len(hit) == 1, (fr, f, hit)
    c = cells(s[hit[0]]); text = c[1].rstrip()
    missing = [x for x in codes if x not in text]
    if text.endswith(')') and re.search(r'\((?:[A-Z]+-[A-Z0-9-]+(?:, )?)+\)$', text):
        c[1] = text[:-1] + ', ' + ', '.join(missing) + ') '
    else:
        c[1] = text + ' (' + ', '.join(missing) + ') '
    s[hit[0]] = join(c); wr(f, '\n'.join(s))

# 2. Nguồn của NFR
NFR_SRC = {
 'NFR-01': 'BRQ-COR-12', 'NFR-02': 'BRQ-COR-14', 'NFR-03': 'BRQ-COR-15', 'NFR-04': 'BRQ-COR-05',
 'NFR-05': 'BRQ-COR-16', 'NFR-06': 'BRQ-COR-06', 'NFR-07': 'BO-07', 'NFR-08': 'BO-07',
 'NFR-09': 'BRQ-COR-15', 'NFR-10': 'BRQ-COR-03', 'NFR-11': 'BRQ-COR-31', 'NFR-12': 'BRQ-COR-26',
 'NFR-13': 'BRQ-COR-53', 'NFR-14': 'BRQ-COR-15', 'NFR-15': 'BO-04', 'NFR-16': 'BRQ-COR-15',
 'NFR-17': 'BRQ-COR-15', 'NFR-18': 'BRQ-COR-15', 'NFR-19': 'BRQ-COR-31', 'NFR-20': 'BRQ-COR-02',
}
def add_col(lines, i_head, name, value_of):
    """Thêm cột cuối cho bảng có dòng tiêu đề ở i_head."""
    lines[i_head] = lines[i_head] + f' {name} |'
    lines[i_head + 1] = lines[i_head + 1] + '---|'
    j = i_head + 2
    while j < len(lines) and lines[j].startswith('|'):
        lines[j] = lines[j] + f' {value_of(cells(lines[j])[0].strip())} |'; j += 1
    return j
def head_before(lines, code):
    i = next(k for k, l in enumerate(lines) if l.startswith(f'| {code} |'))
    while not lines[i - 1].startswith('|---'): i -= 1
    return i - 2
f = 'docs/BRD/BRD-SDLC-Studio-tong-quan.md'; s = rd(f).split('\n')
add_col(s, head_before(s, 'NFR-01'), 'Nguồn', lambda c: NFR_SRC[c]); wr(f, '\n'.join(s))

# 3. Tách bảng lặp lại: phần đầu thành bảng tra, phần sau giữ khai báo
def split_after(f, last, intro):
    s = rd(f).split('\n'); h = head_before(s, last)
    k = next(i for i, l in enumerate(s) if l.startswith(f'| {last} |'))
    s[k + 1:k + 1] = ['', intro, '', s[h], s[h + 1]]
    wr(f, '\n'.join(s)); return s
f = 'docs/SRS/SRS-SDLC-Studio-tong-quan.md'
split_after(f, 'NFR-08', 'NFR do SRS bổ sung:')
s = rd(f).split('\n'); add_col(s, head_before(s, 'NFR-09'), 'Nguồn', lambda c: NFR_SRC[c])
add_col(s, head_before(s, 'NFR-01'), 'Nguồn', lambda c: NFR_SRC[c]); wr(f, '\n'.join(s))
split_after(SRS['COR'], 'BR-COR-04', 'Quy tắc bổ sung của SRS-00:')

# 4. Cột FR được gán của bảng CMP trong TSD, lấy từ mục 4 của bảng gán yêu cầu
g = rd('docs/TSD/TSD-gan-yeu-cau.md').split('\n')
gi = head_before(g, 'CMP-01'); FRS = {}
j = gi + 2
while j < len(g) and g[j].startswith('|'):
    c = [x.strip() for x in cells(g[j])]; FRS[c[0]] = c[3]; j += 1
f = 'docs/TSD/TSD-SDLC-Studio.md'; s = rd(f).split('\n')
add_col(s, head_before(s, 'CMP-01'), 'FR được gán', lambda c: FRS[c]); wr(f, '\n'.join(s))

# 5. Mã ví dụ trong dấu huyền; mã CR viết bằng lời
def sub(f, line_re, pairs):
    s = rd(f).split('\n'); n = 0
    for i, l in enumerate(s):
        if re.search(line_re, l):
            for a, b in pairs:
                if a in l: l = re.sub(r'(?<!`)\b' + re.escape(a) + r'\b(?!`)', b, l); n += 1
            s[i] = l
    assert n, (f, line_re); wr(f, '\n'.join(s))
tick = lambda *cs: [(c, f'`{c}`') for c in cs]
sub('docs/BRD/BRD-00-loi-va-nen-tang-web.md', r'ví dụ FR-BAL-03', tick('FR-BAL-03'))
sub(SRS['S2'], r'^\| BR-S2-22 \|', tick('FR-BAL-03', 'FR-BAL-04', 'BR-BAL-02'))
sub(SRS['S8'], r'^\| BR-S8-2[1-6] \|', tick('OPS-05', 'OPS-06', 'UG-03', 'UG-05', 'UG-07', 'FR-ORD-03', 'REL-1.1'))
sub('docs/DDD/DDD-08-tai-lieu-van-hanh-va-huong-dan-su-dung.md', r'Ví dụ của SRS: 2 ngôn ngữ', tick('UG-03'))
sub('docs/TSD/TSD-SDLC-Studio.md', r'CR-004', [('CR-004', 'yêu cầu thay đổi số 4')])

# 6. Bộ sinh kế hoạch đọc bảng CMP của TSD: cho phép cột "FR được gán" ở cuối
f = 'tools/plan/design.py'; s = rd(f)
old = r"""`([^`]+)` \| ([^|]+) \| (\d) \|$'"""
assert s.count(old) == 1
wr(f, s.replace(old, r"""`([^`]+)` \| ([^|]+) \| (\d) \|(?: [^|]* \|)?$'"""))
