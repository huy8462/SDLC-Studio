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
      const list = f.allowedTools.join(',');
      args.push('--tools', list, '--allowedTools', list);
    }
    for (const dir of f.addDirs ?? []) args.push('--add-dir', dir);
    if (f.permissionMode !== undefined) args.push('--permission-mode', f.permissionMode);
    if (f.systemPromptFile !== undefined) {
      args.push('--append-system-prompt-file', f.systemPromptFile);
    }
    return args;
  },
};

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
