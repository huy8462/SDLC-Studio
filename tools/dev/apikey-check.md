# Phép thử khóa API (TSK-117)

Tiêu chí 7 của SRS-00, chuyển từ Pha 1. Phép thử kiểm bốn điều trên máy thật có khóa API:

1. Lưu được kết nối bằng khóa API và `testConnection` đạt (FR-AIC-01, FR-AIC-02).
2. Một tác tử ngắn (tác tử review của cổng 1 trên một BRD nhỏ) chạy bằng khóa.
3. Báo cáo thời gian và chi phí (SCR-17, `getUsageReport`) có chi phí khác 0 theo bảng giá đã cấu hình (FR-AIC-08).
4. Lệnh con trong phiên Claude Code không thấy khóa (cờ bảo mật 1 của review cổng 3; TSK-112).

## Chuẩn bị

- Đã cài Claude Code và có lệnh `claude` (Windows: `claude.cmd`) trên `PATH`.
- Đã build repo: `npm ci` rồi `npm run build` ở thư mục repo.
- Đặt khóa cho máy. Trên Windows, trong PowerShell:

  ```powershell
  setx ANTHROPIC_API_KEY "<khóa>"
  ```

  Mở cửa sổ PowerShell mới để biến có hiệu lực.

## Chạy

```powershell
cd "C:\SDLC Studio"
node tools/dev/apikey-check.mjs --model claude-haiku-5-5 --price-in 1 --price-out 5
```

Tham số:

| Tham số | Mặc định | Ý nghĩa |
|---|---|---|
| `--model` | `claude-haiku-5-5` | Mô hình của kết nối và của tác tử review |
| `--price-in`, `--price-out` | `1`, `5` | Đơn giá cho 1.000.000 token vào, ra; đặt theo bảng giá thật nếu muốn chi phí đúng |
| `--currency` | `USD` | Đơn vị tiền |
| `--port` | `4689` | Cổng của máy chủ riêng của phép thử |
| `--keep` | không | Giữ thư mục tạm (repo mẫu, dữ liệu cài đặt) để xem lại |

Tập lệnh chạy một `sdlc serve` riêng với thư mục dữ liệu tạm (`SDLC_HOME`), nên không đụng dự án và
người dùng của bản cài đặt thật. Riêng khóa được lưu vào kho bí mật của hệ điều hành dưới tên
`sdlc-studio/claude/api-key`, cùng chỗ với bản cài đặt thật của máy (Windows Credential Manager).

## Kết quả

Mỗi bước in một dòng `Bước n: ĐẠT` hoặc `KHÔNG ĐẠT` kèm lý do; tập lệnh dừng ở bước đầu tiên không đạt.
Kết quả đầy đủ ghi ở `tools/spikes/claude/results/apikey-check-<hệ điều hành>.json` (Windows:
`apikey-check-win32.json`). Khóa không bao giờ được in hay ghi, chỉ có 4 ký tự cuối do máy chủ trả.

| Bước | Đạt khi |
|---|---|
| 1 | Có biến môi trường `ANTHROPIC_API_KEY`. Không có thì dừng, mã thoát 2, kèm cách đặt khóa |
| 2 | `saveConnection` trả 200 và `testConnection` đạt |
| 3 | Nộp BRD mẫu vào cổng 1 đạt; tác tử review kết thúc `completed` với `connectionMode: api_key` |
| 4 | `getUsageReport` có `totalCost` lớn hơn 0 |
| 5 | Phép thử `tools/spikes/claude/apikey-env.mjs --mode fd` với Claude Code của máy: lệnh con chạy, không thấy khóa giả, khóa giả tới được API giả |

Mã thoát: 0 cả năm bước đạt, 1 có bước không đạt, 2 chưa có khóa.

Chi phí của một lần chạy với `claude-haiku-5-5` nhỏ (một lần review một BRD ngắn, vài chục nghìn token).
