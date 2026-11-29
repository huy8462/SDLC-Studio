"""Luồng màn hình theo UC (FR-S4-02). Mỗi dòng: UC: SCR >thao tác> SCR >thao tác> SCR.
Thao tác phải trùng data-action của một liên kết trên màn hình đi (CHK-S4-04).
Thao tác "@" là bấm mục của màn hình đích trên thanh điều hướng."""
import re

SPEC = """
UC-1.1: SCR-02 >Tạo dự án> SCR-03 >Tạo dự án> SCR-04
UC-1.2: SCR-02 >Mở dự án> SCR-04
UC-1.3: SCR-04 >@> SCR-19
UC-1.4: SCR-04 >@> SCR-05
UC-2.1: SCR-06 >Mở tài liệu> SCR-07
UC-2.2: SCR-06 >Mở tài liệu> SCR-07 >Xem vi phạm truy vết> SCR-10
UC-2.3: SCR-07 >So sánh phiên bản> SCR-08 >Về tài liệu> SCR-07
UC-2.4: SCR-06 >Mở tài liệu> SCR-07
UC-3.1: SCR-04 >Xem ma trận truy vết> SCR-13
UC-3.2: SCR-04 >Xem ma trận truy vết> SCR-13 >Tra cứu mã> SCR-14
UC-3.3: SCR-13 >Tra cứu mã> SCR-14 >Mở vị trí khai báo> SCR-07
UC-4.1: SCR-06 >Nộp vào cổng> SCR-10 >Chuyển tới ký duyệt> SCR-11
UC-4.2: SCR-11 >Duyệt> SCR-12
UC-4.3: SCR-04 >Xem hồ sơ ký> SCR-12 >Xem báo cáo cổng> SCR-18
UC-4.4: SCR-10
UC-5.1: SCR-06 >Xuất bản> SCR-09
UC-5.2: SCR-06 >Mở tài liệu> SCR-07
UC-5.3: SCR-04 >@> SCR-21
UC-6.1: SCR-13 >Tra cứu mã> SCR-14 >Tạo CR từ mã này> SCR-16
UC-6.2: SCR-15 >Mở CR> SCR-16 >Mở giai đoạn> SCR-06
UC-6.3: SCR-04 >Xem yêu cầu thay đổi> SCR-15 >Mở CR> SCR-16 >Mở tài liệu> SCR-07
UC-7.1: SCR-04 >@> SCR-20
UC-7.2: SCR-06 >Chạy tác tử soạn> SCR-22
UC-7.3: SCR-06 >Xem tiến độ tác tử> SCR-22 >Xem tài liệu> SCR-07
UC-7.4: SCR-22 >Xem báo cáo thời gian và chi phí> SCR-17 >Sửa bảng giá> SCR-20
UC-8.1: SCR-04 >@> SCR-23
UC-11.1: SCR-25 >Lưu và sang hỏi đáp làm rõ> SCR-26
UC-11.2: SCR-26 >Chạy nghiên cứu thị trường> SCR-27 >Xem bảng BO và BRQ> SCR-28
UC-11.3: SCR-06 >Chạy tác tử soạn> SCR-22 >Xem tài liệu> SCR-07
UC-11.4: SCR-28 >Xem điểm mở> SCR-29 >Tạo CR> SCR-16
UC-11.5: SCR-28
UC-12.1: SCR-06 >Đánh giá BRD và hỏi đáp> SCR-31 >Tạo CR trên BRD> SCR-16
UC-12.2: SCR-31 >Sang phạm vi và danh sách chức năng> SCR-32 >Xem bảng FR, BR, NFR> SCR-33
UC-12.3: SCR-06 >Bảng FR, BR, NFR> SCR-33 >@> SCR-34 >Xem bảng API và mã lỗi> SCR-35 >Xem sơ đồ> SCR-36
UC-12.4: SCR-33 >Mở tài liệu SRS> SCR-07
UC-12.5: SCR-06 >Từ mơ hồ và ví dụ số> SCR-37 >Mở vị trí> SCR-07
UC-13.1: SCR-39 >Sang so sánh phương án> SCR-40
UC-13.2: SCR-40 >Chọn và tạo ADR> SCR-41
UC-13.3: SCR-41 >Xem sơ đồ kiến trúc> SCR-42 >Xem bảng gán yêu cầu> SCR-43 >@> SCR-46
UC-13.4: SCR-43 >Xem mô hình dữ liệu> SCR-44 >Xem đặc tả API> SCR-45
UC-13.5: SCR-45 >Tạo CR trên SRS> SCR-16
UC-14.1: SCR-47 >Sang luồng màn hình> SCR-48
UC-14.2: SCR-48 >Xem danh sách SCR> SCR-49 >Mở prototype> SCR-50
UC-14.3: SCR-49 >Thư viện ảnh chụp> SCR-51 >Kết quả khả năng truy cập> SCR-52
UC-14.4: SCR-49 >Mở prototype> SCR-50 >Chuyển thành CR> SCR-16
UC-14.5: SCR-52 >Mở màn hình có vi phạm> SCR-50 >Xem danh sách SCR> SCR-49
UC-15.1: SCR-53
UC-15.2: SCR-53 >Mở TSK> SCR-54 >Xem tiến độ tác tử> SCR-22
UC-15.3: SCR-54 >Xem kết quả CHK> SCR-10
UC-15.4: SCR-55 >Mở TSK> SCR-54 >Tạo CR> SCR-16
UC-15.5: SCR-53 >Mở TSK cần rà lại> SCR-54 >Xem yêu cầu thay đổi> SCR-16
UC-16.1: SCR-57 >Sang bảng test case> SCR-58 >Xem ma trận độ phủ> SCR-59
UC-16.2: SCR-58
UC-16.3: SCR-59 >Mở đợt chạy SIT> SCR-60 >Nhập kết quả> SCR-61 >Về đợt chạy SIT> SCR-60
UC-16.4: SCR-60 >Ghi DEF> SCR-62 >Tạo CR bổ sung yêu cầu> SCR-16
UC-16.5: SCR-63 >Ghi DEF từ bước không đạt> SCR-62
UC-16.6: SCR-63 >Lập biên bản nghiệm thu> SCR-64 >Nộp vào cổng 6> SCR-06
UC-17.1: SCR-65 >Xem quy trình triển khai> SCR-66
UC-17.2: SCR-66 >Xem hiệu năng theo NFR> SCR-67 >Tạo DEF> SCR-62
UC-17.3: SCR-68 >Sang phát hiện bảo mật> SCR-69 >Tạo DEF> SCR-62
UC-17.4: SCR-70 >Mở rollback> SCR-71 >Về checklist go-live> SCR-70
UC-17.5: SCR-70 >Mở gói bằng chứng> SCR-72 >Nộp vào cổng 7> SCR-06
UC-17.6: SCR-72 >Xem bản phát hành> SCR-73
UC-18.1: SCR-74 >Cảnh báo và mục xử lý> SCR-75 >Mở tài liệu vận hành> SCR-74
UC-18.2: SCR-74 >Kết quả chạy thử> SCR-76
UC-18.3: SCR-77 >Thư viện ảnh chụp> SCR-78 >Mở hướng dẫn sử dụng> SCR-77
UC-18.4: SCR-73 >Xem release notes> SCR-79
UC-18.5: SCR-79 >Mục cần cập nhật> SCR-80 >Chụp lại> SCR-78
"""


def parse(names=None):
    flows = {}
    for line in SPEC.strip().split("\n"):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        uc, rest = line.split(":", 1)
        parts = [p.strip() for p in rest.split(">")]
        nodes, edges = [parts[0]], []
        for i in range(1, len(parts), 2):
            act = parts[i]
            if act == "@":
                act = "Điều hướng: " + names[parts[i + 1]]
            edges.append((parts[i - 1], act, parts[i + 1]))
            if parts[i + 1] not in nodes:
                nodes.append(parts[i + 1])
        flows[uc.strip()] = (nodes, edges)
    return flows
