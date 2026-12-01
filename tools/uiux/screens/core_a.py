"""SCR-01 đến SCR-12: thiết lập, dự án, không gian giai đoạn, tài liệu, cổng."""
from gen import screen
from ui import *

GATE = {"Đã ký": "green", "Chờ ký": "yellow", "Đang soạn": "blue", "Mở lại": "yellow", "Máy kiểm không đạt": "red", "Chưa mở": "gray"}
DOCST = {"Đã ký": "green", "Chờ ký": "yellow", "Nháp": "gray", "Cần cập nhật": "yellow", "Hết hiệu lực": "gray"}


def gate(s):
    return badge(s, GATE[s])


def docst(s):
    return badge(s, DOCST[s])


@screen("SCR-01", shell="none", narrow=True, sk="form", err="ERR-PRJ-06",
        nodata="Biểu mẫu thiết lập lần đầu: chưa có dữ liệu nào để tải")
def scr01(c):
    c.head("SDLC Studio chạy trên máy của bạn. Tạo người dùng cục bộ để ghi tên vào hồ sơ ký và lịch sử thay đổi.")
    return card("Người dùng cục bộ", form(
        field("Tên hiển thị", value="Minh An", req=True, srs=True, hint="1 đến 100 ký tự. Tên này xuất hiện trong hồ sơ ký."),
        field("Thư điện tử", "text", "minhan@example.com", srs=True,
              hint="Không bắt buộc. Dùng làm thư điện tử tác giả của commit."),
        field("Ngôn ngữ giao diện", "radio", "Tiếng Việt", ["Tiếng Việt", "English"], req=True, srs=True,
              hint="Đổi lại được bất cứ lúc nào ở thanh trên."),
        alert("blue", "Dữ liệu nằm trên máy này", "Máy chủ web chỉ nhận kết nối từ chính máy cài đặt. Không có tài khoản trực tuyến nào được tạo."),
        actions=c.link("Bắt đầu", "SCR-02", cls="btn primary")))


@screen("SCR-02", shell="global", err="ERR-PRJ-06",
        empty=("Chưa có dự án nào", "Một dự án gắn với một repo git trên máy này. Tạo dự án đầu tiên để bắt đầu giai đoạn 1.", ("Tạo dự án", "SCR-03")))
def scr02(c):
    c.head("Mỗi dự án gắn với một repo git. Trạng thái dưới đây đọc từ repo.", c.link("Tạo dự án", "SCR-03", cls="btn primary"))
    rows = [
        [c.clink("SDLC-STUDIO", "SCR-04", "Mở dự án"), "SDLC Studio", "7. " + t("Hạ tầng và go-live"), gate("Đang soạn"), "98,6 %", "1", "28/11/2026 21:40"],
        [code("VI-DIEN-TU"), "Ví điện tử mẫu", "2. " + t("Nghiệp vụ và SRS"), gate("Máy kiểm không đạt"), "91,2 %", "0", "26/11/2026 10:05"],
        [code("KHO-HANG"), "Quản lý kho mẫu", "1. " + t("Thị trường và BRD"), gate("Chờ ký"), "100 %", "0", "21/11/2026 16:22"],
    ]
    return table(["Mã dự án", "Tên dự án", "Giai đoạn hiện tại", "Cổng hiện tại", "Tỷ lệ truy vết#", "CR đang mở#", "Cập nhật gần nhất"], rows,
                 caption="3 dự án trên máy này", label="Danh sách dự án")


@screen("SCR-03", shell="global", narrow=True, sk="form", err="ERR-PRJ-01",
        nodata="Biểu mẫu tạo mới: không tải dữ liệu của dự án nào")
def scr03(c):
    c.head("Dự án lưu toàn bộ tài liệu, hồ sơ ký và cấu hình trong repo git bạn chọn.", crumbs=[c.link("Danh sách dự án", "SCR-02", cls="")])
    return card("Thông tin dự án", form(
        fgrid(field("Mã dự án", value="SDLC-STUDIO", req=True, srs=True, hint="3 đến 20 ký tự: chữ in hoa, chữ số, gạch nối."),
              field("Tên dự án", value="SDLC Studio", req=True, srs=True, hint="1 đến 100 ký tự.")),
        field("Mô tả", "textarea", "Nền tảng web đi qua 8 giai đoạn phát triển phần mềm với tác tử Claude, cổng kiểm soát và truy vết.", srs=True, hint="Tối đa 1.000 ký tự."),
        field("Đường dẫn repo", value="C:\\Du-an\\sdlc-studio", req=True, srs=True, hint="Thư mục phải là một repo git và chưa gắn với dự án khác."),
        fgrid(field("Gói miền", "select", "Phần mềm chung", ["Phần mềm chung", "Ngân hàng"], req=True, srs=True, hint="Không sửa được sau khi tạo."),
              field("Ngôn ngữ gốc", "select", "Tiếng Việt", ["Tiếng Việt", "Tiếng Anh"], req=True, srs=True),
              field("Mức rủi ro", "select", "Trung bình", ["Thấp", "Trung bình", "Cao"], req=True, srs=True, hint="Trước Pha 4 trường này chỉ để ghi nhận.")),
        actions=c.link("Tạo dự án", "SCR-04", cls="btn primary") + c.link("Hủy", "SCR-02")))


@screen("SCR-04", sk="dash", err="ERR-PRJ-06",
        empty=("Dự án chưa có tài liệu nào", "Giai đoạn 1 đã mở. Nhập phiếu ý tưởng để tác tử bắt đầu nghiên cứu thị trường.", ("Mở giai đoạn", "SCR-06")))
def scr04(c):
    c.head("SDLC-STUDIO · repo C:\\Du-an\\sdlc-studio · nhánh main · commit 2bc4482",
           c.link("Xem ma trận truy vết", "SCR-13") + c.link("Xem yêu cầu thay đổi", "SCR-15"))
    st = [(1, "Thị trường và BRD", "Đã ký", "BRD 1.0"), (2, "Nghiệp vụ và SRS", "Mở lại", "SRS 0.3 · CR-0007"),
          (3, "Kỹ thuật: TSD, DDD", "Đã ký", "TSD 0.1, DDD 0.1"), (4, "UI/UX và prototype", "Đã ký", "77 SCR"),
          (5, "Lập trình", "Đã ký", "42 TSK"), (6, "Kiểm thử SIT, UAT", "Đã ký", "318 TC"),
          (7, "Hạ tầng và go-live", "Đang soạn", "REL-1.0.0"), (8, "Vận hành và hướng dẫn", "Chờ ký", "OPS, UG")]
    tiles = "".join(
        f'<a class="tile" data-action="Mở giai đoạn" href="../SCR-06/default.html"><span class="k">{t("Giai đoạn")} {n}</span>'
        f'<span class="t">{t(name)}</span>{gate(g)}<span class="dim">{e(info)}</span></a>' for n, name, g, info in st)
    c.links.add(("Mở giai đoạn", "SCR-06"))
    acts = timeline([
        ("yellow", f'{t("Cổng 2 chuyển sang Mở lại")} · {c.clink("CR-0007", "SCR-16")}', "28/11/2026 21:40 · Minh An", ""),
        ("violet", f'{t("Tác tử soạn hạ tầng đang chạy")} · {c.link("Xem tiến độ", "SCR-22", cls="")}', "28/11/2026 21:12", ""),
        ("green", f'{t("Cổng 6 Đã ký")} · {c.link("Xem hồ sơ ký", "SCR-12", cls="")}', "27/11/2026 17:05 · Quốc Bảo, Minh An", ""),
    ])
    return stack(
        grid(stat("Tỷ lệ truy vết", "98,6 %", "5 mã chưa có liên kết lên tầng trên"), stat("CR đang mở", "1", "CR-0007 đang thực hiện"),
             stat("Cổng đã ký", "6 / 8", "cổng 2 mở lại, cổng 8 chờ ký"), stat("Điểm mở chưa quyết định", "4", "xem ở giai đoạn 1"), cls="g4"),
        f'<section class="stack"><h2>{t("8 giai đoạn và trạng thái cổng")}</h2><div class="grid g4">{tiles}</div></section>',
        card("Hoạt động gần đây", acts))


@screen("SCR-05", sk="form", err="ERR-PRJ-06",
        empty=("Chưa đọc được cấu hình dự án", "Tệp cấu hình trong thư mục .sdlc của repo chưa có. Lưu cấu hình để tạo tệp.", None))
def scr05(c):
    c.head("Thay đổi có hiệu lực ngay, không cần khởi động lại. Mỗi lần lưu là một commit và có lưu vết.", btn("Lưu cấu hình", "primary"))
    gates = [("1", "Chủ sản phẩm"), ("2", "Đơn vị nghiệp vụ, Trưởng nhóm BA"), ("3", "Kiến trúc sư trưởng"), ("4", "Đơn vị nghiệp vụ, Trưởng thiết kế"),
             ("5", "Trưởng nhóm kỹ thuật"), ("6", "Trưởng nhóm kiểm thử, Đơn vị nghiệp vụ"), ("7", "Vận hành, An toàn thông tin"), ("8", "Vận hành, Đơn vị nghiệp vụ")]
    grow = [[t("Cổng") + " " + n, field("Vai trò ký của cổng " + n, value=r, srs=True)] for n, r in gates]
    vp = [[field("Tên kích thước", value=n, req=True, srs=True), field("Chiều rộng", "number", w, req=True, srs=True),
           field("Chiều cao", "number", h, req=True, srs=True), btn("Xóa", "subtle", sm=True)] for n, w, h in [("Máy tính", 1440, 900), ("Điện thoại", 390, 844)]]
    return stack(
        card("Thông tin chung", form(
            fgrid(field("Tên dự án", value="SDLC Studio", req=True, srs=True), field("Mức rủi ro", "select", "Trung bình", ["Thấp", "Trung bình", "Cao"], req=True, srs=True,
                  hint="Từ Pha 4, mức rủi ro quyết định số cổng và vai trò ký.")),
            field("Mô tả", "textarea", "Nền tảng web đi qua 8 giai đoạn phát triển phần mềm với tác tử Claude.", srs=True))),
        card("Vai trò ký của từng cổng", table(["Cổng", "Vai trò ký"], grow), flush=True),
        card("Tham số", form(field("Số ngày tối đa của tuổi số liệu", "number", 90, req=True, srs=True, hint="Số liệu thị trường cũ hơn số ngày này bị gắn cờ (BR-S1-05)."))),
        card("Kích thước màn hình để chụp ảnh", table(["Tên kích thước", "Chiều rộng (điểm ảnh)", "Chiều cao (điểm ảnh)", ""], vp)
             + f'<div class="card-b">{btn("Thêm kích thước", sm=True)}</div>', flush=True))


@screen("SCR-06", err="ERR-AIC-06",
        empty=("Giai đoạn chưa có tài liệu", "Chạy tác tử soạn để tạo bản nháp đầu tiên từ tài liệu đã ký của giai đoạn trước.", ("Chạy tác tử soạn", "SCR-22")))
def scr06(c):
    w = c.can("soạn")
    c.head("Giai đoạn 2: phân tích nghiệp vụ và SRS. Đầu vào là BRD đã ký; đầu ra là bộ SRS qua cổng 2.",
           c.link("Chạy tác tử soạn", "SCR-22", cls="btn", ok=w) + c.link("Nộp vào cổng", "SCR-10", cls="btn primary", ok=w), title="Không gian làm việc của giai đoạn")
    docs = [("SRS tổng quan", "0.3", "Cần cập nhật", "VI, EN", "0"), ("SRS-00 Lõi và nền tảng web", "0.3", "Đã ký", "VI, EN", "0"),
            ("SRS-04 Thiết kế UI/UX và prototype", "0.1", "Cần cập nhật", "VI, EN*", "2"), ("SRS-06 Kiểm thử SIT, UAT", "0.2", "Đã ký", "VI, EN", "0")]
    rows = [[c.link("Mở tài liệu", "SCR-07", n, cls=""), v, docst(s), e(l), x] for n, v, s, l, x in docs]
    main = stack(
        alert("yellow", "Cổng 2 đang mở lại", "", raw=f'<span>{c.clink("CR-0007", "SCR-16")} {t("đã được duyệt và tác động tới 2 tài liệu của giai đoạn này. Sửa xong thì nộp lại vào cổng.")}</span>'),
        card("Đầu vào", table(["Tài liệu", "Phiên bản", "Trạng thái", "Nguồn"], [
            ["BRD tổng quan", "1.0", docst("Đã ký"), t("Cổng 1")], ["BRD-04 Thiết kế UI/UX và prototype", "0.2", docst("Đã ký"), t("Cổng 1")]]), flush=True),
        card("Tài liệu của giai đoạn", table(["Tài liệu", "Phiên bản", "Trạng thái", "Ngôn ngữ", "Vi phạm truy vết#"], rows,
             caption="EN* là bản dịch chưa cập nhật theo bản gốc"), extra=c.link("Xuất bản", "SCR-09", cls="btn sm"), flush=True),
        card("Tác tử của giai đoạn", table(["Tác tử", "Việc làm", "Lần chạy gần nhất", ""], [
            [t("Tác tử phân tích"), t("Đánh giá BRD, soạn SRS theo từng mục"), "28/11/2026 20:15 · " + t("Hoàn tất"), c.btn("Chạy", verb="soạn", sm=True)],
            [t("Tác tử review"), t("Rà soát trong phiên riêng khi nộp vào cổng"), "28/11/2026 19:02 · " + t("Hoàn tất"), ""],
            [t("Tác tử dịch"), t("Đồng bộ bản tiếng Anh"), "27/11/2026 11:40 · " + t("Hoàn tất"), c.btn("Chạy", verb="soạn", sm=True)]]),
             extra=c.link("Xem tiến độ tác tử", "SCR-22", cls="btn sm"), flush=True))
    aside = stack(
        card("Cổng 2", kv([("Trạng thái", gate("Mở lại")), ("Lần nộp gần nhất", "#3 · 28/11/2026 19:00"), ("Kết quả máy kiểm", ok()),
                           ("Vai trò ký", "Đơn vị nghiệp vụ, Trưởng nhóm BA"), ("Chữ ký", "0 / 2")])
             + row(c.link("Xem kết quả CHK", "SCR-10", cls="btn sm"), c.link("Ký duyệt", "SCR-11", cls="btn sm"), c.link("Lịch sử hồ sơ ký", "SCR-12", cls="btn sm"))),
        card("Màn hình của giai đoạn 2", '<ul class="stack tight">' + "".join(
            f"<li>{c.link(a, to, cls='')}</li>" for a, to in [("Đánh giá BRD và hỏi đáp", "SCR-31"), ("Phạm vi và danh sách chức năng", "SCR-32"),
            ("Bảng FR, BR, NFR", "SCR-33"), ("Màn hình và wireframe", "SCR-34"), ("Bảng API và mã lỗi", "SCR-35"), ("Sơ đồ", "SCR-36"), ("Từ mơ hồ và ví dụ số", "SCR-37")]) + "</ul>"))
    return split(main, aside)


@screen("SCR-07", sk="doc", err="ERR-DOC-02",
        empty=("Tài liệu chưa có nội dung", "Tài liệu mới chỉ có khung mục của template. Chạy tác tử soạn hoặc tự viết từng mục.", ("Về không gian giai đoạn", "SCR-06")))
def scr07(c):
    w = c.can("sửa")
    c.head("SRS-04 · phiên bản 0.1 · commit 2bc4482",
           row(badge("Cần cập nhật", "yellow"), c.link("Xem vi phạm truy vết", "SCR-10", "2 vi phạm truy vết", cls="badge t-red"),
               c.link("So sánh phiên bản", "SCR-08"), c.link("Xuất bản", "SCR-09")),
           title="SRS-04. Giai đoạn 4: thiết kế UI/UX và prototype", crumbs=[c.link("Không gian giai đoạn", "SCR-06", cls=""), t("Xem và sửa tài liệu")])
    toc = ('<nav class="toc" aria-label="' + t("Mục lục") + '">' + "".join(
        f'<a href="#" class="{cl}"{cur}><span>{e(n)}</span>{x}</a>' for n, cl, cur, x in [
            ("1. Mô tả chung", "", "", ""), ("2. Quy trình nghiệp vụ", "", "", ""), ("3. Use case", "", "", ""),
            ("4. Yêu cầu chức năng", "", ' aria-current="true"', badge("2", "red", plain=True)), ("5. Quy tắc nghiệp vụ", "", "", ""), ("6. Dữ liệu", "", "", ""),
            ("7. Màn hình", "", "", ""), ("7.1. Danh sách màn hình", "lv2", "", ""), ("7.2. Bảng trường", "lv2", "", ""), ("8. Tích hợp", "", "", ""),
            ("9. Mã lỗi", "", "", ""), ("10. Cổng 4", "", "", ""), ("12. Truy vết BRQ tới FR", "", "", "")]) + "</nav>")
    lang = f'<div class="row">{tabs(["Tiếng Việt", ("English", "chưa cập nhật")], 0, "Ngôn ngữ của tài liệu")}</div>'
    frs = [[c.clink("FR-S4-09", "SCR-14", "Tra cứu mã"), "Người dùng ghi nhận xét trên từng màn hình của prototype. Mỗi nhận xét có trạng thái: Mới, Đã sửa, Chuyển thành CR, Không sửa", code("BRQ-S4-19"), t("Bắt buộc"), "2"],
           [code("FR-S4-10"), "Người dùng yêu cầu tác tử sửa một màn hình bằng lời. Hệ thống chỉ nhận thay đổi ở màn hình đó", code("BRQ-S4-20"), t("Bắt buộc"), "2"],
           [code("FR-S4-14"), "Mỗi nhận xét có một nhãn phân loại do người ghi chọn", '<span class="badge t-red">' + t("Thiếu BRQ nguồn") + "</span>", t("Nên có"), "2"]]
    sec = card("4. Yêu cầu chức năng", table(["Mã", "Yêu cầu", "BRQ nguồn", "Ưu tiên", "Pha#"], frs, rowcls={2: "bad"}),
               extra=row(c.btn("Sửa mục", verb="sửa", sm=True), c.btn("Viết lại bằng tác tử", verb="sửa", sm=True), c.btn("Bỏ mục có mã", "danger", verb="sửa", sm=True)), flush=True)
    edit = card("Đang sửa: 5. Quy tắc nghiệp vụ", form(
        field("Nội dung mục", "textarea", "| BR-S4-23 | Lý do không sửa | KHI một nhận xét chuyển sang Không sửa THÌ bắt buộc có lý do từ 5 đến 1.000 ký tự |", srs=True, ro=not w,
              hint="Viết bằng Markdown. Mã mới được cấp tự động khi lưu."),
        field("Lý do không áp dụng", value="", srs=True, ro=not w, hint="Chỉ nhập khi bỏ một mục có mã (5 đến 500 ký tự)."),
        actions=c.btn("Lưu", "primary", verb="sửa") + btn("Hủy")))
    return f'<div class="doc">{toc}<div class="stack">{lang}{sec}{edit}</div></div>'


@screen("SCR-08", sk="doc", err="ERR-PRJ-06",
        empty=("Tài liệu mới có một phiên bản", "Cần ít nhất hai phiên bản để so sánh. Phiên bản tăng mỗi lần nộp vào cổng.", ("Về tài liệu", "SCR-07")))
def scr08(c):
    c.head("So sánh theo mục giữa hai phiên bản của cùng một tài liệu.", c.link("Về tài liệu", "SCR-07"))
    pick = toolbar(field("Tài liệu", "select", "SRS-04", ["SRS-04", "SRS-00", "SRS tổng quan"], srs=True),
                   field("Phiên bản cũ", "select", "0.1 · 28/11/2026", ["0.1 · 28/11/2026"], srs=True),
                   field("Phiên bản mới", "select", "Bản đang soạn", ["Bản đang soạn", "0.1 · 28/11/2026"], srs=True))
    summary = grid(stat("Mục thay đổi", "2", "trên 13 mục"), stat("Mã thêm mới", "1", "FR-S4-14"), stat("Mã bị bỏ", "0"), cls="g4")
    d1 = card("4. Yêu cầu chức năng", '<p><span class="diff-add">| FR-S4-14 | Mỗi nhận xét có một nhãn phân loại do người ghi chọn | BRQ-S4-19 | Nên có | 2 |</span></p>'
              , extra=badge("Thêm 1 dòng", "green"))
    d2 = card("7.2. Bảng trường", '<p><span class="diff-del">| 2 | Cách xử lý | Chọn một | M khi xử lý |</span></p>'
              '<p><span class="diff-add">| 2 | Nhãn | Chọn một | O | (trống) | Giao diện; Nội dung; Luồng |</span></p>'
              '<p><span class="diff-add">| 3 | Cách xử lý | Chọn một | M khi xử lý |</span></p>', extra=badge("Sửa 1 dòng, thêm 1 dòng", "yellow"))
    return stack(pick, summary, d1, d2)


@screen("SCR-09", err="ERR-PUB-01",
        empty=("Chưa có tài liệu nào để xuất bản", "Tài liệu xuất hiện ở đây sau khi được tạo trong một giai đoạn.", ("Về không gian giai đoạn", "SCR-06")))
def scr09(c):
    c.head("Xuất tài liệu theo template của gói miền. Tệp xuất ghi rõ phiên bản, trạng thái và mã commit.")
    f = card("Chọn nội dung xuất", form(
        field("Tài liệu", "multi", ["SRS tổng quan 0.3", "SRS-04 0.1"], req=True, srs=True, ph="Tìm tài liệu"),
        fgrid(field("Ngôn ngữ", "checks", ["Tiếng Việt"], ["Tiếng Việt", "Tiếng Anh"], req=True, srs=True),
              field("Định dạng", "radio", "DOCX", ["DOCX", "XLSX", "HTML"], req=True, srs=True)),
        actions=btn("Xuất bản", "primary")))
    files = card("Tệp đã xuất", table(["Tệp", "Tài liệu", "Ngôn ngữ", "Thời điểm", "Commit", ""], [
        ["SRS-tong-quan-0.3-vi.docx", "SRS tổng quan 0.3", "VI", "28/11/2026 20:31", code("2bc4482"), btn("Tải tệp", sm=True)],
        ["SRS-04-0.1-vi.docx", "SRS-04 0.1", "VI", "28/11/2026 20:31", code("2bc4482"), btn("Tải tệp", sm=True)],
        ["ma-tran-truy-vet.xlsx", "Ma trận truy vết", "VI", "27/11/2026 09:12", code("fbaf7bc"), btn("Tải tệp", sm=True)]]), flush=True)
    return stack(f, files)


@screen("SCR-10", err="ERR-GAT-02",
        empty=("Cổng này chưa có lần nộp nào", "Kết quả kiểm tra xuất hiện sau khi người soạn nộp tài liệu vào cổng.", ("Về không gian giai đoạn", "SCR-06")))
def scr10(c):
    c.head("Cổng 2 · lần nộp #3 · 28/11/2026 19:00 · commit 2bc4482 · Minh An",
           c.link("Chuyển tới ký duyệt", "SCR-11", cls="btn primary") + c.link("Về không gian giai đoạn", "SCR-06"))
    summary = grid(stat("Kiểm tra loại Chặn", "16 / 16", "đạt"), stat("Điểm gắn cờ", "2", "cần người ký chọn cách xử lý"),
                   stat("Thống kê", "3"), stat("Kết quả review", "Có", "phiên riêng của tác tử review"), cls="g4")
    rows = [[code("CHK-COR-04"), t("Chặn"), "Mỗi mã còn hiệu lực có ít nhất một liên kết lên tầng trên", ok(), "0"],
            [code("CHK-COR-06"), t("Chặn"), "Hai bản ngôn ngữ có cùng tập mã và cùng số phiên bản", ok(), "0"],
            [code("CHK-COR-09"), t("Chặn"), "Không có từ mơ hồ trong phần phát biểu yêu cầu", ok(), "0"],
            [code("CHK-COR-10"), t("Gắn cờ"), "Không dùng từ đồng nghĩa bị bảng thuật ngữ đánh dấu", badge("Gắn cờ", "yellow"), "2"],
            [code("CHK-COR-11"), t("Thống kê"), "Số điểm mở chưa quyết định", badge("Thống kê", "gray"), "4"]]
    viol = table(["CHK", "Nội dung vi phạm", "Vị trí", ""], [
        [code("CHK-COR-10"), "Từ «giao diện người dùng»; thuật ngữ chuẩn: «giao diện»", "SRS-04 · 1.2", c.link("Mở vị trí", "SCR-07", cls="btn sm")],
        [code("CHK-COR-10"), "Từ «phê chuẩn»; thuật ngữ chuẩn: «ký duyệt»", "SRS tổng quan · 3.2", c.link("Mở vị trí", "SCR-07", cls="btn sm")]], rowcls={0: "flag", 1: "flag"})
    return stack(summary, tabs([("Tất cả", 19), ("Chặn", 16), ("Gắn cờ", 1), ("Thống kê", 2)], 0, "Loại kiểm tra"),
                 table(["Mã", "Loại", "Điều kiện đạt", "Kết quả", "Số vi phạm#"], rows, caption="Hiện 5 trên 19 kiểm tra"),
                 card("Vi phạm và điểm gắn cờ", viol, flush=True))


@screen("SCR-11", sk="form", err="ERR-GAT-04",
        empty=("Không có tài liệu nào chờ bạn ký", "Tài liệu xuất hiện ở đây khi cổng ở trạng thái Chờ ký và bạn giữ vai trò ký mà cổng yêu cầu.", ("Lịch sử hồ sơ ký", "SCR-12")))
def scr11(c):
    c.head("Cổng 2 · lần nộp #3 · commit 2bc4482. Chữ ký gắn với đúng mã commit này.", c.link("Xem kết quả CHK", "SCR-10"))
    docs = card("Tài liệu trình ký", table(["Tài liệu", "Phiên bản", "Thay đổi so với bản đã ký", ""], [
        ["SRS tổng quan", "0.3 → 0.4", "1 mục", c.link("Mở tài liệu", "SCR-07", cls="btn sm")],
        ["SRS-04 Thiết kế UI/UX và prototype", "0.1 → 0.2", "2 mục, thêm FR-S4-14", c.link("So sánh phiên bản", "SCR-08", cls="btn sm")]]), flush=True)
    flags = [[code("CHK-COR-10"), "Từ «giao diện người dùng» ở SRS-04 mục 1.2", field("Cách xử lý của từng điểm gắn cờ", "select", "Đã sửa", ["", "Đã sửa", "Chấp nhận", "Không áp dụng"], req=True, srs=True)],
             [code("CHK-COR-10"), "Từ «phê chuẩn» ở SRS tổng quan mục 3.2", field("Cách xử lý của từng điểm gắn cờ", "select", "", ["", "Đã sửa", "Chấp nhận", "Không áp dụng"], req=True, srs=True)]]
    sign = card("Quyết định của người ký", form(
        alert("yellow", "Người soạn cũng là người ký", "Hồ sơ ký sẽ ghi cờ này để người xem biết tài liệu chưa qua người thứ hai."),
        field("Vai trò ký", "select", "Trưởng nhóm BA", ["Trưởng nhóm BA", "Đơn vị nghiệp vụ"], req=True, srs=True, hint="Chỉ hiện vai trò ký mà cổng yêu cầu và bạn đang giữ."),
        field("Ghi chú của người ký", "textarea", "", srs=True, hint="Tối đa 2.000 ký tự; ghi vào hồ sơ ký."),
        field("Lý do trả lại", "textarea", "", srs=True, hint="Bắt buộc khi trả lại: 10 đến 2.000 ký tự."),
        actions=c.link("Duyệt", "SCR-12", cls="btn primary") + c.link("Trả lại", "SCR-06", cls="btn danger")))
    return split(stack(docs, card("Điểm gắn cờ cần xử lý", table(["CHK", "Điểm gắn cờ", "Cách xử lý"], flags), flush=True)), sign, wide=True)


@screen("SCR-12", err="ERR-PRJ-06",
        empty=("Chưa có hồ sơ ký nào", "Hồ sơ ký được ghi khi một người ký duyệt tại cổng.", ("Về tổng quan dự án", "SCR-04")))
def scr12(c):
    c.head("Mỗi hồ sơ ký gắn với một mã commit. Hồ sơ mất hiệu lực khi tệp nguồn đổi sau khi ký.")
    f = toolbar(field("Cổng", "select", "Tất cả", ["Tất cả"] + [f"Cổng {i}" for i in range(1, 9)]), field("Hiệu lực", "select", "Tất cả", ["Tất cả", "Còn hiệu lực", "Mất hiệu lực"]))
    rows = [["6", "Kế hoạch kiểm thử 1.0, biên bản nghiệm thu 1.0", "Trưởng nhóm kiểm thử", "Quốc Bảo", "27/11/2026 17:05", code("a41c9e0"), badge("Còn hiệu lực", "green"), ""],
            ["6", "Kế hoạch kiểm thử 1.0, biên bản nghiệm thu 1.0", "Đơn vị nghiệp vụ", "Minh An", "27/11/2026 16:48", code("a41c9e0"), badge("Còn hiệu lực", "green"), badge("Người soạn là người ký", "yellow")],
            ["2", "Bộ SRS 0.3", "Trưởng nhóm BA", "Minh An", "24/11/2026 10:20", code("fbaf7bc"), badge("Mất hiệu lực", "gray"), badge("Người soạn là người ký", "yellow")],
            ["2", "Bộ SRS 0.3", "Đơn vị nghiệp vụ", "Thu Hà", "24/11/2026 09:55", code("fbaf7bc"), badge("Mất hiệu lực", "gray"), ""],
            ["1", "Bộ BRD 1.0", "Chủ sản phẩm", "Minh An", "20/11/2026 14:02", code("c260b7b"), badge("Còn hiệu lực", "green"), badge("Người soạn là người ký", "yellow")]]
    return stack(f, table(["Cổng#", "Tài liệu và phiên bản", "Vai trò ký", "Người ký", "Thời điểm", "Commit", "Hiệu lực", "Cờ"], rows,
                          caption="Hồ sơ của cổng 2 mất hiệu lực vì cổng mở lại theo CR-0007", rowcls={2: "flag", 3: "flag"}),
                 row(c.link("Mở cổng đang chờ ký", "SCR-11"), c.link("Xem báo cáo cổng", "SCR-18")))
