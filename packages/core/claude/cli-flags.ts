/**
 * Bảng tham số dòng lệnh của Claude Code theo phiên bản (mục 5.7 của DDD-00; rủi ro 1 của TSD).
 * Khi Claude Code đổi tên tham số, chỉ sửa tệp này: thêm một bảng mới với `minVersion` mới.
 *
 * Bảng 2.1 lấy từ phép thử TSK-003 (Claude Code 2.1.319 và 2.1.332): `-p`, `--output-format
 * stream-json`, `--verbose` (bắt buộc đi cùng `stream-json`), `--model`, `--tools` và
 * `--allowedTools` (danh sách ngăn bằng dấu phẩy), `--add-dir`, `--permission-mode`, `--append-system-prompt-file`. Phiên
 * không công cụ (kiểm tra kết nối) dùng `--tools ""`.
 */

/** Tham số của một phiên, độc lập với phiên bản Claude Code. */
export interface SessionFlags {
  readonly model: string;
  /** `[]` là không cho dùng công cụ nào. */
  readonly allowedTools: readonly string[];
  /** Thư mục ngoài cwd mà phiên được đọc, ghi; đã chuẩn hóa về dạng dài. */
  readonly addDirs?: readonly string[];
  readonly permissionMode?: 'acceptEdits' | 'default';
  /** Tệp skill đã ghép; đã chuẩn hóa về dạng dài. */
  readonly systemPromptFile?: string;
}

export interface CliFlagTable {
  /** Phiên bản thấp nhất (major.minor) mà bảng áp dụng. */
  readonly minVersion: readonly [number, number];
  readonly build: (flags: SessionFlags) => string[];
}

const V2_1: CliFlagTable = {
  minVersion: [2, 1],
  build(f) {
    const args = ['-p', '--output-format', 'stream-json', '--verbose', '--model', f.model];
    if (f.allowedTools.length === 0) {
      args.push('--tools', '');
    } else {
      // `--tools` giới hạn bộ công cụ có sẵn (phiên không thấy Bash, PowerShell); `--allowedTools`
      // cho phép dùng các công cụ đó không cần hỏi. Chỉ có `--allowedTools` thì phiên vẫn thử lệnh
      // shell và bị từ chối (test Windows cuối Pha 1).
      // Mục dạng `Bash(npm run build)` là quy tắc quyền: `--tools` nhận tên công cụ gốc (`Bash`),
      // `--allowedTools` nhận nguyên quy tắc, nên lệnh shell ngoài danh sách bị Claude Code từ chối
      // (TSK-113; phép thử `tools/spikes/claude/apikey-env.mjs --allowed`).
      const tools = [...new Set(f.allowedTools.map(toolName))].join(',');
      args.push('--tools', tools, '--allowedTools', f.allowedTools.join(','));
    }
    for (const dir of compactDirs(f.addDirs ?? [])) args.push('--add-dir', dir);
    if (f.permissionMode !== undefined) args.push('--permission-mode', f.permissionMode);
    if (f.systemPromptFile !== undefined) {
      args.push('--append-system-prompt-file', f.systemPromptFile);
    }
    return args;
  },
};

/** Tên công cụ gốc của một mục: `Bash(git status)` → `Bash`. */
export function toolName(entry: string): string {
  const at = entry.indexOf('(');
  return at > 0 ? entry.slice(0, at) : entry;
}

/** Số `--add-dir` tối đa trên một dòng lệnh (giới hạn 8.191 ký tự của `cmd.exe`, test Windows Pha 2). */
export const MAX_ADD_DIRS = 8;

/** Thư mục cha của `p` theo cả hai kiểu dấu phân cách; gốc thì trả chính nó. */
function parentOf(p: string): string {
  const trimmed = p.replace(/[\\/]+$/, '');
  const at = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'));
  if (at <= 0) return trimmed || p;
  const up = trimmed.slice(0, at);
  // `C:` thành `C:\` để vẫn là đường dẫn tuyệt đối.
  return /^[A-Za-z]:$/.test(up) ? up + trimmed[at] : up;
}

const norm = (p: string) => p.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
const inside = (child: string, dir: string) =>
  norm(child) === norm(dir) || norm(child).startsWith(norm(dir) + '/');

/**
 * Gộp danh sách thư mục cho `--add-dir`: bỏ thư mục nằm trong thư mục khác của danh sách; còn quá
 * `max` thì thay từng nhóm cùng cha bằng thư mục cha (lặp tới khi đủ ít). Review cổng 4 trên Windows
 * nhận 77 thư mục ảnh, dòng lệnh qua `cmd.exe` dài quá giới hạn nên phiên không khởi động được.
 */
export function compactDirs(dirs: readonly string[], max = MAX_ADD_DIRS): string[] {
  let list = [...new Set(dirs)];
  const prune = (xs: string[]) =>
    xs.filter(
      (d, i) => !xs.some((o, j) => j !== i && inside(d, o) && !(norm(d) === norm(o) && j > i)),
    );
  list = prune(list);
  while (list.length > max) {
    // Thư mục sâu nhất đi lên cha trước, để các nhánh ngắn không bị kéo lên gốc.
    const depth = (p: string) => norm(p).split('/').length;
    const deepest = Math.max(...list.map(depth));
    const next = prune(list.map((d) => (depth(d) === deepest ? parentOf(d) : d)));
    if (next.length === list.length && next.every((d, i) => d === list[i])) break;
    list = [...new Set(next)];
  }
  return list;
}

/** Các bảng, mới nhất trước. */
export const CLI_FLAG_TABLES: readonly CliFlagTable[] = [V2_1];

/** Đọc major.minor từ chuỗi phiên bản (`2.1.332 (Claude Code)`). */
export function parseClaudeVersion(text: string | undefined): [number, number] | undefined {
  const m = /(\d+)\.(\d+)/.exec(text ?? '');
  return m ? [Number(m[1]), Number(m[2])] : undefined;
}

/**
 * Bảng cho phiên bản `version`. Phiên bản chưa biết, hoặc mới hơn mọi bảng, dùng bảng mới nhất;
 * cũ hơn mọi bảng thì `undefined` (doctor báo SYS-07).
 */
export function flagTableFor(version: string | undefined): CliFlagTable | undefined {
  const v = parseClaudeVersion(version);
  const newest = CLI_FLAG_TABLES[0];
  if (v === undefined) return newest;
  return CLI_FLAG_TABLES.find(
    (t) => v[0] > t.minVersion[0] || (v[0] === t.minVersion[0] && v[1] >= t.minVersion[1]),
  );
}

/** Danh sách tham số cho `claude` của một phiên. */
export function buildArgs(flags: SessionFlags, version?: string): string[] {
  const table = flagTableFor(version) ?? CLI_FLAG_TABLES[0];
  if (table === undefined) throw new Error('Không có bảng tham số Claude Code');
  return table.build(flags);
}
