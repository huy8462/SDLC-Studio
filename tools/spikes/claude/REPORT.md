# Báo cáo phép thử 1: chạy Claude Code theo thuê bao từ tiến trình Node

| Mục | Nội dung |
|---|---|
| Mã việc | TSK-003 (đợt P0, mốc M0.1) |
| Rủi ro được thử | Rủi ro 1 và 2 ở mục 13 của TSD; ADR-006, ADR-007; mục 5.7 của DDD-00 |
| Ngày chạy | 29/11/2026 |
| Máy chạy | Máy của chủ sản phẩm: Windows Server 2022 (10.0.20348), Node.js 24.21.0, Claude Code cài bằng npm (2.1.319, tự cập nhật lên 2.1.332 giữa hai lượt chạy), đăng nhập gói thuê bao Max. Kiểm chéo trên máy Linux dựng sẵn (Claude Code 2.1.332) |
| Dữ liệu gốc | `tools/spikes/claude/results/results-win32.json`; dữ liệu phát lại ở `packages/core/claude/__fixtures__/` |
| Kết luận | **Đạt với cách kết nối thuê bao.** Tiến trình Node chạy được `claude -p --output-format stream-json` bằng phiên đăng nhập thuê bao, nhận luồng sự kiện, ghi tệp đúng thư mục, dừng được giữa chừng, nhận biết được ba tình huống lỗi. Không phải mở CR chuyển sang khóa API. Có ba điểm cần ghi thêm vào mục 5.7 của DDD-00 (mục 4). Cách khóa API chưa thử vì máy chưa có khóa |

## 1. Cách chạy lại

```text
cd tools/spikes
npm install
node claude/run-session.mjs all          # mọi tình huống, trừ api-key
node claude/run-session.mjs api-key      # cần ANTHROPIC_API_KEY trong shell gọi tập lệnh
```

Tiến trình con chỉ nhận các biến môi trường trong danh sách cho phép, nên không có `ANTHROPIC_API_KEY` trừ tình huống api-key. Tập lệnh không đọc, không ghi tệp đăng nhập của Claude Code. Dữ liệu phát lại được làm sạch đường dẫn máy, tên người dùng, danh sách máy chủ MCP, plugin, skill và lệnh của người dùng trước khi ghi.

## 2. Kết quả theo tình huống (máy chủ sản phẩm, thuê bao)

| Tình huống | Kết quả | Mã thoát | Thời gian | Ghi chú |
|---|---|---|---|---|
| preflight | Đạt | | | `claude auth status`: `loggedIn: true`, `authMethod: claude.ai`, `subscriptionType: max` |
| minimal: một lượt, không công cụ | **Đạt** | 0 | 7,5 giây (sự kiện đầu sau 4,8 giây; phần gọi mô hình 1,3 giây) | `apiKeySource: none`: chạy bằng phiên đăng nhập thuê bao. Quy đổi 0,0027 USD |
| env-strict: chỉ 5 biến `APPDATA`, `PATH`, `TEMP`, `TMP`, `USERPROFILE` | **Đạt** | 0 | 7,5 giây | Danh sách biến của DDD-00 đủ để chạy trên Windows |
| write-file: đủ tham số của DDD-00, ghi một tệp | **Đạt** (lượt chạy lại) | 0 | 10,7 giây (phần gọi mô hình 5,4 giây) | Đọc tệp ngoài cwd qua `--add-dir`, ghi `out/ket-qua.md` đúng thư mục, quy tắc trong `--append-system-prompt-file` được áp dụng. Quy đổi 0,0043 USD. Lượt đầu bị chặn ghi do đường dẫn 8.3 (mục 4.1) |
| auth-failed: thư mục cấu hình rỗng | Đạt | 1 | 5,1 giây | Dấu hiệu ở mục 5 |
| bad-model | Đạt | 1 | 6,6 giây | Dấu hiệu ở mục 5 |
| stopped: dừng sau lời gọi công cụ đầu | **Đạt** (lượt chạy lại) | 1 | 12,6 giây | Dừng bằng `taskkill /T /F`: thoát sau 1,5 giây, không có dòng `result`, chỉ có tệp đầu tiên, không ghi thêm tệp, không còn tiến trình con. Lượt đầu gửi tín hiệu thường thì phiên chạy tiếp 36,8 giây (mục 4.2) |
| api-key | Chưa thử | | | Máy chưa có `ANTHROPIC_API_KEY` |

Trên máy Linux, cả bảy tình huống đạt với cùng tập lệnh (phiên ghi tệp 4,7 giây; dừng tiến trình 0,4 giây sau tín hiệu, không có dòng kết quả cuối, không ghi thêm tệp).

## 3. Đối chiếu tham số với mục 5.7 của DDD-00

| Tham số dự kiến | Thực tế với Claude Code 2.1.319 và 2.1.332 | Ghi chú |
|---|---|---|
| `-p` | Đúng | |
| `--output-format stream-json` | Đúng | Mỗi dòng một đối tượng JSON |
| `--verbose` | Đúng, bắt buộc đi cùng `stream-json` | |
| `--model <model>` | Đúng; nhận cả bí danh (`haiku`) | Dòng `system/init` trả tên đầy đủ (`claude-haiku-5-5`) |
| `--allowedTools <danh sách>` | Đúng; nhận danh sách ngăn bằng dấu phẩy | |
| `--add-dir <thư mục>` | Đúng | Hiện ở `additional_directories` của dòng init |
| `--permission-mode acceptEdits` | Đúng | Hiện ở `permissionMode` của dòng init |
| `--append-system-prompt-file <tệp>` | Đúng | Trên Linux, quy tắc trong tệp được áp dụng (tệp kết quả có dòng `SPIKE-SKILL-OK`) |
| Chỉ dẫn qua đầu vào chuẩn | Đúng | |
| Thuê bao: chạy không có `ANTHROPIC_API_KEY` | Đúng | `apiKeySource: none` ở dòng init |

Các loại dòng gặp trong luồng và ánh xạ đề xuất sang `StepEvent`:

| Dòng JSON | Ánh xạ |
|---|---|
| `system/init` | Bắt đầu phiên; đọc `claude_code_version`, `model`, `apiKeySource`, `permissionMode` |
| `assistant` có `tool_use` tên `Write` hoặc `Edit` | `file_written` (lấy `input.file_path`) |
| `assistant` khác, `user` có `tool_result` | `step` |
| `system/permission_denied` | Mới, chưa có trong DDD: nên ánh xạ thành lỗi của lần chạy (mục 4.1) |
| `system/thinking_tokens`, `system/commands_changed` | Bỏ qua |
| `rate_limit_event` | Mới, chưa có trong DDD: có `utilization` của cửa sổ 7 ngày và `overageStatus`; dùng được để cảnh báo sắp hết hạn mức |
| `result` | `usage` và `ended`; đọc `is_error`, `terminal_reason`, `api_error_status`, `total_cost_usd`, `usage` |

## 4. Phát hiện cần đưa vào thiết kế

### 4.1. Claude Code chặn ghi vào đường dẫn dạng tên ngắn 8.3

Trên máy chủ sản phẩm, `%TEMP%` có dạng `C:\Users\ADMINI~1\...`. Khi cwd hoặc đường dẫn tệp chứa đoạn tên ngắn, Claude Code từ chối công cụ ghi với `decision_reason_type: safetyCheck` ("contains a suspicious Windows path pattern that requires manual approval"), kể cả khi đã đặt `--permission-mode acceptEdits`. Ở chế độ `-p` không có ai duyệt, nên phiên kết thúc bình thường (`is_error: false`) mà không ghi được tệp. Dữ liệu phát lại: `session-permission-denied-8dot3.jsonl`.

Hệ quả cho CMP-07: mọi đường dẫn truyền cho `claude` (cwd, `--add-dir`, tệp skill) phải được chuẩn hóa về dạng dài bằng `fs.realpathSync.native` trước khi tạo tiến trình; và dòng `system/permission_denied` phải làm lần chạy thất bại, không được coi là thành công chỉ vì `is_error: false`.

### 4.2. Dừng tiến trình trên Windows phải dừng cả cây

`claude` cài bằng npm trên Windows là lớp vỏ `claude.cmd`; tiến trình thật là `claude.exe` (kèm `conhost.exe`). Gửi tín hiệu dừng cho tiến trình con trực tiếp không tới `claude.exe`: phiên chạy tiếp 36,8 giây, ghi đủ 6 tệp rồi mới thoát. Hệ quả cho CMP-07 và nút Dừng: trên Windows phải gọi `taskkill /PID <pid> /T /F` (hoặc thư viện tương đương) để dừng cả cây; trên macOS và Linux tín hiệu thường là đủ.

### 4.3. `claude auth status` không đủ để kiểm tra kết nối

Ở lần chạy đầu, `claude auth status` báo `loggedIn: true` (kiểu đăng nhập cũ "/login managed key") trong khi phiên thật bị 401 "Not logged in". Hệ quả: `testConnection` phải chạy một phiên thật như DDD-00 đã ghi, không dựa vào `auth status`.

## 5. Nhận biết tình huống lỗi

| Tình huống | Mã thoát | Dấu hiệu trong luồng JSON | Mã lỗi đề xuất |
|---|---|---|---|
| Chưa đăng nhập | 1 | Dòng `assistant` có `"error": "authentication_failed"`; `result` có `is_error: true`, `terminal_reason: "api_error"`, `result: "Not logged in · Please run /login"`. Có thể kèm `api_error_status: 401` | ERR-AIC-02 |
| Sai tên mô hình | 1 | Dòng `assistant` có `"error": "model_not_found"`, `api_error_status: 404`; stderr có `[claude-code:unrecognized_model]` | ERR-AIC-04 (lẽ ra đã chặn trước khi tạo tiến trình) |
| Hết hạn mức | | Chưa gặp. `rate_limit_event` cho biết trước: `status`, `utilization` (lúc thử là 0,52 của cửa sổ 7 ngày), `overageStatus` | ERR-AIC-03 |
| Bị chặn quyền ghi | 0 | `system/permission_denied`; `result.permission_denials` không rỗng | Đề xuất mã lỗi mới |
| Bị dừng | khác 0 hoặc tín hiệu | Không có dòng `result` | ERR-AIC-05 hoặc trạng thái Đã dừng |

## 6. Kết luận theo điều kiện hoàn thành của TSK-003

| Cách kết nối | Chạy được | Lệnh đã dùng | Phiên bản Claude Code | Thời gian một phiên tối thiểu | Nhận biết chưa đăng nhập | Nhận biết hết hạn mức |
|---|---|---|---|---|---|---|
| Thuê bao | **Có** | `claude -p --output-format stream-json --verbose --model haiku` (thêm `--allowedTools`, `--add-dir`, `--permission-mode acceptEdits`, `--append-system-prompt-file` cho phiên ghi tệp), chỉ dẫn qua đầu vào chuẩn | 2.1.319 và 2.1.332 | 7,5 giây từ lúc tạo tiến trình (khởi động khoảng 4 đến 5 giây, gọi mô hình khoảng 1 đến 3 giây) | Có: `error: authentication_failed`, mã thoát 1 | Chưa gặp; `rate_limit_event` báo trước mức dùng |
| Khóa API | **Chưa thử** | `node claude/run-session.mjs api-key` | | | | |

Đề xuất thay đổi thiết kế (gộp thành một CR nhỏ trên mục 5.7 của DDD-00, chờ chủ sản phẩm duyệt):

1. Chuẩn hóa mọi đường dẫn truyền cho `claude` về dạng dài (`fs.realpathSync.native`) trước khi tạo tiến trình (mục 4.1).
2. Dòng `system/permission_denied` hoặc `result.permission_denials` không rỗng làm lần chạy thất bại với một mã lỗi riêng (mục 4.1).
3. Nút Dừng trên Windows dừng cả cây tiến trình bằng `taskkill /T /F` (mục 4.2).
4. Thêm `rate_limit_event` vào bảng chuẩn hóa luồng để cảnh báo sắp hết hạn mức (mục 3).
5. `testConnection` không dựa vào `claude auth status` (mục 4.3; DDD-00 đã đúng, chỉ cần ghi rõ lý do).

## 7. Việc còn lại

- Tình huống api-key: chờ chủ sản phẩm đặt biến người dùng `ANTHROPIC_API_KEY` trên máy rồi chạy `node claude/run-session.mjs api-key`.
- Hai tệp `session-write-file.jsonl` và `session-stopped.jsonl` được chép lại từ báo cáo của lượt chạy: chữ ký của khối thinking thay bằng `<SIGNATURE>`, bài văn trong lời gọi Write của `session-stopped.jsonl` bị cắt (`<TRUNCATED 1385>`). Mọi dòng và trường khác giữ nguyên.

## 8. Khóa API và lệnh con của tác tử (TSK-112, Pha 3)

Cờ bảo mật 1 của review cổng 3 (Pha 2): khóa API truyền cho `claude` qua `ANTHROPIC_API_KEY`, nên lệnh mà tác tử chạy bằng công cụ Bash (tiến trình con) đọc được khóa bằng `env`.

Phép thử: `node tools/spikes/claude/apikey-env.mjs --claude <đường dẫn claude>`. Tập lệnh dựng máy chủ Messages API giả trên 127.0.0.1 (`ANTHROPIC_BASE_URL`), không cần khóa thật và không gọi Anthropic: lần gọi đầu "mô hình" yêu cầu Bash chạy lệnh in môi trường (trên Linux thêm đọc ống số 3 và môi trường của các tiến trình tổ tiên), lần sau kết thúc. Khóa là một chuỗi canh ngẫu nhiên; máy chủ giả ghi lại khóa nhận được ở tiêu đề `x-api-key`.

Kết quả trên máy đám mây (Linux, Claude Code 2.1.333, 02/12/2026):

| Cách đưa khóa | Phiên chạy | Khóa tới API | Lệnh con thấy khóa |
|---|---|---|---|
| `ANTHROPIC_API_KEY` (Pha 0 đến Pha 2) | Có | Có | **Có** |
| Thêm `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1` | Không: Claude Code đòi `bubblewrap` trên Linux | | |
| `apiKeyHelper` trong `--settings` (tệp khóa tạm quyền 600) | Có | Có | Không thấy trong môi trường, nhưng tệp khóa tạm và lệnh helper vẫn đọc được bằng shell |
| `CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR=3`, khóa ghi vào ống số 3 | Có | Có | **Không**: môi trường không có khóa lẫn tên biến, ống số 3 không còn ở lệnh con |

Chọn cách cuối: khóa không bao giờ nằm trong biến môi trường hay trên đĩa. Mã: `ClaudeCommand.secret` (`packages/core/claude/guard.ts`), `childEnv` (`session.ts`); test tạo tiến trình thật ở `session.test.ts`.

Rủi ro còn lại: tác tử có shell chạy cùng tài khoản hệ điều hành với `claude`, nên về lý thuyết vẫn có thể đọc bộ nhớ của tiến trình `claude`; biện pháp bổ sung là danh sách lệnh shell được phép của tác tử code (TSK-113). Trên Windows chưa thử (`claude.cmd` chạy qua `cmd.exe`): chạy lại tập lệnh này trong buổi test Windows cuối Pha 3; nếu ống số 3 không qua được `cmd.exe` thì dùng `apiKeyHelper` cho Windows và ghi vào CR gộp của pha.
