/** Gói ngữ cảnh của TSK (TSK-126; FR-S5-03, FR-S5-14; mục 5.2 của DDD-05). */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { gitText, headCommit } from '@sdlc-studio/core/git';
import { stringifyYaml } from '@sdlc-studio/core/kernel';
import { afterEach, describe, expect, it } from 'vitest';

import { actor, cleanup, code, head, setup, task } from './__fixtures__/plan.js';
import {
  contextInput,
  contextPath,
  editContextPack,
  editItems,
  effectiveItems,
  freezeContextPack,
  getContextPack,
  isSecretPath,
  resolveContextPack,
  systemItems,
  type ContextItem,
  type ContextPack,
} from './context.js';
import type { Task } from './model.js';

afterEach(cleanup);

const SRS = `${head('SRS-MAU', 'SRS', 2)}
## 1. Chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Ưu tiên | Pha |
|---|---|---|---|
| FR-AB-01 | Hệ thống lưu mục | Bắt buộc | 1 |
| FR-AB-02 | Hệ thống hiện danh sách mục | Bắt buộc | 1 |

## 2. Quy tắc

<!-- sdlc:table declares=BR -->
| Mã | Quy tắc | FR |
|---|---|---|
| BR-AB-01 | Tên mục từ 1 đến 100 ký tự | FR-AB-01 |

## 3. Màn hình

<!-- sdlc:table declares=SCR -->
| Mã | Tên | FR | Pha |
|---|---|---|---|
| SCR-01 | Danh sách mục | FR-AB-02 | 1 |

## 4. Lỗi

<!-- sdlc:table declares=ERR -->
| Mã | Thông báo | FR |
|---|---|---|
| ERR-AB-01 | Tên mục không hợp lệ | FR-AB-01 |
`;
const TSD = `${head('TSD-MAU', 'TSD', 3)}
## 1. Thành phần

<!-- sdlc:table declares=CMP -->
| Mã | Tên | ADR | FR |
|---|---|---|---|
| CMP-01 | Lõi | ADR-001 | FR-AB-01, FR-AB-02 |

## 2. Quyết định

<!-- sdlc:table declares=ADR -->
| Mã | Quyết định |
|---|---|
| ADR-001 | Lưu bằng tệp YAML |
| ADR-002 | Không dùng |
`;
const DDD = `${head('DDD-MAU', 'DDD', 3)}
## 1. Lõi

Thiết kế của CMP-01: đọc và ghi mục.

## 2. Khác

Không liên quan.
`;
const T: Task = task({
  code: 'TSK-001',
  frCodes: ['FR-AB-01', 'FR-AB-02'],
  designRefs: ['Item', 'getItem', 'SCR-01'],
  status: 'ready',
});

async function prepare(extra: Record<string, string> = {}) {
  const s = await setup([T]);
  await s.t.write({
    'docs/SRS/srs-mau.vi.md': SRS,
    'docs/TSD/tsd-mau.vi.md': TSD,
    'docs/DDD/ddd-mau.vi.md': DDD,
    'docs/DDD/_data/entities.yaml': stringifyYaml({
      entities: [
        { name: 'Item', cmp: 'CMP-01', fields: [] },
        { name: 'Other', cmp: 'CMP-09', fields: [] },
      ],
    }),
    'docs/DDD/_data/endpoints.yaml': stringifyYaml({
      endpoints: [
        { operation: 'getItem', fr: 'FR-AB-01', cmp: 'CMP-01', output: 'Item' },
        { operation: 'listOther', fr: 'FR-AB-02', cmp: 'CMP-09', output: 'Other' },
      ],
    }),
    'docs/UIUX/tokens.json': '{"color":{}}\n',
    'docs/UIUX/screens.yaml': stringifyYaml({ screens: [{ scr: 'SCR-01', state: 'default' }] }),
    '.sdlc/stages/S4/screenshots/index.yaml': stringifyYaml({
      screenshots: [
        {
          scr: 'SCR-01',
          state: 'default',
          viewport: 'may-tinh',
          file: 'SCR-01/default@may-tinh.png',
        },
        { scr: 'SCR-01', state: 'empty', viewport: 'may-tinh', file: 'SCR-01/empty@may-tinh.png' },
      ],
    }),
    ...extra,
  });
  return s;
}

const keys = (items: readonly ContextItem[]) => items.map((i) => `${i.docId}#${i.sectionId}`);

describe('gói ngữ cảnh: lập theo mục 5.2 (TSK-126)', () => {
  it('đủ năm nhóm mục: FR và mã liên kết, CMP, thiết kế, ADR, giao diện; không mục ngoài TSK', async () => {
    const { t } = await prepare();
    const h = await headCommit(t.repo);
    if (!h.ok) throw new Error('head');
    const input = await contextInput(t.repo, h.value);
    if (!input.ok) throw new Error(JSON.stringify(input.error));
    const items = systemItems(T, input.value);
    expect(items.every((i) => i.commit === h.value && i.source === 'system')).toBe(true);
    const k = keys(items);
    // (1) FR, BR, SCR, ERR liên kết: mục khai báo.
    for (const sec of ['SRS-MAU#1', 'SRS-MAU#2', 'SRS-MAU#3', 'SRS-MAU#4'])
      expect(k).toContain(sec);
    // (2) CMP, mục DDD tham chiếu CMP, ADR trên dòng của CMP, thực thể và điểm cuối của CMP.
    expect(k).toContain('TSD-MAU#1');
    expect(k).toContain('TSD-MAU#2');
    expect(k).toContain('DDD-MAU#1');
    expect(k).not.toContain('DDD-MAU#2');
    expect(k).toContain('docs/DDD/_data/entities.yaml#Item');
    expect(k).toContain('docs/DDD/_data/endpoints.yaml#getItem');
    expect(k).not.toContain('docs/DDD/_data/entities.yaml#Other');
    // (4) Có SCR: tokens, dòng screens.yaml, ảnh trạng thái default.
    expect(k).toContain('docs/UIUX/tokens.json#*');
    expect(k).toContain('docs/UIUX/screens.yaml#SCR-01');
    expect(k).toContain('.sdlc/stages/S4/screenshots/SCR-01/default@may-tinh.png#*');
    expect(k).not.toContain('.sdlc/stages/S4/screenshots/SCR-01/empty@may-tinh.png#*');
    expect(new Set(k).size).toBe(k.length);
    // TSK không có SCR: không có mục giao diện.
    const backend = systemItems({ ...T, frCodes: ['FR-AB-01'], designRefs: ['Item'] }, input.value);
    expect(keys(backend).some((x) => x.startsWith('docs/UIUX'))).toBe(false);
    // (3) DEF có tệp: tệp DEF và TC phát hiện.
    const withDef = systemItems(
      { ...T, frCodes: ['FR-AB-01'], designRefs: [], defCodes: ['DEF-001'] },
      { ...input.value, defects: new Map([['DEF-001', { tc: 'TC-AB-001' }]]) },
    );
    expect(keys(withDef)).toContain('.sdlc/stages/S6/defects/DEF-001.yaml#*');
  });

  it('thêm, bớt tay; mục còn hiệu lực; đường dẫn bí mật bị từ chối', () => {
    const sha = 'a'.repeat(40);
    const pack: ContextPack = {
      task: 'TSK-001',
      items: [
        { docId: 'SRS-MAU', sectionId: '1', commit: sha, source: 'system' },
        { docId: 'TSD-MAU', sectionId: '1', commit: sha, source: 'system' },
      ],
    };
    const edited = editItems(
      pack,
      {
        add: [{ docId: 'docs/README.md', sectionId: '*' }],
        remove: [{ docId: 'TSD-MAU', sectionId: '1' }],
      },
      sha,
    );
    if (!edited.ok) throw new Error('edit');
    expect(edited.value.map((i) => i.source)).toEqual([
      'system',
      'system',
      'user_add',
      'user_remove',
    ]);
    expect(keys(effectiveItems({ items: edited.value }))).toEqual([
      'SRS-MAU#1',
      'docs/README.md#*',
    ]);
    // Thêm lại mục đã bớt: gỡ dòng bớt; bớt mục đã thêm tay: gỡ dòng thêm.
    const back = editItems(
      { task: 'TSK-001', items: edited.value },
      {
        add: [{ docId: 'TSD-MAU', sectionId: '1' }],
        remove: [{ docId: 'docs/README.md', sectionId: '*' }],
      },
      sha,
    );
    expect(back.ok && back.value).toEqual(pack.items);
    for (const bad of [
      '.env',
      'config/.env.local',
      'certs/server.pem',
      'keys/id_rsa',
      '.git/config',
    ])
      expect(isSecretPath(bad), bad).toBe(true);
    expect(isSecretPath('docs/SRS/srs-mau.vi.md')).toBe(false);
    const secret = editItems(pack, { add: [{ docId: 'app/.env', sectionId: '*' }] }, sha);
    expect(!secret.ok && secret.error.params).toMatchObject({ field: 'add/0/docId' });
    expect(code(editItems(pack, { add: [{ docId: '', sectionId: '1' }] }, sha))).toBe('SYS-02');
  });
});

describe('gói ngữ cảnh: ghi trên repo (TSK-126)', () => {
  const count = async (root: string) => {
    const r = await gitText(root, ['rev-list', '--count', 'HEAD']);
    return r.ok ? Number(r.value.trim()) : -1;
  };

  it('chưa giao: lập mới mỗi lần đọc; đóng băng ghi một commit, đọc lại không đổi khi tài liệu đổi; lập lại giữ dòng tay', async () => {
    const { t, ctx, opened } = await prepare();
    const reader = actor(['viewer']);
    const author = actor(['author']);
    const first = await getContextPack(opened, reader, 'TSK-001');
    expect(first.ok && first.value.frozen).toBe(false);
    expect(code(await getContextPack(opened, reader, 'TSK-404'))).toBe('SYS-03');
    expect(code(await freezeContextPack(ctx, opened, reader, 'TSK-001'))).toBe('ERR-PRJ-05');

    const n = await count(t.repo.root);
    const frozen = await freezeContextPack(ctx, opened, author, 'TSK-001');
    if (!frozen.ok) throw new Error(JSON.stringify(frozen.error));
    expect(await count(t.repo.root)).toBe(n + 1);
    const file = readFileSync(join(t.repo.root, contextPath('TSK-001')), 'utf8');
    expect(file).toContain('source: system');
    const msg = await gitText(t.repo.root, ['log', '-1', '--format=%B']);
    expect(msg.ok && msg.value).toContain('Sdlc-Task: TSK-001');
    // Đóng băng lần nữa: dùng lại gói cũ, không commit.
    await freezeContextPack(ctx, opened, author, 'TSK-001');
    expect(await count(t.repo.root)).toBe(n + 1);

    // Tài liệu đổi sau khi đóng băng: gói đọc ra vẫn trỏ commit cũ.
    await t.write({
      'docs/DDD/ddd-mau.vi.md': DDD.replace('## 2. Khác', '## 2. Khác\n\nCMP-01 cũng ở đây.'),
    });
    const after = await getContextPack(opened, reader, 'TSK-001');
    expect(after.ok && after.value.frozen).toBe(true);
    expect(after.ok && keys(after.value.pack.items)).not.toContain('DDD-MAU#2');

    // Sửa tay rồi lập lại: mục mới của hệ thống có mặt, dòng tay còn.
    const edit = await editContextPack(ctx, opened, author, 'TSK-001', {
      add: [{ docId: 'docs/UIUX/screens.yaml', sectionId: 'SCR-02' }],
    });
    expect(edit.ok && edit.value.items.at(-1)?.source).toBe('user_add');
    const rebuilt = await freezeContextPack(ctx, opened, author, 'TSK-001', { rebuild: true });
    if (!rebuilt.ok) throw new Error('rebuild');
    expect(keys(rebuilt.value.pack.items)).toContain('DDD-MAU#2');
    expect(rebuilt.value.pack.items.filter((i) => i.source === 'user_add')).toHaveLength(1);
  });

  it('nội dung của gói: dòng của mục tài liệu, phần tử của tệp dữ liệu, che bí mật', async () => {
    const { opened } = await prepare({
      'docs/DDD/ddd-mau.vi.md': DDD.replace(
        'Không liên quan.',
        'Không liên quan. Khóa mẫu sk-ant-api03-abcdefghijklmnop không được lộ.',
      ),
    });
    const view = await getContextPack(opened, actor(['viewer']), 'TSK-001');
    if (!view.ok) throw new Error('view');
    const extra = editItems(
      view.value.pack,
      { add: [{ docId: 'DDD-MAU', sectionId: '2' }] },
      view.value.pack.items[0]?.commit ?? '',
    );
    if (!extra.ok) throw new Error('extra');
    const resolved = await resolveContextPack(
      opened.repo,
      { task: 'TSK-001', items: extra.value },
      'vi',
    );
    const by = (docId: string, sectionId: string) =>
      resolved.find((r) => r.item.docId === docId && r.item.sectionId === sectionId);
    expect(by('DDD-MAU', '1')?.text).toContain('Thiết kế của CMP-01');
    expect(by('DDD-MAU', '1')?.text).not.toContain('Không liên quan');
    expect(by('DDD-MAU', '2')?.text).toContain('***');
    expect(by('DDD-MAU', '2')?.text).not.toContain('sk-ant-api03');
    expect(by('docs/DDD/_data/entities.yaml', 'Item')?.text).toContain('cmp: CMP-01');
    expect(by('docs/DDD/_data/entities.yaml', 'Item')?.text).not.toContain('Other');
    expect(
      by('.sdlc/stages/S4/screenshots/SCR-01/default@may-tinh.png', '*')?.text,
    ).toBeUndefined();
  });
});
