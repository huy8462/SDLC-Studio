# SDLC Studio

Nền tảng web tự cài, chạy quy trình phát triển phần mềm tám giai đoạn cùng Claude. Tài liệu dự án ở [docs](docs): BRD, SRS, TSD, DDD, UI/UX và kế hoạch triển khai ([docs/PLAN](docs/PLAN)).

## Phát triển

Cần Node.js 24 trở lên và git.

```sh
npm ci            # cài phụ thuộc theo package-lock.json
npm run build     # biên dịch TypeScript mọi gói (tsc -b)
npm test          # chạy Vitest
npm run lint      # kiểm kiểu, ESLint (kèm luật ranh giới mô-đun), Prettier
npm run licenses  # kiểm giấy phép thư viện theo ADR-022, sinh THIRD-PARTY.md
npx sdlc --version
```

Các gói nằm trong `packages/` theo mục 4.1 của DDD tổng quan: `core` (lõi), `stages/s1` đến `s8` (gói giai đoạn), `server`, `web`, `cli`. Luật phụ thuộc giữa các gói được ESLint kiểm (`eslint.config.js`).

Mỗi việc làm trên nhánh `tsk/<mã TSK>`; dòng đầu của commit có mã TSK và ít nhất một mã FR (mục 5 của kế hoạch triển khai tổng quan).

## Giấy phép

Apache-2.0, xem [LICENSE](LICENSE). Danh mục thành phần bên thứ ba ở [THIRD-PARTY.md](THIRD-PARTY.md).
