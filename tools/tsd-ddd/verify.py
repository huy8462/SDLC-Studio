#!/usr/bin/env python3
"""Rà soát bộ TSD và DDD theo các kiểm tra của cổng 3 (bản dựng tay trước khi có sản phẩm)."""
import re, sys, glob, os, yaml
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def rd(p): return open(os.path.join(R, p), encoding='utf-8').read()
srs = {p: rd(p) for p in sorted(glob.glob('docs/SRS/*.md', root_dir=R) and ['docs/SRS/'+f for f in os.listdir(os.path.join(R,'docs/SRS')) if f.endswith('.md')])}
ddd = {p: rd(p) for p in ['docs/DDD/'+f for f in sorted(os.listdir(os.path.join(R,'docs/DDD'))) if f.endswith('.md')]}
tsd = {p: rd(p) for p in ['docs/TSD/'+f for f in sorted(os.listdir(os.path.join(R,'docs/TSD'))) if f.endswith('.md')]}
allsrs = '\n'.join(srs.values()); allddd = '\n'.join(ddd.values()); alltsd = '\n'.join(tsd.values())
bad = []
def chk(name, ok, detail=''):
    print(('ĐẠT   ' if ok else 'KHÔNG ') + name + (' : ' + str(detail) if detail and not ok else ''))
    if not ok: bad.append(name)
# 1. UC và sơ đồ tuần tự
srs_uc = set(re.findall(r'\bUC-\d+\.\d+\b', allsrs))
seq = re.findall(r'sdlc:diagram type=sequence ref=(UC-\d+\.\d+)', allddd)
chk('Mỗi UC của SRS có đúng một sơ đồ tuần tự (%d UC)' % len(srs_uc), set(seq) == srs_uc and len(seq) == len(set(seq)),
    {'thiếu': sorted(srs_uc - set(seq)), 'thừa': sorted(set(seq) - srs_uc), 'trùng': sorted({u for u in seq if seq.count(u) > 1})})
# 2. Khối mermaid ngay sau chỉ dẫn sơ đồ
n_dir = len(re.findall(r'<!-- sdlc:diagram [^>]*-->', allddd + alltsd))
n_ok = len(re.findall(r'<!-- sdlc:diagram [^>]*-->\s*\n+(?:<!-- GEN:ER:BEGIN -->\s*\n+)?```mermaid', allddd + alltsd))
chk('Mỗi chỉ dẫn sơ đồ đi kèm khối mermaid (%d)' % n_dir, n_dir == n_ok, (n_dir, n_ok))
# 3. Mã lỗi, mã CHK, FR, NFR, SCR, API dùng trong TSD/DDD đều có trong SRS
for pat, nm in [(r'\bERR-[A-Z0-9]+-\d+\b', 'ERR'), (r'\bCHK-[A-Z0-9]+-\d+\b', 'CHK'), (r'\bFR-[A-Z0-9]+-\d+\b', 'FR'),
                (r'\bNFR-\d\d\b', 'NFR'), (r'\bSCR-\d+\b', 'SCR'), (r'\bAPI-\d+\b', 'API'), (r'\bBR-[A-Z0-9]+-\d+\b', 'BR')]:
    s = set(re.findall(pat, allsrs)); u = set(re.findall(pat, allddd + alltsd + rd('docs/DDD/api/openapi.yaml') + rd('docs/DDD/api/integrations.yaml')))
    chk('Mã %s dùng trong TSD, DDD đều có trong SRS (%d/%d)' % (nm, len(u & s), len(s)), u <= s, sorted(u - s)[:20])
# 4. CHK của SRS đều có cách hiện thực trong DDD
s = set(re.findall(r'\bCHK-[A-Z0-9]+-\d+\b', allsrs)); u = set(re.findall(r'\bCHK-[A-Z0-9]+-\d+\b', allddd))
chk('Mọi CHK của SRS có trong DDD (%d)' % len(s), s <= u, sorted(s - u))
s = set(re.findall(r'\bERR-[A-Z0-9]+-\d+\b', allsrs)); u = set(re.findall(r'\bERR-[A-Z0-9]+-\d+\b', allddd + rd('docs/DDD/api/openapi.yaml')+ rd('docs/DDD/api/integrations.yaml')))
chk('Mọi ERR của SRS được dùng trong DDD (%d)' % len(s), s <= u, sorted(s - u))
# 5. ADR, CMP
adr = set(re.findall(r'^#+ (ADR-\d{3})', tsd['docs/TSD/TSD-ADR.vi.md'], re.M))
u = set(re.findall(r'\bADR-\d{3}\b', allddd + alltsd + rd('docs/DDD/api/openapi.yaml') + rd('docs/DDD/api/integrations.yaml')))
chk('Tham chiếu ADR đều tồn tại (%d ADR)' % len(adr), u <= adr, sorted(u - adr))
cmp_decl = set(re.findall(r'\|\s*(CMP-\d{2})\s*\|', tsd['docs/TSD/TSD-SDLC-Studio.vi.md']))
u = set(re.findall(r'\bCMP-\d{2}\b', allddd + alltsd))
chk('Tham chiếu CMP đều tồn tại (%d CMP)' % len(cmp_decl), u <= cmp_decl, sorted(u - cmp_decl))
# 6. Gán yêu cầu
g = tsd['docs/TSD/TSD-gan-yeu-cau.vi.md']
frs = set(re.findall(r'^\| (FR-[A-Z0-9]+-\d+) \|', allsrs, re.M)); nfrs = set(re.findall(r'\bNFR-\d\d\b', allsrs))
rows = {m.group(1): m.group(0) for m in re.finditer(r'^\|\s*((?:FR-[A-Z0-9]+-\d+|NFR-\d\d))\s*\|.*$', g, re.M)}
chk('Mỗi FR được gán thành phần (%d)' % len(frs), frs <= set(rows) and all('CMP-' in rows[f] for f in frs & set(rows)), sorted(frs - set(rows)))
t = tsd['docs/TSD/TSD-SDLC-Studio.vi.md']; sec = t[t.index('### 8.2.'):t.index('## 9. ')]
nrows = {m.group(1): m.group(0) for m in re.finditer(r'^\| (NFR-\d\d) \|.*$', sec, re.M)}
chk('Mỗi NFR có thành phần và ADR (%d)' % len(nfrs), nfrs == set(nrows) and all('CMP-' in r and 'ADR-' in r for r in nrows.values()), sorted(nfrs - set(nrows)))
# 7. YAML
try:
    oa = yaml.safe_load(rd('docs/DDD/api/openapi.yaml')); ig = yaml.safe_load(rd('docs/DDD/api/integrations.yaml'))
    ops = [o for p in oa['paths'].values() for k, o in p.items() if k in ('get', 'post', 'put', 'patch', 'delete')]
    ids = [o['operationId'] for o in ops]
    chk('openapi.yaml hợp lệ, operationId không trùng (%d điểm cuối)' % len(ops), len(ids) == len(set(ids)))
    refs = set(re.findall(r"#/components/schemas/([A-Za-z0-9_]+)", rd('docs/DDD/api/openapi.yaml')))
    chk('Tham chiếu lược đồ trong openapi.yaml đều tồn tại', refs <= set(oa['components']['schemas']), sorted(refs - set(oa['components']['schemas'])))
    apis = set(re.findall(r'\bAPI-\d+\b', rd('docs/DDD/api/integrations.yaml')))
    chk('integrations.yaml phủ 13 API của SRS', apis == set(re.findall(r'\bAPI-\d+\b', allsrs)), apis)
    import jsonschema
    jsonschema.validate(ig, __import__('json').load(open(os.path.join(R, 'tools/tsd-ddd/integrations.schema.json'), encoding='utf-8')))
    viol = []
    def walk(node, path, inprops):
        if isinstance(node, dict):
            if inprops:
                for k, v in node.items():
                    if isinstance(v, dict) and '$ref' not in v:
                        a, b = 'x-srs-field' in v, v.get('x-technical') is True and 'x-adr' in v
                        if a == b: viol.append(path + '.' + k)
                    walk(v, path + '.' + k, False)
            else:
                for k, v in node.items(): walk(v, path + '.' + k, k == 'properties')
        elif isinstance(node, list):
            for i, v in enumerate(node): walk(v, path, False)
    for c in ig['contracts']:
        for o in c['operations']:
            if 'x-srs-field' in o or (o.get('x-technical') is True and 'x-adr' in o): continue
            for part in ('input', 'output'):
                sch = o.get(part) or {}
                if isinstance(sch, dict) and 'properties' in sch:
                    for k, v in sch['properties'].items():
                        if isinstance(v, dict):
                            a, b = 'x-srs-field' in v, v.get('x-technical') is True and 'x-adr' in v
                            if a == b: viol.append('%s.%s.%s' % (o['operationId'], part, k))
    chk('integrations.yaml đúng lược đồ; mỗi thuộc tính có x-srs-field hoặc x-technical kèm x-adr', not viol, viol)
except Exception as e:
    chk('YAML đọc được', False, e)
# 8. Liên kết nội bộ
miss = []
for p, t in {**ddd, **tsd}.items():
    for l in re.findall(r'\]\(([^)#\s]+)(?:#[^)]*)?\)', t):
        if l.startswith('http'): continue
        if not os.path.exists(os.path.normpath(os.path.join(R, os.path.dirname(p), l))): miss.append((p, l))
chk('Liên kết nội bộ đều trỏ tới tệp có thật', not miss, miss[:10])
# 9. Khối sinh tự động không rỗng, ký tự lạ
empty = [p for p, t in ddd.items() if re.search(r'<!-- GEN:[A-Z]+:BEGIN -->\s*<!-- GEN:[A-Z]+:END -->', t)]
chk('Khối sinh tự động không rỗng', not empty, empty)
odd = [p for p, t in {**ddd, **tsd}.items() if re.search('[—–�]', t)]
chk('Không có gạch dài hay ký tự lỗi', not odd, odd)
fences = [p for p, t in {**ddd, **tsd}.items() if t.count('```') % 2]
chk('Khối mã đóng mở đủ', not fences, fences)
print('\nKết quả:', 'ĐẠT tất cả' if not bad else '%d kiểm tra không đạt' % len(bad)); sys.exit(1 if bad else 0)
