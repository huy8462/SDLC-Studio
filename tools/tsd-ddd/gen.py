#!/usr/bin/env python3
"""Sinh các phần lặp lại của bộ TSD, DDD từ một nguồn:

- docs/TSD/TSD-gan-yeu-cau.vi.md  : bảng gán FR vào CMP, đọc bảng FR của docs/SRS
- docs/DDD/api/openapi.yaml    : từ spec/entities.txt và spec/endpoints.txt
- các khối <!-- GEN:xxx:BEGIN --> ... <!-- GEN:xxx:END --> trong docs/DDD/*.md

Chạy: python3 tools/tsd-ddd/gen.py   (từ gốc repo)
"""
import re, glob, os, sys, json
import yaml

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRS = os.path.join(ROOT, 'docs', 'SRS')
TSD = os.path.join(ROOT, 'docs', 'TSD')
DDD = os.path.join(ROOT, 'docs', 'DDD')
SPEC = os.path.join(os.path.dirname(__file__), 'spec')


def read(p):
    return open(p, encoding='utf-8').read()


def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)


# ---------------------------------------------------------------- SRS
def srs_frs():
    out = []
    for f in sorted(glob.glob(os.path.join(SRS, 'SRS-0*.md'))):
        t = read(f)
        sec = re.search(r'\n## 4\. .*?(?=\n## 5\. )', t, re.S).group(0)
        for l in sec.split('\n'):
            m = re.match(r'\| (FR-[A-Z0-9]+-\d+) \| (.*) \|\s*$', l)
            if m:
                cells = [c.strip() for c in m.group(2).split(' | ')]
                out.append(dict(code=m.group(1), text=cells[0], brq=cells[1], prio=cells[2],
                                phase=cells[3], doc=os.path.basename(f)[:6]))
    return out


DEFAULT = {'PRJ': [5], 'DOC': [1], 'TRC': [3], 'GAT': [4], 'CHG': [10], 'EVL': [12],
           'S1': [21], 'S2': [22], 'S3': [23], 'S4': [24], 'S5': [25], 'S6': [26], 'S7': [27], 'S8': [28]}
# Ghi đè: thay toàn bộ (=) hoặc thêm (+)
OVERRIDE = {
    'FR-PRJ-03': '+2', 'FR-PRJ-05': '+11', 'FR-PRJ-08': '+13',
    'FR-DOC-02': '+16', 'FR-DOC-03': '+2', 'FR-DOC-04': '+4', 'FR-DOC-07': '+4', 'FR-DOC-08': '+2',
    'FR-TRC-04': '+17', 'FR-TRC-06': '+16', 'FR-TRC-08': '+8',
    'FR-GAT-06': '+6', 'FR-GAT-07': '+6', 'FR-GAT-15': '+17', 'FR-GAT-16': '+2', 'FR-GAT-17': '+11',
    'FR-PUB-01': '=8', 'FR-PUB-02': '=8', 'FR-PUB-03': '=8', 'FR-PUB-04': '=8', 'FR-PUB-05': '=8',
    'FR-PUB-06': '=9,6', 'FR-PUB-07': '=9', 'FR-PUB-08': '=9', 'FR-PUB-09': '=16,13', 'FR-PUB-10': '=9,6',
    'FR-CHG-02': '+3', 'FR-CHG-05': '+4', 'FR-CHG-06': '+4', 'FR-CHG-07': '+1',
    'FR-AIC-01': '=7,13', 'FR-AIC-02': '=7', 'FR-AIC-03': '=13', 'FR-AIC-04': '=7,5', 'FR-AIC-05': '=6',
    'FR-AIC-06': '=6,15', 'FR-AIC-07': '=6', 'FR-AIC-08': '=11', 'FR-AIC-09': '=11', 'FR-AIC-10': '=7,14',
    'FR-AIC-11': '=6',
    'FR-EVL-02': '+17',
    'FR-S1-06': '+20', 'FR-S1-15': '+7',
    'FR-S2-09': '+8', 'FR-S2-11': '+8,19', 'FR-S2-12': '+6', 'FR-S2-15': '+6',
    'FR-S3-12': '+6', 'FR-S3-14': '+6',
    'FR-S4-05': '+15', 'FR-S4-07': '+19', 'FR-S4-08': '+19', 'FR-S4-10': '+6',
    'FR-S5-04': '+6,7', 'FR-S5-05': '+2', 'FR-S5-06': '+2', 'FR-S5-08': '+18', 'FR-S5-09': '+18',
    'FR-S5-10': '+18', 'FR-S5-18': '+6', 'FR-S5-20': '+3', 'FR-S5-22': '+3,10',
    'FR-S6-07': '+19,20', 'FR-S6-08': '+19,20', 'FR-S6-12': '+19,20', 'FR-S6-15': '+8',
    'FR-S7-04': '+18', 'FR-S7-05': '+18', 'FR-S7-07': '+18', 'FR-S7-12': '+8', 'FR-S7-14': '+18',
    'FR-S7-16': '+18', 'FR-S7-20': '+18',
    'FR-S8-08': '+19', 'FR-S8-09': '+19', 'FR-S8-11': '+19', 'FR-S8-12': '+8', 'FR-S8-13': '+19',
    'FR-S8-14': '+18',
}


def assign(code):
    grp = code.split('-')[1]
    base = list(DEFAULT.get(grp, []))
    ov = OVERRIDE.get(code)
    if ov:
        nums = [int(x) for x in ov[1:].split(',')]
        base = nums if ov[0] == '=' else base + nums
    assert base, code
    return base


def cmp_names():
    t = read(os.path.join(TSD, 'TSD-SDLC-Studio.vi.md'))
    return {m.group(1): m.group(2) for m in re.finditer(r'^\| (CMP-\d\d) \| ([^|]+) \|', t, re.M)}


def nfr_assign():
    t = read(os.path.join(TSD, 'TSD-SDLC-Studio.vi.md'))
    sec = t[t.index('### 8.2.'):t.index('## 9. ')]
    out = {}
    for m in re.finditer(r'^\| (NFR-\d\d) \| ([^|]+) \| ([^|]+) \|', sec, re.M):
        out[m.group(1)] = (re.findall(r'CMP-\d\d', m.group(2)), re.findall(r'ADR-\d\d\d', m.group(3)))
    return out


def gen_assign():
    frs = srs_frs()
    names = cmp_names()
    nfr = nfr_assign()
    per_cmp = {c: [] for c in names}
    lines = []
    cur = None
    for fr in frs:
        cmps = ['CMP-%02d' % n for n in assign(fr['code'])]
        for c in cmps:
            per_cmp[c].append(fr['code'])
        if fr['doc'] != cur:
            cur = fr['doc']
            lines.append('')
            lines.append('### %s' % cur)
            lines.append('')
            lines.append('| FR | Pha | CMP chính | CMP cùng tham gia | Tóm tắt yêu cầu |')
            lines.append('|---|---|---|---|---|')
        text = re.sub(r'\s*\(chờ xác nhận, Open item \d+\)', '', fr['text'])
        short = text if len(text) <= 110 else text[:107].rsplit(' ', 1)[0] + ' ...'
        lines.append('| %s | %s | %s | %s | %s |' % (fr['code'], fr['phase'], cmps[0], ', '.join(cmps[1:]) or '', short))
    per_nfr = {c: [] for c in names}
    for n, (cs, _) in nfr.items():
        for c in cs:
            per_nfr[c].append(n)
    rev = ['| CMP | Tên | Số FR | FR | NFR |', '|---|---|---|---|---|']
    empty = []
    for c in sorted(names):
        if not per_cmp[c] and not per_nfr[c]:
            empty.append(c)
        rev.append('| %s | %s | %d | %s | %s |' % (c, names[c], len(per_cmp[c]), compress(per_cmp[c]), ', '.join(per_nfr[c])))
    by_phase = {}
    for fr in frs:
        ph = fr['phase'][0]
        by_phase[ph] = by_phase.get(ph, 0) + 1
    head = read(os.path.join(SPEC, 'assign-head.md'))
    body = head.replace('{{N_FR}}', str(len(frs))).replace('{{N_CMP}}', str(len(names))) \
        .replace('{{N_NFR}}', str(len(nfr))).replace('{{EMPTY}}', str(len(empty))) \
        .replace('{{BY_PHASE}}', '; '.join('Pha %s: %d FR' % (k, v) for k, v in sorted(by_phase.items()))) \
        .replace('{{FR_TABLE}}', '\n'.join(lines).strip()).replace('{{CMP_TABLE}}', '\n'.join(rev))
    write(os.path.join(TSD, 'TSD-gan-yeu-cau.vi.md'), body)
    return frs, names, nfr, per_cmp, empty


def compress(codes):
    """FR-PRJ-01, FR-PRJ-02, FR-PRJ-03 -> FR-PRJ-01 đến 03"""
    out, i = [], 0
    while i < len(codes):
        j = i
        pre, num = codes[i].rsplit('-', 1)
        while j + 1 < len(codes) and codes[j + 1].rsplit('-', 1)[0] == pre and int(codes[j + 1].rsplit('-', 1)[1]) == int(codes[j].rsplit('-', 1)[1]) + 1:
            j += 1
        if j - i >= 2:
            out.append('%s đến %s' % (codes[i], codes[j].rsplit('-', 1)[1]))
        else:
            out.extend(codes[i:j + 1])
        i = j + 1
    return ', '.join(out)


# ---------------------------------------------------------------- entities
def parse_entities():
    ents, doc = [], None
    for raw in read(os.path.join(SPEC, 'entities.txt')).split('\n'):
        l = raw.rstrip()
        if not l or l.startswith('#!'):
            continue
        if l.startswith('== '):
            doc = l[3:].strip()
        elif l.startswith('## '):
            p = [x.strip() for x in l[3:].split('|')]
            ents.append(dict(doc=doc, name=p[0], vi=p[1], store=p[2], cmp=p[3], note=p[4] if len(p) > 4 else '', fields=[]))
        else:
            p = [x.strip() for x in l.split('|')]
            assert len(p) == 5, l
            ents[-1]['fields'].append(dict(name=p[0], type=p[1], req=p[2] == 'M', cons=p[3], desc=p[4]))
    return ents


def js_type(t, names):
    if t.startswith('list:'):
        return {'type': 'array', 'items': js_type(t[5:], names)}
    if t.startswith('enum['):
        return {'type': 'string', 'enum': [x.strip() for x in t[5:-1].split(',')]}
    if t.startswith('ref:'):
        return {'type': 'string', 'description': 'Khóa của ' + t[4:]}
    if t in names:
        return {'$ref': '#/components/schemas/' + t}
    return {
        'string': {'type': 'string'}, 'text': {'type': 'string'}, 'integer': {'type': 'integer'},
        'number': {'type': 'number'}, 'boolean': {'type': 'boolean'},
        'datetime': {'type': 'string', 'format': 'date-time'}, 'date': {'type': 'string', 'format': 'date'},
        'commit': {'type': 'string', 'pattern': '^[0-9a-f]{40}$'},
        'code': {'type': 'string', 'pattern': '^[A-Z]{2,4}(-[A-Z0-9]+)?-[0-9]+(\\.[0-9]+)?$'},
        'path': {'type': 'string'}, 'url': {'type': 'string', 'format': 'uri'},
        'hash': {'type': 'string', 'pattern': '^[0-9a-f]{64}$'}, 'object': {'type': 'object'},
        'decimal': {'type': 'string', 'pattern': '^-?[0-9]+(\\.[0-9]+)?$'},
    }[t]


def ent_md(e):
    L = ['#### %s (`%s`)' % (e['vi'], e['name']), '']
    L.append('Nơi lưu: %s. Thành phần quản lý: %s.%s' % (e['store'], e['cmp'], (' ' + e['note']) if e['note'] else ''))
    L += ['', '| Thuộc tính | Kiểu | Bắt buộc | Ràng buộc | Mô tả |', '|---|---|---|---|---|']
    for f in e['fields']:
        L.append('| `%s` | %s | %s | %s | %s |' % (f['name'], f['type'].replace('|', '/'), 'M' if f['req'] else 'O', f['cons'] or '', f['desc']))
    return '\n'.join(L)


def er_md(ents, allnames):
    L = ['```mermaid', 'erDiagram']
    names = {e['name'] for e in ents}
    seen = set()
    for e in ents:
        for f in e['fields']:
            t = f['type']
            many = t.startswith('list:')
            if many:
                t = t[5:]
            tgt = t[4:] if t.startswith('ref:') else (t if t in allnames else None)
            if tgt and tgt != e['name'] and (e['name'], tgt, f['name']) not in seen:
                seen.add((e['name'], tgt, f['name']))
                L.append('    %s %s %s : %s' % (e['name'], '}o--o{' if many else '}o--||', tgt, f['name']))
    for e in ents:
        if not any(e['name'] in x for x in seen):
            L.append('    %s' % e['name'])
    L.append('```')
    return '\n'.join(L)


# ---------------------------------------------------------------- endpoints
def parse_endpoints():
    eps, doc, group = [], None, None
    for raw in read(os.path.join(SPEC, 'endpoints.txt')).split('\n'):
        l = raw.rstrip()
        if not l or l.startswith('#!'):
            continue
        if l.startswith('== '):
            doc = l[3:].strip()
        elif l.startswith('## '):
            group = l[3:].strip()
        else:
            p = [x.strip() for x in l.split('|')]
            assert len(p) == 9, (len(p), l)
            m, path = p[0].split(' ', 1)
            eps.append(dict(doc=doc, group=group, method=m, path=path, op=p[1], summary=p[2], scr=p[3],
                            fr=p[4], cmp=p[5], req=p[6], res=p[7], err=p[8]))
    return eps


def inline_schema(s, names):
    """'-' | 'Name' | 'Name[]' | '{a:string!, b:integer}' | 'file' | 'sse' """
    s = s.strip()
    if s in ('-', ''):
        return None
    if s == 'file':
        return 'file'
    if s == 'sse':
        return 'sse'
    if s.startswith('{'):
        props, req = {}, []
        for part in split_top(s[1:-1]):
            k, t = [x.strip() for x in part.split(':', 1)]
            if t.endswith('!'):
                req.append(k)
                t = t[:-1]
            props[k] = js_type(t, names)
        o = {'type': 'object', 'properties': props, 'additionalProperties': False}
        if req:
            o['required'] = req
        return o
    if s.endswith('[]'):
        return {'type': 'array', 'items': {'$ref': '#/components/schemas/' + s[:-2]}}
    assert s in names, s
    return {'$ref': '#/components/schemas/' + s}


def split_top(s):
    out, depth, cur = [], 0, ''
    for ch in s:
        if ch in '[{':
            depth += 1
        if ch in ']}':
            depth -= 1
        if ch == ',' and depth == 0:
            out.append(cur)
            cur = ''
        else:
            cur += ch
    if cur.strip():
        out.append(cur)
    return out


def expand_err(s):
    out = []
    for part in [x.strip() for x in s.split(',') if x.strip() and x.strip() != '-']:
        m = re.match(r'(ERR-[A-Z0-9]+-)(\d+)\.\.(\d+)$', part)
        if m:
            out += ['%s%02d' % (m.group(1), i) for i in range(int(m.group(2)), int(m.group(3)) + 1)]
        else:
            out.append(part)
    return out


# Mã có phản hồi HTTP riêng (bảng mã phản hồi ở mục 7 của DDD tổng quan); mọi mã ERR khác là 422.
FORBIDDEN_ERRORS = {'ERR-PRJ-05'}
CONFLICT_ERRORS = {'ERR-DOC-02', 'ERR-GAT-07', 'ERR-AIC-06'}
# Thao tác không cần cookie phiên: bước đổi mã khởi động lấy phiên (CR số 10).
PUBLIC_OPS = {'exchangeToken'}


def gen_openapi(ents, eps):
    names = {e['name'] for e in ents}
    schemas = {}
    for e in ents:
        props, req = {}, []
        for f in e['fields']:
            sch = dict(js_type(f['type'], names))
            if '$ref' not in sch:
                sch['description'] = f['desc'] + ((' Ràng buộc: ' + f['cons']) if f['cons'] else '')
            props[f['name']] = sch
            if f['req']:
                req.append(f['name'])
        s = {'type': 'object', 'title': e['vi'], 'x-ddd': e['doc'], 'x-cmp': e['cmp'], 'x-store': e['store'], 'properties': props}
        if req:
            s['required'] = req
        schemas[e['name']] = s
    schemas['Error'] = {
        'type': 'object', 'title': 'Lỗi', 'required': ['code', 'message'],
        'properties': {
            'code': {'type': 'string', 'description': 'Mã ERR của SRS hoặc mã kỹ thuật SYS-nn', 'pattern': '^(ERR-[A-Z0-9]+-[0-9]{2}|SYS-[0-9]{2})$'},
            'message': {'type': 'string', 'description': 'Thông báo theo ngôn ngữ giao diện của người dùng'},
            'details': {'type': 'object', 'description': 'Dữ liệu kèm theo, ví dụ số cổng, mã CR, tên tệp'},
        }}
    paths = {}
    for ep in eps:
        op = {'operationId': ep['op'], 'summary': ep['summary'], 'tags': [ep['group']],
              'x-ddd': ep['doc'], 'x-cmp': ep['cmp']}
        if ep['scr'] != '-':
            op['x-scr'] = [x.strip() for x in ep['scr'].split(',')]
        if ep['fr'] != '-':
            op['x-fr'] = [x.strip() for x in ep['fr'].split(',')]
        params = [{'name': n, 'in': 'path', 'required': True, 'schema': {'type': 'string'}} for n in re.findall(r'\{(\w+)\}', ep['path'])]
        if params:
            op['parameters'] = params
        rq = inline_schema(ep['req'], names)
        if rq == 'file':
            op['requestBody'] = {'required': True, 'content': {'multipart/form-data': {'schema': {'type': 'object', 'properties': {'file': {'type': 'string', 'format': 'binary'}, 'meta': {'type': 'string', 'description': 'JSON mô tả tệp'}}, 'required': ['file']}}}}
        elif rq is not None:
            if ep['method'] == 'GET':
                op.setdefault('parameters', [])
                for k, v in rq['properties'].items():
                    op['parameters'].append({'name': k, 'in': 'query', 'required': k in rq.get('required', []), 'schema': v})
            else:
                op['requestBody'] = {'required': True, 'content': {'application/json': {'schema': rq}}}
        rs = inline_schema(ep['res'], names)
        if rs == 'file':
            ok = {'description': 'Tệp', 'content': {'application/octet-stream': {'schema': {'type': 'string', 'format': 'binary'}}}}
        elif rs == 'sse':
            ok = {'description': 'Luồng sự kiện', 'content': {'text/event-stream': {'schema': {'$ref': '#/components/schemas/RunEvent'}}}}
        elif rs is None:
            ok = {'description': 'Thành công, không có nội dung'}
        else:
            ok = {'description': 'Thành công', 'content': {'application/json': {'schema': rs}}}
        code = '204' if rs is None else ('201' if ep['method'] == 'POST' and ep['res'] not in ('-',) and not ep['op'].startswith(('preview', 'test', 'check', 'run', 'compare')) else '200')
        op['responses'] = {code: ok}
        errs = expand_err(ep['err'])
        if errs:
            op['x-errors'] = errs
            # Mỗi mã vào đúng phản hồi theo bảng mã phản hồi ở mục 7 của DDD tổng quan (CR số 10):
            # ERR-PRJ-05 thuộc 403 (phản hồi Forbidden chung), mã xung đột thuộc 409, còn lại 422.
            conflict = [e for e in errs if e in CONFLICT_ERRORS]
            rule = [e for e in errs if e not in CONFLICT_ERRORS and e not in FORBIDDEN_ERRORS]
            if rule:
                op['responses']['422'] = {'description': 'Vi phạm quy tắc nghiệp vụ: ' + ', '.join(rule), 'content': {'application/json': {'schema': {'$ref': '#/components/schemas/Error'}}}}
            if conflict:
                op['responses']['409'] = {'description': 'Xung đột: ' + ', '.join(conflict), 'content': {'application/json': {'schema': {'$ref': '#/components/schemas/Error'}}}}
        op['responses']['403'] = {'$ref': '#/components/responses/Forbidden'}
        if ep['op'] in PUBLIC_OPS:
            op['security'] = []
        paths.setdefault('/api/v1' + ep['path'], {})[ep['method'].lower()] = op
    doc = {
        'openapi': '3.1.0',
        'info': {'title': 'SDLC Studio: giao diện giữa trình duyệt và máy chủ', 'version': '0.2.0',
                 'description': 'Sinh từ tools/tsd-ddd/spec bằng tools/tsd-ddd/gen.py. Không sửa tay tệp này.',
                 'license': {'name': 'Apache-2.0', 'identifier': 'Apache-2.0'}},
        'servers': [{'url': 'http://127.0.0.1:4680', 'description': 'Máy cài đặt'}],
        'security': [{'sessionCookie': []}],
        'tags': [{'name': g} for g in dict.fromkeys(ep['group'] for ep in eps)],
        'paths': paths,
        'components': {
            'securitySchemes': {'sessionCookie': {'type': 'apiKey', 'in': 'cookie', 'name': 'sdlc_session'}},
            'responses': {'Forbidden': {'description': 'Không có quyền: ERR-PRJ-05', 'content': {'application/json': {'schema': {'$ref': '#/components/schemas/Error'}}}}},
            'schemas': schemas,
        },
    }
    write(os.path.join(DDD, 'api', 'openapi.yaml'), yaml.safe_dump(doc, allow_unicode=True, sort_keys=False, width=140))
    return doc


def ep_md(eps):
    L = ['| Phương thức và đường dẫn | Thao tác | Mô tả | SCR | FR | CMP | Đầu vào | Đầu ra | Mã lỗi |', '|---|---|---|---|---|---|---|---|---|']
    grp = None
    for ep in eps:
        if ep['group'] != grp:
            grp = ep['group']
            L.append('| **%s** | | | | | | | | |' % grp)
        L.append('| `%s %s` | `%s` | %s | %s | %s | %s | %s | %s | %s |' % (
            ep['method'], ep['path'], ep['op'], ep['summary'], ep['scr'].replace('-', '') if ep['scr'] == '-' else ep['scr'],
            '' if ep['fr'] == '-' else ep['fr'], ep['cmp'],
            '' if ep['req'] == '-' else '`%s`' % ep['req'].replace('|', '/'),
            '' if ep['res'] == '-' else '`%s`' % ep['res'], '' if ep['err'] == '-' else ep['err']))
    return '\n'.join(L)


# ---------------------------------------------------------------- inject
def inject(ents, eps):
    allnames = {e['name'] for e in ents}
    for f in sorted(glob.glob(os.path.join(DDD, 'DDD-*.md'))):
        t = read(f)
        doc = os.path.basename(f)[:6]
        if doc == 'DDD-SD':
            doc = 'DDD-TQ'
        my_e = [e for e in ents if e['doc'] == doc]
        my_p = [p for p in eps if p['doc'] == doc]
        blocks = {
            'ENTITIES': '\n\n'.join(ent_md(e) for e in my_e),
            'ER': er_md(my_e, allnames) if my_e else '',
            'ENDPOINTS': ep_md(my_p) if my_p else '',
        }
        for k, v in blocks.items():
            pat = re.compile(r'(<!-- GEN:%s:BEGIN -->).*?(<!-- GEN:%s:END -->)' % (k, k), re.S)
            if pat.search(t):
                t = pat.sub(lambda m: m.group(1) + '\n' + v + '\n' + m.group(2), t)
        write(f, t)


if __name__ == '__main__':
    frs, names, nfr, per_cmp, empty = gen_assign()
    print('FR', len(frs), 'CMP', len(names), 'NFR', len(nfr), 'CMP rỗng', empty)
    if os.path.exists(os.path.join(SPEC, 'entities.txt')):
        ents = parse_entities()
        eps = parse_endpoints()
        gen_openapi(ents, eps)
        inject(ents, eps)
        print('thực thể', len(ents), 'điểm cuối', len(eps))
