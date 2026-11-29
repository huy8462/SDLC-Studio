# Gói miền mặc định

Gói miền cho dự án phần mềm nói chung, theo bố cục ở mục 5.9 của DDD-00. Gói chỉ có dữ liệu; lõi
không nạp mã từ gói.

| Tệp | Nội dung |
|---|---|
| `pack.yaml` | Tên, phiên bản, ngôn ngữ, danh sách template, bảng mức rủi ro, CHK bổ sung |
| `templates/BRD/brd@1.vi.md` | BRD 14 mục (FR-S1-08) |
| `templates/SRS/srs-overview@1.vi.md` | SRS tổng quan: phạm vi theo pha, NFR, danh sách chức năng, màn hình, API |
| `templates/SRS/srs-detail@1.vi.md` | SRS chi tiết theo thứ tự soạn của FR-S2-15 |
| `glossary.yaml` | Thuật ngữ vi, en và từ không dùng |
| `vague-words.yaml` | Danh mục từ mơ hồ theo ngôn ngữ |

Template ở định dạng tệp nguồn: phần đầu YAML, chỉ thị `sdlc:table`, `sdlc:item`, `sdlc:diagram`,
`sdlc:changelog`. Mã trong dòng mẫu (BO-01, BRQ-01, FR-MAU-01 ...) chỉ minh họa định dạng và nhất
quán với nhau, nên `sdlc check` trên bộ template báo 0 vi phạm. Template tiếng Anh và mẫu DOCX, HTML
thêm ở Pha 1.
