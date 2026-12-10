/** TSD và mô tả hạ tầng mẫu cho test của `checkInfra` và tác tử `compose` (TSK-160). */
const front = (id: string, type: string) => `---
sdlc: 1
id: ${id}
type: ${type}
stage: 7
title: ${id}
language: vi
version: "0.1"
---
`;

export const TSD = `${front('TSD-THU', 'TSD')}# TSD thử

## 6. Danh sách thành phần

<!-- sdlc:table declares=CMP -->
| Mã | Tên | Trách nhiệm | Loại | Gói mã nguồn | ADR |
|---|---|---|---|---|---|
| CMP-01 | Kho | Lưu tài liệu | Nghiệp vụ | \`src/kho\` | ADR-001 |
| CMP-02 | Máy chủ | Điểm cuối HTTP | Hạ tầng dùng chung | \`src/server\` | ADR-001 |
| CMP-03 | Web | Giao diện | Nghiệp vụ | \`src/web\` | ADR-001 |

## 7. Công nghệ

### 7.1. Môi trường chạy và thư viện

| Tên | Phiên bản | Giấy phép | Lý do chọn | ADR |
|---|---|---|---|---|
| Node.js | 24 (bản hỗ trợ dài hạn) trở lên | MIT | Môi trường chạy | ADR-001 |
| Fastify | 5 | MIT | Máy chủ HTTP | ADR-001 |
| i18next và react-i18next | 25 và 15 trở lên | MIT | Hai ngôn ngữ | ADR-001 |

### 7.2. Công cụ phát triển

| Tên | Phiên bản | Giấy phép | Lý do chọn | ADR |
|---|---|---|---|---|
| Vitest | 3 trở lên | MIT | Unit test | ADR-001 |
`;

export const INFRA = `${front('REL-HT', 'RELEASE')}# Mô tả hạ tầng

## 2. Bảng triển khai

| Mã | Tên | Triển khai tại | Tệp mô tả |
|---|---|---|---|
| CMP-01 | Kho | Máy cài đặt | \`infra/local/package.json\` |
| CMP-02 | Máy chủ | Máy cài đặt | \`infra/local/package.json\` |
| CMP-03 | Web | Máy cài đặt | \`infra/local/package.json\` |

## 3. Công nghệ lúc chạy

| Công nghệ | Phiên bản | Vai trò lúc chạy | Môi trường |
|---|---|---|---|
| Node.js | 24 | Chạy máy chủ | Mọi môi trường |
| Fastify | 5 | Máy chủ HTTP | Mọi môi trường |
| i18next | 25 | Chuỗi giao diện | Mọi môi trường |
| react-i18next | 15 | Chuỗi giao diện | Mọi môi trường |
`;

