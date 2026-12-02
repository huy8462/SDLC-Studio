/**
 * SCR-50 Prototype và nhận xét (FR-S4-05, FR-S4-06, FR-S4-09, FR-S4-10; mục 2.2, 5.6, 5.7 của DDD-04;
 * TSK-104).
 *
 * Khung chạy prototype: tệp `prototype/<SCR>/<trạng thái>.html` của commit nội dung cổng 4, phục vụ ở
 * `/prototype/{projectId}/`, nhúng trong `iframe` có `sandbox="allow-scripts"` (không có
 * `allow-same-origin`, nên mã của prototype chạy được nhưng không gọi được `/api`). Thanh trên hiện mã
 * SCR, tên, trạng thái, kích thước đang xem, FR liên quan và liên kết tới đặc tả SCR. Chọn kích thước
 * đổi chiều rộng, chiều cao của khung theo `ProjectParams.viewports`.
 *
 * Cột phải: ô nhận xét cho màn hình đang xem (`addDesignComment`, 5 đến 2.000 ký tự: ERR-S4-02), danh
 * sách nhận xét chia thẻ theo trạng thái, và cách xử lý cho nhận xét Mới (`resolveDesignComment`):
 * "Yêu cầu sửa" chạy tác tử sửa một màn hình (`reviseScreen`) rồi người soạn xác nhận Đã sửa; "Chuyển
 * thành CR" ghi mã CR (mở SCR-16 để tạo CR); "Không sửa" bắt buộc lý do 5 đến 1.000 ký tự (ERR-S4-03,
 * BR-S4-23). Ô "Yêu cầu sửa màn hình này" chạy tác tử sửa cho màn hình đang xem mà không cần nhận xét.
 *
 * Quyền (mục 5.9 của DDD-04): ghi nhận xét: mọi quyền; xử lý nhận xét, sửa màn hình: Người soạn.
 *
 * Tệp này cũng chứa phần dùng chung của SCR-50 đến SCR-52: truy vấn danh sách thiết kế, quyền, nhãn
 * trạng thái, kích thước.
 */
import { Button, NativeSelect, Radio, Textarea, TextInput } from '@mantine/core';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { ApiError, type Ok } from '../../api/client.js';
import { useApi, useProject, useSession, useUsers } from '../../api/endpoints.js';
import { AppShell, PageHeader, S4_PATHS, Screen } from '../../components/AppShell.js';
import { EmptyState, ErrorAlert, LoadingBlock } from '../../components/DataState.js';
import { Badge, type Tone } from '../../components/StatusBadge.js';
import { crNewLink } from '../../lib/cr-link.js';
import { CodeLink } from '../s2/SrsData.js';
import './s4b.css';

const enc = encodeURIComponent;

// ---------------------------------------------------------------------------------------------
// Phần dùng chung của SCR-50 đến SCR-52

/** Đường dẫn của màn hình giai đoạn 4 trên giao diện web. */
export const s4Path = (projectId: string, screen: keyof typeof S4_PATHS) =>
  `/p/${enc(projectId)}/stage/4/${S4_PATHS[screen]}`;

/** Đường dẫn API của gói giai đoạn 4. */
export const s4Api = (projectId: string) => `/projects/${enc(projectId)}/s4`;

/** Khóa truy vấn của giai đoạn 4. */
export const s4Keys = {
  all: (id: string) => ['project', id, 's4'] as const,
  screens: (id: string) => ['project', id, 's4', 'screens'] as const,
  comments: (id: string) => ['project', id, 's4', 'comments'] as const,
  screenshots: (id: string, scr: string | undefined) =>
    ['project', id, 's4', 'screenshots', scr ?? '*'] as const,
  a11y: (id: string) => ['project', id, 's4', 'a11y'] as const,
};

/** Dòng của `listScreenDesigns` kèm các trường máy chủ thêm (báo cáo TSK-102). */
export interface ScreenDesignRow {
  readonly scr: string;
  readonly state: string;
  readonly file: string;
  readonly fields: readonly string[];
  readonly noDataLoad: boolean;
  readonly designed?: boolean;
  readonly fileExists?: boolean;
  readonly name?: string;
  readonly frCodes?: readonly string[];
  readonly srsDocId?: string;
}

export function useScreenDesigns(
  projectId: string,
): UseQueryResult<readonly ScreenDesignRow[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s4Keys.screens(projectId),
    queryFn: async ({ signal }) =>
      (await api.call('listScreenDesigns', `${s4Api(projectId)}/screens`, {
        signal,
      })) as unknown as ScreenDesignRow[],
  });
}

/** Thiết kế đã có tệp trong prototype (bỏ dòng giữ chỗ của SCR chưa thiết kế). */
export const designedRows = (rows: readonly ScreenDesignRow[]) =>
  rows.filter((r) => r.designed !== false && r.fileExists !== false);

/** Mã SCR theo thứ tự số, không trùng. Hàm thuần. */
export function scrCodes(rows: readonly { scr: string }[]): string[] {
  return [...new Set(rows.map((r) => r.scr))].sort(byScr);
}

/** So hai mã SCR theo phần số (SCR-9 trước SCR-10). Hàm thuần. */
export function byScr(a: string, b: string): number {
  const n = (s: string) => Number(/(\d+)(?:\.\d+)?$/.exec(s)?.[1] ?? Number.MAX_SAFE_INTEGER);
  return n(a) - n(b) || a.localeCompare(b);
}

const STATE_RANK: Readonly<Record<string, number>> = { default: 0, loading: 1, empty: 2, error: 3 };

/** Xếp trạng thái: mặc định, đang tải, rỗng, lỗi rồi các trạng thái quyền. Hàm thuần. */
export function byState(a: string, b: string): number {
  return (STATE_RANK[a] ?? 4) - (STATE_RANK[b] ?? 4) || a.localeCompare(b);
}

/** Tên trạng thái để hiện; `role-<quyền>` thành "Quyền: <quyền>". */
export function useStateLabel(): (state: string | undefined) => string {
  const { t } = useTranslation();
  return (state) => {
    if (state === undefined || state === '') return t('s4b.states.default');
    if (state in STATE_RANK) return t(`s4b.states.${state}`);
    const role = /^role[-:](.+)$/.exec(state)?.[1];
    return role ? t('s4b.states.role', { role }) : state;
  };
}

/** Kích thước màn hình của dự án (`ProjectParams.viewports`). */
export interface ViewportSize {
  readonly name: string;
  readonly width: number;
  readonly height: number;
}

/** Kích thước mặc định của FR-S4-07 khi dự án chưa cấu hình. */
export const DEFAULT_VIEWPORTS: readonly ViewportSize[] = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

export function useViewports(projectId: string): readonly ViewportSize[] {
  const project = useProject(projectId);
  const list = project.data?.params?.viewports ?? [];
  return list.length > 0 ? list : DEFAULT_VIEWPORTS;
}

/** "Máy tính 1440 × 900" khi biết kích thước, nếu không chỉ tên. Hàm thuần. */
export function viewportLabel(name: string, viewports: readonly ViewportSize[]): string {
  const v = viewports.find((x) => x.name === name);
  return v ? `${v.name} ${v.width} × ${v.height}` : name;
}

/** Bảy ký tự đầu của mã commit. Hàm thuần. */
export const shortCommit = (c: string | undefined) => (c ?? '').slice(0, 7);

export interface S4Roles {
  /** Có quyền Người soạn; `undefined` khi không đọc được vai trò (máy chủ kiểm lại). */
  readonly canEdit: boolean | undefined;
  /** Quyền và vai trò ký người dùng đang giữ, để hiện trong hộp báo quyền. */
  readonly held: readonly string[];
  /** Tên hiển thị theo mã người dùng. */
  readonly names: ReadonlyMap<string, string>;
}

/**
 * Quyền của người dùng trên SCR-50 đến SCR-52. Không đọc được danh sách người dùng thì không khóa nút
 * nào; máy chủ vẫn kiểm lại (ERR-PRJ-05).
 */
export function useS4Roles(projectId: string): S4Roles {
  const { t } = useTranslation();
  const session = useSession();
  const users = useUsers(projectId);
  const me = session.data?.user?.id;
  const names = new Map((users.data?.users ?? []).map((u) => [u.id, u.displayName]));
  if (!users.isSuccess || me === undefined) return { canEdit: undefined, held: [], names };
  const mine = users.data.roles.find((r) => r.userId === me);
  const permissions = mine?.permissions ?? [];
  return {
    canEdit: permissions.includes('author'),
    held: [...permissions.map((p) => t(`permission.${p}`)), ...(mine?.signRoles ?? [])],
    names,
  };
}

/** Hộp báo "Một số thao tác trên màn hình này cần quyền khác" (biến thể vai trò của prototype). */
export function S4RoleNotice({
  held,
  needs,
}: {
  readonly held: readonly string[];
  readonly needs: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="alert t-yellow" role="status" data-testid="role-notice">
      <span className="a-t">{t('s4b.roleNoticeTitle')}</span>
      <span>
        {t('s4b.roleNoticeBody', {
          held: held.length > 0 ? held.join(', ') : t('s4b.noRole'),
          needs,
        })}
      </span>
    </div>
  );
}

/** Nút bị khóa theo quyền như prototype: vẫn nhận tiêu điểm, có `aria-disabled` và lời giải thích. */
export function lockProps(locked: boolean, title: string) {
  return locked ? { 'aria-disabled': true, 'data-disabled': true, title } : {};
}

/** Lỗi phía trình duyệt mang mã ERR như máy chủ trả, để hiện cùng hộp báo lỗi. */
export const clientError = (code: string) => new ApiError(code, 422, code, {});

/** Số ký tự (theo điểm mã) sau khi bỏ khoảng trắng đầu cuối. */
const len = (s: string) => [...s.trim()].length;

// ---------------------------------------------------------------------------------------------
// Nhận xét (FR-S4-09)

export const COMMENT_MIN = 5;
export const COMMENT_MAX = 2000;
export const REASON_MIN = 5;
export const REASON_MAX = 1000;
export const INSTRUCTION_MIN = 5;
export const INSTRUCTION_MAX = 2000;

export const COMMENT_STATUSES = ['new', 'fixed', 'to_cr', 'wont_fix'] as const;
export type CommentStatus = (typeof COMMENT_STATUSES)[number];
export const COMMENT_TONE: Readonly<Record<CommentStatus, Tone>> = {
  new: 'blue',
  fixed: 'green',
  to_cr: 'violet',
  wont_fix: 'gray',
};

export type DesignComment = Ok<'listDesignComments'>[number];

/** Nội dung nhận xét hợp lệ (5 đến 2.000 ký tự, ERR-S4-02). Hàm thuần. */
export const commentOk = (s: string) => len(s) >= COMMENT_MIN && len(s) <= COMMENT_MAX;
/** Lý do không sửa hợp lệ (5 đến 1.000 ký tự, BR-S4-23). Hàm thuần. */
export const reasonOk = (s: string) => len(s) >= REASON_MIN && len(s) <= REASON_MAX;
/** Yêu cầu sửa màn hình hợp lệ (5 đến 2.000 ký tự). Hàm thuần. */
export const instructionOk = (s: string) => len(s) >= INSTRUCTION_MIN && len(s) <= INSTRUCTION_MAX;
const CR_CODE = /^CR-\d+$/;

/** Số nhận xét theo trạng thái. Hàm thuần. */
export function commentCounts(list: readonly DesignComment[]): Record<CommentStatus, number> {
  const out: Record<CommentStatus, number> = { new: 0, fixed: 0, to_cr: 0, wont_fix: 0 };
  for (const c of list) out[c.status] += 1;
  return out;
}

/**
 * Nhận xét của một thẻ trạng thái: nhận xét của màn hình đang xem trước, rồi mới nhất trước. Hàm
 * thuần.
 */
export function commentsInTab(
  list: readonly DesignComment[],
  status: CommentStatus,
  currentScr: string | undefined,
): DesignComment[] {
  return list
    .filter((c) => c.status === status)
    .sort(
      (a, b) =>
        Number(b.scr === currentScr) - Number(a.scr === currentScr) ||
        b.at.localeCompare(a.at) ||
        b.id - a.id,
    );
}

function useComments(projectId: string): UseQueryResult<DesignComment[], ApiError> {
  const api = useApi();
  return useQuery({
    queryKey: s4Keys.comments(projectId),
    queryFn: ({ signal }) =>
      api.call('listDesignComments', `${s4Api(projectId)}/comments`, { signal }),
  });
}

function useAddComment(
  projectId: string,
): UseMutationResult<DesignComment, ApiError, { scr: string; content: string }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      api.call('addDesignComment', `${s4Api(projectId)}/comments`, { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s4Keys.comments(projectId) }),
  });
}

type Resolution =
  | { status: 'fixed' }
  | { status: 'to_cr'; crCode: string }
  | { status: 'wont_fix'; wontFixReason: string };

function useResolveComment(
  projectId: string,
): UseMutationResult<DesignComment, ApiError, { id: number; body: Resolution }> {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }) =>
      api.call('resolveDesignComment', `${s4Api(projectId)}/comments/${id}`, {
        method: 'PUT',
        body,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: s4Keys.comments(projectId) }),
  });
}

export type AgentRunView = Ok<'reviseScreen'>;

function useReviseScreen(
  projectId: string,
): UseMutationResult<AgentRunView, ApiError, { scr: string; instruction: string }> {
  const api = useApi();
  return useMutation({
    mutationFn: ({ scr, instruction }) =>
      api.call('reviseScreen', `${s4Api(projectId)}/screens/${enc(scr)}/revise`, {
        method: 'POST',
        body: { instruction },
      }),
  });
}

/** Thông báo đã chạy tác tử sửa màn hình, kèm liên kết tới SCR-22. */
function RunStarted({
  projectId,
  run,
}: {
  readonly projectId: string;
  readonly run: AgentRunView;
}) {
  const { t } = useTranslation();
  return (
    <div className="alert t-green" role="status" data-testid="revise-started">
      <span className="a-t">{t('s4b.proto.reviseStarted')}</span>
      <span>
        {t('s4b.proto.reviseStartedBody')}{' '}
        <Link to={`/p/${enc(projectId)}/runs/${enc(run.runId)}`}>{run.runId}</Link>
      </span>
    </div>
  );
}

function CommentForm({ projectId, scr }: { readonly projectId: string; readonly scr: string }) {
  const { t } = useTranslation();
  const add = useAddComment(projectId);
  const [content, setContent] = useState('');
  const [invalid, setInvalid] = useState(false);
  const shown = invalid ? clientError('ERR-S4-02') : add.isError ? add.error : undefined;
  return (
    <section className="card" aria-label={t('s4b.proto.commentFor', { scr })}>
      <div className="card-h">
        <h2>{t('s4b.proto.commentFor', { scr })}</h2>
      </div>
      <div className="card-b">
        <div className="form">
          {shown ? <ErrorAlert error={shown} /> : null}
          <div data-field="Nội dung nhận xét">
            <Textarea
              label={t('s4b.proto.content')}
              placeholder={t('s4b.proto.contentPlaceholder')}
              description={t('s4b.proto.contentHint')}
              inputWrapperOrder={['label', 'input', 'description', 'error']}
              required
              autosize
              minRows={3}
              maxLength={COMMENT_MAX}
              value={content}
              onChange={(e) => {
                setContent(e.currentTarget.value);
                setInvalid(false);
              }}
            />
          </div>
          <div className="form-actions">
            <Button
              loading={add.isPending}
              onClick={() => {
                if (!commentOk(content)) {
                  setInvalid(true);
                  return;
                }
                add.mutate({ scr, content: content.trim() }, { onSuccess: () => setContent('') });
              }}
            >
              {t('s4b.proto.send')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

type Choice = 'fixed' | 'to_cr' | 'wont_fix';

function ResolveForm({
  projectId,
  comment,
  locked,
}: {
  readonly projectId: string;
  readonly comment: DesignComment;
  readonly locked: boolean;
}) {
  const { t } = useTranslation();
  const resolve = useResolveComment(projectId);
  const revise = useReviseScreen(projectId);
  const [choice, setChoice] = useState<Choice>('fixed');
  const [instruction, setInstruction] = useState(comment.content);
  const [reason, setReason] = useState('');
  const [crCode, setCrCode] = useState('');
  const [problem, setProblem] = useState<string | undefined>();
  const lockTitle = t('s4b.locked');
  const name = `resolve-${comment.id}`;
  const shown = problem
    ? clientError(problem)
    : resolve.isError
      ? resolve.error
      : revise.isError
        ? revise.error
        : undefined;
  const apply = () => {
    if (locked) return;
    setProblem(undefined);
    if (choice === 'wont_fix') {
      if (!reasonOk(reason)) return setProblem('ERR-S4-03');
      resolve.mutate({
        id: comment.id,
        body: { status: 'wont_fix', wontFixReason: reason.trim() },
      });
    } else if (choice === 'to_cr') {
      const code = crCode.trim().toUpperCase();
      if (!CR_CODE.test(code)) return;
      resolve.mutate({ id: comment.id, body: { status: 'to_cr', crCode: code } });
    } else {
      if (!instructionOk(instruction)) return;
      revise.mutate({ scr: comment.scr, instruction: instruction.trim() });
    }
  };
  return (
    <div className="form" data-testid={`resolve-${comment.id}`}>
      {shown ? <ErrorAlert error={shown} /> : null}
      <div data-field="Cách xử lý">
        <Radio.Group
          label={t('s4b.proto.resolution')}
          required
          name={name}
          value={choice}
          onChange={(v) => {
            setChoice(v as Choice);
            setProblem(undefined);
          }}
        >
          <div className="opts">
            {(['fixed', 'to_cr', 'wont_fix'] as const).map((c) => (
              <Radio key={c} value={c} label={t(`s4b.proto.choice.${c}`)} disabled={locked} />
            ))}
          </div>
        </Radio.Group>
      </div>
      {choice === 'fixed' ? (
        <div data-field="Yêu cầu sửa màn hình">
          <Textarea
            label={t('s4b.proto.instruction')}
            description={t('s4b.proto.instructionHint')}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            autosize
            minRows={2}
            maxLength={INSTRUCTION_MAX}
            disabled={locked}
            value={instruction}
            error={
              !locked && instruction !== '' && !instructionOk(instruction)
                ? t('s4b.proto.instructionLength')
                : undefined
            }
            onChange={(e) => setInstruction(e.currentTarget.value)}
          />
        </div>
      ) : null}
      {choice === 'to_cr' ? (
        <TextInput
          label={t('s4b.proto.crCode')}
          description={t('s4b.proto.crCodeHint')}
          inputWrapperOrder={['label', 'input', 'description', 'error']}
          placeholder="CR-0007"
          required
          disabled={locked}
          value={crCode}
          error={
            crCode !== '' && !CR_CODE.test(crCode.trim().toUpperCase())
              ? t('s4b.proto.crCodeInvalid')
              : undefined
          }
          onChange={(e) => setCrCode(e.currentTarget.value)}
        />
      ) : null}
      {choice === 'wont_fix' ? (
        <div data-field="Lý do không sửa">
          <Textarea
            label={t('s4b.proto.reason')}
            description={t('s4b.proto.reasonHint')}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            required
            autosize
            minRows={2}
            maxLength={REASON_MAX}
            disabled={locked}
            value={reason}
            onChange={(e) => {
              setReason(e.currentTarget.value);
              setProblem(undefined);
            }}
          />
        </div>
      ) : null}
      {revise.data ? <RunStarted projectId={projectId} run={revise.data} /> : null}
      <div className="form-actions">
        <Button
          loading={resolve.isPending || revise.isPending}
          onClick={apply}
          {...lockProps(locked, lockTitle)}
        >
          {choice === 'fixed' ? t('s4b.proto.sendRevise') : t('s4b.proto.apply')}
        </Button>
        {choice === 'fixed' ? (
          <Button
            variant="default"
            loading={resolve.isPending}
            onClick={() => {
              if (!locked) resolve.mutate({ id: comment.id, body: { status: 'fixed' } });
            }}
            {...lockProps(locked, lockTitle)}
          >
            {t('s4b.proto.confirmFixed')}
          </Button>
        ) : null}
        {choice === 'to_cr' ? (
          locked ? (
            <Button variant="default" {...lockProps(true, lockTitle)}>
              {t('s4b.proto.choice.to_cr')}
            </Button>
          ) : (
            <Link
              className="btn"
              to={crNewLink(projectId, {
                codes: [comment.scr],
                title: t('s4b.proto.crTitle', { scr: comment.scr }),
                description: comment.content,
                fromComment: comment.id,
              })}
            >
              {t('s4b.proto.createCr')}
            </Link>
          )
        ) : null}
      </div>
    </div>
  );
}

function CommentItem({
  projectId,
  comment,
  names,
  locked,
  onOpenScr,
}: {
  readonly projectId: string;
  readonly comment: DesignComment;
  readonly names: ReadonlyMap<string, string>;
  readonly locked: boolean;
  readonly onOpenScr: (scr: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const when = new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(comment.at));
  return (
    <div className="stack tight" data-comment={comment.id}>
      <div className="row">
        <Badge tone={COMMENT_TONE[comment.status]}>{t(`s4b.proto.status.${comment.status}`)}</Badge>
        <button
          type="button"
          className="s4-linklike code"
          onClick={() => onOpenScr(comment.scr)}
          title={t('s4b.proto.viewScr', { scr: comment.scr })}
        >
          {comment.scr}
        </button>
        <span className="dim">
          {names.get(comment.author) ?? comment.author} · {when}
        </span>
      </div>
      <p className="pre">{comment.content}</p>
      {comment.status === 'to_cr' && comment.crCode ? (
        <div className="row">
          <Link className="code" to={`/p/${enc(projectId)}/cr/${enc(comment.crCode)}`}>
            {comment.crCode}
          </Link>
        </div>
      ) : null}
      {comment.status === 'wont_fix' && comment.wontFixReason ? (
        <p className="dim">
          {t('s4b.proto.reason')}: {comment.wontFixReason}
        </p>
      ) : null}
      {comment.status === 'new' ? (
        <ResolveForm projectId={projectId} comment={comment} locked={locked} />
      ) : null}
    </div>
  );
}

function CommentList({
  projectId,
  currentScr,
  roles,
  onOpenScr,
}: {
  readonly projectId: string;
  readonly currentScr: string | undefined;
  readonly roles: S4Roles;
  readonly onOpenScr: (scr: string) => void;
}) {
  const { t } = useTranslation();
  const comments = useComments(projectId);
  const [tab, setTab] = useState<CommentStatus>('new');
  const list = comments.data ?? [];
  const counts = commentCounts(list);
  const shown = commentsInTab(list, tab, currentScr);
  return (
    <section className="card" aria-label={t('s4b.proto.comments')}>
      <div className="card-h">
        <h2>{t('s4b.proto.comments')}</h2>
        <nav className="tabs" aria-label={t('s4b.proto.statusTabs')}>
          {COMMENT_STATUSES.map((s) => (
            <a
              key={s}
              href={`#${s}`}
              aria-current={s === tab ? 'true' : undefined}
              onClick={(e) => {
                e.preventDefault();
                setTab(s);
              }}
            >
              <span>{t(`s4b.proto.status.${s}`)}</span>
              <span className="cnt">{counts[s]}</span>
            </a>
          ))}
        </nav>
      </div>
      <div className="card-b">
        {comments.isError ? (
          <ErrorAlert error={comments.error} onRetry={() => void comments.refetch()} />
        ) : comments.isPending ? (
          <LoadingBlock rows={3} />
        ) : shown.length === 0 ? (
          <p className="dim" data-testid="comments-empty">
            {t('s4b.proto.noComments')}
          </p>
        ) : (
          <div className="stack">
            {shown.map((c, i) => (
              <div key={c.id} className="stack">
                {i > 0 ? <div className="hr" /> : null}
                <CommentItem
                  projectId={projectId}
                  comment={c}
                  names={roles.names}
                  locked={roles.canEdit === false}
                  onOpenScr={onOpenScr}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** Ô "Yêu cầu sửa màn hình này" (FR-S4-10): tác tử chỉ sửa màn hình đang xem. */
function ReviseCard({
  projectId,
  scr,
  locked,
}: {
  readonly projectId: string;
  readonly scr: string;
  readonly locked: boolean;
}) {
  const { t } = useTranslation();
  const revise = useReviseScreen(projectId);
  const [instruction, setInstruction] = useState('');
  return (
    <section className="card" aria-label={t('s4b.proto.reviseTitle', { scr })}>
      <div className="card-h">
        <h2>{t('s4b.proto.reviseTitle', { scr })}</h2>
      </div>
      <div className="card-b">
        <div className="form">
          {revise.isError ? <ErrorAlert error={revise.error} /> : null}
          <Textarea
            label={t('s4b.proto.instruction')}
            description={t('s4b.proto.instructionHint')}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            autosize
            minRows={2}
            maxLength={INSTRUCTION_MAX}
            disabled={locked}
            value={instruction}
            error={
              instruction !== '' && !instructionOk(instruction)
                ? t('s4b.proto.instructionLength')
                : undefined
            }
            onChange={(e) => setInstruction(e.currentTarget.value)}
          />
          {revise.data ? <RunStarted projectId={projectId} run={revise.data} /> : null}
          <div className="form-actions">
            <Button
              variant="default"
              loading={revise.isPending}
              onClick={() => {
                if (locked || !instructionOk(instruction)) return;
                revise.mutate({ scr, instruction: instruction.trim() });
              }}
              {...lockProps(locked, t('s4b.locked'))}
            >
              {t('s4b.proto.sendRevise')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------------------------
// Khung prototype (FR-S4-05, FR-S4-06)

/** Địa chỉ của một tệp thiết kế trên máy chủ prototype. `file` tính từ `docs/UIUX/`. Hàm thuần. */
export function prototypeSrc(projectId: string, file: string): string {
  const rel = file.replace(/^\.?\/?(?:docs\/UIUX\/)?prototype\//, '');
  return `/prototype/${enc(projectId)}/${rel.split('/').map(enc).join('/')}`;
}

/** Thiết kế đang xem: SCR theo đường dẫn (mặc định SCR đầu), trạng thái theo `?state=`. */
export function pickDesign(
  rows: readonly ScreenDesignRow[],
  scr: string | undefined,
  state: string | null,
): ScreenDesignRow | undefined {
  const ofScr = (code: string) =>
    rows.filter((r) => r.scr === code).sort((a, b) => byState(a.state, b.state));
  const first = scrCodes(rows)[0];
  const list = ofScr(scr !== undefined && rows.some((r) => r.scr === scr) ? scr : (first ?? ''));
  return list.find((r) => r.state === state) ?? list[0];
}

export function Prototype() {
  const { t } = useTranslation();
  const { projectId = '', scr: scrParam } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const session = useSession();
  const designs = useScreenDesigns(projectId);
  const roles = useS4Roles(projectId);
  const viewports = useViewports(projectId);
  const stateLabel = useStateLabel();
  const rows = designedRows(designs.data ?? []);
  const current = pickDesign(rows, scrParam, params.get('state'));
  const viewport = viewports.find((v) => v.name === params.get('viewport')) ?? viewports[0];
  // Số lần khung tải trang: lần sau lần đầu là người dùng đã bấm sang màn hình khác trong prototype.
  const [loads, setLoads] = useState<{ key: string; n: number }>({ key: '', n: 0 });
  const [nonce, setNonce] = useState(0);
  const frameKey = current ? `${current.file}@${viewport?.name ?? ''}` : '';
  const moved = loads.key === frameKey && loads.n > 1;
  const state = designs.isError
    ? 'error'
    : designs.data === undefined
      ? 'loading'
      : current === undefined
        ? 'empty'
        : 'default';
  const base = `/p/${enc(projectId)}`;
  const listLink = (
    <Link className="btn" to={s4Path(projectId, 'screenList')}>
      {t('s4b.toList')}
    </Link>
  );
  const openScr = (code: string, st?: string) => {
    const next = new URLSearchParams(params);
    if (st) next.set('state', st);
    else next.delete('state');
    void navigate(`${s4Path(projectId, 'prototype')}/${enc(code)}?${next.toString()}`);
  };
  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next);
  };
  const scrStates = current
    ? rows.filter((r) => r.scr === current.scr).sort((a, b) => byState(a.state, b.state))
    : [];
  const locked = roles.canEdit === false;
  return (
    <AppShell user={session.data?.user} project={{ code: projectId }}>
      <Screen scr="SCR-50" state={state}>
        <PageHeader title={t('s4b.proto.title')} sub={t('s4b.proto.sub')} actions={listLink} />
        {state === 'error' ? (
          <ErrorAlert error={designs.error} onRetry={() => void designs.refetch()} />
        ) : null}
        {state === 'loading' ? <LoadingBlock rows={7} /> : null}
        {state === 'empty' ? (
          <EmptyState
            title={t('s4b.proto.emptyTitle')}
            action={
              <Link className="btn primary" to={s4Path(projectId, 'screenList')}>
                {t('s4b.toList')}
              </Link>
            }
          >
            {t('s4b.proto.emptyBody')}
          </EmptyState>
        ) : null}
        {state === 'default' && current && viewport ? (
          <>
            {locked ? <S4RoleNotice held={roles.held} needs={t('s4b.proto.needs')} /> : null}
            <div className="split wide-aside">
              <div className="stack">
                <div className="toolbar">
                  <NativeSelect
                    className="field"
                    label={t('s4b.proto.screen')}
                    value={current.scr}
                    onChange={(e) => openScr(e.currentTarget.value)}
                    data={scrCodes(rows).map((c) => {
                      const name = rows.find((r) => r.scr === c && r.name)?.name;
                      return { value: c, label: name ? `${c} ${name}` : c };
                    })}
                  />
                  <NativeSelect
                    className="field"
                    label={t('s4b.proto.state')}
                    value={current.state}
                    onChange={(e) => setParam('state', e.currentTarget.value)}
                    data={scrStates.map((r) => ({ value: r.state, label: stateLabel(r.state) }))}
                  />
                  <NativeSelect
                    className="field"
                    label={t('s4b.proto.viewport')}
                    value={viewport.name}
                    onChange={(e) => setParam('viewport', e.currentTarget.value)}
                    data={viewports.map((v) => ({
                      value: v.name,
                      label: viewportLabel(v.name, viewports),
                    }))}
                  />
                </div>
                <div className="frame" data-testid="proto-frame">
                  <div className="frame-bar">
                    <strong>{current.scr}</strong>
                    {current.name ? <span>{current.name}</span> : null}
                    <Badge tone="gray" plain>
                      {stateLabel(current.state)}
                    </Badge>
                    <Badge tone="gray" plain>
                      {viewportLabel(viewport.name, viewports)}
                    </Badge>
                    <span className="grow" />
                    {(current.frCodes ?? []).length > 0 ? (
                      <span className="row">
                        {(current.frCodes ?? []).map((c) => (
                          <CodeLink key={c} code={c} base={base} />
                        ))}
                      </span>
                    ) : null}
                    <Link
                      className="btn sm"
                      to={
                        current.srsDocId
                          ? `${base}/doc/${enc(current.srsDocId)}`
                          : `${base}/trace/codes/${enc(current.scr)}`
                      }
                    >
                      {t('s4b.proto.openSpec')}
                    </Link>
                  </div>
                  {moved ? (
                    <p className="frame-note" role="status" data-testid="frame-moved">
                      {t('s4b.proto.moved', { scr: current.scr })}{' '}
                      <button
                        type="button"
                        className="s4-linklike"
                        onClick={() => {
                          setLoads({ key: frameKey, n: 0 });
                          setNonce((n) => n + 1);
                        }}
                      >
                        {t('s4b.proto.reload', { scr: current.scr })}
                      </button>
                    </p>
                  ) : null}
                  {/* Khung cuộn khi prototype rộng hơn vùng xem: cần nhận tiêu điểm để cuộn bằng bàn phím. */}
                  <div
                    className="frame-view"
                    tabIndex={0}
                    role="region"
                    aria-label={t('s4b.proto.frameTitle', { scr: current.scr })}
                  >
                    <iframe
                      key={`${frameKey}#${nonce}`}
                      title={t('s4b.proto.frameTitle', { scr: current.scr })}
                      src={prototypeSrc(projectId, current.file)}
                      sandbox="allow-scripts"
                      referrerPolicy="no-referrer"
                      width={viewport.width}
                      height={viewport.height}
                      onLoad={() =>
                        setLoads((l) => ({ key: frameKey, n: l.key === frameKey ? l.n + 1 : 1 }))
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="stack">
                <CommentForm key={current.scr} projectId={projectId} scr={current.scr} />
                <CommentList
                  projectId={projectId}
                  currentScr={current.scr}
                  roles={roles}
                  onOpenScr={(c) => openScr(c)}
                />
                <ReviseCard
                  key={`revise-${current.scr}`}
                  projectId={projectId}
                  scr={current.scr}
                  locked={locked}
                />
              </div>
            </div>
          </>
        ) : null}
      </Screen>
    </AppShell>
  );
}
