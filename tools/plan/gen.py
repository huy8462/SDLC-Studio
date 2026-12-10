#!/usr/bin/env python3
"""Sinh kế hoạch triển khai chi tiết (docs/PLAN, .sdlc/stages/S5) từ tools/plan/spec và kiểm tra theo SRS-05, DDD-05.

  python3 tools/plan/gen.py            sinh tệp và in kết quả kiểm tra
  python3 tools/plan/gen.py --check    chỉ kiểm tra, không ghi tệp; mã thoát 1 khi có kiểm tra không đạt

Cấu trúc kế hoạch theo FR-S5-18, FR-S5-19 (WorkPlan, Task, TaskStep của DDD-05 mục 3.2);
bảng phủ thiết kế theo BR-S5-26 và hàm planCoverage ở DDD-05 mục 5.1.
"""
import os, re, subprocess, sys
from collections import Counter, defaultdict
import yaml

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from design import (ROOT, rd, expand, load_frs, load_cmps, load_endpoints, load_entities, load_scrs,
                    load_apis, load_brs, refs_in)

BATCHES = ['P0', 'P1', 'P2', 'P3', 'P4']
PHASE = {'P0': 0, 'P1': 1, 'P2': 2, 'P3': 3, 'P4': 4}
# Kế hoạch tổng quan (đã ký) chỉ tổng hợp ba đợt đầu; đợt P3 lập khi mở Pha 3 và chỉ sinh PLAN-P3.md cùng tệp máy đọc.
OVERVIEW_BATCHES = ['P0', 'P1', 'P2']
LAYERS = ['database', 'backend', 'api', 'frontend', 'integration', 'other']
LAYER_VI = {'database': 'Cơ sở dữ liệu', 'backend': 'Backend', 'api': 'API', 'frontend': 'Frontend',
            'integration': 'Tích hợp', 'other': 'Khác'}
PHASE_NAME = {0: 'Pha 0. Nền móng', 1: 'Pha 1. Yêu cầu', 2: 'Pha 2. Thiết kế',
              3: 'Pha 3. Xây dựng và kiểm thử', 4: 'Pha 4. Phát hành và vận hành'}
VERSION = '0.1'
DATE = '29/11/2026'
# Điểm cuối mà pha nhỏ nhất của FR không phản ánh pha hiện thực: startRun có FR-AIC-10 (Pha 0) nhưng chạy tác tử là FR-AIC-05 (Pha 1).
OP_PHASE_OVERRIDE = {'startRun': 1}
SIZE_STEPS, SIZE_FILES = 10, 15   # BR-S5-27, Open item 58


def vn(x):
    """Số theo quy ước tiếng Việt: dấu phẩy thập phân."""
    if isinstance(x, float):
        s = f'{x:.1f}'
        return s.replace('.', ',')
    return str(x)


def num(x):
    return vn(float(x)) if float(x) != int(x) else str(int(x))


def code_sort(c):
    return [int(t) if t.isdigit() else t for t in re.split(r'(\d+)', c)]


def compress(codes):
    """['FR-A-01','FR-A-02','FR-A-03','FR-B-01'] -> 'FR-A-01 đến 03, FR-B-01'."""
    groups = defaultdict(list)
    for c in sorted(set(codes), key=code_sort):
        m = re.match(r'^(.*-)(\d+)$', c)
        if m: groups[m.group(1)].append(m.group(2))
        else: groups[c].append(None)
    out = []
    for pre, nums in groups.items():
        if nums == [None]: out.append(pre); continue
        run = [nums[0]]
        def flush():
            if len(run) >= 3: out.append(f'{pre}{run[0]} đến {run[-1]}')
            else: out.extend(pre + n for n in run)
        for n in nums[1:]:
            if int(n) == int(run[-1]) + 1: run.append(n)
            else: flush(); run = [n]
        flush()
    return ', '.join(out)


class Model:
    def __init__(self):
        self.frs = load_frs(); self.cmps = load_cmps(); self.eps = load_endpoints(); self.ents = load_entities()
        self.scrs = load_scrs(self.frs); self.apis = load_apis(); self.brs = load_brs()
        self.ops = {e['op']: e for e in self.eps}
        for e in self.eps:
            ph = [self.frs[f]['phase'] for f in e['fr'] if f in self.frs]
            e['phase'] = OP_PHASE_OVERRIDE.get(e['op'], min(ph) if ph else 0)
        names = set(self.ents)
        self.op_ents = {}
        referenced = set()
        for e in self.eps:
            direct = refs_in(e['inp'] + ' ' + e['out'], names)
            one = set(direct)
            for n in direct:
                for _, t in self.ents[n]['fields']: one |= refs_in(t, names)
            self.op_ents[e['op']] = one
            referenced |= one
        self.unreferenced = sorted(names - referenced)
        self.errors, self.notes = [], []
        self.tasks, self.batches = {}, {}
        self.load_specs()

    def kind(self, ref):
        if ref in self.ents: return 'Thực thể'
        if ref in self.ops: return 'Điểm cuối'
        if ref in self.scrs: return 'Màn hình'
        if ref in self.apis: return 'Tích hợp'
        return None

    def load_specs(self):
        n = 0
        key2code = {}
        for b in BATCHES:
            spec = yaml.safe_load(rd(f'tools/plan/spec/{b}.yaml'))
            spec['phase'] = PHASE[b]
            # Mã cấp tường minh từ `firstCode` (P4: TSK-142 đã được cấp trên sản phẩm ở bản sửa đổi của P3).
            if spec.get('firstCode'):
                if spec['firstCode'] <= n: self.errors.append(f'{b}: firstCode {spec["firstCode"]} trùng mã đã cấp')
                n = spec['firstCode'] - 1
            for t in spec['tasks']:
                n += 1
                t['code'] = f'TSK-{n:03d}'; t['batch'] = b
                if t['key'] in key2code: self.errors.append(f'Khóa TSK trùng: {t["key"]}')
                key2code[t['key']] = t['code']
                fr = []
                for f in t.get('fr', []): fr += expand(f)
                for op in t.get('ops', []):
                    if op in self.ops:
                        fr += [f for f in self.ops[op]['fr'] if f in self.frs and self.frs[f]['phase'] <= PHASE[b]]
                t['frCodes'] = sorted(set(fr), key=code_sort)
                t['designRefs'] = list(t.get('ent', [])) + list(t.get('ops', [])) + list(t.get('scr', [])) + list(t.get('api', []))
                t['steps'] = [dict(order=i + 1, action=s[0], files=s[1], brCodes=s[2], verify=s[3])
                              for i, s in enumerate(t.get('steps', []))]
                self.tasks[t['code']] = t
            self.batches[b] = spec
        for t in self.tasks.values():
            t['dependsOn'] = []
            for k in t.get('deps', []):
                if k not in key2code: self.errors.append(f'{t["code"]}: phụ thuộc không tồn tại "{k}"')
                else: t['dependsOn'].append(key2code[k])
        self.key2code = key2code
        def sub(x):
            if isinstance(x, str): return re.sub(r'\{tsk:([a-z0-9-]+)\}', lambda mm: key2code[mm.group(1)], x)
            if isinstance(x, list): return [sub(i) for i in x]
            if isinstance(x, dict): return {k: sub(v) for k, v in x.items()}
            return x
        for b in BATCHES:
            for k in ('approach', 'risks', 'deferred', 'milestones'): self.batches[b][k] = sub(self.batches[b].get(k))
        for t in self.tasks.values():
            for k in ('title', 'note', 'done', 'steps'):
                if k in t: t[k] = sub(t[k])

    # ---- phạm vi và phủ thiết kế -------------------------------------------------
    def batch_frs(self, b):
        return sorted([f for f, v in self.frs.items() if v['phase'] == PHASE[b]], key=code_sort)

    def design_items(self, b):
        p = PHASE[b]
        ops = [e['op'] for e in self.eps if e['phase'] == p]
        ents = set()
        for op in ops: ents |= self.op_ents[op]
        # Thực thể không điểm cuối nào tham chiếu (cấu hình bản cài đặt, nhật ký, liên kết, sự kiện): tính vào đợt có TSK khai báo.
        for n in self.unreferenced:
            if any(n in t['designRefs'] for t in self.tasks.values() if t['batch'] == b): ents.add(n)
        # Thực thể đã phủ ở đợt trước không tính lại là mục mới nhưng vẫn nằm trong tập mục của đợt (BR-S5-26).
        scr = [s for s, v in self.scrs.items() if v['phase'] == p]
        api = [a for a, v in self.apis.items() if v['phase'] == p]
        return [('Thực thể', sorted(ents))] + [('Điểm cuối', ops), ('Màn hình', scr), ('Tích hợp', api)]

    def coverage(self, b):
        order = BATCHES.index(b)
        deferred = {d['ref']: d['reason'] for d in self.batches[b].get('deferred', [])}
        rows = []
        for kind, items in self.design_items(b):
            for it in items:
                here = [t['code'] for t in self.tasks.values() if t['batch'] == b and it in t['designRefs']]
                earlier = [t['code'] for t in self.tasks.values()
                           if BATCHES.index(t['batch']) < order and it in t['designRefs']]
                # DDD-05 mục 5.1: TSK Đã nhận của mọi đợt khác; mục thêm vào thiết kế sau khi đợt đã duyệt
                # (ví dụ thực thể xem của TSK-115) được TSK của đợt sau phủ.
                later = [t['code'] for t in self.tasks.values()
                         if BATCHES.index(t['batch']) > order and it in t['designRefs']]
                rows.append(dict(kind=kind, ref=it, tasks=here, earlier=earlier, later=later, deferred=deferred.get(it),
                                 covered=bool(here or earlier or later or it in deferred)))
        total = len(rows); cov = sum(r['covered'] for r in rows)
        pct = 100.0 if total == 0 else round(cov / total * 100, 1)
        return rows, cov, total, pct

    def topo(self, b):
        ts = [t for t in self.tasks.values() if t['batch'] == b]
        idx = {t['code']: i for i, t in enumerate(ts)}
        indeg = {t['code']: sum(1 for d in t['dependsOn'] if d in idx) for t in ts}
        done, out = set(), []
        while len(out) < len(ts):
            ready = [t for t in ts if t['code'] not in done and indeg[t['code']] == 0]
            if not ready: return None
            t = min(ready, key=lambda x: idx[x['code']])
            out.append(t); done.add(t['code'])
            for u in ts:
                if t['code'] in u['dependsOn']: indeg[u['code']] -= 1
        return out

    # ---- kiểm tra ------------------------------------------------------------------
    def verify(self):
        res = []
        def chk(name, bad, detail=''):
            res.append((name, not bad, detail if bad else ''))
            if bad: self.errors.append(f'{name}: {detail}')
        for b in BATCHES:
            spec = self.batches[b]; ts = [t for t in self.tasks.values() if t['batch'] == b]
            ms = [m['id'] for m in spec['milestones']]
            # approveWorkPlan bước 1
            assigned = set(f for t in ts for f in t['frCodes'])
            miss = [f for f in self.batch_frs(b) if f not in assigned]
            chk(f'{b}: mỗi FR của đợt có ít nhất một TSK (FR-S5-17)', miss, compress(miss))
            bad = [t['code'] for t in ts if not t['frCodes'] or t['cmp'] not in self.cmps]
            chk(f'{b}: mỗi TSK có ít nhất một FR và một CMP tồn tại', bad, ', '.join(bad))
            bad = [f'{t["code"]}:{f}' for t in ts for f in t['frCodes'] if f not in self.frs]
            chk(f'{b}: mọi mã FR của TSK tồn tại trong SRS', bad, ', '.join(bad))
            bad = [f'{t["code"]}:{f}' for t in ts for f in t['frCodes'] if f in self.frs and self.frs[f]['phase'] > PHASE[b]]
            chk(f'{b}: không TSK nào dẫn tới FR của pha sau', bad, ', '.join(bad))
            chk(f'{b}: phụ thuộc không tạo vòng (BR-S5-22)', self.topo(b) is None, 'có vòng phụ thuộc')
            bad = [f'{t["code"]}->{d}' for t in ts for d in t['dependsOn']
                   if BATCHES.index(self.tasks[d]['batch']) > BATCHES.index(b)]
            chk(f'{b}: không phụ thuộc vào TSK của đợt sau', bad, ', '.join(bad))
            # approveWorkPlan bước 2
            bad = [t['code'] for t in ts if t['layer'] not in LAYERS]
            chk(f'{b}: mỗi TSK thuộc đúng một lớp (BR-S5-25)', bad, ', '.join(bad))
            used = set(t['layer'] for t in ts)
            chk(f'{b}: thứ tự xây chứa mọi lớp đang dùng', used - set(spec['buildOrder']), ', '.join(used - set(spec['buildOrder'])))
            bad = [t['code'] for t in ts if t.get('ms') not in ms]
            chk(f'{b}: mốc của TSK có trong danh sách mốc', bad, ', '.join(bad))
            bad = [f'{t["code"]}:{r}' for t in ts for r in t['designRefs'] if not self.kind(r)]
            chk(f'{b}: mọi mục thiết kế của TSK tồn tại trong DDD, SRS', bad, ', '.join(bad))
            chk(f'{b}: cách tiếp cận dài 50 đến 10.000 ký tự', not (50 <= len(spec['approach']) <= 10000), str(len(spec['approach'])))
            bad = [d['ref'] for d in spec.get('deferred', []) if not (10 <= len(d['reason']) <= 1000) or not self.kind(d['ref'])]
            chk(f'{b}: mục để lại có lý do 10 đến 1.000 ký tự', bad, ', '.join(bad))
            rows, cov, total, pct = self.coverage(b)
            unc = [r['ref'] for r in rows if not r['covered']]
            inset = set(r['ref'] for r in rows)
            bad = [d['ref'] for d in spec.get('deferred', []) if d['ref'] not in inset]
            chk(f'{b}: mục để lại thuộc tập mục thiết kế của đợt', bad, ', '.join(bad))
            chk(f'{b}: tỷ lệ phủ thiết kế bằng 100,0 % (BR-S5-26)', unc, f'{vn(pct)} %, chưa phủ: ' + ', '.join(unc))
            # bước thực hiện
            nosteps = [t['code'] for t in ts if not t['steps']]
            if b == 'P0':
                chk(f'{b}: mỗi TSK có ít nhất một bước thực hiện (BR-S5-08)', nosteps, ', '.join(nosteps))
            else:
                self.notes.append(f'{b}: {len(nosteps)} trên {len(ts)} TSK chưa có bước thực hiện; soạn khi mở đợt, kế hoạch của đợt ở trạng thái Chưa duyệt')
            bad = []
            for t in ts:
                for s in t['steps']:
                    if not (10 <= len(s['action']) <= 2000): bad.append(f'{t["code"]} bước {s["order"]}: việc làm {len(s["action"])} ký tự')
                    if not (1 <= len(s['verify']) <= 500): bad.append(f'{t["code"]} bước {s["order"]}: cách kiểm tra {len(s["verify"])} ký tự')
                    for f in s['files']:
                        if f.startswith('docs/') or f.startswith('.sdlc/') or os.path.isabs(f): bad.append(f'{t["code"]} bước {s["order"]}: tệp {f}')
                    for br in s['brCodes']:
                        if br not in self.brs: bad.append(f'{t["code"]} bước {s["order"]}: {br} không tồn tại')
            chk(f'{b}: bước thực hiện đúng ràng buộc của TaskStep', bad, '; '.join(bad))
            for t in ts:
                files = set(f for s in t['steps'] for f in s['files'])
                t['warn'] = len(t['steps']) > SIZE_STEPS or len(files) > SIZE_FILES
                t['nfiles'] = len(files)
            w = [t['code'] for t in ts if t['warn']]
            if w: self.notes.append(f'{b}: cảnh báo cỡ TSK (BR-S5-27, không chặn): ' + ', '.join(w))
        # toàn cục
        declared = set(r for t in self.tasks.values() for r in t['designRefs'])
        p02_ops = [e['op'] for e in self.eps if e['phase'] <= 2]
        need = set()
        for op in p02_ops: need |= self.op_ents[op]
        miss = sorted(need - declared)
        chk('Pha 0 đến 2: mỗi thực thể mà điểm cuối của ba pha tham chiếu có TSK khai báo', miss, ', '.join(miss))
        miss = [n for n in self.unreferenced if n not in declared and self.cmps.get(self.ents[n]['cmp'].strip(' |'), {}).get('phase', 9) <= 2]
        chk('Pha 0 đến 2: thực thể không qua điểm cuối (cấu hình, nhật ký) có TSK khai báo', miss, ', '.join(miss))
        dup = [r for r, c in Counter(r for t in self.tasks.values() if t['batch'] in OVERVIEW_BATCHES for r in t['designRefs'] if self.kind(r) in ('Điểm cuối', 'Màn hình')).items() if c > 1]
        if dup: self.notes.append('Mục thiết kế có hơn một TSK (làm dần qua nhiều TSK): ' + ', '.join(sorted(dup, key=code_sort)))
        for b in BATCHES:
            if b in OVERVIEW_BATCHES: continue
            dup = [r for r, c in Counter(r for t in self.tasks.values() if t['batch'] == b for r in t['designRefs'] if self.kind(r) in ('Điểm cuối', 'Màn hình')).items() if c > 1]
            if dup: self.notes.append(f'{b}: mục thiết kế có hơn một TSK (làm dần qua nhiều TSK): ' + ', '.join(sorted(dup, key=code_sort)))
        codes = [t['code'] for t in self.tasks.values()]
        chk('Mã TSK duy nhất, đúng dạng TSK-nnn', len(codes) != len(set(codes)) or any(not re.match(r'^TSK-[0-9]{3,}$', c) for c in codes), '')
        return res


# ---- sinh tệp ---------------------------------------------------------------------
def ms_label(spec, mid):
    m = next(x for x in spec['milestones'] if x['id'] == mid)
    return f'{m["id"]}. {m["name"]}'


def done_text(t):
    base = 'Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan.'
    if t.get('done'): return t['done'] + ' ' + base
    return base + ' Điều kiện riêng được soạn cùng bước thực hiện khi mở đợt.'


def desc_text(t):
    return t['title'] + ('. ' + t['note'] if t.get('note') else '')


def product_owned(full):
    # Tệp .sdlc do SDLC Studio ghi lại (sdlc plan import, duyệt kế hoạch) thuộc về sản phẩm: không ghi đè.
    if not os.path.exists(full): return False
    with open(full, encoding='utf-8') as f: return 'Ghi bằng SDLC Studio' in f.readline()


def write(path, text, check):
    full = os.path.join(ROOT, path)
    if check: return
    if path.startswith('.sdlc/') and product_owned(full): return
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, 'w', encoding='utf-8', newline='\n') as f: f.write(text)


def dump(obj):
    return yaml.safe_dump(obj, allow_unicode=True, sort_keys=False, width=1000)


def batch_baseline(spec, baseline):
    return spec.get('baseline', {}).get('commit', baseline)


def gen_sdlc(m, b, baseline, check):
    spec = m.batches[b]
    baseline = batch_baseline(spec, baseline)
    plan = dict(batch=b, frCodes=m.batch_frs(b), defCodes=[], version=1, status='approved' if spec.get('approved') else 'draft',
                approach=spec['approach'].strip(), buildOrder=spec['buildOrder'],
                milestones=[ms_label(spec, x['id']) for x in spec['milestones']],
                risks=spec['risks'].strip(), baselineCommit=baseline,
                deferred=[dict(ref=d['ref'], reason=d['reason']) for d in spec.get('deferred', [])], revisions=[])
    if spec.get('approved'):
        plan['approvedBy'] = spec['approved']['by']; plan['approvedAt'] = spec['approved']['at']
    write(f'.sdlc/stages/S5/plans/{b}.yaml', '# WorkPlan theo DDD-05 mục 3.2. Sinh bằng tools/plan/gen.py từ tools/plan/spec; không sửa tay.\n' + dump(plan), check)
    for t in [t for t in m.tasks.values() if t['batch'] == b]:
        task = dict(code=t['code'], batch=b, description=desc_text(t), layer=t['layer'], milestone=ms_label(spec, t['ms']),
                    cmp=t['cmp'], frCodes=t['frCodes'], defCodes=[], designRefs=t['designRefs'], dependsOn=t['dependsOn'],
                    steps=t['steps'], doneCriteria=done_text(t), needsReview=False, status='ready' if spec.get('approved') else 'new', returnCount=0)
        write(f'.sdlc/stages/S5/tasks/{t["code"]}.yaml', '# Task theo DDD-05 mục 3.2. Sinh bằng tools/plan/gen.py; không sửa tay.\n' + dump(task), check)


def task_link(code):
    return f'[{code}](#{code.lower()})'


def gen_batch_md(m, b, baseline, check):
    spec = m.batches[b]; p = PHASE[b]
    date = spec.get('date', DATE)
    ts = m.topo(b) or [t for t in m.tasks.values() if t['batch'] == b]
    rows, cov, total, pct = m.coverage(b)
    frs = m.batch_frs(b)
    pts = sum(t['est'] for t in ts)
    has_steps = all(t['steps'] for t in ts)
    L = []
    A = L.append
    A(f'# Kế hoạch triển khai chi tiết đợt {b}: {spec["name"]}\n')
    A('| Thuộc tính | Giá trị |\n|---|---|')
    A(f'| Mã tài liệu | PLAN-{b} |')
    A(f'| Phiên bản | {VERSION} |')
    if spec.get('approved'):
        A(f'| Trạng thái | Đã duyệt. Chủ sản phẩm ký ngày {spec["approved"]["date"]}; mọi TSK ở Sẵn sàng |')
    elif has_steps:
        A('| Trạng thái | Chưa duyệt. Chờ chủ sản phẩm ký; ký xong thì kế hoạch chuyển Đã duyệt và mọi TSK chuyển Sẵn sàng |')
    else:
        A('| Trạng thái | Chưa duyệt. Bản này có danh sách TSK và bảng phủ thiết kế; bước thực hiện soạn khi mở đợt, sau đó mới trình chủ sản phẩm duyệt để giao TSK (BR-S5-08) |')
    A(f'| Ngày lập | {date} |')
    A(f'| Đợt | {b}, số bản 1 |')
    if spec.get('baseline'):
        A(f'| Mã commit cơ sở của thiết kế | `{spec["baseline"]["commit"]}` ({spec["baseline"]["note"]}) |')
    else:
        A(f'| Mã commit cơ sở của thiết kế | `{baseline[:7]}` (nhánh `claude/project-thread-oeuomv`: SRS tổng quan 0.6, TSD 0.4, DDD tổng quan 0.3, prototype 0.2) |')
    A('| Tài liệu cha | [Kế hoạch triển khai tổng quan](PLAN-SDLC-Studio-tong-quan.md) |')
    A(f'| Dữ liệu máy đọc | `.sdlc/stages/S5/plans/{b}.yaml` và các tệp `.sdlc/stages/S5/tasks/TSK-nnn.yaml`, đúng lược đồ WorkPlan, Task, TaskStep của DDD-05 |')
    A('| Cách sinh | `python3 tools/plan/gen.py` từ `tools/plan/spec/' + b + '.yaml`; không sửa tay tệp này |\n')
    A('## 1. Phạm vi của đợt\n')
    A(f'{len(frs)} FR có cột Pha bằng {p} trong bảng gán yêu cầu của TSD: {compress(frs)}.\n')
    A(f'Đợt có {len(ts)} TSK, tổng {num(pts)} điểm (1 điểm là nửa ngày làm việc của chủ sản phẩm cùng Claude Code), dự kiến {spec["weeks"]} tuần. Tập mục thiết kế của đợt theo BR-S5-26 có {total} mục; tỷ lệ phủ {vn(pct)} %.\n')
    A('## 2. Cách tiếp cận\n')
    A(spec['approach'].strip() + '\n')
    A('## 3. Thứ tự xây theo lớp và các mốc\n')
    A('Thứ tự xây theo lớp: ' + ', '.join(LAYER_VI[x] for x in spec['buildOrder']) + '. Thứ tự giao việc thực tế theo TSK phụ thuộc (BR-S5-22).\n')
    A('| Mốc | Hết tuần | Bản chạy được trên máy chủ sản phẩm | Số TSK | Điểm |\n|---|---|---|---|---|')
    for x in spec['milestones']:
        mt = [t for t in ts if t['ms'] == x['id']]
        A(f'| {x["id"]}. {x["name"]} | {x["week"]} | {x["demo"]} | {len(mt)} | {num(sum(t["est"] for t in mt))} |')
    A('')
    lc = Counter(t['layer'] for t in ts)
    A('Số TSK theo lớp: ' + '; '.join(f'{LAYER_VI[l]} {lc[l]}' for l in LAYERS if lc[l]) + '.\n')
    A('## 4. Bảng TSK theo thứ tự thực hiện\n')
    A('Thứ tự là một sắp xếp tô-pô của đồ thị phụ thuộc. Cột "Cỡ" ghi số bước và số tệp dự kiến; có chữ "nên tách" khi vượt ngưỡng của BR-S5-27.\n')
    eff = any(t.get('effort') for t in ts)
    if eff:
        A('Cột "Effort" là mức effort đề xuất khi giao TSK cho Claude Code (Opus 5.5, medium hoặc high theo quy tắc của chủ sản phẩm).\n')
        A('| Mã | Tên | Lớp | Mốc | CMP | FR | Phụ thuộc | Điểm | Effort | Cỡ |\n|---|---|---|---|---|---|---|---|---|---|')
    else:
        A('| Mã | Tên | Lớp | Mốc | CMP | FR | Phụ thuộc | Điểm | Cỡ |\n|---|---|---|---|---|---|---|---|---|')
    for t in ts:
        size = f'{len(t["steps"])} bước, {t["nfiles"]} tệp' + (' (nên tách)' if t['warn'] else '') if t['steps'] else 'chưa có bước'
        dep = ', '.join(t['dependsOn']) or 'Không'
        e = f' {t.get("effort", "")} |' if eff else ''
        A(f'| {task_link(t["code"])} | {t["title"]} | {LAYER_VI[t["layer"]]} | {t["ms"]} | {t["cmp"]} | {compress(t["frCodes"])} | {dep} | {num(t["est"])} |{e} {size} |')
    A('')
    A('## 5. Chi tiết từng TSK\n')
    for t in ts:
        A(f'### {t["code"]}\n')
        A(f'**{t["title"]}**\n')
        A('| Thuộc tính | Giá trị |\n|---|---|')
        A(f'| Lớp, mốc, thành phần | {LAYER_VI[t["layer"]]}; {ms_label(spec, t["ms"])}; {t["cmp"]} {m.cmps[t["cmp"]]["name"]} |')
        A(f'| FR | {compress(t["frCodes"])} |')
        refs = defaultdict(list)
        for r in t['designRefs']: refs[m.kind(r)].append(f'`{r}`' if m.kind(r) in ('Thực thể', 'Điểm cuối') else r)
        A('| Mục thiết kế phải hiện thực | ' + ('; '.join(f'{k}: {", ".join(v)}' for k, v in refs.items()) or 'Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử)') + ' |')
        A(f'| Phụ thuộc | {", ".join(t["dependsOn"]) or "Không"} |')
        if t.get('effort'): A(f'| Effort đề xuất | {t["effort"]} |')
        if t.get('note'): A(f'| Căn cứ thiết kế | {t["note"]} |')
        A(f'| Điều kiện hoàn thành | {done_text(t)} |')
        A(f'| Nhánh | `tsk/{t["code"]}` |\n')
        if t['steps']:
            A('| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |\n|---|---|---|---|---|')
            for s in t['steps']:
                files = '<br>'.join(f'`{f}`' for f in s['files']) or 'Không'
                A(f'| {s["order"]} | {s["action"]} | {files} | {", ".join(s["brCodes"]) or "Không"} | {s["verify"]} |')
            A('')
        else:
            A('Bước thực hiện: soạn khi mở đợt.\n')
    A('## 6. Bảng phủ thiết kế\n')
    A(f'Theo BR-S5-26 và hàm `planCoverage` ở mục 5.1 của DDD-05. Tổng {total} mục, được phủ {cov} mục, tỷ lệ phủ {vn(pct)} %.\n')
    kc = Counter(r['kind'] for r in rows)
    A('| Loại mục | Số mục | Có TSK của đợt | Đã có TSK ở đợt trước | Để lại | Có TSK ở đợt sau |\n|---|---|---|---|---|---|')
    for k in ['Thực thể', 'Điểm cuối', 'Màn hình', 'Tích hợp']:
        kr = [r for r in rows if r['kind'] == k]
        A(f'| {k} | {len(kr)} | {sum(1 for r in kr if r["tasks"])} | {sum(1 for r in kr if not r["tasks"] and r["earlier"])} | {sum(1 for r in kr if not r["tasks"] and not r["earlier"] and r["deferred"])} | {sum(1 for r in kr if not r["tasks"] and not r["earlier"] and not r["deferred"] and r["later"])} |')
    A('')
    A('| Loại | Mục thiết kế | TSK hiện thực | Ghi chú |\n|---|---|---|---|')
    for r in rows:
        name = r['ref']
        if r['kind'] == 'Màn hình': name = f'{r["ref"]} {m.scrs[r["ref"]]["name"]}'
        elif r['kind'] == 'Tích hợp': name = f'{r["ref"]} {m.apis[r["ref"]]["name"]}'
        elif r['kind'] == 'Thực thể': name = f'`{r["ref"]}` ({m.ents[r["ref"]]["vi"]})'
        else: name = f'`{r["ref"]}`'
        note = ''
        if not r['tasks'] and r['earlier']: note = 'Đã có TSK ở đợt trước: ' + ', '.join(r['earlier'])
        elif not r['tasks'] and r['deferred']: note = 'Để lại'
        elif not r['tasks'] and r['later']: note = 'Có TSK ở đợt sau: ' + ', '.join(r['later'])
        elif not r['covered']: note = 'CHƯA PHỦ'
        A(f'| {r["kind"]} | {name} | {", ".join(r["tasks"]) or "Không"} | {note} |')
    A('')
    A('## 7. Mục thiết kế để lại\n')
    if spec.get('deferred'):
        A('| Mục thiết kế | Lý do để lại |\n|---|---|')
        for d in spec['deferred']: A(f'| `{d["ref"]}` | {d["reason"]} |')
        A('')
    else:
        A('Không có.\n')
    A('## 8. Rủi ro và giả định\n')
    A(spec['risks'].strip() + '\n')
    A('## 9. Lịch sử bản sửa đổi\n')
    A('| Số bản | Ngày | Lý do | Người duyệt | TSK thay đổi |\n|---|---|---|---|---|')
    A(f'| 1 | {date} | Lập lần đầu | {(spec['approved']['by'] + ', ' + spec['approved']['date']) if spec.get('approved') else '(chưa duyệt)'} | {ts[0]["code"]} đến {ts[-1]["code"]} |')
    A('')
    write(f'docs/PLAN/PLAN-{b}.md', '\n'.join(L), check)
    return dict(tasks=len(ts), pts=pts, frs=len(frs), total=total, pct=pct, weeks=spec['weeks'], steps=sum(len(t['steps']) for t in ts))


def later_packages(m):
    """Gói việc của Pha 3, Pha 4 theo thành phần: số FR, điểm cuối, màn hình, thực thể, tích hợp."""
    out = []
    api_cmp = {'API-08': 'CMP-25', 'API-09': 'CMP-18', 'API-10': 'CMP-26', 'API-11': 'CMP-27', 'API-12': 'CMP-27', 'API-13': 'CMP-27'}
    for p in (3, 4):
        by = defaultdict(lambda: dict(fr=[], ops=[], scr=[], ent=set(), api=[]))
        for f, v in m.frs.items():
            if v['phase'] == p: by[v['cmp']]['fr'].append(f)
        for e in m.eps:
            if e['phase'] == p:
                by[e['cmp']]['ops'].append(e['op']); by[e['cmp']]['ent'] |= m.op_ents[e['op']]
        for s, v in m.scrs.items():
            if v['phase'] == p:
                owner = m.frs[v['fr'][0]]['cmp'] if v['srs'] != 'SRS-00' else m.frs[v['fr'][0]]['cmp']
                by[owner]['scr'].append(s)
        for a, v in m.apis.items():
            if v['phase'] == p: by[api_cmp[a]]['api'].append(a)
        done = set(r for t in m.tasks.values() if t['batch'] in OVERVIEW_BATCHES for r in t['designRefs'])
        for c in sorted(by):
            x = by[c]
            out.append((p, c, m.cmps[c]['name'], x['fr'], x['ops'], x['scr'], sorted(x['ent'] - done), x['api']))
    return out


def gen_overview(m, stats, results, baseline, check):
    tpl = rd('tools/plan/spec/overview.md')
    later = tuple(f'{b}:' for b in BATCHES if b not in OVERVIEW_BATCHES)
    results = [r for r in results if not r[0].startswith(later)]
    notes = [n for n in m.notes if not n.startswith(later)]
    rep = {}
    # bảng tổng hợp
    L = ['| Đợt | Pha | Số FR | Số TSK | Số bước | Điểm | Số tuần | Tuần | Mục thiết kế | Tỷ lệ phủ | Mức chi tiết | Tài liệu |', '|---|---|---|---|---|---|---|---|---|---|---|---|']
    wk = 0
    for b in OVERVIEW_BATCHES:
        s = stats[b]; a, wk = wk + 1, wk + s['weeks']
        detail = 'TSK có bước thực hiện, trình ký' if s['steps'] else 'TSK, phụ thuộc, bảng phủ; bước soạn khi mở đợt'
        L.append(f'| {b} | {m.batches[b]["name"]} | {s["frs"]} | {s["tasks"]} | {s["steps"]} | {num(s["pts"])} | {s["weeks"]} | {a} đến {wk} | {s["total"]} | {vn(s["pct"])} % | {detail} | [PLAN-{b}](PLAN-{b}.md) |')
    rep['SUMMARY'] = '\n'.join(L)
    rep['WEEKS_P02'] = str(wk)
    rep['TASKS_P02'] = str(sum(stats[b]['tasks'] for b in OVERVIEW_BATCHES))
    rep['FRS_P02'] = str(sum(stats[b]['frs'] for b in OVERVIEW_BATCHES))
    # mốc
    L = ['| Mốc | Hết tuần | Nội dung | Bản chạy được trên máy chủ sản phẩm |', '|---|---|---|---|']
    for b in OVERVIEW_BATCHES:
        for x in m.batches[b]['milestones']: L.append(f'| {x["id"]} | {x["week"]} | {x["name"]} | {x["demo"]} |')
    rep['MILESTONES'] = '\n'.join(L)
    # pha 3, 4
    L = ['| Pha | Thành phần | Số FR | FR | Điểm cuối | Màn hình | Thực thể mới | Tích hợp |', '|---|---|---|---|---|---|---|---|']
    for p, c, name, fr, ops, scr, ent, api in later_packages(m):
        L.append(f'| {p} | {c} {name} | {len(fr)} | {compress(fr)} | {len(ops)} | {compress(scr) or "Không"} | {len(ent)} | {", ".join(api) or "Không"} |')
    rep['LATER'] = '\n'.join(L)
    for p in (3, 4):
        rep[f'FR_P{p}'] = str(sum(1 for v in m.frs.values() if v['phase'] == p))
        rep[f'OPS_P{p}'] = str(sum(1 for e in m.eps if e['phase'] == p))
        rep[f'SCR_P{p}'] = str(sum(1 for v in m.scrs.values() if v['phase'] == p))
    # phủ toàn bộ thiết kế
    L = ['| Loại mục | Tổng trong thiết kế | Pha 0 | Pha 1 | Pha 2 | Pha 3 | Pha 4 |', '|---|---|---|---|---|---|---|']
    L.append('| FR | %d | ' % len(m.frs) + ' | '.join(str(sum(1 for v in m.frs.values() if v['phase'] == p)) for p in range(5)) + ' |')
    L.append('| Điểm cuối | %d | ' % len(m.eps) + ' | '.join(str(sum(1 for e in m.eps if e['phase'] == p)) for p in range(5)) + ' |')
    L.append('| Màn hình (SCR) | %d | ' % len(m.scrs) + ' | '.join(str(sum(1 for v in m.scrs.values() if v['phase'] == p)) for p in range(5)) + ' |')
    L.append('| Tích hợp (API-nn) | %d | ' % len(m.apis) + ' | '.join(str(sum(1 for v in m.apis.values() if v['phase'] == p)) for p in range(5)) + ' |')
    declared = defaultdict(set)
    for t in m.tasks.values():
        if t['batch'] not in OVERVIEW_BATCHES: continue
        for r in t['designRefs']:
            if m.kind(r) == 'Thực thể': declared[PHASE[t['batch']]].add(r)
    seen = set(); per = []
    for p in range(3):
        new = declared[p] - seen; seen |= new; per.append(len(new))
    rest = len(m.ents) - len(seen)
    L.append(f'| Thực thể (theo đợt có TSK khai báo lần đầu) | {len(m.ents)} | {per[0]} | {per[1]} | {per[2]} | {rest} (Pha 3 và 4) | |')
    rep['DESIGN'] = '\n'.join(L)
    # kết quả kiểm tra
    L = ['| STT | Kiểm tra | Kết quả |', '|---|---|---|']
    for i, (name, ok, detail) in enumerate(results, 1):
        L.append(f'| {i} | {name} | {"Đạt" if ok else "KHÔNG ĐẠT: " + detail} |')
    rep['CHECKS'] = '\n'.join(L)
    rep['CHECK_COUNT'] = f'{sum(1 for r in results if r[1])} trên {len(results)}'
    rep['NOTES'] = '\n'.join(f'- {n}.' for n in notes) or 'Không có.'
    rep['BASELINE'] = baseline[:7]
    rep['VERSION'] = VERSION; rep['DATE'] = DATE
    missing = set(re.findall(r'\{\{([A-Z0-9_]+)\}\}', tpl)) - set(rep)
    if missing: m.errors.append('overview.md: thiếu giá trị ' + ', '.join(sorted(missing)))
    for k, v in rep.items(): tpl = tpl.replace('{{' + k + '}}', v)
    write('docs/PLAN/PLAN-SDLC-Studio-tong-quan.md', tpl, check)


def main():
    check = '--check' in sys.argv
    m = Model()
    results = m.verify()
    try:
        baseline = subprocess.run(['git', '-C', ROOT, 'rev-parse', 'origin/claude/project-thread-oeuomv'],
                                  capture_output=True, text=True, check=True).stdout.strip()[:7]
    except Exception:
        baseline = '3133ff8'
    stats = {}
    for b in BATCHES:
        stats[b] = gen_batch_md(m, b, baseline, check)
        gen_sdlc(m, b, baseline, check)
    gen_overview(m, stats, results, baseline, check)
    for name, ok, detail in results:
        print(('ĐẠT       ' if ok else 'KHÔNG ĐẠT ') + name + ('' if ok else ' :: ' + detail))
    for n in m.notes: print('GHI CHÚ   ' + n)
    for b in BATCHES: print(b, stats[b])
    bad = [r for r in results if not r[1]] or [e for e in m.errors]
    print(f'{sum(1 for r in results if r[1])} trên {len(results)} kiểm tra đạt')
    if m.errors:
        for e in m.errors: print('LỖI', e)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
