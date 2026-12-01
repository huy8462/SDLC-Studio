/**
 * Đọc văn bản TSD (mục 3.3 của DDD-03; TSK-091): bảng ADR và chi tiết từng ADR, bảng CMP, bảng công
 * nghệ, bảng gán NFR, bảng mối đe dọa, bảng FR của SRS. Mọi hàm là hàm thuần trên văn bản.
 *
 * Bảng được tìm theo chỉ thị `sdlc:table declares=<LOẠI>`; bảng công nghệ, mối đe dọa và gán NFR còn
 * được nhận theo tên cột khi chưa có chỉ thị (bộ TSD bản 0.1 của SDLC Studio viết trước khi có gói
 * giai đoạn 3). Tên cột so khớp không phân biệt hoa thường, nhận cả tiếng Việt và tiếng Anh.
 */
import {
  allTables,
  columnOf,
  declaredTables,
  isBlankCell,
  proseMask,
  type TableRow,
} from '@sdlc-studio/core/docstore';

export const ADR_STATUSES = ['proposed', 'chosen', 'superseded'] as const;
export type AdrStatus = (typeof ADR_STATUSES)[number];

/** Nhãn trạng thái ADR trong văn bản theo ngôn ngữ. */
export const ADR_STATUS_LABEL: Readonly<Record<'vi' | 'en', Record<AdrStatus, string>>> = {
  vi: { proposed: 'Đề xuất', chosen: 'Đã chọn', superseded: 'Bị thay thế' },
  en: { proposed: 'Proposed', chosen: 'Chosen', superseded: 'Superseded' },
};

/** Trạng thái ADR từ nhãn; nhãn lạ thì `undefined`. */
export function adrStatusOf(label: string): AdrStatus | undefined {
  const l = label.trim().toLocaleLowerCase('vi');
  if (/^(đề xuất|proposed)/.test(l)) return 'proposed';
  // "Đã chấp nhận" là nhãn hiển thị trên SCR-41 (strings.json), người sửa tay TSD có thể chép lại.
  if (/^(đã chọn|đã chấp nhận|chosen|accepted)/.test(l)) return 'chosen';
  if (/^(bị thay thế|superseded)/.test(l)) return 'superseded';
  return undefined;
}

const CODES = (prefix: string, text: string | undefined) => [
  ...new Set((text ?? '').match(new RegExp(`\\b${prefix}-[A-Z0-9]+(?:-[A-Z0-9]+)*\\b`, 'g')) ?? []),
];

const cell = (row: TableRow, i: number) => (i < 0 ? '' : (row.cells[i] ?? '').trim());

export interface AdrRow {
  readonly code: string;
  readonly title: string;
  readonly status?: AdrStatus;
  readonly statusLabel: string;
  readonly nfrs: readonly string[];
  /** ADR thay ADR này (cột "ADR thay thế"). */
  readonly replacedBy?: string;
  readonly line: number;
}

export interface AdrDetail {
  readonly code: string;
  readonly line: number;
  /** Nội dung theo mục của bảng 6 dòng: trạng thái, bối cảnh, quyết định, phương án đã loại, hệ quả, NFR liên quan. */
  readonly status?: string;
  readonly context?: string;
  readonly decision?: string;
  readonly rejected?: string;
  readonly consequences?: string;
  readonly nfrs?: string;
}

const ADR_COLUMNS = {
  code: /^(mã|code|id)$/i,
  title: /^(tiêu đề|title|tên|name)$/i,
  status: /^(trạng thái|status)$/i,
  nfr: /^(nfr liên quan|related nfrs?|nfr)$/i,
  replacedBy: /^(adr thay thế|superseded by|replaced by)$/i,
};

/** Dòng của bảng `declares=ADR`. */
export function readAdrRows(text: string): AdrRow[] {
  const out: AdrRow[] = [];
  for (const t of declaredTables(text)) {
    if (t.kind !== 'ADR') continue;
    const h = t.header;
    const ci = Math.max(0, columnOf(h, ADR_COLUMNS.code));
    for (const r of t.rows) {
      const code = cell(r, ci);
      if (!/^ADR-\d{3}$/.test(code)) continue;
      const statusLabel = cell(r, columnOf(h, ADR_COLUMNS.status));
      const status = adrStatusOf(statusLabel);
      const replacedBy = CODES('ADR', cell(r, columnOf(h, ADR_COLUMNS.replacedBy)))[0];
      out.push({
        code,
        title: cell(r, columnOf(h, ADR_COLUMNS.title)),
        ...(status ? { status } : {}),
        statusLabel,
        nfrs: CODES('NFR', cell(r, columnOf(h, ADR_COLUMNS.nfr))),
        ...(replacedBy ? { replacedBy } : {}),
        line: r.line,
      });
    }
  }
  return out;
}

const DETAIL_KEYS: readonly [keyof Omit<AdrDetail, 'code' | 'line'>, RegExp][] = [
  ['status', /^(trạng thái|status)$/i],
  ['context', /^(bối cảnh|context)$/i],
  ['decision', /^(quyết định|decision)$/i],
  ['rejected', /^(phương án đã loại|rejected options?|alternatives)$/i],
  ['consequences', /^(hệ quả|consequences)$/i],
  ['nfrs', /^(nfr liên quan|related nfrs?)$/i],
];

/**
 * Chi tiết từng ADR: mục bắt đầu bằng tiêu đề `## ADR-nnn` hoặc chỉ thị `sdlc:item code=ADR-nnn`,
 * kèm bảng hai cột (mục, nội dung) đầu tiên của mục.
 */
export function readAdrDetails(text: string): AdrDetail[] {
  const lines = text.split('\n');
  const prose = proseMask(lines);
  const starts: { code: string; line: number }[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!prose[i]) continue;
    const l = lines[i] ?? '';
    const m = /^#{2,4}\s+(ADR-\d{3})\b/.exec(l) ?? /^<!--\s*sdlc:item\s+code=(ADR-\d{3})\b/.exec(l);
    if (m?.[1] && !starts.some((s) => s.code === m[1] && i - s.line <= 2))
      starts.push({ code: m[1], line: i + 1 });
  }
  const tables = allTables(text);
  return starts.map((s, k) => {
    const end = starts[k + 1]?.line ?? lines.length + 1;
    const t = tables.find((x) => x.line > s.line && x.line < end && x.header.length === 2);
    const d: Record<string, string> = {};
    for (const r of t?.rows ?? []) {
      const key = DETAIL_KEYS.find(([, re]) => re.test(cell(r, 0)))?.[0];
      if (key) d[key] = cell(r, 1);
    }
    return { code: s.code, line: s.line, ...d } as AdrDetail;
  });
}

export const CMP_KINDS = ['business', 'shared'] as const;
export type CmpKind = (typeof CMP_KINDS)[number];

export interface CmpRow {
  readonly code: string;
  readonly name: string;
  readonly responsibility: string;
  readonly kind: CmpKind;
  readonly adrs: readonly string[];
  readonly location: string;
  readonly line: number;
}

const CMP_COLUMNS = {
  code: /^(mã|code|id)$/i,
  name: /^(tên|name)$/i,
  responsibility: /^(trách nhiệm|responsibilit(y|ies))$/i,
  kind: /^(loại|kind|type)$/i,
  location: /^(gói mã nguồn|vị trí mã nguồn|source( location| package)?|package)$/i,
  adr: /^(adr|adr giải thích)$/i,
};

/** "Hạ tầng dùng chung" (hoặc "shared infrastructure") là loại `shared`. */
export const isSharedKind = (label: string) => /(hạ tầng|shared|infrastructure)/i.test(label);

/** Dòng của bảng `declares=CMP`. */
export function readCmpRows(text: string): CmpRow[] {
  const out: CmpRow[] = [];
  for (const t of declaredTables(text)) {
    if (t.kind !== 'CMP') continue;
    const h = t.header;
    const ci = Math.max(0, columnOf(h, CMP_COLUMNS.code));
    for (const r of t.rows) {
      const code = cell(r, ci);
      if (!/^CMP-\d{2}$/.test(code)) continue;
      out.push({
        code,
        name: cell(r, columnOf(h, CMP_COLUMNS.name)),
        responsibility: cell(r, columnOf(h, CMP_COLUMNS.responsibility)),
        kind: isSharedKind(cell(r, columnOf(h, CMP_COLUMNS.kind))) ? 'shared' : 'business',
        adrs: CODES('ADR', cell(r, columnOf(h, CMP_COLUMNS.adr))),
        location: cell(r, columnOf(h, CMP_COLUMNS.location)).replace(/`/g, ''),
        line: r.line,
      });
    }
  }
  return out;
}

export interface TechRow {
  readonly name: string;
  readonly version: string;
  readonly license: string;
  readonly reason: string;
  readonly adrs: readonly string[];
  readonly line: number;
}

const TECH_COLUMNS = {
  name: /^(tên|name|công nghệ|technology)$/i,
  version: /^(phiên bản|version)$/i,
  license: /^(giấy phép|license|licence)$/i,
  reason: /^(lý do chọn|lý do|reason|rationale)/i,
  adr: /^adr$/i,
};

const isTechHeader = (h: readonly string[]) =>
  columnOf(h, TECH_COLUMNS.name) >= 0 &&
  columnOf(h, TECH_COLUMNS.version) >= 0 &&
  columnOf(h, TECH_COLUMNS.license) >= 0 &&
  columnOf(h, TECH_COLUMNS.adr) >= 0;

/** Bảng công nghệ: bảng `declares=TECH`, hoặc bảng có đủ cột tên, phiên bản, giấy phép, ADR. */
export function readTechRows(text: string): TechRow[] {
  const declared = declaredTables(text).filter((t) => t.kind === 'TECH');
  const tables =
    declared.length > 0 ? declared : allTables(text).filter((t) => isTechHeader(t.header));
  return tables.flatMap((t) => {
    const h = t.header;
    return t.rows
      .filter((r) => !isBlankCell(cell(r, columnOf(h, TECH_COLUMNS.name))))
      .map((r) => ({
        name: cell(r, columnOf(h, TECH_COLUMNS.name)),
        version: cell(r, columnOf(h, TECH_COLUMNS.version)),
        license: cell(r, columnOf(h, TECH_COLUMNS.license)),
        reason: cell(r, columnOf(h, TECH_COLUMNS.reason)),
        adrs: CODES('ADR', cell(r, columnOf(h, TECH_COLUMNS.adr))),
        line: r.line,
      }));
  });
}

export interface NfrAssignmentRow {
  readonly nfr: string;
  readonly cmps: readonly string[];
  readonly adrs: readonly string[];
  readonly how: string;
  readonly line: number;
}

const NFR_COLUMNS = {
  nfr: /^nfr$/i,
  cmp: /^(cmp|thành phần|components?)$/i,
  adr: /^adr$/i,
  how: /^(cách đáp ứng|how( it is)? met|approach)$/i,
};

/** Bảng gán NFR: bảng có cột NFR, CMP, ADR, cách đáp ứng. */
export function readNfrAssignment(text: string): NfrAssignmentRow[] {
  return allTables(text)
    .filter((t) => Object.values(NFR_COLUMNS).every((re) => columnOf(t.header, re) >= 0))
    .flatMap((t) => {
      const h = t.header;
      return t.rows.flatMap((r) => {
        const nfr = CODES('NFR', cell(r, columnOf(h, NFR_COLUMNS.nfr)))[0];
        return nfr
          ? [
              {
                nfr,
                cmps: CODES('CMP', cell(r, columnOf(h, NFR_COLUMNS.cmp))),
                adrs: CODES('ADR', cell(r, columnOf(h, NFR_COLUMNS.adr))),
                how: cell(r, columnOf(h, NFR_COLUMNS.how)),
                line: r.line,
              },
            ]
          : [];
      });
    });
}

export interface ThreatRow {
  readonly no: string;
  readonly asset: string;
  readonly boundary: string;
  readonly threat: string;
  readonly mitigation: string;
  /** NFR hoặc CMP của biện pháp. */
  readonly owners: readonly string[];
  readonly line: number;
}

const THREAT_COLUMNS = {
  no: /^(số|stt|no\.?|#)$/i,
  asset: /^(tài sản|assets?)$/i,
  boundary: /^(ranh giới( tin cậy)?|trust boundary|boundary)$/i,
  threat: /^(mối đe dọa|threats?)$/i,
  mitigation: /^(biện pháp|mitigations?)$/i,
  owner: /^(nfr hoặc cmp|nfr or cmp)/i,
};

/** Bảng mối đe dọa: bảng `declares=THREAT`, hoặc bảng có cột mối đe dọa và biện pháp. */
export function readThreats(text: string): ThreatRow[] {
  const declared = declaredTables(text).filter((t) => t.kind === 'THREAT');
  const tables =
    declared.length > 0
      ? declared
      : allTables(text).filter(
          (t) =>
            columnOf(t.header, THREAT_COLUMNS.threat) >= 0 &&
            columnOf(t.header, THREAT_COLUMNS.mitigation) >= 0,
        );
  return tables.flatMap((t) => {
    const h = t.header;
    return t.rows.map((r) => {
      const owners = cell(r, columnOf(h, THREAT_COLUMNS.owner));
      return {
        no: cell(r, columnOf(h, THREAT_COLUMNS.no)),
        asset: cell(r, columnOf(h, THREAT_COLUMNS.asset)),
        boundary: cell(r, columnOf(h, THREAT_COLUMNS.boundary)),
        threat: cell(r, columnOf(h, THREAT_COLUMNS.threat)),
        mitigation: cell(r, columnOf(h, THREAT_COLUMNS.mitigation)),
        owners: [...CODES('NFR', owners), ...CODES('CMP', owners)],
        line: r.line,
      };
    });
  });
}

export interface SrsReq {
  readonly code: string;
  readonly kind: 'FR' | 'NFR';
  readonly statement: string;
  /** Pha nhỏ nhất ghi ở cột Pha; không đọc được thì `undefined`. */
  readonly phase?: number;
  /** Cột Pha nguyên văn. */
  readonly phaseText: string;
  readonly line: number;
}

const REQ_COLUMNS = {
  code: /^(mã|code|id)$/i,
  statement: /^(yêu cầu|requirement|mô tả|description)$/i,
  phase: /^(pha|phase)$/i,
};

const minPhase = (s: string) => {
  const ps = (s.match(/\d+/g) ?? []).map(Number).filter((n) => n <= 9);
  return ps.length > 0 ? Math.min(...ps) : undefined;
};

/** FR, NFR khai báo trong một tệp SRS, kèm pha. */
export function readRequirements(text: string): SrsReq[] {
  const out: SrsReq[] = [];
  for (const t of declaredTables(text)) {
    if (t.kind !== 'FR' && t.kind !== 'NFR') continue;
    const h = t.header;
    const ci = Math.max(0, columnOf(h, REQ_COLUMNS.code));
    for (const r of t.rows) {
      const code = cell(r, ci);
      if (!new RegExp(`^${t.kind}-`).test(code)) continue;
      const phaseText = cell(r, columnOf(h, REQ_COLUMNS.phase));
      const phase = minPhase(phaseText);
      out.push({
        code,
        kind: t.kind,
        statement: cell(r, columnOf(h, REQ_COLUMNS.statement)),
        ...(phase === undefined ? {} : { phase }),
        phaseText,
        line: r.line,
      });
    }
  }
  return out;
}
