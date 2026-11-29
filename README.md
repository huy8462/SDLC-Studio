# SDLC Studio

Nền tảng web tự cài, chạy quy trình phát triển phần mềm tám giai đoạn cùng Claude. Tài liệu dự án ở [docs](docs): BRD, SRS, TSD, DDD, UI/UX và kế hoạch triển khai ([docs/PLAN](docs/PLAN)).

## Cài đặt

Cần git 2.40 trở lên, Node.js 24 trở lên và Claude Code 2.1 trở lên. Trình tự trên máy trống theo
mục 9.2 của TSD (NFR-16, tối đa 10 lệnh):

| Bước | Lệnh hoặc thao tác |
|---|---|
| 1 | Cài git theo hướng dẫn của hệ điều hành (Windows: tải Git for Windows) |
| 2 | Cài Node.js 24 (bản hỗ trợ dài hạn) từ nodejs.org |
| 3 | Cài Claude Code: `npm install -g @anthropic-ai/claude-code` |
| 4 | Đăng nhập Claude Code bằng gói thuê bao: chạy `claude` rồi gõ `/login` (bỏ qua nếu dùng khóa API) |
| 5 | Cài SDLC Studio: `npm install -g sdlc-studio-0.1.0.tgz` (tệp do `npm run package` tạo ở `dist-pack/`; khi gói có trên kho npm: `npm install -g sdlc-studio`) |
| 6 | Kiểm tra điều kiện: `sdlc doctor` |
| 7 | Chạy: `sdlc serve`, trình duyệt mở trang thiết lập lần đầu |

Lệnh dùng không cần máy chủ web:

```sh
sdlc check <đường dẫn repo>   # kiểm tra truy vết, mã thoát 0 khi không có vi phạm
sdlc eval                     # chạy bộ đề đi kèm; hoặc sdlc eval <đường dẫn bộ đề>
```

Dữ liệu của bản cài đặt (cấu hình, nhật ký, bộ đệm) nằm ở thư mục dữ liệu của người dùng; đặt biến
môi trường `SDLC_HOME` để dùng thư mục khác.

## Phát triển

Cần Node.js 24 trở lên và git.

```sh
npm ci            # cài phụ thuộc theo package-lock.json
npm run build     # biên dịch TypeScript mọi gói (tsc -b)
npm test          # chạy Vitest
npm run lint      # kiểm kiểu, ESLint (kèm luật ranh giới mô-đun), Prettier
npm run licenses  # kiểm giấy phép thư viện theo ADR-022, sinh THIRD-PARTY.md
npm run e2e       # kiểm thử giao diện bằng Playwright (sau npm run build)
npm run package   # đóng gói một tệp .tgz ở dist-pack/ (sau npm run build)
npx sdlc --version
```

Các gói nằm trong `packages/` theo mục 4.1 của DDD tổng quan: `core` (lõi), `stages/s1` đến `s8` (gói giai đoạn), `server`, `web`, `cli`. Luật phụ thuộc giữa các gói được ESLint kiểm (`eslint.config.js`).

Mỗi việc làm trên nhánh `tsk/<mã TSK>`; dòng đầu của commit có mã TSK và ít nhất một mã FR (mục 5 của kế hoạch triển khai tổng quan).

## Giấy phép

Apache-2.0, xem [LICENSE](LICENSE). Danh mục thành phần bên thứ ba ở [THIRD-PARTY.md](THIRD-PARTY.md).
