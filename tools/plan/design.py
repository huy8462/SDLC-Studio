"""Đọc thiết kế đã ký (SRS, TSD, DDD) thành dữ liệu có cấu trúc cho kế hoạch triển khai."""
import re, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def rd(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f: return f.read()

def expand(codes):
    """'ERR-PRJ-01..04, FR-X-1' -> danh sách mã."""
    out = []
    for c in [x.strip() for x in codes.split(',') if x.strip() and x.strip() != '-']:
        m = re.match(r'^(.*-)(\d+)\.\.(\d+)$', c)
        if m:
            w = len(m.group(2))
            out += [f"{m.group(1)}{i:0{w}d}" for i in range(int(m.group(2)), int(m.group(3)) + 1)]
        else: out.append(c)
    return out

def load_frs():
    frs = {}
    for line in rd('docs/TSD/TSD-gan-yeu-cau.vi.md').split('## 4.')[0].splitlines():
        m = re.match(r'^\| (FR-[A-Z0-9]+-\d+) \| (\d)[^|]*\| (CMP-\d+) \| ([^|]*)\| (.*) \|$', line)
        if m:
            frs[m.group(1)] = dict(code=m.group(1), phase=int(m.group(2)), cmp=m.group(3),
                                   also=expand(m.group(4)), text=m.group(5).strip())
    return frs

def load_cmps():
    cmps = {}
    for line in rd('docs/TSD/TSD-SDLC-Studio.vi.md').splitlines():
        m = re.match(r'^\| (CMP-\d+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| `([^`]+)` \| ([^|]+) \| (\d) \|(?: [^|]* \|)?$', line)
        if m: cmps[m.group(1)] = dict(code=m.group(1), name=m.group(2).strip(), pkg=m.group(5), phase=int(m.group(7)))
    return cmps

def load_endpoints():
    eps, ddd, group = [], None, None
    for line in rd('tools/tsd-ddd/spec/endpoints.txt').splitlines():
        if line.startswith('#!') or not line.strip(): continue
        if line.startswith('== '): ddd = line[3:].strip(); continue
        if line.startswith('## '): group = line[3:].strip(); continue
        p = [x.strip() for x in line.split(' | ')]
        method, path = p[0].split(' ', 1)
        eps.append(dict(method=method, path=path, op=p[1], desc=p[2], scr=expand(p[3]), fr=expand(p[4]),
                        cmp=p[5], inp=p[6], out=p[7], err=expand(p[8]) if len(p) > 8 else [], ddd=ddd, group=group))
    return eps

def load_entities():
    ents, ddd, cur = {}, None, None
    for line in rd('tools/tsd-ddd/spec/entities.txt').splitlines():
        if line.startswith('#!') or not line.strip(): continue
        if line.startswith('== '): ddd = line[3:].strip(); continue
        if line.startswith('## '):
            p = [x.strip() for x in line[3:].split(' | ')]
            cur = dict(name=p[0], vi=p[1], store=p[2], cmp=p[3], ddd=ddd, fields=[])
            ents[p[0]] = cur; continue
        p = [x.strip() for x in line.split(' | ')]
        if cur and len(p) >= 2: cur['fields'].append((p[0], p[1]))
    return ents

def fr_list(text):
    """'FR-S6-01 đến 05, FR-S6-19' -> danh sách mã FR."""
    out = []
    for part in text.split(','):
        m = re.search(r'(FR-[A-Z0-9]+-)(\d+) đến (?:FR-[A-Z0-9]+-)?(\d+)', part)
        if m:
            w = len(m.group(2))
            out += [f"{m.group(1)}{i:0{w}d}" for i in range(int(m.group(2)), int(m.group(3)) + 1)]
        else:
            out += re.findall(r'FR-[A-Z0-9]+-\d+', part)
    return out

def load_scrs(frs):
    """Pha của SCR: cột Pha ở SRS-00; ở SRS-01 đến SRS-08 là pha nhỏ nhất của các FR trong cột FR."""
    scrs = {}
    for f in sorted(os.listdir(os.path.join(ROOT, 'docs/SRS'))):
        if not re.match(r'SRS-0\d', f) or f.endswith('.en.md'): continue
        for line in rd('docs/SRS/' + f).splitlines():
            c = [x.strip() for x in line.strip().strip('|').split(' | ')]
            if len(c) >= 5 and re.match(r'^SCR-\d+$', c[0]) and c[0] not in scrs:
                fl = [x for x in fr_list(c[3]) if x in frs]
                if not fl: continue
                phase = int(c[5]) if len(c) > 5 and c[5].isdigit() else min(frs[x]['phase'] for x in fl)
                scrs[c[0]] = dict(code=c[0], name=c[1], srs=f[:6], fr=fl, phase=phase)
    return scrs

def load_apis():
    apis = {}
    for line in rd('docs/SRS/SRS-SDLC-Studio-tong-quan.vi.md').splitlines():
        m = re.match(r'^\| ([^|]+) \| ([^|]+) \| ([^|]+) \| (API-\d+) \| (\d) \|$', line)
        if m: apis[m.group(4)] = dict(code=m.group(4), name=m.group(1).strip(), what=m.group(3).strip(), phase=int(m.group(5)))
    # Dòng "CI của dự án" gộp ba API và ghi pha "0, 1": API-03 và phần lỗi truy vết của API-05 ở Pha 0, API-04 ở Pha 1.
    apis['API-03'] = dict(code='API-03', name='Lệnh kiểm tra truy vết', what='CI gọi vào qua dòng lệnh', phase=0)
    apis['API-04'] = dict(code='API-04', name='Lệnh chạy cổng', what='CI gọi vào qua dòng lệnh', phase=1)
    apis['API-05'] = dict(code='API-05', name='Lệnh chạy bộ đề đánh giá', what='CI gọi vào qua dòng lệnh', phase=0)
    return dict(sorted(apis.items()))

def load_brs():
    out = set()
    for d in ('docs/BRD', 'docs/SRS'):
        for f in os.listdir(os.path.join(ROOT, d)):
            if f.endswith('.md'): out |= set(re.findall(r'BR-[A-Z0-9]+-\d+', rd(d + '/' + f)))
    return out

def refs_in(text, names):
    return {n for n in re.findall(r'[A-Z][A-Za-z0-9]+', text) if n in names}
