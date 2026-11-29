"""SCR-25 đến SCR-37: giai đoạn 1 (thị trường, BRD) và giai đoạn 2 (nghiệp vụ, SRS)."""
from gen import screen
from ui import *


@screen("SCR-25", sk="form", narrow=True, err="ERR-S1-01",
        nodata="Biểu mẫu nhập phiếu ý tưởng: lần đầu chưa có dữ liệu để tải")
def scr25(c):
    c.head("Bốn câu trả lời này là đầu vào duy nhất của tác tử nghiên cứu. Viết bằng lời của bạn, chưa cần đầy đủ.")
    return card("Phiếu ý tưởng", form(
        field("Vấn đề", "textarea", "Tài liệu BRD, SRS, thiết kế, mã nguồn và test của một dự án rời nhau; sửa một chỗ không biết kéo theo chỗ nào.", req=True, srs=True, hint="10 đến 5.000 ký tự."),
        field("Người dùng dự kiến", "textarea", "Người làm sản phẩm một mình hoặc nhóm nhỏ, dùng Claude để soạn tài liệu và viết mã.", req=True, srs=True, hint="10 đến 5.000 ký tự."),
        field("Kết quả mong muốn", "textarea", "Đi hết 8 giai đoạn với tài liệu được ký ở từng cổng và truy vết được từ yêu cầu tới test.", req=True, srs=True, hint="10 đến 5.000 ký tự."),
        field("Ràng buộc đã biết", "textarea", "Chỉ dùng Claude. Chạy trên máy của người dùng. Mã nguồn mở.", req=True, srs=True, hint="Không có ràng buộc thì ghi «Không có»."),
        field("Tài liệu tham khảo", "file", ["khao-sat-cong-cu.pdf", "ghi-chu.md"], srs=True, hint="PDF, DOCX, XLSX, MD, TXT. Mỗi tệp tối đa 20 MB."),
        actions=c.link("Lưu và sang hỏi đáp làm rõ", "SCR-26", cls="btn primary") + c.link("Về không gian giai đoạn", "SCR-06")))


@screen("SCR-26", err="ERR-S1-02",
        empty=("Chưa có câu hỏi làm rõ", "Tác tử đặt câu hỏi sau khi đọc phiếu ý tưởng. Hãy lưu phiếu ý tưởng trước.", ("Mở phiếu ý tưởng", "SCR-25")))
def scr26(c):
    c.head("Tác tử hỏi những điểm phiếu ý tưởng chưa nói rõ. Câu nào chưa quyết thì đánh dấu, nó sẽ thành điểm mở trong BRD.",
           row(badge("5 / 7 đã trả lời", "blue"), c.link("Chạy nghiên cứu thị trường", "SCR-27", cls="btn primary")))
    def q(n, text, ans, st):
        b = {"Đã trả lời": "green", "Chưa trả lời": "red", "Chưa quyết định": "yellow"}[st]
        return card(f"Câu {n}", stack(p(text), field("Câu trả lời", "textarea", ans, srs=True), row(btn("Lưu câu trả lời", sm=True), btn("Chưa quyết định", sm=True))), extra=badge(st, b), h=3)
    return stack(q(1, "Người dùng đầu tiên là cá nhân hay một nhóm? Có cần nhiều người cùng đăng nhập không?", "Một người, chạy trên máy cá nhân. Nhiều người để sau.", "Đã trả lời"),
                 q(2, "Sản phẩm thu tiền bằng cách nào, hay hoàn toàn miễn phí?", "", "Chưa quyết định"),
                 q(3, "Tài liệu cần những ngôn ngữ nào ngay từ bản đầu?", "", "Chưa trả lời"))


@screen("SCR-27", sk="doc", err="ERR-PRJ-06",
        empty=("Chưa có báo cáo thị trường", "Chạy tác tử nghiên cứu sau khi trả lời xong câu hỏi làm rõ.", ("Mở hỏi đáp làm rõ", "SCR-26")))
def scr27(c):
    w = c.can("sửa")
    c.head("Mỗi câu trong báo cáo thuộc một trong ba loại và được tô màu riêng. Số liệu phải dẫn về một nguồn đã kiểm tra.",
           row(badge("3 mục cần sửa", "red"), c.btn("Hoàn tất rà soát", "primary", verb="sửa"), c.link("Xem bảng BO và BRQ", "SCR-28")))
    legend = row('<span class="badge plain t-green">' + t("Dữ kiện có nguồn") + "</span>", '<span class="badge plain t-yellow">' + t("Ước tính") + "</span>",
                 '<span class="badge plain t-violet">' + t("Giả định") + "</span>")
    rep = card("2. Các công cụ hiện có", '<div class="prose"><p><span class="hl-fact">Bộ quy trình spec-driven mã nguồn mở phổ biến nhất hiện có hơn 60.000 sao trên GitHub [N-03].</span> '
               '<span class="hl-est">Khoảng một phần ba số dự án được khảo sát dừng ở bước sinh mã và không có bước kiểm thử [N-05, ước tính từ 24 repo].</span> '
               '<span class="hl-asm">Người làm một mình sẵn sàng ký duyệt ở từng cổng nếu mỗi lần ký dưới 10 phút.</span></p></div>' + legend)
    src_rows = [[code("N-03"), "github.com · kho mã của bộ quy trình spec-driven", "27/11/2026", badge("Đã kiểm tra", "green"), ok(), c.btn("Không dùng", "subtle", verb="sửa", sm=True)],
                [code("N-05"), "Khảo sát 24 repo SDLC agent", "27/11/2026", badge("Đã kiểm tra", "green"), ok(), c.btn("Không dùng", "subtle", verb="sửa", sm=True)],
                [code("N-07"), "Bài blog về thị phần công cụ lập trình", "12/05/2026", badge("Số liệu quá 90 ngày", "yellow"), badge("Gắn cờ", "yellow"), c.btn("Không dùng", "subtle", verb="sửa", sm=True)],
                [code("N-09"), "Báo cáo ngành (liên kết hỏng)", "", badge("Không mở được", "red"), ok(False), c.btn("Không dùng", "subtle", verb="sửa", sm=True)]]
    more = card("Yêu cầu tìm thêm", form(field("Nội dung cần tìm thêm", "textarea", "", srs=True, ro=not w, ph="Ví dụ: tìm thêm số liệu về công cụ kiểm thử do tác tử chạy"), actions=c.btn("Gửi cho tác tử nghiên cứu", verb="sửa")))
    return stack(rep, card("Danh mục nguồn", table(["Mã", "Nguồn", "Ngày của số liệu", "Trạng thái", "Kết quả kiểm tra", ""], src_rows, rowcls={2: "flag", 3: "bad"}), flush=True), more)


@screen("SCR-28", err="ERR-PRJ-06",
        empty=("Chưa có BO và BRQ", "Bảng này được điền khi tác tử soạn BRD chạy xong.", ("Về không gian giai đoạn", "SCR-06")))
def scr28(c):
    c.head("Mỗi BRQ phải dẫn về một mục tiêu BO, có ưu tiên và pha. Dòng thiếu thông tin được tô để sửa trước khi nộp vào cổng 1.", c.link("Xem điểm mở", "SCR-29"))
    bo = table(["Mã", "Mục tiêu", "Chỉ số", "Ngưỡng"], [[code("BO-01"), "Rút ngắn thời gian từ ý tưởng tới bản phát hành", "Số ngày cho dự án mẫu", "≤ 30 ngày"],
                                                         [code("BO-02"), "Giảm làm lại do hiểu sai yêu cầu", "Tỷ lệ CR phát sinh sau cổng 2", "≤ 10 %"], [code("BO-03"), "Truy vết được mọi yêu cầu", "Tỷ lệ truy vết", "100 %"]])
    brq = table(["Mã", "Yêu cầu", "BO", "Ưu tiên", "Pha#", "BRQ cha"], [
        [c.clink("BRQ-S4-11", "SCR-14", "Tra cứu mã"), "Bộ quy chuẩn giao diện định nghĩa màu, kiểu chữ, khoảng cách và thành phần dùng lại", code("BO-01"), t("Bắt buộc"), "2", code("BRQ-S4-01")],
        [code("BRQ-S4-19"), "Người dùng ghi nhận xét trên từng màn hình của prototype", code("BO-02"), t("Bắt buộc"), "2", code("BRQ-S4-01")],
        [code("BRQ-S4-21"), "Nhập thiết kế từ công cụ thiết kế bên ngoài hoặc xuất sang công cụ đó", '<span class="badge t-red">' + t("Thiếu BO") + "</span>", t("Tùy chọn"), "2", code("BRQ-S4-01")]], rowcls={2: "bad"})
    return stack(tabs([("BRD tổng quan", 41), ("BRD chi tiết", 148)], 1, "Tầng BRD"), card("Mục tiêu nghiệp vụ (BO)", bo, flush=True), card("Yêu cầu nghiệp vụ (BRQ)", brq, extra=badge("1 dòng thiếu thông tin", "red"), flush=True))


@screen("SCR-29", err="ERR-S1-03",
        empty=("Không có điểm mở nào", "Điểm mở xuất hiện khi tác tử gặp chỗ cần bạn quyết định, hoặc khi bạn đánh dấu một câu hỏi là chưa quyết định.", ("Xem bảng BO và BRQ", "SCR-28")))
def scr29(c):
    w = c.can("quyết định")
    c.head("Mỗi điểm mở có các phương án và một khuyến nghị. Quyết định của bạn được ghi lại kèm thời điểm và đưa vào BRD.", badge("4 điểm chưa quyết định", "yellow"))
    lst = table(["Số#", "Điểm mở", "Khuyến nghị", "Trạng thái"], [["16", "Giấy phép mã nguồn mở cụ thể", "Apache-2.0", badge("Chưa quyết định", "yellow")], ["33", "Bộ tiêu chí khả năng truy cập", "WCAG 2.2 mức AA", badge("Chưa quyết định", "yellow")],
                                                               ["54", "Thư viện thành phần giao diện", "Mantine", badge("Đã quyết định", "green")], ["14", "Dự án mẫu", "Chính SDLC Studio", badge("Đã quyết định", "green")]], rowcls={0: "flag"})
    dec = card("Điểm mở 16: giấy phép mã nguồn mở cụ thể", form(
        field("Phương án được chọn", "radio", "Apache-2.0 (khuyến nghị)", ["Apache-2.0 (khuyến nghị)", "MIT", "AGPL-3.0", "Quyết định khác"], req=True, srs=True, ro=not w),
        field("Nội dung quyết định khác", "textarea", "", srs=True, ro=not w, hint="Bắt buộc khi chọn «Quyết định khác»: 5 đến 2.000 ký tự."),
        field("Ghi chú", value="", srs=True, ro=not w, hint="Tối đa 500 ký tự."),
        actions=c.btn("Ghi quyết định", "primary", verb="quyết định") + c.link("Tạo CR", "SCR-16", ok=w)))
    hist = card("Lịch sử quyết định", timeline([("green", t("Điểm mở 54: chọn Mantine"), "28/11/2026 18:21 · Minh An", ""), ("green", t("Điểm mở 14: dự án mẫu là chính SDLC Studio"), "28/11/2026 15:02 · Minh An", "")]))
    return split(stack(lst, dec), hist)


# ---------------- Giai đoạn 2 ----------------

@screen("SCR-31", err="ERR-PRJ-06",
        empty=("BRD chưa được đánh giá", "Chạy tác tử phân tích để tìm chỗ thiếu thông tin và mâu thuẫn trong BRD đã ký.", ("Về không gian giai đoạn", "SCR-06")))
def scr31(c):
    w = c.can("sửa")
    c.head("Tác tử đọc BRD đã ký và nêu ba loại vấn đề. Mỗi mục cần một cách xử lý trước khi lập danh sách chức năng.",
           row(badge("2 mục chưa xử lý", "red"), c.link("Sang phạm vi và danh sách chức năng", "SCR-32", cls="btn primary")))
    def item(code_, text, ans, how, rec=""):
        return card(code_, form(p(text), field("Câu trả lời", "textarea", ans, srs=True, ro=not w, hint="Bắt buộc khi chọn «Đã trả lời»."),
                    fgrid(field("Cách xử lý", "radio", how, ["Đã trả lời", "Ghi thành điểm mở", "Tạo CR trên BRD"], req=True, srs=True, ro=not w),
                          field("Khuyến nghị cho điểm mở", value=rec, srs=True, ro=not w, hint="Dùng khi chọn «Ghi thành điểm mở». Tối đa 500 ký tự.")),
                    actions=c.btn("Lưu", "primary", verb="sửa") + c.link("Tạo CR trên BRD", "SCR-16", ok=w)), h=3)
    return stack(tabs([("Thiếu thông tin", 4), ("Mâu thuẫn", 1), ("Câu hỏi", 3)], 0, "Loại vấn đề"),
                 item("BRQ-S4-17: thiếu thông tin", "BRD nói chụp ảnh «ở các kích thước do dự án cấu hình» nhưng không nêu kích thước mặc định.", "Mặc định một kích thước máy tính và một kích thước điện thoại.", "Ghi thành điểm mở", "1440 × 900 và 390 × 844 điểm ảnh"),
                 item("BRQ-S4-18: thiếu thông tin", "Chưa nêu bộ tiêu chí khả năng truy cập và mức nào bị coi là nghiêm trọng.", "", ""))


@screen("SCR-32", err="ERR-PRJ-06",
        empty=("Chưa có danh sách chức năng", "Tác tử phân tích lập bảng phạm vi và danh sách chức năng sau khi các mục đánh giá BRD được xử lý.", ("Mở đánh giá BRD", "SCR-31")))
def scr32(c):
    w = c.can("sửa")
    c.head("Danh sách chức năng phải được duyệt trước khi tác tử soạn các mục chi tiết của SRS.", row(badge("Chưa duyệt", "yellow"), c.btn("Duyệt danh sách chức năng", "primary", verb="sửa")))
    scope = table(["Pha", "Trong phạm vi", "Ngoài phạm vi"], [["0. Nền móng", "Dự án, tệp nguồn, kiểm tra truy vết, kết nối Claude", "Mọi giai đoạn SDLC"], ["1. Yêu cầu", "Cổng, ký duyệt, xuất bản, song ngữ, CR", "Giai đoạn 3 trở đi"],
                                                               ["2. Thiết kế", "Giai đoạn 3, 4; thiết kế test của giai đoạn 6", "Nhập thiết kế từ công cụ ngoài"]])
    fn = table(["Số#", "Tên chức năng", "Pha", "Số BRQ#", "Ghi chú", ""], [["13", "Đánh giá kỹ thuật, TSD và DDD", "2", "13", "", c.btn("Sửa", "subtle", verb="sửa", sm=True)],
                                                                        ["14", "Thiết kế UI/UX và prototype", "2", "11", "", c.btn("Sửa", "subtle", verb="sửa", sm=True)], ["16", "Kiểm thử SIT, UAT", "2, 3", "17", "Thiết kế test mở từ Pha 2", c.btn("Sửa", "subtle", verb="sửa", sm=True)]])
    add = card("Thêm chức năng", form(fgrid(field("Tên chức năng", value="", req=True, srs=True, ro=not w, hint="1 đến 150 ký tự; không trùng."), field("Pha", "select", "0. Nền móng", ["0. Nền móng", "1. Yêu cầu", "2. Thiết kế"], req=True, srs=True, ro=not w),
                                           field("Ghi chú", value="", srs=True, ro=not w, hint="Tối đa 500 ký tự.")), actions=c.btn("Thêm", verb="sửa")))
    return stack(card("Phạm vi theo pha", scope, flush=True), card("Danh sách chức năng", fn, flush=True), add, row(c.link("Xem bảng FR, BR, NFR", "SCR-33")))


@screen("SCR-33", err="ERR-PRJ-06",
        empty=("Chưa có FR, BR, NFR", "Các bảng được điền khi tác tử soạn mục chi tiết của SRS. Cần duyệt danh sách chức năng trước.", ("Mở danh sách chức năng", "SCR-32")))
def scr33(c):
    c.head("Dòng tô màu là yêu cầu chưa đủ điều kiện qua cổng 2: FR thiếu BRQ nguồn, NFR thiếu chỉ tiêu đo.", row(badge("2 dòng cần sửa", "red"), c.link("Mở tài liệu SRS", "SCR-07")))
    f = toolbar(field("Chức năng", "select", "14. Thiết kế UI/UX", ["Tất cả", "14. Thiết kế UI/UX"]), field("Pha", "select", "Tất cả", ["Tất cả", "0", "1", "2", "3", "4"]),
                field("Ưu tiên", "select", "Tất cả", ["Tất cả", "Bắt buộc", "Nên có", "Tùy chọn"]))
    fr = table(["Mã", "Yêu cầu", "BRQ nguồn", "Ưu tiên", "Pha#"], [
        [c.clink("FR-S4-01", "SCR-14", "Tra cứu mã"), "Bộ quy chuẩn giao diện định nghĩa màu, kiểu chữ, khoảng cách và thành phần dùng lại; mỗi giá trị có tên", code("BRQ-S4-11"), t("Bắt buộc"), "2"],
        [code("FR-S4-09"), "Người dùng ghi nhận xét trên từng màn hình của prototype", code("BRQ-S4-19"), t("Bắt buộc"), "2"],
        [code("FR-S4-14"), "Mỗi nhận xét có một nhãn phân loại do người ghi chọn", '<span class="badge t-red">' + t("Thiếu BRQ nguồn") + "</span>", t("Nên có"), "2"]], rowcls={2: "bad"})
    nfr = table(["Mã", "Yêu cầu", "Chỉ tiêu đo", "Cách kiểm"], [[code("NFR-18"), "Khả năng truy cập của giao diện", "0 vi phạm mức nghiêm trọng theo WCAG 2.2 mức AA", "Công cụ tự động trên từng SCR"],
                                                               [code("NFR-21"), "Giao diện dễ dùng trên điện thoại", '<span class="badge t-red">' + t("Thiếu chỉ tiêu") + "</span>", ""]], rowcls={1: "bad"})
    return stack(tabs([("FR", 213), ("BR", 96), ("NFR", 20)], 0, "Loại yêu cầu"), f, card("Yêu cầu chức năng (FR)", fr, flush=True), card("Yêu cầu phi chức năng (NFR)", nfr, flush=True))


@screen("SCR-34", err="ERR-PRJ-06",
        empty=("Chưa có màn hình nào được đặc tả", "Danh sách SCR được lập khi tác tử soạn mục «Màn hình» của SRS.", ("Xem bảng FR, BR, NFR", "SCR-33")))
def scr34(c):
    c.head("Mỗi SCR có wireframe, bảng trường, phân quyền, trạng thái và thông báo. Giai đoạn 4 dựng thiết kế từ chính các bảng này.", c.link("Xem bảng API và mã lỗi", "SCR-35"))
    lst = table(["Mã", "Tên", "FR", "Quyền", "Bảng trường"], [[code("SCR-49"), "Danh sách SCR và trạng thái thiết kế", "FR-S4-03, FR-S4-04", "Mọi quyền", badge("Chưa có", "gray")],
                                                             [code("SCR-50"), "Prototype và nhận xét", "FR-S4-05, 06, 09, 10", "Nhận xét: Người ký, Người soạn", badge("4 trường", "green")], [code("SCR-51"), "Thư viện ảnh chụp", "FR-S4-07", "Chụp lại: Người soạn", badge("Chưa có", "gray")]])
    wf = card("Wireframe của SCR-50", diagram([[("a", "Thanh trên: mã SCR, trạng thái", "alt")], [("b", "Khung chạy prototype"), ("c", "Ô nhận xét và danh sách", "alt")]], links=[], w=260, title="Wireframe của SCR-50"))
    ft = card("Bảng trường của SCR-50", table(["STT#", "Trường", "Loại", "Bắt buộc", "Kiểm tra"], [["1", "Nội dung nhận xét", "Văn bản nhiều dòng", "M", "5 đến 2.000 ký tự: ERR-S4-02"], ["2", "Cách xử lý", "Chọn một", "M khi xử lý", "Yêu cầu sửa; Chuyển thành CR; Không sửa"],
                                                                                                  ["3", "Lý do không sửa", "Văn bản nhiều dòng", "M khi «Không sửa»", "5 đến 1.000 ký tự: ERR-S4-03"]]), flush=True)
    st = card("Phân quyền, trạng thái, thông báo", kv([("Quyền", "Nhận xét: Người ký, Người soạn; xử lý: Người soạn"), ("Trạng thái", "Mặc định, đang tải, rỗng, lỗi"), ("Thông báo", codes("ERR-S4-02, ERR-S4-03, ERR-S4-05"))]))
    return stack(lst, grid(wf, st, cls="g2"), ft)


@screen("SCR-35", err="ERR-PRJ-06",
        empty=("Chưa có API và mã lỗi", "Bảng được điền khi tác tử soạn mục «Tích hợp» và «Mã lỗi» của SRS.", ("Xem màn hình và wireframe", "SCR-34")))
def scr35(c):
    c.head("Danh sách tích hợp và mã lỗi của SRS. Giai đoạn 3 đối chiếu đặc tả API chi tiết với các bảng này.", btn("Xuất XLSX") + c.link("Xem sơ đồ", "SCR-36"))
    api = table(["Mã", "Tên", "Chiều", "FR liên quan", "Pha#"], [[code("API-01"), "Kết nối Claude", "SDLC Studio gọi ra", "FR-AIC-01 đến 05", "0"], [code("API-02"), "Repo git của dự án", "SDLC Studio gọi ra", "FR-PRJ-02, FR-DOC-01", "0"],
                                                                [code("API-07"), "Tự động hóa trình duyệt", "SDLC Studio gọi ra", "FR-S4-07, FR-S4-08", "2"]])
    io = table(["Tham số", "Chiều", "Kiểu", "Bắt buộc", "Mô tả"], [["Địa chỉ trang", "Vào", "Chuỗi", "M", "Chỉ trang trên máy cài đặt"], ["Kích thước cửa sổ", "Vào", "Rộng × cao", "M", "Theo cấu hình dự án"],
                                                                  ["Tệp ảnh", "Ra", "PNG", "", ""], ["Danh sách vi phạm", "Ra", "Quy tắc, mức, phần tử", "", ""]])
    er = table(["Mã", "Điều kiện phát sinh", "Thông báo cho người dùng", "Màn hình"], [[code("ERR-S4-02"), "Nhận xét trống hoặc dưới 5 ký tự", "Cần nhập nội dung nhận xét", "SCR-50"], [code("ERR-S4-04"), "Không mở được trang prototype trong thời gian chờ", "Không mở được màn hình, kèm mã SCR", "SCR-51, SCR-52"]])
    return stack(tabs([("API", 13), ("EVT", 0), ("ERR", 78)], 0, "Loại"), card("Danh sách API", api, flush=True), card("API-07: đầu vào và đầu ra", io, flush=True), card("Mã lỗi", er, flush=True))


@screen("SCR-36", err="ERR-S2-04", err_detail="Dòng 4: thiếu dấu --> giữa hai nút.",
        empty=("Chưa có sơ đồ nào", "Sơ đồ được vẽ từ mô tả dạng văn bản trong tài liệu. Tác tử thêm sơ đồ khi soạn các mục quy trình.", ("Mở tài liệu SRS", "SCR-07")))
def scr36(c):
    c.head("Sơ đồ được vẽ từ mô tả nguồn nằm ngay trong tài liệu, nên hình và chữ không lệch nhau.", c.link("Xem từ mơ hồ và ví dụ số", "SCR-37"))
    lst = table(["Sơ đồ", "Loại", "Tài liệu", "Tình trạng"], [["Quy trình giai đoạn 4", t("Lưu đồ"), "SRS-04 · 2", badge("Vẽ được", "green")], ["Vòng đời nhận xét", t("Trạng thái"), "SRS-04 · 6", badge("Vẽ được", "green")],
                                                             ["UC-14.4", t("Tuần tự"), "SRS-04 · 3.2", badge("Lỗi cú pháp", "red")]], rowcls={2: "bad"})
    fig = diagram([[("a", "SRS Đã ký", "ok"), ("b", "Soạn bộ quy chuẩn"), ("c", "Duyệt bộ quy chuẩn", "warn"), ("d", "Thiết kế từng SCR")], [("e", "Nộp vào cổng 4", "ok"), ("f", "Xử lý nhận xét"), ("g", "Chụp ảnh, kiểm tra"), ("h", "Dựng prototype")]],
                  links=[("a", "b"), ("b", "c"), ("c", "d"), ("d", "h"), ("h", "g"), ("g", "f"), ("f", "e")], title="Quy trình giai đoạn 4")
    return stack(tabs([("Lưu đồ", 9), ("Tuần tự", 67), ("Trạng thái", 12), ("Quan hệ thực thể", 9)], 0, "Loại sơ đồ"), lst,
                 grid(card("Hình vẽ: quy trình giai đoạn 4", fig), card("Mô tả nguồn", src("flowchart TD\n  A[SRS Đã ký] --> B[Soạn bộ quy chuẩn]\n  B --> C{Duyệt bộ quy chuẩn?}\n  C -- Duyệt --> D[Thiết kế từng SCR]\n  D --> H[Dựng prototype]")), cls="g2"))


@screen("SCR-37", err="ERR-S2-02", err_detail="BR-S5-22 thiếu phần kết quả mong đợi.",
        empty=("Chưa quét tài liệu", "Chạy quét để tìm từ mơ hồ trong phát biểu yêu cầu và tính lại các ví dụ số.", ("Mở tài liệu SRS", "SCR-07")))
def scr37(c):
    c.head("Từ mơ hồ trong phát biểu yêu cầu chặn cổng 2. Ví dụ số được máy tính lại để chắc quy tắc và ví dụ khớp nhau.", btn("Quét lại"))
    vg = table(["Từ", "Vị trí", "Câu", "Gợi ý viết lại", ""], [
        ["nhanh", "SRS-00 · FR-TRC-01", "Kiểm tra truy vết <span class=\"hl-vague\">nhanh</span> trên dự án lớn", "Nêu thời gian và quy mô: tối đa 30 giây với 5.000 mã", c.link("Mở vị trí", "SCR-07", cls="btn sm")],
        ["phù hợp", "SRS-04 · FR-S4-07", "Chụp ảnh ở kích thước <span class=\"hl-vague\">phù hợp</span>", "Nêu kích thước: theo cấu hình của dự án", c.link("Mở vị trí", "SCR-07", cls="btn sm")]], rowcls={0: "flag", 1: "flag"})
    ex = table(["BR", "Ví dụ", "Kết quả khai báo#", "Kết quả tính lại#", "Khớp"], [[code("BR-S4-21"), "SCR có 2 mức phân quyền: 4 + 2", "6", "6", ok()], [code("BR-S4-22"), "6 trạng thái × 2 kích thước", "12", "12", ok()],
                                                                               [code("BR-S6-23"), "Tỷ lệ đạt: 141 đạt trên 150 TC", "93 %", "94 %", ok(False)], [code("BR-S5-22"), "Thiếu kết quả mong đợi", "", "", badge("Không tính lại được", "gray")]], rowcls={2: "bad"})
    return stack(grid(stat("Từ mơ hồ", "2", "trong phát biểu yêu cầu"), stat("Ví dụ số", "31", "29 khớp"), stat("Không khớp", "1"), stat("Không tính lại được", "1"), cls="g4"),
                 card("Từ mơ hồ", vg, flush=True), card("Ví dụ số", ex, flush=True))
