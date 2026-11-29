/** Tài liệu mẫu nhỏ cho kiểm thử tích hợp của kho tài liệu. Chỉ dùng trong kiểm thử. */

export const SAMPLE_PATH = 'docs/SRS/srs-01.vi.md';

export const SAMPLE_DOC = `---
sdlc: 1
id: SRS-01
type: SRS
stage: 2
title: Tài liệu mẫu
language: vi
version: "0.1"
---
# SRS-01. Tài liệu mẫu

## 1. Phạm vi

Nội dung phạm vi.

## 2. Yêu cầu chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Nguồn |
|---|---|---|
| FR-PRJ-01 | Tạo dự án | BRQ-COR-21 |
| FR-PRJ-02 | Sửa dự án | BRQ-COR-22 |

## 3. Use case

<!-- sdlc:item code=UC-1.1 -->
### UC-1.1. Tạo dự án

Thực hiện FR-PRJ-01.
`;

export const SECTION_2 = `## 2. Yêu cầu chức năng

<!-- sdlc:table declares=FR -->
| Mã | Yêu cầu | Nguồn |
|---|---|---|
| FR-PRJ-01 | Tạo dự án | BRQ-COR-21 |
| FR-PRJ-02 | Sửa dự án | BRQ-COR-22 |
`;
