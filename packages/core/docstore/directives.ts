/**
 * Chỉ thị `<!-- sdlc:... -->` trong tệp nguồn (mục 3.4 và 3.7 của DDD tổng quan).
 *
 * Sáu chỉ thị: `sdlc:table declares=<LOẠI>`, `sdlc:item code=<MÃ> [status=na reason="..."]`,
 * `sdlc:diagram type=<loại> ref=<mã hoặc tên>`, `sdlc:changelog`, và hai chỉ thị đánh dấu bảng bước
 * của mục OPS (mục 3.3 của DDD-08; TSK-170): `sdlc:steps`, `sdlc:rollback`.
 */
import { isUncodedKind } from './code-kinds.js';
import { DIAGRAM_TYPES, type DiagramType } from './model.js';

export type Directive =
  | { readonly name: 'table'; readonly declares: string }
  | { readonly name: 'item'; readonly code: string; readonly na?: { readonly reason: string } }
  | { readonly name: 'diagram'; readonly type: DiagramType; readonly ref: string }
  | { readonly name: 'changelog' }
  | { readonly name: 'steps' }
  | { readonly name: 'rollback' };

export type DirectiveParse =
  | { readonly ok: true; readonly directive: Directive }
  | { readonly ok: false; readonly reason: string };

/** Chuỗi HTML có phải một chú thích chỉ thị của SDLC Studio không. */
export function isDirectiveComment(html: string): boolean {
  return /^<!--\s*sdlc:/.test(html.trim());
}

const SHAPE = /^<!--\s*sdlc:([a-z]+)(?:\s+(\S.*?))?\s*-->$/;
/** Một tham số: `khóa=giá trị`; giá trị trong dấu nháy kép, hoặc kéo tới tham số kế tiếp. */
const PARAM = /^([A-Za-z]+)=(?:"([^"]*)"|([^"]*))$/;

const ALLOWED: Readonly<Record<string, readonly string[]>> = {
  table: ['declares'],
  item: ['code', 'status', 'reason'],
  diagram: ['type', 'ref'],
  changelog: [],
  steps: [],
  rollback: [],
};

const fail = (reason: string): DirectiveParse => ({ ok: false, reason });

/** Đọc một chú thích chỉ thị. Tên không biết, thiếu hoặc thừa tham số là lỗi. */
export function parseDirective(html: string): DirectiveParse {
  const m = SHAPE.exec(html.trim());
  if (!m?.[1]) return fail('chỉ thị sdlc sai cú pháp');
  const name = m[1];
  const allowed = ALLOWED[name];
  if (!allowed) return fail(`chỉ thị không biết tên: sdlc:${name}`);
  const params = new Map<string, string>();
  const rest = (m[2] ?? '').trim();
  for (const part of rest === '' ? [] : rest.split(/\s+(?=[A-Za-z]+=)/)) {
    const p = PARAM.exec(part);
    if (!p) return fail('chỉ thị sdlc sai cú pháp');
    const key = p[1] ?? '';
    if (!allowed.includes(key)) return fail(`sdlc:${name} không có tham số ${key}`);
    if (params.has(key)) return fail(`sdlc:${name} lặp tham số ${key}`);
    params.set(key, (p[2] ?? p[3] ?? '').trim());
  }
  const need = (key: string): string | undefined => {
    const v = params.get(key);
    return v === undefined || v === '' ? undefined : v;
  };
  switch (name) {
    case 'table': {
      const declares = need('declares');
      if (!declares) return fail('sdlc:table thiếu tham số declares');
      if (!/^[A-Z]{2,5}$/.test(declares) && !isUncodedKind(declares))
        return fail(`sdlc:table có loại mã sai: ${declares}`);
      return { ok: true, directive: { name, declares } };
    }
    case 'item': {
      const code = need('code');
      if (!code) return fail('sdlc:item thiếu tham số code');
      const status = params.get('status');
      const reason = need('reason');
      if (status === undefined) {
        if (params.has('reason')) return fail('sdlc:item có reason nhưng thiếu status=na');
        return { ok: true, directive: { name, code } };
      }
      if (status !== 'na') return fail(`sdlc:item có status không hợp lệ: ${status}`);
      if (!reason) return fail('sdlc:item status=na thiếu tham số reason');
      return { ok: true, directive: { name, code, na: { reason } } };
    }
    case 'diagram': {
      const type = need('type');
      const ref = need('ref');
      if (!type || !ref) return fail('sdlc:diagram thiếu tham số type hoặc ref');
      if (!(DIAGRAM_TYPES as readonly string[]).includes(type)) {
        return fail(`sdlc:diagram có type không hợp lệ: ${type}`);
      }
      return { ok: true, directive: { name, type: type as DiagramType, ref } };
    }
    case 'steps':
    case 'rollback':
      return { ok: true, directive: { name } };
    default:
      return { ok: true, directive: { name: 'changelog' } };
  }
}

/** Viết lại một chỉ thị `sdlc:item` thành chuỗi chú thích. */
export function formatItemDirective(code: string, naReason?: string): string {
  if (naReason === undefined) return `<!-- sdlc:item code=${code} -->`;
  return `<!-- sdlc:item code=${code} status=na reason="${naReason.replaceAll('"', "'")}" -->`;
}
