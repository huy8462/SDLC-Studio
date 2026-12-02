# Kế hoạch triển khai chi tiết đợt P4: Pha 4. Phát hành và vận hành

| Thuộc tính | Giá trị |
|---|---|
| Mã tài liệu | PLAN-P4 |
| Phiên bản | 0.1 |
| Trạng thái | Đã duyệt. Chủ sản phẩm ký ngày 02/12/2026; mọi TSK ở Sẵn sàng |
| Ngày lập | 02/12/2026 |
| Đợt | P4, số bản 1 |
| Mã commit cơ sở của thiết kế | `ac20593` (nhánh `main` sau PR số 7, 8: kết quả Pha 3, CR số 15, kế hoạch P3 đã nạp vào sản phẩm) |
| Tài liệu cha | [Kế hoạch triển khai tổng quan](PLAN-SDLC-Studio-tong-quan.md) |
| Dữ liệu máy đọc | `.sdlc/stages/S5/plans/P4.yaml` và các tệp `.sdlc/stages/S5/tasks/TSK-nnn.yaml`, đúng lược đồ WorkPlan, Task, TaskStep của DDD-05 |
| Cách sinh | `python3 tools/plan/gen.py` từ `tools/plan/spec/P4.yaml`; không sửa tay tệp này |

## 1. Phạm vi của đợt

39 FR có cột Pha bằng 4 trong bảng gán yêu cầu của TSD: FR-PRJ-10, FR-S7-01 đến 21, FR-S8-01 đến 17.

Đợt có 35 TSK, tổng 92,5 điểm (1 điểm là nửa ngày làm việc của chủ sản phẩm cùng Claude Code), dự kiến 9 tuần. Tập mục thiết kế của đợt theo BR-S5-26 có 85 mục; tỷ lệ phủ 100,0 %.

## 2. Cách tiếp cận

Đợt ưu tiên ký cổng 6 của dự án mẫu SDLC-STUDIO trước mọi chức năng mới, vì giai đoạn 7 và 8 của dự án mẫu chỉ mở khi cổng 6 Đã ký (BR-COR-25) và buổi test Windows cuối Pha 3 dừng ở cổng 6 với hai CHK Chặn: CHK-S6-03 (355 TC Bắt buộc chưa có kết quả trên bản build, vì mọi kịch bản tự động lỗi đăng nhập, L14 đã sửa sau buổi test) và CHK-S6-07 (56 UC chưa có kết quả UAT). Mốc M4.1 làm phần chuẩn bị: đưa bộ 650 TC, kịch bản UAT và hồ sơ ký cổng 1 đến 5 của bản sao dự án vào nhánh; khai báo môi trường trên sản phẩm (`listEnvironments`, `saveEnvironments`, SCR-65 phần môi trường) thay cho tệp viết tay; điểm cuối tải lên, tải về tệp bằng chứng; bộ dựng dữ liệu mẫu DA-MAU cho môi trường SIT; các lỗi nhỏ của Pha 3 (L6, L8, L17, CHK-S5-12, NFR-09 của SCR-53) và test chụp SCR hay treo trên CI. Mốc M4.2 chạy đợt SIT đầy đủ trên bản build cố định, phân loại từng TC Không đạt (kịch bản sai thì sửa kịch bản, không đổi kết quả mong đợi đã duyệt; lỗi sản phẩm thì tạo DEF và sửa), chạy các TC thủ công Bắt buộc kèm bằng chứng, chủ sản phẩm làm UAT trên máy Windows, lập biên bản nghiệm thu và ký cổng 6. Phạm vi UAT theo phương án B chủ sản phẩm chọn khi duyệt kế hoạch (02/12/2026): giữ SIT đầy đủ và thu gọn UAT còn 13 UC xương sống (56 bước), 43 UC còn lại để đợt UAT của REL kế tiếp, ghi ở kế hoạch kiểm thử, biên bản nghiệm thu và CR gộp của đợt. Sau cổng 6 là giai đoạn 7 (CMP-27: môi trường, mô tả hạ tầng, CI/CD, hiệu năng qua API-11, văn bản cho phép và quét chủ động qua API-12, nhập báo cáo pentest qua API-13, checklist, rollback, gói bằng chứng, REL) và giai đoạn 8 (CMP-28: tài liệu vận hành, cảnh báo, chạy thử runbook, hướng dẫn sử dụng, chụp ảnh từ bản build qua API-07, release notes, mục cần cập nhật), cùng mức rủi ro của dự án (FR-PRJ-10, Open item 22). Giai đoạn 8 làm song song giai đoạn 7 và cổng 8 ký trước cổng 7 (Open item 50, BR-COR-25). Mốc cuối đưa dự án mẫu qua giai đoạn 7, 8 trên sản phẩm: đo NFR hiệu năng bằng k6, quét chủ động bản cài SIT cục bộ theo văn bản cho phép chủ sản phẩm tự lập, diễn tập rollback, lập REL-0.1.0, release notes, tài liệu vận hành, hướng dẫn sử dụng có ảnh; ký cổng 8 rồi cổng 7 và ghi kết quả triển khai do chủ sản phẩm nhập (hệ thống không tự triển khai). Ít nhất một TSK hoặc một bản sửa DEF của đợt được giao qua chính sản phẩm (tác tử code) trong buổi test Windows cuối đợt.

## 3. Thứ tự xây theo lớp và các mốc

Thứ tự xây theo lớp: Tích hợp, Cơ sở dữ liệu, Backend, API, Frontend, Khác. Thứ tự giao việc thực tế theo TSK phụ thuộc (BR-S5-22).

| Mốc | Hết tuần | Bản chạy được trên máy chủ sản phẩm | Số TSK | Điểm |
|---|---|---|---|---|
| M4.1. Tồn đọng Pha 3 và chuẩn bị cổng 6 | 33 | Nhánh có bộ TC và hồ sơ cổng 1 đến 5 của SDLC-STUDIO, hồ sơ ký còn hiệu lực; SCR-65 khai báo môi trường sit-studio; SIT có ô chọn tệp bằng chứng; lệnh dựng DA-MAU cho môi trường SIT; test e2e s4 chạy 20 lần liên tiếp không treo | 9 | 17,5 |
| M4.2. SIT đầy đủ, UAT và ký cổng 6 | 35 | Đợt SIT trên một bản build có kết quả cho mọi TC Bắt buộc; DEF mức Nghiêm trọng, Cao Đã đóng; UAT theo phương án đã chọn; biên bản nghiệm thu đủ 5 mục; cổng 6 của SDLC-STUDIO Đã ký | 6 | 15 |
| M4.3. Giai đoạn 7: hạ tầng, CI/CD, hiệu năng; mức rủi ro | 36 | Tác tử compose soạn mô tả hạ tầng và CI/CD cho SDLC-STUDIO; checkInfra báo khác biệt với TSD; đo NFR-09 bằng k6 trên môi trường SIT, SCR-67 hiện đạt hoặc không đạt; SCR-05 chọn mức rủi ro | 5 | 13,5 |
| M4.4. Giai đoạn 7: bảo mật, go-live, bản phát hành, cổng 7 | 37 | Quét bị từ chối khi không có văn bản cho phép hoặc ngoài phạm vi, có bản ghi lần từ chối; quét trong phạm vi tạo phát hiện; nhập báo cáo pentest CSV; gói bằng chứng 9 thành phần; REL-0.1.0; cổng 7 từ chối khi cổng 8 chưa ký | 6 | 19,5 |
| M4.5. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng | 39 | Tác tử soạn tài liệu vận hành và hướng dẫn sử dụng theo vai trò; chụp ảnh hai ngôn ngữ có đánh dấu bước từ bản build; release notes phủ mọi FR, DEF của REL; danh sách mục cần cập nhật khi có REL mới; cổng 8 hai nhóm ký | 7 | 21 |
| M4.6. Đóng Pha 4 | 41 | Dự án mẫu SDLC-STUDIO có cổng 8 và cổng 7 Đã ký trên sản phẩm, REL-0.1.0 ở Đã triển khai theo kết quả chủ sản phẩm nhập; ít nhất một TSK hoặc bản sửa DEF giao qua sản phẩm | 2 | 6 |

Số TSK theo lớp: Cơ sở dữ liệu 2; Backend 16; Frontend 4; Tích hợp 3; Khác 10.

## 4. Bảng TSK theo thứ tự thực hiện

Thứ tự là một sắp xếp tô-pô của đồ thị phụ thuộc. Cột "Cỡ" ghi số bước và số tệp dự kiến; có chữ "nên tách" khi vượt ngưỡng của BR-S5-27.

Cột "Effort" là mức effort đề xuất khi giao TSK cho Claude Code (Opus 5.5, medium hoặc high theo quy tắc của chủ sản phẩm).

| Mã | Tên | Lớp | Mốc | CMP | FR | Phụ thuộc | Điểm | Effort | Cỡ |
|---|---|---|---|---|---|---|---|---|---|
| [TSK-143](#tsk-143) | Đưa bộ TC, kịch bản UAT và hồ sơ cổng 1 đến 5 của bản sao dự án SDLC-STUDIO vào nhánh | Khác | M4.1 | CMP-26 | FR-GAT-11, FR-S6-01, FR-S6-13 | Không | 1,5 | high | 2 bước, 1 tệp |
| [TSK-144](#tsk-144) | Môi trường của dự án: lược đồ, liệt kê, lưu (thay environments.yaml viết tay) | Backend | M4.1 | CMP-27 | FR-S7-01, FR-S7-14 | Không | 1,5 | medium | 2 bước, 10 tệp |
| [TSK-145](#tsk-145) | SCR-65 phần môi trường; SCR-60, SCR-62 chọn môi trường từ danh sách | Frontend | M4.1 | CMP-27 | FR-S7-01 | TSK-144 | 1 | medium | 1 bước, 7 tệp |
| [TSK-146](#tsk-146) | Tải lên, tải về tệp bằng chứng cho kết quả TC thủ công, bước UAT và DEF (SCR-61 đến SCR-63) | Backend | M4.1 | CMP-26 | FR-S6-08 đến 10, FR-S6-14 | Không | 2,5 | medium | 3 bước, 13 tệp |
| [TSK-147](#tsk-147) | Bộ dựng dữ liệu mẫu DA-MAU cho môi trường SIT và UAT | Khác | M4.1 | CMP-26 | FR-S6-05, FR-S6-08, FR-S6-20 | TSK-144 | 3 | high | 2 bước, 5 tệp |
| [TSK-148](#tsk-148) | Cổng 6 phần thiết kế không chạy kiểm tra của phần thực thi (L17); allowlist Gitleaks mặc định cho tệp sản phẩm tự ghi (L6) | Backend | M4.1 | CMP-26 | FR-GAT-04, FR-S5-10 | Không | 1 | medium | 2 bước, 6 tệp |
| [TSK-149](#tsk-149) | Test e2e chụp ảnh SCR (s4) không còn treo trên CI | Khác | M4.1 | CMP-24 | FR-S4-07 | Không | 1,5 | high | 2 bước, 6 tệp |
| [TSK-150](#tsk-150) | Tồn đọng giai đoạn 5: thêm TSK trong bản sửa đổi, cây làm việc của tác tử code có node_modules, trả lại TSK đang làm, tác tử kế hoạch chọn DEF (L8, điểm 41) | Backend | M4.1 | CMP-25 | FR-S5-01, FR-S5-04, FR-S5-15, FR-S5-21 | Không | 3 | high | 3 bước, 11 tệp |
| [TSK-151](#tsk-151) | Hiệu năng SCR-53 với 142 TSK, nộp cổng chậm (L2, L19) và tỷ lệ phủ mã của unit test (CHK-S5-12) | Backend | M4.1 | CMP-25 | FR-GAT-04, FR-S5-10, FR-S5-23 | Không | 2,5 | high | 2 bước, 8 tệp |
| [TSK-152](#tsk-152) | Đợt SIT đầy đủ lần 1 trên bản build cố định và phân loại TC Không đạt | Khác | M4.2 | CMP-26 | FR-S6-08, FR-S6-17, FR-S6-21 | TSK-143, TSK-144, TSK-145, TSK-146, TSK-147, TSK-148 | 3 | high | 2 bước, 4 tệp |
| [TSK-153](#tsk-153) | Sửa kịch bản tự động sai và điều kiện trước thiếu (không đổi kết quả mong đợi đã duyệt) | Khác | M4.2 | CMP-26 | FR-S6-07, FR-S6-19 | TSK-152 | 3 | medium | 1 bước, 3 tệp |
| [TSK-154](#tsk-154) | Sửa lỗi sản phẩm phát hiện trong SIT (DEF mức Nghiêm trọng, Cao) và kiểm thử lại | Backend | M4.2 | CMP-26 | FR-S5-16, FR-S6-10 đến 12 | TSK-152 | 4 | high | 2 bước, 3 tệp |
| [TSK-155](#tsk-155) | Chạy 25 TC thủ công Bắt buộc của SIT kèm bằng chứng | Khác | M4.2 | CMP-26 | FR-S6-09 | TSK-152 | 1,5 | medium | 1 bước, 2 tệp |
| [TSK-156](#tsk-156) | Chuẩn bị và thực hiện UAT theo phương án đã chọn (chủ sản phẩm làm trên máy Windows) | Khác | M4.2 | CMP-26 | FR-S6-13, FR-S6-14, FR-S6-16, FR-S6-20 | TSK-154, TSK-155, TSK-153 | 2 | high | 2 bước, 2 tệp |
| [TSK-157](#tsk-157) | Lập biên bản nghiệm thu, nộp và ký cổng 6 của SDLC-STUDIO | Khác | M4.2 | CMP-26 | FR-GAT-13, FR-S6-15, FR-S6-21 | TSK-156 | 1,5 | high | 2 bước, 1 tệp |
| [TSK-158](#tsk-158) | Mức rủi ro của dự án quyết định cổng bắt buộc và vai trò ký (FR-PRJ-10, Open item 22) | Backend | M4.3 | CMP-05 | FR-PRJ-10 | Không | 2 | medium | 2 bước, 11 tệp |
| [TSK-159](#tsk-159) | Giai đoạn 7: mô hình dữ liệu (kết quả đo, văn bản cho phép, lần quét, phát hiện, checklist, rollback, gói bằng chứng, REL) | Cơ sở dữ liệu | M4.3 | CMP-27 | FR-S7-13, FR-S7-18 | TSK-144 | 2 | medium | 2 bước, 7 tệp |
| [TSK-160](#tsk-160) | Giai đoạn 7: tác tử compose (mô tả hạ tầng, CI/CD, kịch bản tải, kế hoạch rollback), template và đối chiếu hạ tầng với TSD | Backend | M4.3 | CMP-27 | FR-S7-01 đến 03, FR-S7-14 | TSK-159 | 3,5 | high | 2 bước, 11 tệp |
| [TSK-161](#tsk-161) | Đo hiệu năng theo NFR qua công cụ tải (API-11), kết quả theo bản build, tạo DEF từ NFR không đạt | Tích hợp | M4.3 | CMP-27 | FR-S7-04, FR-S7-05, FR-S7-17, FR-S7-18 | TSK-159 | 3 | high | 2 bước, 8 tệp |
| [TSK-162](#tsk-162) | SCR-65 mô tả hạ tầng, SCR-66 quy trình triển khai, SCR-67 hiệu năng theo NFR | Frontend | M4.3 | CMP-27 | FR-S7-01, FR-S7-02, FR-S7-05 | TSK-160, TSK-161 | 3 | medium | 1 bước, 8 tệp |
| [TSK-163](#tsk-163) | Văn bản cho phép pentest và năm kiểm tra trước khi quét chủ động (API-12), bản ghi lần từ chối | Tích hợp | M4.4 | CMP-27 | FR-S7-06, FR-S7-07, FR-S7-15, FR-S7-16 | TSK-159 | 4 | high | 3 bước, 10 tệp |
| [TSK-164](#tsk-164) | Phát hiện bảo mật: từ công cụ, nhập báo cáo pentest (API-13), đổi trạng thái, đối chiếu biện pháp của TSD | Backend | M4.4 | CMP-27 | FR-S7-08, FR-S7-09, FR-S7-17, FR-S7-20 | TSK-163 | 3 | medium | 2 bước, 8 tệp |
| [TSK-165](#tsk-165) | Checklist go-live, diễn tập rollback và gói bằng chứng 9 thành phần | Backend | M4.4 | CMP-27 | FR-S7-10 đến 12 | TSK-159, TSK-164 | 3,5 | high | 2 bước, 8 tệp |
| [TSK-166](#tsk-166) | Bản phát hành REL: tạo, liệt kê, ghi kết quả triển khai; REL là một tầng của truy vết | Backend | M4.4 | CMP-27 | FR-S7-13, FR-S7-19 | TSK-159 | 2,5 | high | 2 bước, 6 tệp |
| [TSK-167](#tsk-167) | Giai đoạn 7: 12 kiểm tra CHK-S7, review của cổng 7, cổng 7 chỉ nộp được sau cổng 8 | Backend | M4.4 | CMP-27 | FR-S7-21 | TSK-161, TSK-163, TSK-164, TSK-165, TSK-166, TSK-160 | 2,5 | medium | 1 bước, 4 tệp |
| [TSK-168](#tsk-168) | SCR-68 văn bản cho phép, SCR-69 phát hiện bảo mật, SCR-70 checklist, SCR-71 rollback, SCR-72 gói bằng chứng, SCR-73 bản phát hành | Frontend | M4.4 | CMP-27 | FR-S7-06, FR-S7-08, FR-S7-10 đến 13, FR-S7-19 | TSK-163, TSK-164, TSK-165, TSK-166 | 4 | medium | 2 bước, 11 tệp |
| [TSK-169](#tsk-169) | Giai đoạn 8: mô hình dữ liệu, loại tài liệu OPS, UG, release notes, mã OPS và UG, hai nhóm ký của cổng 8 | Cơ sở dữ liệu | M4.5 | CMP-28 | FR-S8-02, FR-S8-15, FR-S8-17 | TSK-166 | 2,5 | medium | 2 bước, 12 tệp |
| [TSK-170](#tsk-170) | Tài liệu vận hành: tác tử compose-ops, kiểm tra runbook, cảnh báo, kết quả chạy thử theo mã băm | Backend | M4.5 | CMP-28 | FR-S8-01 đến 04, FR-S8-14, FR-S8-15 | TSK-169 | 3,5 | medium | 2 bước, 13 tệp |
| [TSK-171](#tsk-171) | Hướng dẫn sử dụng: tác tử compose-ug theo vai trò, độ phủ SCR và ERR, xuất HTML, DOCX có ảnh | Backend | M4.5 | CMP-28 | FR-S8-05 đến 07, FR-S8-12, FR-S8-16 | TSK-169 | 3 | medium | 2 bước, 9 tệp |
| [TSK-172](#tsk-172) | Chụp ảnh hướng dẫn từ bản build qua API-07: kiểm môi trường và phiên bản, đánh dấu vùng, bước lỗi | Tích hợp | M4.5 | CMP-28 | FR-S8-08, FR-S8-09, FR-S8-13 | TSK-171, TSK-166 | 3 | high | 2 bước, 8 tệp |
| [TSK-173](#tsk-173) | Release notes theo REL và danh sách mục OPS, UG cần cập nhật khi có REL mới | Backend | M4.5 | CMP-28 | FR-S8-10, FR-S8-11 | TSK-170, TSK-171, TSK-166 | 3 | high | 2 bước, 7 tệp |
| [TSK-174](#tsk-174) | Giai đoạn 8: 10 kiểm tra CHK-S8 và review của cổng 8 | Backend | M4.5 | CMP-28 | FR-S8-17 | TSK-170, TSK-171, TSK-172, TSK-173 | 2 | medium | 1 bước, 4 tệp |
| [TSK-175](#tsk-175) | SCR-74 đến SCR-80: tài liệu vận hành, cảnh báo, chạy thử, hướng dẫn sử dụng, thư viện ảnh, release notes, mục cần cập nhật | Frontend | M4.5 | CMP-28 | FR-S8-01, FR-S8-03, FR-S8-04, FR-S8-06, FR-S8-08, FR-S8-10, FR-S8-11 | TSK-170, TSK-171, TSK-172, TSK-173 | 4 | medium | 2 bước, 13 tệp |
| [TSK-176](#tsk-176) | Test giao diện đầu cuối của giai đoạn 7, 8; chụp ảnh và axe cho 16 SCR mới | Khác | M4.6 | CMP-16 | FR-S7-21, FR-S8-17 | TSK-162, TSK-168, TSK-175, TSK-167, TSK-174 | 2 | medium | 1 bước, 4 tệp |
| [TSK-177](#tsk-177) | Đóng Pha 4: dự án mẫu qua giai đoạn 7, 8, ký cổng 8 rồi cổng 7, REL-0.1.0, CR gộp, gói duyệt và test Windows | Khác | M4.6 | CMP-27 | FR-S7-19, FR-S7-21, FR-S8-17 | TSK-176, TSK-157 | 4 | high | 2 bước, 3 tệp |

## 5. Chi tiết từng TSK

### TSK-143

**Đưa bộ TC, kịch bản UAT và hồ sơ cổng 1 đến 5 của bản sao dự án SDLC-STUDIO vào nhánh**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M4.1. Tồn đọng Pha 3 và chuẩn bị cổng 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-GAT-11, FR-S6-01, FR-S6-13 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Effort đề xuất | high |
| Căn cứ thiết kế | CR số 15 điểm 116; bản sao ở `du-an-p3.bundle` (thư mục `pha3` của dự án và `C:\SDLC Studio\git\pha3`), đầu 3a3e097 |
| Điều kiện hoàn thành | Nhánh của đợt có `docs/TEST` (16 tài liệu và bản tiếng Anh, 76 kịch bản), `.sdlc/stages/S1` đến `S6`, `.sdlc/signoffs` của bản sao; `sdlc gate status` trên nhánh báo cổng 1 đến 5 Đã ký với hồ sơ còn hiệu lực (không bị FR-GAT-16 đánh mất hiệu lực vì khác commit); `sdlc trace` 0 vi phạm mới so với bản sao. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-143` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Gộp lịch sử của bản sao vào nhánh bằng `git merge` (không cherry-pick, để commit nội dung mà hồ sơ ký trỏ tới vẫn còn); xung đột ở mã nguồn lấy bản của nhánh vì 13 bản vá đã có trên main; ghi danh sách tệp lấy từ bản sao | `tools/dev/p4-duan-merge.md` | Không | Mọi commit mà hồ sơ ký cổng 1 đến 5 ghi có trong lịch sử của nhánh (`git merge-base --is-ancestor`) |
| 2 | Chạy `sdlc gate status`, `sdlc trace`, `sdlc gate 6 --check` trên nhánh; sửa chỗ lệch (ví dụ đường dẫn `C:\` trong hồ sơ, bản sao chưa có `tools.yaml`) bằng commit của lõi, không sửa tay hồ sơ ký | `tools/dev/p4-duan-merge.md` | BR-COR-04 | Cổng 1 đến 5 Đã ký; cổng 6 báo đúng CHK-S6-03, CHK-S6-07 như cuối buổi test Pha 3 |

### TSK-144

**Môi trường của dự án: lược đồ, liệt kê, lưu (thay environments.yaml viết tay)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.1. Tồn đọng Pha 3 và chuẩn bị cổng 6; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-01, FR-S7-14 |
| Mục thiết kế phải hiện thực | Thực thể: `Environment`; Điểm cuối: `listEnvironments`, `saveEnvironments` |
| Phụ thuộc | Không |
| Effort đề xuất | medium |
| Căn cứ thiết kế | DDD-07 mục 3.2 (`Environment`), 5.1; CR số 15 điểm 2, 94, 102; `packages/core/project/environments.ts` đã đọc tệp viết tay ở Pha 3 |
| Điều kiện hoàn thành | `listEnvironments`, `saveEnvironments` theo openapi.yaml: tên duy nhất, tối đa một môi trường production, `isProduction` bằng `kind = production`, địa chỉ có nguồn gốc hợp lệ, không có thông tin xác thực trong tệp (chỉ `secretRef`); `sit-env.mjs` dùng cùng hàm lưu. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-144` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Lược đồ và hàm lưu `Environment` theo DDD-07 (tên, loại, địa chỉ, `usesSampleData`, `sizing`, `secretRef`, `versionUrl`), dùng chung cho gói s6, s7, s8; đọc được tệp viết tay của Pha 3 | `packages/core/project/environments.ts`<br>`packages/core/project/environments.test.ts`<br>`packages/stages/s7/src/model.ts`<br>`packages/stages/s7/src/environments.ts`<br>`packages/stages/s7/src/environments.test.ts`<br>`packages/stages/s7/src/index.ts` | Không | Test: hai môi trường production báo SYS-02 kèm trường; tệp Pha 3 đọc được nguyên trạng |
| 2 | Điểm cuối `listEnvironments`, `saveEnvironments` (quyền Người soạn), đăng ký gói s7 với lõi và máy chủ | `packages/stages/s7/src/routes.ts`<br>`packages/stages/s7/src/routes.test.ts`<br>`packages/stages/s7/src/pack.ts`<br>`packages/server/src/routes/stages.ts` | Không | Test hợp đồng đạt với openapi.yaml |

### TSK-145

**SCR-65 phần môi trường; SCR-60, SCR-62 chọn môi trường từ danh sách**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M4.1. Tồn đọng Pha 3 và chuẩn bị cổng 6; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-01 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-65 |
| Phụ thuộc | TSK-144 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | Prototype giai đoạn 4; CR số 15 điểm 94 (Pha 3 dùng ô nhập có gợi ý) |
| Điều kiện hoàn thành | SCR-65 thêm, sửa, xem môi trường theo prototype (phần mô tả hạ tầng làm ở TSK-162); SCR-60, SCR-62 chọn môi trường từ danh sách; `sit-env.mjs` ghi môi trường qua `saveEnvironments` khi máy chủ của dự án đang chạy; axe 0 vi phạm. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-145` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-65 phần môi trường theo prototype; SCR-60, SCR-62 đổi ô Môi trường sang danh sách chọn; `tools/dev/sit-env.mjs` gọi `saveEnvironments` khi máy chủ của dự án đang chạy | `packages/web/src/screens/s7/Environments.tsx`<br>`packages/web/src/screens/s7/s7.test.tsx`<br>`packages/web/src/screens/s6/TestRun.tsx`<br>`packages/web/src/routes.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json`<br>`tools/dev/sit-env.mjs` | Không | Test giao diện đạt; axe 0 vi phạm trên SCR-65 |

### TSK-146

**Tải lên, tải về tệp bằng chứng cho kết quả TC thủ công, bước UAT và DEF (SCR-61 đến SCR-63)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.1. Tồn đọng Pha 3 và chuẩn bị cổng 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-08 đến 10, FR-S6-14 |
| Mục thiết kế phải hiện thực | Điểm cuối: `uploadEvidence`, `downloadEvidence` |
| Phụ thuộc | Không |
| Effort đề xuất | medium |
| Căn cứ thiết kế | CR số 15 điểm 94, 102: Pha 3 chỉ hiện đường dẫn tệp bằng chứng. Hai điểm cuối mới (`uploadEvidence`, `downloadEvidence`) thêm vào `docs/DDD/_data/endpoints.yaml`, DDD-06 và openapi.yaml qua CR gộp của đợt |
| Điều kiện hoàn thành | Người dùng chọn tệp (PNG, JPEG, PDF, TXT, tối đa 10 MB) ở SCR-61 (bước TC thủ công), SCR-62 (DEF), SCR-63 (bước UAT); tệp lưu ở `.sdlc/stages/S6/evidence/` theo mã băm, một commit; tải về đúng tệp; loại hoặc cỡ sai báo SYS-02; tên tệp không thoát khỏi thư mục bằng chứng. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-146` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Sửa nguồn sinh `docs/DDD/_data` (hai điểm cuối, lược đồ phản hồi), sinh lại DDD-06 hai ngôn ngữ và openapi.yaml, cập nhật `sourceHashes`; ghi vào CR gộp | `packages/stages/s3/src/generate.ts`<br>`packages/server/src/contract.test.ts` | Không | `api-contract.mjs` 0 khác biệt sau khi có điểm cuối; CHK-S3-03 0 vi phạm |
| 2 | Lưu bằng chứng theo mã băm (kiểm loại bằng chữ ký tệp, cỡ, tên), điểm cuối tải lên (multipart) và tải về; kết quả TC, bước UAT, DEF tham chiếu mã băm | `packages/stages/s6/src/evidence.ts`<br>`packages/stages/s6/src/evidence.test.ts`<br>`packages/stages/s6/src/routes.ts`<br>`packages/stages/s6/src/routes.test.ts`<br>`packages/server/src/routes/stages.ts` | Không | Test: tệp 10 MB + 1 byte báo SYS-02; tên `../x.png` không ghi ra ngoài thư mục; cùng tệp tải hai lần chỉ lưu một bản |
| 3 | Ô Chọn tệp và đường tải về ở SCR-61, SCR-62, SCR-63; chuỗi hai ngôn ngữ | `packages/web/src/screens/s6/StepForm.tsx`<br>`packages/web/src/screens/s6/Defects.tsx`<br>`packages/web/src/screens/s6/Uat.tsx`<br>`packages/web/src/screens/s6/s6b.test.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện: chọn tệp, thấy tên tệp và nút tải về; axe 0 vi phạm |

### TSK-147

**Bộ dựng dữ liệu mẫu DA-MAU cho môi trường SIT và UAT**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M4.1. Tồn đọng Pha 3 và chuẩn bị cổng 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-05, FR-S6-08, FR-S6-20 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-144 |
| Effort đề xuất | high |
| Căn cứ thiết kế | Điều kiện trước của bộ TC (người dùng A, B, C; dự án DA-MAU ở từng giai đoạn) và kịch bản UAT; dữ liệu giả theo FR-S6-05 |
| Điều kiện hoàn thành | `node tools/dev/sit-seed.mjs --env sit-studio --stage <1..6>` dựng trên hệ thống được kiểm thử: ba người dùng với vai trò như bộ TC, dự án DA-MAU có tài liệu và cổng đã ký tới giai đoạn yêu cầu, bằng thao tác qua API của chính hệ thống (không ghi thẳng tệp); chạy lại được (xóa thư mục dữ liệu tạm rồi dựng lại) trong dưới 5 phút; không gọi Claude (nội dung tài liệu lấy từ bộ mẫu trong repo). Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-147` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Đọc điều kiện trước của 650 TC và 56 UC, gom thành các trạng thái chuẩn (S0 chưa có dự án; S1 đến S6 dự án ở giai đoạn n với cổng 1 đến n-1 Đã ký); ghi bảng ánh xạ TC, UC sang trạng thái | `tools/dev/sit-seed-states.yaml`<br>`tools/dev/sit-seed.md` | Không | Mỗi TC Bắt buộc và mỗi UC trong phạm vi UAT có trạng thái chuẩn |
| 2 | Tập lệnh dựng: tạo người dùng, dự án, nạp tài liệu mẫu (`packages/web/e2e/sample`, bộ mẫu DA-MAU), nộp và ký cổng bằng các vai trò; lưu cookie của từng người dùng vào kho bí mật của môi trường cho kịch bản SIT | `tools/dev/sit-seed.mjs`<br>`tools/dev/sit-seed.test.mjs`<br>`packages/web/e2e/sample/da-mau/README.md` | BR-S6-03 | Chạy trên máy đám mây: dựng S6 xong, `GET /projects/DA-MAU` trả giai đoạn 6 mở, cổng 1 đến 5 Đã ký |

### TSK-148

**Cổng 6 phần thiết kế không chạy kiểm tra của phần thực thi (L17); allowlist Gitleaks mặc định cho tệp sản phẩm tự ghi (L6)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.1. Tồn đọng Pha 3 và chuẩn bị cổng 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-GAT-04, FR-S5-10 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Effort đề xuất | medium |
| Căn cứ thiết kế | `tools/dev/p3-windows-ketqua.md` L6, L17; CR số 15 điểm 107 |
| Điều kiện hoàn thành | Nộp cổng 6 khi chưa có đợt SIT nào chỉ chạy CHK-S6-01, 02, 08, 10 và phần thiết kế của 11; có đợt SIT thì chạy đủ; dự án mới tạo có `.gitleaks.toml` mặc định bỏ qua `.sdlc/stages/S4/tokens-approval.yaml`. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-148` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Phân biệt phần thiết kế và phần thực thi của cổng 6 theo dữ liệu thu thập `s6-exec` (không có đợt nào thì bỏ CHK-S6-03 đến 07, 09) | `packages/stages/s6/src/exec-checks.ts`<br>`packages/stages/s6/src/exec-checks.test.ts`<br>`packages/stages/s6/src/pack.ts` | Không | Test: dự án có bộ TC, chưa có đợt SIT, nộp cổng 6 không báo CHK-S6-03, 07 |
| 2 | Cấu hình Gitleaks mặc định khi tạo dự án và khi `sdlc init` gặp repo chưa có cấu hình | `packages/core/project/create.ts`<br>`packages/core/project/create.test.ts`<br>`packs/default/pack.yaml` | Không | Test: dự án mới có allowlist; Gitleaks trên dự án mẫu không báo `tokens-approval.yaml` |

### TSK-149

**Test e2e chụp ảnh SCR (s4) không còn treo trên CI**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M4.1. Tồn đọng Pha 3 và chuẩn bị cổng 6; CMP-24 Gói giai đoạn 4 |
| FR | FR-S4-07 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Effort đề xuất | high |
| Căn cứ thiết kế | Treo 2 lần trên CI trong Pha 3, chưa rõ nguyên nhân (`sdlc-studio-pha3`); TSK-114 đã chuyển chụp ảnh sang việc nền có runId |
| Điều kiện hoàn thành | Tìm được nguyên nhân treo (ghi vào báo cáo của mốc kèm nhật ký); `s4.spec.ts` chạy 20 lần liên tiếp trên máy đám mây và 3 lần trên CI không treo; mỗi bước có thời gian chờ riêng, hết giờ thì test lỗi với thông báo rõ thay vì treo cả job. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-149` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Tái hiện: chạy `s4.spec.ts` lặp với `--repeat-each`, bật nhật ký của `RunManager` và trình duyệt chụp; đọc nhật ký job CI bị treo | `packages/web/e2e/s4.spec.ts`<br>`packages/web/e2e/playwright.config.ts` | Không | Có nhật ký của một lần treo hoặc bằng chứng không tái hiện được sau 50 lần |
| 2 | Sửa nguyên nhân (ví dụ trình duyệt chụp không đóng khi việc nền lỗi, chờ SSE không có thời gian chờ); thêm `timeout-minutes` cho job e2e trong CI | `packages/core/browser/run.ts`<br>`packages/core/browser/run.test.ts`<br>`packages/stages/s4/src/routes.ts`<br>`.github/workflows/ci.yml` | Không | 20 lần liên tiếp đạt; job CI có giới hạn thời gian |

### TSK-150

**Tồn đọng giai đoạn 5: thêm TSK trong bản sửa đổi, cây làm việc của tác tử code có node_modules, trả lại TSK đang làm, tác tử kế hoạch chọn DEF (L8, điểm 41)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.1. Tồn đọng Pha 3 và chuẩn bị cổng 6; CMP-25 Gói giai đoạn 5 |
| FR | FR-S5-01, FR-S5-04, FR-S5-15, FR-S5-21 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Effort đề xuất | high |
| Căn cứ thiết kế | `tools/dev/p3-windows-ketqua.md` L8; CR số 15 điểm 41, 114 |
| Điều kiện hoàn thành | SCR-53 có nút Thêm TSK trong bản sửa đổi; cây làm việc của TSK dùng chung `node_modules` của repo chính (liên kết, không cài lại) để tác tử code chạy được test và lint; trả lại TSK dùng được ở Đang làm và Chờ nhận theo SRS-05 mục 6.2; tác tử `plan` nhận DEF đang mở của dự án vào đợt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-150` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Thêm TSK trong bản sửa đổi: điểm cuối có sẵn của bản sửa đổi nhận thao tác `add`, SCR-53 có biểu mẫu | `packages/stages/s5/src/revision.ts`<br>`packages/stages/s5/src/revision.test.ts`<br>`packages/web/src/screens/s5/PlanRevision.tsx`<br>`packages/web/src/screens/s5/s5b.test.tsx` | Không | Test: bản sửa đổi thêm một TSK mới nhận mã kế tiếp, duyệt xong TSK ở Sẵn sàng |
| 2 | Cây làm việc của TSK: tạo liên kết `node_modules` (junction trên Windows) tới repo chính, lệnh build, test, lint của `tools.yaml` chạy được trong cây; trả lại ở Đang làm dừng tác tử trước | `packages/stages/s5/src/assign.ts`<br>`packages/stages/s5/src/assign.test.ts`<br>`packages/stages/s5/src/accept.ts`<br>`packages/core/git/worktree.ts` | Không | Test: tác tử giả chạy `npm test` trong cây làm việc đạt; trả lại ở Đang làm đưa TSK về Sẵn sàng kèm lý do |
| 3 | Tác tử `plan`: đợt nhận DEF đang mở (chưa Đã đóng, chưa Không phải lỗi) vào `defCodes` và bảng tính sẵn | `packages/stages/s5/src/agents.ts`<br>`packages/stages/s5/src/agents.test.ts`<br>`packages/stages/s5/skills/work-plan/SKILL.md` | Không | Test: dự án có 1 DEF Mới, kế hoạch nháp có DEF đó |

### TSK-151

**Hiệu năng SCR-53 với 142 TSK, nộp cổng chậm (L2, L19) và tỷ lệ phủ mã của unit test (CHK-S5-12)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.1. Tồn đọng Pha 3 và chuẩn bị cổng 6; CMP-25 Gói giai đoạn 5 |
| FR | FR-GAT-04, FR-S5-10, FR-S5-23 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Effort đề xuất | high |
| Căn cứ thiết kế | NFR-09 (P95 2 giây); CR số 15 điểm 69, 113; số đo TSK-114 ở `/mnt/project-files/pha3/so-do-tsk114.md` |
| Điều kiện hoàn thành | `getWorkPlan` của P3 dưới 1 giây khi máy chủ đã chạy và dưới 15 giây khi mới khởi động (đo trên máy đám mây, ghi số trước và sau); nộp cổng 5 trên dự án mẫu nhanh hơn số đo Pha 3 ít nhất một nửa trên máy đám mây; CHK-S5-12 có tỷ lệ phủ dòng đọc từ báo cáo `coverage-summary.json` khi `tools.yaml` khai báo. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-151` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Đo và sửa phần chậm của `getWorkPlan` và bước thu thập của cổng 5 (đọc nhiều tệp TSK tại một commit, tính bảng phủ): đệm theo commit, đọc theo lô | `packages/stages/s5/src/store.ts`<br>`packages/stages/s5/src/coverage.ts`<br>`packages/stages/s5/src/collect.ts`<br>`packages/web/e2e/perf.spec.ts` | Không | Số đo trước và sau ghi vào báo cáo của mốc |
| 2 | Bộ đọc kết quả công cụ đọc tỷ lệ phủ dòng (định dạng `json-summary` của Istanbul, vitest); CHK-S5-12 hiện tỷ lệ | `packages/core/tools/results.ts`<br>`packages/core/tools/results.test.ts`<br>`packages/core/tools/__fixtures__/coverage-summary.json`<br>`packages/stages/s5/src/checks.ts` | Không | Ví dụ: tệp tóm tắt 83,5 % thì thống kê ghi 83,5 % |

### TSK-152

**Đợt SIT đầy đủ lần 1 trên bản build cố định và phân loại TC Không đạt**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M4.2. SIT đầy đủ, UAT và ký cổng 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-08, FR-S6-17, FR-S6-21 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-143, TSK-144, TSK-145, TSK-146, TSK-147, TSK-148 |
| Effort đề xuất | high |
| Căn cứ thiết kế | 650 TC (393 Bắt buộc: 368 tự động, 25 thủ công); 76 kịch bản ở `docs/TEST/scripts`; chạy trên máy đám mây bằng sản phẩm (`sit-env.mjs` cộng `sit-seed.mjs`) |
| Điều kiện hoàn thành | Một đợt SIT trên bản build `0.1.0-p4.<commit>` có kết quả Đạt hoặc Không đạt cho mọi TC tự động; mỗi TC Không đạt có một dòng phân loại: kịch bản sai, dữ liệu hoặc điều kiện trước thiếu, lỗi sản phẩm (kèm mức), hoặc không ổn định; bảng phân loại ở báo cáo của mốc. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-152` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Dựng môi trường sit-studio từ bản build, dựng DA-MAU theo trạng thái chuẩn, chạy đợt SIT qua SCR-60 hoặc `sdlc` (chạy nền, có tiến độ); lưu tỷ lệ đạt theo BR-S6-24 | `tools/dev/sit-run.mjs`<br>`tools/dev/sit-run.md` | BR-S6-24 | Đợt có kết quả cho 613 TC tự động; số liệu CHK-S6-11 |
| 2 | Phân loại từng TC Không đạt bằng ảnh, nhật ký, đối chiếu kết quả mong đợi; chạy lại TC nghi không ổn định 3 lần (BR-S6-23) | `tools/dev/sit-triage.mjs`<br>`tools/dev/p4-sit-phanloai.md` | BR-S6-23 | Mọi TC Không đạt có phân loại; TC không ổn định được đánh dấu |

### TSK-153

**Sửa kịch bản tự động sai và điều kiện trước thiếu (không đổi kết quả mong đợi đã duyệt)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M4.2. SIT đầy đủ, UAT và ký cổng 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-07, FR-S6-19 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-152 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | Kịch bản do tác tử test-script sinh ở Pha 3; sửa kết quả mong đợi sau khi duyệt bị CHK-S6-08 gắn cờ (BR-S6-05) nên chỉ sửa bộ chọn, chờ, dữ liệu; TC có kết quả mong đợi sai thật thì ghi CR trên bộ TC |
| Điều kiện hoàn thành | Mọi TC phân loại 'kịch bản sai' hoặc 'điều kiện trước thiếu' chạy lại cho kết quả đúng với hành vi thật của sản phẩm; không có lần sửa kết quả mong đợi nào ngoài CR; skill test-script được bổ sung các lỗi hay gặp để lần sinh sau ít sai hơn. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-153` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Sửa kịch bản trong `docs/TEST/scripts` của dự án mẫu theo nhóm lỗi (bộ chọn theo vai trò ARIA, chờ trạng thái `data-state`, đăng nhập bằng `secretRef`), commit theo nhóm có dòng `Refs: TC-...` | `packages/stages/s6/skills/test-script/SKILL.md`<br>`packages/stages/s6/src/script-scan.ts`<br>`packages/stages/s6/src/script-scan.test.ts` | BR-S6-05 | Chạy lại các TC đã sửa: kết quả khớp phân loại; CHK-S6-08 không có cờ mới |

### TSK-154

**Sửa lỗi sản phẩm phát hiện trong SIT (DEF mức Nghiêm trọng, Cao) và kiểm thử lại**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.2. SIT đầy đủ, UAT và ký cổng 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S5-16, FR-S6-10 đến 12 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-152 |
| Effort đề xuất | high |
| Căn cứ thiết kế | Khung thời gian 4 điểm. DEF ghi mã yêu cầu tồn tại (BR-S6-02); mỗi bản sửa có test ghi mã DEF (BR-S5-07, FR-S5-16). Phần vượt khung: DEF mức Trung bình, Thấp chuyển Hoãn có lý do do chủ sản phẩm quyết (BR-S6-06) |
| Điều kiện hoàn thành | Mọi DEF mức Nghiêm trọng, Cao ở Đã đóng hoặc Không phải lỗi sau kiểm thử lại trên bản build mới (CHK-S6-05); DEF Hoãn có lý do và người quyết định giữ vai trò ký cổng 6 (CHK-S6-06); mỗi bản sửa có commit ghi `Refs: DEF-nnn` và test ghi mã DEF. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-154` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Tạo DEF trên sản phẩm cho từng lỗi phân loại 'lỗi sản phẩm' (mức, bước tái hiện, bằng chứng), sửa theo thứ tự mức | `packages/stages/s6/src/defects.ts`<br>`packages/server/src/routes/stages.ts` | BR-S6-02 | Mỗi DEF có mã yêu cầu tồn tại (CHK-S6-04 đạt) |
| 2 | Đổi bản build sau khi sửa, chạy lại đợt SIT cho TC liên quan và toàn bộ TC Bắt buộc (BR-S6-04: kết quả trên bản build cũ không tính) | `tools/dev/sit-run.mjs` | BR-S6-04, BR-S6-06 | CHK-S6-03, 04, 05, 06 đạt trên bản build cuối |

### TSK-155

**Chạy 25 TC thủ công Bắt buộc của SIT kèm bằng chứng**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M4.2. SIT đầy đủ, UAT và ký cổng 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-09 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-152 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | SIT là kiểm thử của nhóm dự án: Tiểu muội chạy theo từng bước trên trình duyệt (Playwright) và nhập kết quả qua SCR-61 bằng người dùng kiểm thử của môi trường; ảnh từng bước là bằng chứng |
| Điều kiện hoàn thành | 25 TC thủ công Bắt buộc có kết quả từng bước trên bản build cuối, mỗi bước có ảnh bằng chứng tải lên qua điểm cuối của TSK-146; bước Không đạt có DEF. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-155` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Chạy từng TC thủ công theo bước, chụp ảnh, nhập kết quả và bằng chứng; TC thủ công Nên có, Có thể có chạy nếu còn thời gian | `tools/dev/sit-manual.mjs`<br>`tools/dev/p4-sit-thucong.md` | Không | CHK-S6-03 không còn TC thủ công Bắt buộc chưa chạy |

### TSK-156

**Chuẩn bị và thực hiện UAT theo phương án đã chọn (chủ sản phẩm làm trên máy Windows)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M4.2. SIT đầy đủ, UAT và ký cổng 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-S6-13, FR-S6-14, FR-S6-16, FR-S6-20 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-154, TSK-155, TSK-153 |
| Effort đề xuất | high |
| Căn cứ thiết kế | UAT là việc của người dùng nghiệp vụ: Tiểu muội không ghi kết quả UAT thay chủ sản phẩm. Phương án B: kịch bản UAT bản 0.2 giữ 13 UC xương sống (UC-1.1, 2.2, 3.1, 4.1, 4.2, 5.1, 6.1, 11.3, 12.3, 13.4, 14.4, 15.3, 16.4; 56 bước), 43 UC còn lại ghi ở mục Phạm vi của kế hoạch kiểm thử là để đợt UAT của REL kế tiếp |
| Điều kiện hoàn thành | Kịch bản UAT và kế hoạch kiểm thử ghi đúng phạm vi đã chọn (bảng ghi nhận thay đổi có lý do); môi trường UAT trên máy Windows dựng sẵn DA-MAU đúng trạng thái của từng UC; chủ sản phẩm ghi kết quả mọi bước trên bản build cuối (SCR-63); bước Không đạt có DEF; số lỗi lọt (BR-S6-22) có trong thống kê. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-156` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Sửa kịch bản UAT và kế hoạch kiểm thử của dự án mẫu theo phương án (bản 0.2), dịch bản tiếng Anh; soạn phiếu hướng dẫn UAT từng UC cho chủ sản phẩm (đường vào, dữ liệu, thời gian dự kiến) | `tools/dev/p4-uat-huong-dan.md` | BR-S6-03 | CHK-COR không có vi phạm mới; phiếu có đủ UC trong phạm vi |
| 2 | Buổi UAT trên máy Windows: dựng môi trường và dữ liệu, chủ sản phẩm thao tác và ghi kết quả; Tiểu muội trực để tạo DEF và sửa lỗi chặn | `tools/dev/p4-uat-ketqua.md` | BR-S6-22 | CHK-S6-07 không còn UC trong phạm vi thiếu kết quả |

### TSK-157

**Lập biên bản nghiệm thu, nộp và ký cổng 6 của SDLC-STUDIO**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M4.2. SIT đầy đủ, UAT và ký cổng 6; CMP-26 Gói giai đoạn 6 |
| FR | FR-GAT-13, FR-S6-15, FR-S6-21 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-156 |
| Effort đề xuất | high |
| Điều kiện hoàn thành | Biên bản nghiệm thu ghi bản build cuối, đủ 5 mục, mục giới hạn nêu phạm vi UAT đã chọn và DEF Hoãn; xuất DOCX hai ngôn ngữ; cổng 6 qua mọi CHK Chặn, review, chủ sản phẩm ký các vai trò của cổng 6; giai đoạn 7 và 8 của dự án mẫu mở. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-157` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Lập biên bản trên SCR-64, ghi mục 5 kết luận do chủ sản phẩm quyết; `sdlc collect 6`, nộp cổng 6, xử lý điểm gắn cờ của review | `tools/dev/p4-gate6.md` | BR-COR-26 | Cổng 6 ở Chờ ký, CHK Chặn 0 vi phạm |
| 2 | Chủ sản phẩm ký; kiểm tra BR-COR-25 mở giai đoạn 7 và 8; đẩy hồ sơ ký vào nhánh của đợt | `tools/dev/p4-gate6.md` | BR-COR-25 | `sdlc gate status`: cổng 6 Đã ký; giai đoạn 7, 8 Đang soạn |

### TSK-158

**Mức rủi ro của dự án quyết định cổng bắt buộc và vai trò ký (FR-PRJ-10, Open item 22)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.3. Giai đoạn 7: hạ tầng, CI/CD, hiệu năng; mức rủi ro; CMP-05 Dự án và phân quyền |
| FR | FR-PRJ-10 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | Không |
| Effort đề xuất | medium |
| Căn cứ thiết kế | SRS-00 FR-PRJ-10, SCR-05; Open item 22 (bảng mức rủi ro sang cổng): đề xuất Cao là 8 cổng đủ vai trò như hiện tại, Trung bình bỏ cổng 4 khi dự án không có giao diện và gộp vai trò ký cổng 7, Thấp chỉ bắt buộc cổng 2, 5, 6; chủ sản phẩm duyệt bảng này trong CR gộp |
| Điều kiện hoàn thành | `createProject`, `updateProject`, `saveGateConfig` nhận mức rủi ro; đổi mức áp cấu hình cổng mặc định của mức đó, cổng đã Đã ký không bị ảnh hưởng; cổng không bắt buộc hiện 'Không bắt buộc' và điều kiện mở giai đoạn coi như đạt; SCR-03, SCR-05 có ô chọn mức. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-158` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Bảng mức rủi ro sang cấu hình cổng trong gói miền; lõi tính cổng bắt buộc theo mức | `packages/core/project/model.ts`<br>`packages/core/project/update.ts`<br>`packages/core/project/update.test.ts`<br>`packages/core/gate/state.ts`<br>`packages/core/gate/state.test.ts`<br>`packs/default/pack.yaml` | BR-COR-01 | Test: dự án mức Thấp mở giai đoạn 3 khi cổng 2 Đã ký và cổng 3 không bắt buộc |
| 2 | Điểm cuối nhận trường `riskLevel`; SCR-03, SCR-05 có ô chọn mức và bảng xem trước cổng bắt buộc | `packages/server/src/routes/projects.ts`<br>`packages/server/src/routes/projects.test.ts`<br>`packages/web/src/screens/ProjectCreate.tsx`<br>`packages/web/src/screens/ProjectSettings.tsx`<br>`packages/web/src/screens/ProjectSettings.test.tsx` | Không | Test hợp đồng và giao diện đạt |

### TSK-159

**Giai đoạn 7: mô hình dữ liệu (kết quả đo, văn bản cho phép, lần quét, phát hiện, checklist, rollback, gói bằng chứng, REL)**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M4.3. Giai đoạn 7: hạ tầng, CI/CD, hiệu năng; mức rủi ro; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-13, FR-S7-18 |
| Mục thiết kế phải hiện thực | Thực thể: `PerfResult`, `PentestPermit`, `ScanRun`, `SecurityFinding`, `ChecklistItem`, `RollbackDrill`, `EvidencePack`, `EvidenceComponent`, `Release` |
| Phụ thuộc | TSK-144 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | DDD-07 mục 2.1 (hồ sơ ở `.sdlc/stages/S7/`), 3.2, 4 |
| Điều kiện hoàn thành | Đọc, ghi 9 thực thể đúng lược đồ DDD-07 với thứ tự khóa cố định; chuyển trạng thái theo mục 4 của DDD-07; tệp sai lược đồ báo ERR-TRC-01 kèm tên tệp; văn bản cho phép và lần quét không sửa, không xóa được. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-159` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểu, lược đồ và máy trạng thái của 9 thực thể | `packages/stages/s7/src/model.ts`<br>`packages/stages/s7/src/model.test.ts`<br>`packages/stages/s7/src/states.ts`<br>`packages/stages/s7/src/states.test.ts` | BR-S7-24 | Test: REL chuyển `planned` sang `deployed` chỉ qua `recordDeployment` |
| 2 | `readS7Data` tại một commit, ghi theo đơn vị commit của lõi | `packages/stages/s7/src/store.ts`<br>`packages/stages/s7/src/store.test.ts`<br>`packages/stages/s7/src/index.ts` | Không | Đọc ghi khứ hồi giữ nguyên nội dung |

### TSK-160

**Giai đoạn 7: tác tử compose (mô tả hạ tầng, CI/CD, kịch bản tải, kế hoạch rollback), template và đối chiếu hạ tầng với TSD**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.3. Giai đoạn 7: hạ tầng, CI/CD, hiệu năng; mức rủi ro; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-01 đến 03, FR-S7-14 |
| Mục thiết kế phải hiện thực | Điểm cuối: `checkInfra` |
| Phụ thuộc | TSK-159 |
| Effort đề xuất | high |
| Căn cứ thiết kế | DDD-07 mục 2.1, 2.2, 5.1; ADR-017 (GitHub Actions, Compose); bảng `TECH`, `THREAT` của TSD |
| Điều kiện hoàn thành | Tác tử `compose` với skill `infra-release` soạn `docs/RELEASE` cho SDLC-STUDIO từ TSD và `environments.yaml`; template `infra@1`, `cicd@1`, `perf-report@1`, `sec-report@1`, `rollback@1` trong gói miền; `checkInfra` chạy Gitleaks trên `docs/RELEASE` (ERR-S7-09 kèm tệp, dòng, không kèm giá trị) và báo khác biệt CMP, công nghệ, phiên bản chính với TSD; đơn vị commit có bí mật bị loại. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-160` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Đăng ký loại tài liệu, template hai ngôn ngữ, tác tử `compose` và skill `infra-release` (đầu vào TSD, môi trường, NFR hiệu năng của SRS) | `packages/stages/s7/src/agents.ts`<br>`packages/stages/s7/src/agents.test.ts`<br>`packages/stages/s7/skills/infra-release/SKILL.md`<br>`packs/default/templates/RELEASE/infra@1.vi.md`<br>`packs/default/templates/RELEASE/cicd@1.vi.md`<br>`packs/default/templates/RELEASE/rollback@1.vi.md`<br>`packs/default/templates/RELEASE/perf-report@1.vi.md`<br>`packs/default/templates/RELEASE/sec-report@1.vi.md` | Không | Test với bộ nối giả: tác tử ghi đúng 4 loại tài liệu, mỗi đơn vị một commit |
| 2 | `checkInfra`: quét bí mật qua `tools.run`, đối chiếu bảng triển khai với danh sách CMP và bảng `TECH` (phiên bản chính) của TSD; điểm cuối `checkInfra` | `packages/stages/s7/src/infra.ts`<br>`packages/stages/s7/src/infra.test.ts`<br>`packages/stages/s7/src/routes.ts` | Không | Test: tệp mô tả có `password: abc123` báo ERR-S7-09 không lộ giá trị; thiếu một CMP báo đúng một khác biệt |

### TSK-161

**Đo hiệu năng theo NFR qua công cụ tải (API-11), kết quả theo bản build, tạo DEF từ NFR không đạt**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M4.3. Giai đoạn 7: hạ tầng, CI/CD, hiệu năng; mức rủi ro; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-04, FR-S7-05, FR-S7-17, FR-S7-18 |
| Mục thiết kế phải hiện thực | Thực thể: `PerfScenario`; Điểm cuối: `runPerfTest`, `listPerfResults`, `listPerfScenarios`; Tích hợp: API-11 |
| Phụ thuộc | TSK-159 |
| Effort đề xuất | high |
| Căn cứ thiết kế | DDD-07 mục 5.2, 9 (k6 qua `tools.runLoad`, thời gian chờ bằng thời gian chạy cộng 10 phút); BR-S7-23 so trên số thập phân |
| Điều kiện hoàn thành | `runPerfTest` từ chối môi trường production với ERR-S7-06 trước khi gọi công cụ; mỗi kịch bản ghi đúng một mã NFR; `PerfResult` ghi bản build, môi trường, cỡ máy, giá trị đo, đạt theo BR-S7-23; kết quả thô ở `.sdlc/stages/S7/perf/raw/`; từ NFR không đạt tạo được DEF `source = performance`. Ví dụ của SRS: P95 1,8 giây, ngưỡng nhỏ hơn hoặc bằng 2 giây là đạt. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-161` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `tools.runLoad` trong CMP-18: chạy công cụ tải theo `tools.yaml` (mặc định k6) với kịch bản, `BASE_URL`, số người dùng ảo, thời gian; đọc tệp tóm tắt; công cụ giả cho test | `packages/core/tools/load.ts`<br>`packages/core/tools/load.test.ts`<br>`packages/core/tools/__fixtures__/k6-summary.json`<br>`packages/core/tools/index.ts` | BR-S7-23 | Test: tóm tắt có `p(95)=1800` ms, ngưỡng 2000 ms thì đạt; 2001 ms thì không đạt |
| 2 | `runPerfTest` chạy nền có runId, `listPerfResults` lọc theo bản build; DEF từ NFR không đạt | `packages/stages/s7/src/perf.ts`<br>`packages/stages/s7/src/perf.test.ts`<br>`packages/stages/s7/src/routes.ts`<br>`packages/stages/s6/src/defects.ts` | Không | Test hợp đồng đạt; môi trường production bị từ chối trước khi chạy công cụ |

### TSK-162

**SCR-65 mô tả hạ tầng, SCR-66 quy trình triển khai, SCR-67 hiệu năng theo NFR**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M4.3. Giai đoạn 7: hạ tầng, CI/CD, hiệu năng; mức rủi ro; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-01, FR-S7-02, FR-S7-05 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-65, SCR-66, SCR-67 |
| Phụ thuộc | TSK-160, TSK-161 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | Prototype giai đoạn 4 (`docs/UIUX`), bộ quy chuẩn đã duyệt |
| Điều kiện hoàn thành | Ba màn hình theo prototype, chuỗi hai ngôn ngữ, axe 0 vi phạm; SCR-66 hiện các bước CI/CD và kết quả `checkInfra`; SCR-67 hiện bảng NFR, ngưỡng, giá trị, đạt hoặc không, nút tạo DEF hoặc CR. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-162` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Ba màn hình và đường dẫn trong không gian giai đoạn 7 | `packages/web/src/screens/s7/Infra.tsx`<br>`packages/web/src/screens/s7/Pipeline.tsx`<br>`packages/web/src/screens/s7/Performance.tsx`<br>`packages/web/src/screens/s7/s7-text.ts`<br>`packages/web/src/screens/s7/s7.test.tsx`<br>`packages/web/src/routes.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt; axe 0 vi phạm |

### TSK-163

**Văn bản cho phép pentest và năm kiểm tra trước khi quét chủ động (API-12), bản ghi lần từ chối**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M4.4. Giai đoạn 7: bảo mật, go-live, bản phát hành, cổng 7; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-06, FR-S7-07, FR-S7-15, FR-S7-16 |
| Mục thiết kế phải hiện thực | Điểm cuối: `listPermits`, `addPermit`, `listScans`, `requestScan`; Tích hợp: API-12 |
| Phụ thuộc | TSK-159 |
| Effort đề xuất | high |
| Căn cứ thiết kế | DDD-07 mục 5.3, 9; BR-S7-21, BR-S7-22; mối đe dọa của TSD mục 10. Đích quét của dự án mẫu chỉ là bản cài SIT cục bộ |
| Điều kiện hoàn thành | `addPermit` đòi tệp đính kèm, địa chỉ hợp lệ, `endsAt` sau `startsAt` (ERR-S7-05); `requestScan` chạy đúng 5 bước theo thứ tự, mỗi lần gọi tạo `ScanRun` và commit trước khi trả kết quả; tên miền con không thuộc phạm vi; production chỉ khi `includesProduction`; `tools.runActiveScan` từ chối lời gọi không có `permitId` và dừng cả cây tiến trình tại `endsAt`; một unit test quét cây phụ thuộc xác nhận `runActiveScan` chỉ được nhập từ `requestScan`. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-163` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Văn bản cho phép: lưu tệp đính kèm, kiểm địa chỉ (tên miền, IP, CIDR), không sửa, không xóa; hiệu lực theo BR-S7-21 và phạm vi theo BR-S7-22 | `packages/stages/s7/src/permits.ts`<br>`packages/stages/s7/src/permits.test.ts` | BR-S7-21, BR-S7-22 | Ví dụ: văn bản cho `sit.example.vn`, quét `a.sit.example.vn` báo ERR-S7-02; `10.0.0.5` thuộc `10.0.0.0/24` đạt |
| 2 | `requestScan` 5 bước, phân giải tên miền ghi mọi IP, `ScanRun` cả khi từ chối; `tools.runActiveScan` (ZAP, kế hoạch tự động khóa vào một nguồn gốc, đầu ra SARIF, hẹn giờ dừng) | `packages/stages/s7/src/scan.ts`<br>`packages/stages/s7/src/scan.test.ts`<br>`packages/core/tools/active-scan.ts`<br>`packages/core/tools/active-scan.test.ts`<br>`packages/core/tools/index.ts` | BR-S7-21, BR-S7-22 | Test: từng bước từ chối đúng mã lỗi và có commit; quá `endsAt` thì `stopped_at_deadline`, phát hiện đã có vẫn ghi |
| 3 | Điểm cuối `listPermits`, `addPermit`, `listScans`, `requestScan` với quyền vai trò ký An toàn thông tin của cổng 7 | `packages/stages/s7/src/routes.ts`<br>`packages/stages/s7/src/routes.test.ts`<br>`packages/stages/s7/src/deps.test.ts` | Không | Test hợp đồng đạt; người không giữ vai trò nhận 403 |

### TSK-164

**Phát hiện bảo mật: từ công cụ, nhập báo cáo pentest (API-13), đổi trạng thái, đối chiếu biện pháp của TSD**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.4. Giai đoạn 7: bảo mật, go-live, bản phát hành, cổng 7; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-08, FR-S7-09, FR-S7-17, FR-S7-20 |
| Mục thiết kế phải hiện thực | Thực thể: `PentestImport`; Điểm cuối: `listFindings`, `changeFindingStatus`, `importPentestReport`; Tích hợp: API-13 |
| Phụ thuộc | TSK-163 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | DDD-07 mục 5.4; `docs/RELEASE/_data/mitigations.yaml` |
| Điều kiện hoàn thành | SARIF thành phát hiện, trùng quy tắc và vị trí thì cập nhật; phát hiện `in_progress` không còn ở lần quét trên bản build mới thì `resolved`; nhập SARIF 2.1.0 và CSV theo ánh xạ cột của `tools.yaml`, dòng thiếu cột đếm vào số dòng không đọc được, tệp sai định dạng ERR-S7-07; `risk_accepted` đòi lý do và vai trò An toàn thông tin; từ phát hiện tạo được DEF; đối chiếu biện pháp báo dòng `THREAT` chưa có kết quả. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-164` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Tạo, gộp, đóng phát hiện từ SARIF; nhập báo cáo ngoài; đổi trạng thái; DEF từ phát hiện | `packages/stages/s7/src/findings.ts`<br>`packages/stages/s7/src/findings.test.ts`<br>`packages/stages/s7/src/pentest-import.ts`<br>`packages/stages/s7/src/pentest-import.test.ts`<br>`packages/stages/s7/src/__fixtures__/pentest.csv` | Không | Ví dụ: CSV 5 dòng, 1 dòng thiếu mức thì tạo 4 phát hiện, báo 1 dòng không đọc được |
| 2 | Đối chiếu biện pháp với bảng `THREAT` của TSD; điểm cuối của nhóm phát hiện | `packages/stages/s7/src/mitigations.ts`<br>`packages/stages/s7/src/mitigations.test.ts`<br>`packages/stages/s7/src/routes.ts` | Không | Test hợp đồng đạt; TSD có 10 dòng `THREAT`, tệp có 9 thì báo đúng 1 |

### TSK-165

**Checklist go-live, diễn tập rollback và gói bằng chứng 9 thành phần**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.4. Giai đoạn 7: bảo mật, go-live, bản phát hành, cổng 7; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-10 đến 12 |
| Mục thiết kế phải hiện thực | Điểm cuối: `getChecklist`, `saveChecklistItem`, `listRollbackDrills`, `addRollbackDrill`, `getEvidencePack`, `buildEvidencePack`, `downloadEvidencePack` |
| Phụ thuộc | TSK-159, TSK-164 |
| Effort đề xuất | high |
| Căn cứ thiết kế | DDD-07 mục 5.5; BR-S7-25 (mục `ops_docs` tính theo trạng thái cổng 8) |
| Điều kiện hoàn thành | Checklist 8 mục cố định cộng mục của dự án, `ops_docs` không sửa được và Hoàn thành khi cổng 8 Đã ký; diễn tập trên môi trường production bị từ chối (SYS-02, trường `environment`); gói bằng chứng là một tệp nén ở `exports/` với 9 thành phần, thành phần thiếu ghi `present = false`, có commit nội dung của cổng 7 và mã băm tệp; tải về đúng tệp. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-165` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Checklist và diễn tập rollback | `packages/stages/s7/src/checklist.ts`<br>`packages/stages/s7/src/checklist.test.ts`<br>`packages/stages/s7/src/drills.ts`<br>`packages/stages/s7/src/drills.test.ts` | BR-S7-25 | Test: sửa mục `ops_docs` bị từ chối; cổng 8 Đã ký thì mục Hoàn thành |
| 2 | Gói bằng chứng: gom hồ sơ ký cổng 1 đến 6 và 8, biên bản nghiệm thu DOCX, báo cáo hiệu năng, bảo mật, DEF còn mở, checklist, kế hoạch và biên bản rollback; điểm cuối lập và tải | `packages/stages/s7/src/evidence-pack.ts`<br>`packages/stages/s7/src/evidence-pack.test.ts`<br>`packages/stages/s7/src/routes.ts`<br>`packages/core/publish/zip.ts` | Không | Test: thiếu biên bản diễn tập thì gói vẫn lập, thành phần `rollback_drill` có `present = false` |

### TSK-166

**Bản phát hành REL: tạo, liệt kê, ghi kết quả triển khai; REL là một tầng của truy vết**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.4. Giai đoạn 7: bảo mật, go-live, bản phát hành, cổng 7; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-13, FR-S7-19 |
| Mục thiết kế phải hiện thực | Điểm cuối: `listReleases`, `createRelease`, `recordDeployment` |
| Phụ thuộc | TSK-159 |
| Effort đề xuất | high |
| Căn cứ thiết kế | DDD-07 mục 2.1 (bộ nạp REL cho chỉ mục), 5.6; BR-S7-24 |
| Điều kiện hoàn thành | `createRelease` cấp `REL-<phiên bản>` duy nhất, FR mặc định là FR có TSK Đã nhận kể từ REL trước, DEF mặc định là DEF Đã đóng kể từ REL trước; ma trận truy vết hiện tầng REL nối lên FR, DEF; `recordDeployment` đòi vai trò Vận hành và cổng 7 Đã ký (ERR-S7-08), không tự triển khai. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-166` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Bộ nạp `releases/REL-*.yaml` vào chỉ mục truy vết; tạo và liệt kê REL | `packages/stages/s7/src/releases.ts`<br>`packages/stages/s7/src/releases.test.ts`<br>`packages/core/trace/loaders.ts`<br>`packages/core/trace/loaders.test.ts` | BR-S7-24 | Test: REL mới nhận đúng FR của TSK Đã nhận sau REL trước; SCR-12 lọc được tầng REL |
| 2 | `recordDeployment` và điểm cuối của nhóm REL | `packages/stages/s7/src/routes.ts`<br>`packages/stages/s7/src/routes.test.ts` | BR-S7-24 | Test: cổng 7 chưa ký thì ERR-S7-08; `rolledBack` đúng thì REL ở `rolled_back` |

### TSK-167

**Giai đoạn 7: 12 kiểm tra CHK-S7, review của cổng 7, cổng 7 chỉ nộp được sau cổng 8**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.4. Giai đoạn 7: bảo mật, go-live, bản phát hành, cổng 7; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-21 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-161, TSK-163, TSK-164, TSK-165, TSK-166, TSK-160 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | DDD-07 mục 5.7, 8; DDD-00 mục 4.7 (ERR-S7-10); skill `review-s7` |
| Điều kiện hoàn thành | 12 CHK-S7 theo mục 8 của DDD-07 với 'bản build nộp vào cổng' là bản build của REL `planned` có phiên bản lớn nhất; `submitToGate(7)` từ chối với ERR-S7-10 khi cổng 8 chưa Đã ký; tác tử review của cổng 7 chấm CHK-S7-09 đến 11; dữ liệu thu thập `secrets-release` cho CHK-S7-08. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-167` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểm tra và dữ liệu thu thập của cổng 7, đăng ký StagePack | `packages/stages/s7/src/checks.ts`<br>`packages/stages/s7/src/checks.test.ts`<br>`packages/stages/s7/src/pack.ts`<br>`packages/stages/s7/skills/review-s7/SKILL.md` | BR-S7-23, BR-S7-25 | Test: NFR không đạt chặn CHK-S7-02; phát hiện mức cao đang mở chặn CHK-S7-04; cổng 8 chưa ký thì ERR-S7-10 |

### TSK-168

**SCR-68 văn bản cho phép, SCR-69 phát hiện bảo mật, SCR-70 checklist, SCR-71 rollback, SCR-72 gói bằng chứng, SCR-73 bản phát hành**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M4.4. Giai đoạn 7: bảo mật, go-live, bản phát hành, cổng 7; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-06, FR-S7-08, FR-S7-10 đến 13, FR-S7-19 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-68, SCR-69, SCR-70, SCR-71, SCR-72, SCR-73 |
| Phụ thuộc | TSK-163, TSK-164, TSK-165, TSK-166 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | Prototype giai đoạn 4; nút quét chỉ hiện cho vai trò An toàn thông tin |
| Điều kiện hoàn thành | Sáu màn hình theo prototype, chuỗi hai ngôn ngữ, axe 0 vi phạm; SCR-69 hiện lý do từ chối của từng lần quét; SCR-72 hiện 9 thành phần với dấu có hoặc thiếu; SCR-73 ghi kết quả triển khai. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-168` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-68, SCR-69 (văn bản, lần quét, phát hiện, nhập báo cáo) | `packages/web/src/screens/s7/Permits.tsx`<br>`packages/web/src/screens/s7/Findings.tsx`<br>`packages/web/src/screens/s7/s7b.test.tsx` | Không | Test giao diện đạt |
| 2 | SCR-70 đến SCR-73 và đường dẫn | `packages/web/src/screens/s7/Checklist.tsx`<br>`packages/web/src/screens/s7/Rollback.tsx`<br>`packages/web/src/screens/s7/EvidencePack.tsx`<br>`packages/web/src/screens/s7/Releases.tsx`<br>`packages/web/src/screens/s7/s7c.test.tsx`<br>`packages/web/src/routes.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt; axe 0 vi phạm trên 6 màn hình |

### TSK-169

**Giai đoạn 8: mô hình dữ liệu, loại tài liệu OPS, UG, release notes, mã OPS và UG, hai nhóm ký của cổng 8**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Cơ sở dữ liệu; M4.5. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng; CMP-28 Gói giai đoạn 8 |
| FR | FR-S8-02, FR-S8-15, FR-S8-17 |
| Mục thiết kế phải hiện thực | Thực thể: `Alert`, `TrialRun`, `ErrorHelp`, `ReleaseNotes`, `UpdateItem`, `CaptureStepFailure` |
| Phụ thuộc | TSK-166 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | DDD-08 mục 2.1, 2.2, 3, 4; BR-COR-26 (đủ hồ sơ hai nhóm trên cùng lần nộp) |
| Điều kiện hoàn thành | 6 thực thể đúng lược đồ DDD-08; loại mã OPS, UG và bảng `UGERR` vào chỉ mục truy vết; template `ops@1` (8 mục cố định), `ug@1`, `release-notes@1` (4 phần) hai ngôn ngữ; `documentTypes[].signRole` để SCR-11 chỉ hiện cho người ký tài liệu của nhóm mình; cổng 8 Đã ký khi đủ hai vai trò trên cùng lần nộp. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-169` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểu, lược đồ, kho đọc ghi của 6 thực thể; loại mã OPS, UG | `packages/stages/s8/src/model.ts`<br>`packages/stages/s8/src/model.test.ts`<br>`packages/stages/s8/src/store.ts`<br>`packages/stages/s8/src/store.test.ts`<br>`packages/stages/s8/src/index.ts`<br>`packages/core/docstore/code-kinds.ts` | Không | Test: mục OPS có mã OPS-01 vào chỉ mục |
| 2 | Template của gói miền; nhóm ký theo loại tài liệu trên SCR-11 | `packs/default/templates/OPS/ops@1.vi.md`<br>`packs/default/templates/OPS/release-notes@1.vi.md`<br>`packs/default/templates/UG/ug@1.vi.md`<br>`packages/core/gate/sign.ts`<br>`packages/core/gate/sign.test.ts`<br>`packages/web/src/screens/GateSign.tsx` | BR-COR-26 | Test: một vai trò ký thì cổng 8 vẫn Chờ ký; đủ hai vai trò thì Đã ký |

### TSK-170

**Tài liệu vận hành: tác tử compose-ops, kiểm tra runbook, cảnh báo, kết quả chạy thử theo mã băm**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.5. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng; CMP-28 Gói giai đoạn 8 |
| FR | FR-S8-01 đến 04, FR-S8-14, FR-S8-15 |
| Mục thiết kế phải hiện thực | Thực thể: `OpsItem`, `OpsStep`; Điểm cuối: `checkOpsDocs`, `listAlerts`, `addAlert`, `saveAlert`, `listTrialRuns`, `addTrialRun`, `listOpsItems` |
| Phụ thuộc | TSK-169 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | DDD-08 mục 2.3, 5.1, 5.2; BR-S8-21; skill `ops-docs` |
| Điều kiện hoàn thành | Tác tử `compose-ops` soạn 8 mục của tài liệu vận hành (điều kiện trước: cổng 6 Đã ký); `checkOpsDocs` báo mục thao tác thiếu bước hoặc thiếu bước quay lui (ERR-S8-08), bước không có lệnh hoặc tên màn hình, nút (FR-S8-14), chuỗi khớp mẫu bí mật (ERR-S8-06) và `saveSection` từ chối lưu khi có hai lỗi đó; cảnh báo tên duy nhất sau chuẩn hóa (ERR-S8-01); kết quả chạy thử ghi mã băm của mục, chạy trên production bị từ chối (ERR-S8-02), hiệu lực theo BR-S8-21. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-170` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Tác tử `compose-ops`, skill `ops-docs`, `checkOpsDocs` dùng chung cho `saveSection` và `commitUnit` | `packages/stages/s8/src/agents.ts`<br>`packages/stages/s8/src/agents.test.ts`<br>`packages/stages/s8/skills/ops-docs/SKILL.md`<br>`packages/stages/s8/src/ops-check.ts`<br>`packages/stages/s8/src/ops-check.test.ts` | Không | Test: mục thao tác không có bước quay lui báo ERR-S8-08 |
| 2 | Cảnh báo và chạy thử runbook; điểm cuối | `packages/stages/s8/src/alerts.ts`<br>`packages/stages/s8/src/alerts.test.ts`<br>`packages/stages/s8/src/trials.ts`<br>`packages/stages/s8/src/trials.test.ts`<br>`packages/stages/s8/src/routes.ts`<br>`packages/stages/s8/src/routes.test.ts`<br>`packages/stages/s8/src/pack.ts`<br>`packages/server/src/routes/stages.ts` | BR-S8-21 | Ví dụ: chạy thử đạt rồi sửa mục OPS thì kết quả mất hiệu lực, có cờ 'đã lệch mã băm' |

### TSK-171

**Hướng dẫn sử dụng: tác tử compose-ug theo vai trò, độ phủ SCR và ERR, xuất HTML, DOCX có ảnh**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.5. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng; CMP-28 Gói giai đoạn 8 |
| FR | FR-S8-05 đến 07, FR-S8-12, FR-S8-16 |
| Mục thiết kế phải hiện thực | Thực thể: `UgItem`, `UgStep`; Điểm cuối: `getUgCoverage`, `listUgItems` |
| Phụ thuộc | TSK-169 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | DDD-08 mục 5.3, 5.7; BR-S8-24 (khi SRS chưa có cột đánh dấu, mọi SCR coi là dành cho người dùng cuối) |
| Điều kiện hoàn thành | Tác tử `compose-ug` soạn một tệp hướng dẫn cho mỗi vai trò, mục UG theo UC có SCR, FR, bước đánh số và bảng `UGERR`; `getUgCoverage` trả SCR chưa có mục UG, ERR thiếu dòng hoặc có hai dòng, mục UG thiếu SCR, FR, UC; xuất HTML một tệp nhúng ảnh và DOCX nhúng PNG theo ngôn ngữ của bản xuất. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-171` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Tác tử `compose-ug`, skill `user-guide`, `getUgCoverage` | `packages/stages/s8/src/ug.ts`<br>`packages/stages/s8/src/ug.test.ts`<br>`packages/stages/s8/skills/user-guide/SKILL.md`<br>`packages/stages/s8/src/routes.ts` | BR-S8-24 | Test: SRS có 3 SCR, UG dẫn 2 SCR thì `missingScreens` có 1 |
| 2 | Xuất bản hướng dẫn có ảnh (HTML nội tuyến, DOCX theo chiều rộng vùng in) | `packages/core/publish/html.ts`<br>`packages/core/publish/docx.ts`<br>`packages/core/publish/images.test.ts`<br>`packs/default/templates/UG/template.docx.json`<br>`packs/default/templates/UG/template.html.hbs` | Không | Test: bản xuất en dùng ảnh thư mục `en` |

### TSK-172

**Chụp ảnh hướng dẫn từ bản build qua API-07: kiểm môi trường và phiên bản, đánh dấu vùng, bước lỗi**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Tích hợp; M4.5. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng; CMP-28 Gói giai đoạn 8 |
| FR | FR-S8-08, FR-S8-09, FR-S8-13 |
| Mục thiết kế phải hiện thực | Điểm cuối: `captureGuideScreens`, `listGuideScreenshots`, `downloadGuideScreenshot` |
| Phụ thuộc | TSK-171, TSK-166 |
| Effort đề xuất | high |
| Căn cứ thiết kế | DDD-08 mục 5.4, 9; BR-S8-23, BR-S8-26; `sharp` thêm vào phụ thuộc (kiểm giấy phép Apache-2.0 tương thích) |
| Điều kiện hoàn thành | Môi trường production hoặc không dùng dữ liệu mẫu bị từ chối ERR-S8-03, không có tham số bỏ qua; phiên bản đang chạy khác bản build của REL thì ERR-S8-04; mỗi bước `capture: true` cho một ảnh 1440 x 900 mỗi ngôn ngữ giao diện, khung và số bước vẽ lên bản sao; bước quá 30 giây gọi lại 1 lần rồi ghi `CaptureStepFailure` (ERR-S8-05) và bỏ các bước còn lại của mục; một commit cho ảnh, chỉ mục và bước lỗi. Ví dụ của SRS: 2 ngôn ngữ, UG-03 có 4 bước có ảnh thì cần 8 ảnh. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-172` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểm môi trường và phiên bản (`GET <address>/api/v1/session`), chạy kịch bản chụp qua `browser.run` với `accountRef` theo vai trò | `packages/stages/s8/src/capture.ts`<br>`packages/stages/s8/src/capture.test.ts`<br>`packages/core/browser/run.ts` | BR-S8-23, BR-S8-26 | Test: môi trường production bị từ chối trước khi mở trình duyệt |
| 2 | Đánh dấu vùng bằng `sharp`, ghi ảnh, chỉ mục, bước lỗi; điểm cuối chụp (chạy nền có runId) và liệt kê ảnh | `packages/stages/s8/src/highlight.ts`<br>`packages/stages/s8/src/highlight.test.ts`<br>`packages/stages/s8/src/routes.ts`<br>`packages/stages/s8/package.json`<br>`THIRD-PARTY.md` | Không | Test: ảnh có khung tại tọa độ hộp; bước lỗi ghi ERR-S8-05 |

### TSK-173

**Release notes theo REL và danh sách mục OPS, UG cần cập nhật khi có REL mới**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.5. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng; CMP-28 Gói giai đoạn 8 |
| FR | FR-S8-10, FR-S8-11 |
| Mục thiết kế phải hiện thực | Điểm cuối: `composeReleaseNotes`, `getReleaseNotes`, `listUpdateItems`, `resolveUpdateItem` |
| Phụ thuộc | TSK-170, TSK-171, TSK-166 |
| Effort đề xuất | high |
| Căn cứ thiết kế | DDD-08 mục 5.5, 5.6; BR-S8-22, BR-S8-25; skill `release-notes` |
| Điều kiện hoàn thành | `composeReleaseNotes` trả ERR-S8-07 khi chưa có REL; tác tử viết 4 phần hai ngôn ngữ, đơn vị bị loại khi thiếu mã FR hoặc DEF của REL; `createRelease` lập `updates/<REL>.yaml` theo 4 bước của DDD-08 mục 5.6, REL đầu tiên thì danh sách rỗng; `no_change` đòi lý do 5 đến 500 ký tự, `updated` chỉ nhận khi mã băm mục đã đổi. Ví dụ của SRS: REL có 5 FR, 3 DEF, release notes nêu 5 FR, 2 DEF thì không đạt, thiếu 1 DEF. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-173` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Tác tử `release-notes`, skill, kiểm độ phủ ở `commitUnit` | `packages/stages/s8/src/release-notes.ts`<br>`packages/stages/s8/src/release-notes.test.ts`<br>`packages/stages/s8/skills/release-notes/SKILL.md` | BR-S8-25 | Test theo ví dụ của SRS |
| 2 | Lập và xử lý mục cần cập nhật; sự kiện `createRelease` của CMP-27 gọi CMP-28 | `packages/stages/s8/src/updates.ts`<br>`packages/stages/s8/src/updates.test.ts`<br>`packages/stages/s7/src/releases.ts`<br>`packages/stages/s8/src/routes.ts` | BR-S8-22 | Test: REL thứ hai đổi một SCR thì mục UG có bước dẫn tới SCR đó ở `pending` |

### TSK-174

**Giai đoạn 8: 10 kiểm tra CHK-S8 và review của cổng 8**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Backend; M4.5. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng; CMP-28 Gói giai đoạn 8 |
| FR | FR-S8-17 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-170, TSK-171, TSK-172, TSK-173 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | DDD-08 mục 8; skill `review-s8` chấm CHK-S8-08, 09 |
| Điều kiện hoàn thành | 10 CHK-S8 theo mục 8 của DDD-08; StagePack của cổng 8 với hai nhóm ký; tác tử review của cổng 8 chạy trên tài liệu và ảnh tại commit lần nộp. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-174` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Kiểm tra, dữ liệu thu thập, StagePack và skill review | `packages/stages/s8/src/checks.ts`<br>`packages/stages/s8/src/checks.test.ts`<br>`packages/stages/s8/src/pack.ts`<br>`packages/stages/s8/skills/review-s8/SKILL.md` | BR-S8-21, BR-S8-26 | Test: thiếu ảnh ngôn ngữ en của một bước chặn; kết quả chạy thử lệch mã băm chặn |

### TSK-175

**SCR-74 đến SCR-80: tài liệu vận hành, cảnh báo, chạy thử, hướng dẫn sử dụng, thư viện ảnh, release notes, mục cần cập nhật**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Frontend; M4.5. Giai đoạn 8: tài liệu vận hành và hướng dẫn sử dụng; CMP-28 Gói giai đoạn 8 |
| FR | FR-S8-01, FR-S8-03, FR-S8-04, FR-S8-06, FR-S8-08, FR-S8-10, FR-S8-11 |
| Mục thiết kế phải hiện thực | Màn hình: SCR-74, SCR-75, SCR-76, SCR-77, SCR-78, SCR-79, SCR-80 |
| Phụ thuộc | TSK-170, TSK-171, TSK-172, TSK-173 |
| Effort đề xuất | medium |
| Căn cứ thiết kế | Prototype giai đoạn 4 |
| Điều kiện hoàn thành | Bảy màn hình theo prototype, chuỗi hai ngôn ngữ, axe 0 vi phạm; SCR-76 hiện cờ 'đã lệch mã băm'; SCR-77 hiện độ phủ SCR, ERR; SCR-78 lọc theo REL, ngôn ngữ, hiện bước lỗi; SCR-80 xử lý từng mục. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-175` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | SCR-74 đến SCR-76 | `packages/web/src/screens/s8/OpsDocs.tsx`<br>`packages/web/src/screens/s8/Alerts.tsx`<br>`packages/web/src/screens/s8/Trials.tsx`<br>`packages/web/src/screens/s8/s8-text.ts`<br>`packages/web/src/screens/s8/s8.test.tsx` | Không | Test giao diện đạt |
| 2 | SCR-77 đến SCR-80 và đường dẫn | `packages/web/src/screens/s8/UserGuide.tsx`<br>`packages/web/src/screens/s8/Gallery.tsx`<br>`packages/web/src/screens/s8/ReleaseNotes.tsx`<br>`packages/web/src/screens/s8/Updates.tsx`<br>`packages/web/src/screens/s8/s8b.test.tsx`<br>`packages/web/src/routes.tsx`<br>`packages/web/src/locales/vi.json`<br>`packages/web/src/locales/en.json` | Không | Test giao diện đạt; axe 0 vi phạm trên 7 màn hình |

### TSK-176

**Test giao diện đầu cuối của giai đoạn 7, 8; chụp ảnh và axe cho 16 SCR mới**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M4.6. Đóng Pha 4; CMP-16 Giao diện web |
| FR | FR-S7-21, FR-S8-17 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-162, TSK-168, TSK-175, TSK-167, TSK-174 |
| Effort đề xuất | medium |
| Điều kiện hoàn thành | e2e đi hết giai đoạn 8 rồi 7 trên dự án thử với công cụ giả (k6, ZAP), cổng 8 rồi cổng 7 ký; ảnh chụp và axe của SCR-65 đến SCR-80 ở `.sdlc/stages/S4`; CI xanh. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-176` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | `s7.spec.ts`, `s8.spec.ts`, cập nhật `a11y.spec.ts`; chụp lại ảnh SCR | `packages/web/e2e/s7.spec.ts`<br>`packages/web/e2e/s8.spec.ts`<br>`packages/web/e2e/a11y.spec.ts`<br>`packages/web/e2e/fixtures.ts` | Không | e2e đạt 3 lần liên tiếp trên máy đám mây |

### TSK-177

**Đóng Pha 4: dự án mẫu qua giai đoạn 7, 8, ký cổng 8 rồi cổng 7, REL-0.1.0, CR gộp, gói duyệt và test Windows**

| Thuộc tính | Giá trị |
|---|---|
| Lớp, mốc, thành phần | Khác; M4.6. Đóng Pha 4; CMP-27 Gói giai đoạn 7 |
| FR | FR-S7-19, FR-S7-21, FR-S8-17 |
| Mục thiết kế phải hiện thực | Không có mục thiết kế riêng (việc khung, công cụ, kiểm thử) |
| Phụ thuộc | TSK-176, TSK-157 |
| Effort đề xuất | high |
| Căn cứ thiết kế | Theo quy tắc làm trọn pha: một CR gộp (CR số 16), báo cáo ngắn mỗi mốc, một gói duyệt và một buổi test Windows cuối pha; chỉ đẩy GitHub sau khi chủ sản phẩm duyệt |
| Điều kiện hoàn thành | Trên máy Windows: môi trường SIT và production khai báo; k6 đo mọi NFR hiệu năng; văn bản cho phép do chủ sản phẩm lập cho 127.0.0.1 và quét ZAP bản cài SIT; diễn tập rollback đạt; REL-0.1.0 có release notes, tài liệu vận hành, hướng dẫn sử dụng có ảnh hai ngôn ngữ; cổng 8 ký đủ hai nhóm rồi cổng 7 ký; chủ sản phẩm ghi kết quả triển khai; ít nhất một TSK hoặc bản sửa DEF giao qua sản phẩm; CR số 16, biên bản `tools/dev/p4-acceptance.md`, báo cáo `tools/dev/p4-windows-ketqua.md`. Đạt điều kiện hoàn thành chung ở mục 6 của kế hoạch tổng quan. |
| Nhánh | `tsk/TSK-177` |

| Bước | Việc làm | Tệp dự kiến tạo hoặc sửa | BR mà test phải ghi | Cách kiểm tra bước xong |
|---|---|---|---|---|
| 1 | Chạy giai đoạn 7, 8 của SDLC-STUDIO trên máy đám mây với công cụ giả để tìm lỗi trước; soạn CR gộp và biên bản; nạp kế hoạch P4 Đã nhận bằng `sdlc plan import --accept P4=#<PR>` sau khi gộp | `tools/dev/p4-acceptance.md`<br>`tools/dev/p4-close.mjs` | BR-COR-25, BR-COR-26 | Cổng 8 và 7 qua CHK Chặn trên máy đám mây (trừ CHK cần công cụ thật) |
| 2 | Buổi test Windows: cài k6, ZAP, chạy thật, ký cổng 8 rồi 7, ghi triển khai; gói duyệt cho chủ sản phẩm | `tools/dev/p4-windows-ketqua.md` | Không | Cổng 7, 8 Đã ký trên bản sao Windows; REL-0.1.0 ở `deployed` |

## 6. Bảng phủ thiết kế

Theo BR-S5-26 và hàm `planCoverage` ở mục 5.1 của DDD-05. Tổng 85 mục, được phủ 85 mục, tỷ lệ phủ 100,0 %.

| Loại mục | Số mục | Có TSK của đợt | Đã có TSK ở đợt trước | Để lại | Có TSK ở đợt sau |
|---|---|---|---|---|---|
| Thực thể | 27 | 22 | 5 | 0 | 0 |
| Điểm cuối | 39 | 39 | 0 | 0 | 0 |
| Màn hình | 16 | 16 | 0 | 0 | 0 |
| Tích hợp | 3 | 3 | 0 | 0 | 0 |

| Loại | Mục thiết kế | TSK hiện thực | Ghi chú |
|---|---|---|---|
| Thực thể | `AgentRun` (Lần chạy tác tử) | Không | Đã có TSK ở đợt trước: TSK-052 |
| Thực thể | `Alert` (Cảnh báo) | TSK-169 |  |
| Thực thể | `CaptureStepFailure` (Bước không chụp được) | TSK-169 |  |
| Thực thể | `ChecklistItem` (Mục checklist go-live) | TSK-159 |  |
| Thực thể | `Environment` (Môi trường) | TSK-144 |  |
| Thực thể | `ErrorHelp` (Mục xử lý lỗi) | TSK-169 |  |
| Thực thể | `EvidenceComponent` (Thành phần gói bằng chứng) | TSK-159 |  |
| Thực thể | `EvidencePack` (Gói bằng chứng) | TSK-159 |  |
| Thực thể | `OpsItem` (Mục tài liệu vận hành) | TSK-170 |  |
| Thực thể | `OpsStep` (Bước của mục OPS) | TSK-170 |  |
| Thực thể | `PentestImport` (Kết quả nhập báo cáo pentest) | TSK-164 |  |
| Thực thể | `PentestPermit` (Văn bản cho phép) | TSK-159 |  |
| Thực thể | `PerfResult` (Kết quả đo hiệu năng) | TSK-159 |  |
| Thực thể | `PerfScenario` (Kịch bản tải) | TSK-161 |  |
| Thực thể | `Release` (REL) | TSK-159 |  |
| Thực thể | `ReleaseNotes` (Release notes) | TSK-169 |  |
| Thực thể | `RollbackDrill` (Biên bản diễn tập rollback) | TSK-159 |  |
| Thực thể | `RunUnit` (Đơn vị của lần chạy) | Không | Đã có TSK ở đợt trước: TSK-052 |
| Thực thể | `ScanRun` (Lần quét hoặc lần từ chối) | TSK-159 |  |
| Thực thể | `Screenshot` (Ảnh chụp) | Không | Đã có TSK ở đợt trước: TSK-098 |
| Thực thể | `SecurityFinding` (Phát hiện bảo mật) | TSK-159 |  |
| Thực thể | `TrialRun` (Kết quả chạy thử) | TSK-169 |  |
| Thực thể | `UgItem` (Mục hướng dẫn sử dụng) | TSK-171 |  |
| Thực thể | `UgStep` (Bước của mục UG) | TSK-171 |  |
| Thực thể | `UpdateItem` (Mục cần cập nhật) | TSK-169 |  |
| Thực thể | `User` (Người dùng) | Không | Đã có TSK ở đợt trước: TSK-015 |
| Thực thể | `Violation` (Vi phạm) | Không | Đã có TSK ở đợt trước: TSK-009 |
| Điểm cuối | `listEnvironments` | TSK-144 |  |
| Điểm cuối | `saveEnvironments` | TSK-144 |  |
| Điểm cuối | `checkInfra` | TSK-160 |  |
| Điểm cuối | `listPerfResults` | TSK-161 |  |
| Điểm cuối | `runPerfTest` | TSK-161 |  |
| Điểm cuối | `listPerfScenarios` | TSK-161 |  |
| Điểm cuối | `listPermits` | TSK-163 |  |
| Điểm cuối | `addPermit` | TSK-163 |  |
| Điểm cuối | `listScans` | TSK-163 |  |
| Điểm cuối | `requestScan` | TSK-163 |  |
| Điểm cuối | `importPentestReport` | TSK-164 |  |
| Điểm cuối | `listFindings` | TSK-164 |  |
| Điểm cuối | `changeFindingStatus` | TSK-164 |  |
| Điểm cuối | `getChecklist` | TSK-165 |  |
| Điểm cuối | `saveChecklistItem` | TSK-165 |  |
| Điểm cuối | `listRollbackDrills` | TSK-165 |  |
| Điểm cuối | `addRollbackDrill` | TSK-165 |  |
| Điểm cuối | `getEvidencePack` | TSK-165 |  |
| Điểm cuối | `buildEvidencePack` | TSK-165 |  |
| Điểm cuối | `downloadEvidencePack` | TSK-165 |  |
| Điểm cuối | `listReleases` | TSK-166 |  |
| Điểm cuối | `createRelease` | TSK-166 |  |
| Điểm cuối | `recordDeployment` | TSK-166 |  |
| Điểm cuối | `listAlerts` | TSK-170 |  |
| Điểm cuối | `addAlert` | TSK-170 |  |
| Điểm cuối | `saveAlert` | TSK-170 |  |
| Điểm cuối | `checkOpsDocs` | TSK-170 |  |
| Điểm cuối | `listOpsItems` | TSK-170 |  |
| Điểm cuối | `listTrialRuns` | TSK-170 |  |
| Điểm cuối | `addTrialRun` | TSK-170 |  |
| Điểm cuối | `listUgItems` | TSK-171 |  |
| Điểm cuối | `getUgCoverage` | TSK-171 |  |
| Điểm cuối | `captureGuideScreens` | TSK-172 |  |
| Điểm cuối | `listGuideScreenshots` | TSK-172 |  |
| Điểm cuối | `downloadGuideScreenshot` | TSK-172 |  |
| Điểm cuối | `composeReleaseNotes` | TSK-173 |  |
| Điểm cuối | `getReleaseNotes` | TSK-173 |  |
| Điểm cuối | `listUpdateItems` | TSK-173 |  |
| Điểm cuối | `resolveUpdateItem` | TSK-173 |  |
| Màn hình | SCR-65 Môi trường và mô tả hạ tầng | TSK-145, TSK-162 |  |
| Màn hình | SCR-66 Quy trình triển khai | TSK-162 |  |
| Màn hình | SCR-67 Hiệu năng theo NFR | TSK-162 |  |
| Màn hình | SCR-68 Văn bản cho phép pentest | TSK-168 |  |
| Màn hình | SCR-69 Phát hiện bảo mật | TSK-168 |  |
| Màn hình | SCR-70 Checklist go-live | TSK-168 |  |
| Màn hình | SCR-71 Rollback | TSK-168 |  |
| Màn hình | SCR-72 Gói bằng chứng | TSK-168 |  |
| Màn hình | SCR-73 Bản phát hành | TSK-168 |  |
| Màn hình | SCR-74 Tài liệu vận hành | TSK-175 |  |
| Màn hình | SCR-75 Cảnh báo và mục xử lý | TSK-175 |  |
| Màn hình | SCR-76 Kết quả chạy thử runbook | TSK-175 |  |
| Màn hình | SCR-77 Hướng dẫn sử dụng | TSK-175 |  |
| Màn hình | SCR-78 Thư viện ảnh chụp | TSK-175 |  |
| Màn hình | SCR-79 Release notes | TSK-175 |  |
| Màn hình | SCR-80 Mục cần cập nhật | TSK-175 |  |
| Tích hợp | API-11 Công cụ kiểm thử tải | TSK-161 |  |
| Tích hợp | API-12 Công cụ quét bảo mật chủ động | TSK-163 |  |
| Tích hợp | API-13 Báo cáo pentest của đơn vị ngoài | TSK-164 |  |

## 7. Mục thiết kế để lại

Không có.

## 8. Rủi ro và giả định

(1) Số TC Không đạt của đợt SIT lần đầu chưa biết (Pha 3 chỉ đạt 1,2 % vì lỗi đăng nhập); TSK sửa kịch bản và sửa lỗi có khung thời gian, phần vượt thì DEF mức Trung bình, Thấp chuyển Hoãn có lý do do chủ sản phẩm quyết (BR-S6-06), DEF mức Nghiêm trọng, Cao phải đóng. (2) UAT cần chủ sản phẩm thao tác trên máy Windows (khoảng 3 đến 4 giờ với phương án B); Tiểu muội dựng sẵn dữ liệu và danh sách bước, làm tiếp giai đoạn 7, 8 trong lúc chờ nên đợt không dừng. (3) Máy đám mây không tải được k6 và OWASP ZAP (GitHub Releases bị chặn, đã thử 02/12/2026): test dùng công cụ giả theo hợp đồng của `tools.yaml`; đo và quét thật chạy trên máy Windows ở buổi test cuối đợt (k6 qua winget, ZAP cần Java). Không cài được thì CHK-S7-01, 02 hoặc 03 không đạt và ghi vào CR gộp. (4) Quét chủ động là thao tác có thể gây hại: chỉ quét bản cài SIT cục bộ trên máy chủ sản phẩm (127.0.0.1) theo văn bản cho phép chủ sản phẩm tự lập; mọi đường gọi `runActiveScan` đi qua 5 kiểm tra của `requestScan`, có unit test quét cây phụ thuộc. (5) Phép thử khóa API (TSK-117) vẫn chờ chủ sản phẩm đặt `ANTHROPIC_API_KEY`; không chặn đóng đợt. Giả định: Pha 3 đã đóng (PR số 7, 8 gộp ngày 02/12/2026); số điểm ước lượng theo cách của P0 đến P3 (1 điểm là nửa ngày); mức effort đề xuất cho từng TSK theo quy tắc của chủ sản phẩm (Opus 5.5, medium hoặc high).

## 9. Lịch sử bản sửa đổi

| Số bản | Ngày | Lý do | Người duyệt | TSK thay đổi |
|---|---|---|---|---|
| 1 | 02/12/2026 | Lập lần đầu | Huy, 02/12/2026 | TSK-143 đến TSK-177 |
