/**
 * Định nghĩa tác tử (`AgentDefinition`, mục 5.6 của DDD-00; TSK-054 bước 1): skill, tệp đầu vào,
 * thư mục được ghi, công cụ được phép, điều kiện riêng. Gói giai đoạn đăng ký định nghĩa của mình;
 * tác tử review của cổng là định nghĩa dùng chung (TSK-057).
 */
import type { CommitOptions, Repo } from '../git/index.js';
import type { Result } from '../kernel/index.js';
import type { Project } from '../project/model.js';
import type { AgentRun, RunUnit } from './model.js';

/** Bối cảnh khi lập đầu vào của một lần chạy. */
/** Phần ngoài phạm vi đã bị loại khỏi một đơn vị, phần hợp lệ vẫn được commit (DEF-P4-008). */
export interface UnitWarning {
  /** Mã ERR (ví dụ ERR-S2-03, ERR-S4-05). */
  readonly code: string;
  /** Mục, tệp bị loại. */
  readonly detail?: string;
}

export interface DefinitionContext {
  readonly repo: Repo;
  readonly project: Project;
  readonly stage: number;
  /** Commit của cây làm việc phụ (đầu nhánh chính lúc bắt đầu). */
  readonly commit: string;
  readonly target?: string;
  readonly instruction?: string;
  /** Người chạy, làm tác giả của commit mà `finish` tạo (ví dụ `gate.review`). */
  readonly author?: { readonly name: string; readonly email: string };
  readonly commitOptions?: CommitOptions;
}

export interface AgentDefinition {
  readonly agentType: string;
  /** Giai đoạn chạy được; `any` cho tác tử dùng chung (review, dịch). */
  readonly stages: readonly number[] | 'any';
  /** Tác tử soạn: cần giai đoạn đang mở và giữ khóa giai đoạn (BR-COR-27). */
  readonly compose: boolean;
  /** Nội dung skill, ghi vào tệp và nạp bằng `--append-system-prompt-file`. */
  readonly skill: string;
  /** Thư mục (tương đối, dấu `/`) mà đơn vị được ghi vào; tệp `review.json` ở gốc thì ghi `.`. */
  readonly writeDirs: readonly string[];
  /** Tệp cụ thể được ghi (ngoài `writeDirs`), ví dụ `review.json`. */
  readonly writeFiles?: readonly string[];
  /** Tệp được ghi nhưng không chép sang nhánh chính (tệp kết quả như `review.json`). */
  readonly keepOut?: readonly string[];
  readonly allowedTools: readonly string[];
  /** Tệp đầu vào (tương đối với gốc repo) mà phiên được đọc. */
  inputs(ctx: DefinitionContext): Promise<Result<string[]>>;
  /** Điều kiện riêng của gói giai đoạn (bước 3 của `startRun`), ví dụ ERR-S2-01. */
  precondition?(ctx: DefinitionContext): Promise<Result<void>>;
  /**
   * Sau khi phiên hoàn tất và đơn vị cuối đã xử lý, trước khi gỡ cây phụ: đọc tệp kết quả trong
   * cây phụ `dir` (ví dụ `review.json`). Lỗi thì lần chạy kết thúc `error` với mã của lỗi.
   */
  finish?(
    dir: string,
    run: AgentRun,
    ctx: DefinitionContext,
  ): Promise<Result<readonly RunUnit[] | undefined>>;
  /**
   * Tác tử làm trên nhánh riêng và tự commit (tác tử `code` của giai đoạn 5; mục 2.2 của DDD-05,
   * ADR-007): trả tên nhánh của lần chạy. Bộ điều phối gắn cây phụ cố định cho nhánh (dùng lại khi
   * giao lại), không chạy `commitUnit`, cho tác tử đổi đúng ref của nhánh đó, và giữ cây phụ cùng
   * nhánh khi lần chạy kết thúc. `finish` trả đơn vị (commit vi phạm quy ước) để ghi vào lần chạy.
   */
  ownBranch?(ctx: DefinitionContext): string;
  /**
   * Trước khi kiểm và commit đơn vị `unit`: sửa tệp trong cây phụ `dir` để đi cùng commit của đơn
   * vị (tác tử dịch ghi `sourceHashes`). Lỗi thì đơn vị bị loại với mã của lỗi. Trả `UnitWarning`
   * khi đã hoàn nguyên phần ngoài phạm vi trong `dir` và giữ phần hợp lệ (DEF-P4-008): đơn vị được
   * commit kèm cảnh báo; không còn thay đổi nào thì đơn vị bị loại với mã của cảnh báo.
   */
  beforeUnit?(
    dir: string,
    unit: string,
    ctx: DefinitionContext,
    // eslint-disable-next-line @typescript-eslint/no-invalid-void-type -- Result<void> của hàm cũ vẫn hợp lệ
  ): Promise<Result<void | UnitWarning>>;
  /**
   * Gọi `beforeUnit` cả khi đơn vị chưa đổi tệp nào (tác tử dịch ghi `sourceHashes` cho mục nó xác
   * nhận đã đúng mà không sửa). Sau `beforeUnit` vẫn không có tệp đổi thì đơn vị bị bỏ qua như cũ.
   */
  readonly beforeEmptyUnit?: boolean;
}

export type AgentRegistry = readonly AgentDefinition[];

/**
 * Lệnh git mà tác tử được chạy (TSK-113 bước 2): chỉ đọc và commit trong cây làm việc của mình.
 * Đổi nhánh, ref, lịch sử, cấu hình hoặc đẩy ra ngoài thì không; chỉ lõi gộp vào nhánh chính
 * (BR-S5-05). Tùy chọn đứng trước lệnh con (`git -C`, `--git-dir`) cũng không.
 */
const ALLOWED_GIT = new Set([
  'status',
  'diff',
  'add',
  'commit',
  'log',
  'show',
  'ls-files',
  'rm',
  'mv',
]);

/**
 * Công cụ shell không an toàn trong `allowedTools` (TSK-113 bước 2, cờ bảo mật 3 của review cổng 3).
 * Shell chỉ được cho qua quy tắc quyền của Claude Code dạng `Bash(lệnh)` hoặc `Bash(tiền tố:*)`:
 * `Bash`, `PowerShell` trần, quy tắc rỗng, `*` đứng đầu hoặc lệnh git ngoài `ALLOWED_GIT` đều bị từ chối. Claude Code
 * từ chối lệnh ghép (`a && b`, `a; b`) không khớp quy tắc (phép thử mục 8 của REPORT.md).
 */
export function unsafeTools(allowedTools: readonly string[]): string[] {
  return allowedTools.filter((t) => {
    const m = /^(Bash|PowerShell)(?:\((.*)\))?$/.exec(t.trim());
    if (m === null) return false;
    const rule = (m[2] ?? '').trim();
    if (rule === '' || rule.startsWith('*') || rule.startsWith(':')) return true;
    const words = rule.replace(/:\*$/, '').split(/\s+/);
    const at = words.findIndex((w) => /(^|[/\\])git(\.exe)?$/i.test(w));
    if (at < 0) return false;
    const sub = words[at + 1];
    return sub === undefined || !ALLOWED_GIT.has(sub);
  });
}

/** Định nghĩa của cặp (giai đoạn, loại tác tử); không có thì `undefined`. */
export function definitionFor(
  registry: AgentRegistry,
  stage: number,
  agentType: string,
): AgentDefinition | undefined {
  return registry.find(
    (d) => d.agentType === agentType && (d.stages === 'any' || d.stages.includes(stage)),
  );
}

/** Loại tác tử chạy được ở giai đoạn `stage` (cho `StageWorkspace.agentTypes`). */
export function agentTypesOf(registry: AgentRegistry, stage: number): string[] {
  return [
    ...new Set(
      registry
        .filter((d) => d.stages === 'any' || d.stages.includes(stage))
        .map((d) => d.agentType),
    ),
  ];
}

/** Chỉ dẫn gửi qua đầu vào chuẩn của phiên. */
export function sessionPrompt(
  def: AgentDefinition,
  inputs: readonly string[],
  ctx: Pick<DefinitionContext, 'target' | 'instruction'>,
): string {
  const lines = [
    `Tác tử: ${def.agentType}.`,
    ...(ctx.target ? [`Đối tượng: ${ctx.target}.`] : []),
    'Tệp đầu vào:',
    ...inputs.map((f) => `- ${f}`),
    'Chỉ được ghi vào:',
    ...[...def.writeDirs, ...(def.writeFiles ?? [])].map((d) => `- ${d}`),
    'Sau khi xong mỗi đơn vị (một mục, một CMP, một tài liệu), in đúng một dòng `<<unit-done: <tên đơn vị>>>`.',
    ...(ctx.instruction ? ['Chỉ dẫn của người dùng:', ctx.instruction] : []),
  ];
  return `${lines.join('\n')}\n`;
}
