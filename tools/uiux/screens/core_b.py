"""SCR-13 đến SCR-23: truy vết, CR, báo cáo, người dùng, Claude, gói miền, tác tử, bộ đề đánh giá."""
from gen import screen
from ui import *

CRST = {"Mới": "blue", "Đã duyệt": "green", "Từ chối": "red", "Đang thực hiện": "yellow", "Đã đóng": "gray"}


def crst(s):
    return badge(s, CRST[s])


@screen("SCR-13", err="ERR-PRJ-06",
        empty=("Chưa có mã nào để truy vết", "Ma trận được dựng từ các mã khai báo trong tài liệu. Hãy soạn BRD ở giai đoạn 1 trước.", ("Về tổng quan dự án", "SCR-04")))
def scr13(c):
    c.head("Mỗi dòng đi từ yêu cầu nghiệp vụ xuống tới test case. Ô đỏ là mã chưa có liên kết ở tầng đó.",
           btn("Chạy kiểm tra truy vết") + btn("Xuất XLSX") + btn("Xuất HTML"))
    f = toolbar(field("Tầng bắt đầu", "select", "BRQ", ["BO", "BRQ", "FR"]), field("Giai đoạn", "select", "Giai đoạn 4", ["Tất cả", "Giai đoạn 4"]),
                field("Tình trạng", "select", "Tất cả", ["Tất cả", "Thiếu liên kết", "Đủ liên kết"]), field("Tìm mã", "search", "", ph="BRQ-S4-19"))
    def miss():
        return '<span class="badge t-red">' + t("Thiếu") + "</span>"
    rows = [[c.clink("BRQ-S4-11", "SCR-14", "Tra cứu mã"), codes("FR-S4-01, FR-S4-12"), codes("CMP-24"), codes("SCR-47"), codes("TSK-0131"), codes("TC-0204, TC-0205")],
            [code("BRQ-S4-15"), codes("FR-S4-05, FR-S4-13"), codes("CMP-24"), codes("SCR-50"), codes("TSK-0134"), codes("TC-0211")],
            [code("BRQ-S4-19"), codes("FR-S4-09, FR-S4-14"), codes("CMP-24"), codes("SCR-50"), codes("TSK-0137"), miss()],
            [code("BRQ-S4-20"), codes("FR-S4-10"), codes("CMP-24"), codes("SCR-50"), codes("TSK-0138"), codes("TC-0219")],
            [code("BRQ-S4-21"), codes("FR-S4-11"), miss(), miss(), miss(), miss()]]
    return stack(grid(stat("Tỷ lệ truy vết", "98,6 %", "352 trên 357 mã có đủ liên kết"), stat("Mã thiếu liên kết", "5"), stat("Lần kiểm tra gần nhất", "21:40", "28/11/2026 · 4,2 giây"), cls="g4"),
                 f, table(["BRQ", "FR", "CMP", "SCR", "TSK", "TC"], rows, caption="Hiện 5 trên 11 yêu cầu của giai đoạn 4", rowcls={2: "flag", 4: "flag"}))


@screen("SCR-14", err="ERR-PRJ-06",
        empty=("Không tìm thấy mã", "Không có mã nào khớp trong dự án. Kiểm tra lại định dạng, ví dụ FR-S4-09 hoặc SCR-50.", None))
def scr14(c):
    c.head("Nhập một mã bất kỳ để xem nó sinh ra từ đâu và kéo theo những gì.", c.link("Tạo CR từ mã này", "SCR-16", cls="btn primary"))
    q = toolbar(field("Mã cần tra", "search", "FR-S4-09", ph="FR-S4-09"), btn("Tra cứu", "primary"))
    info = card("FR-S4-09", kv([("Loại", t("Yêu cầu chức năng")), ("Nội dung", "Người dùng ghi nhận xét trên từng màn hình của prototype. Mỗi nhận xét có trạng thái: Mới, Đã sửa, Chuyển thành CR, Không sửa"),
                              ("Khai báo tại", c.link("Mở vị trí khai báo", "SCR-07", "SRS-04 · mục 4", cls="")), ("Trạng thái", badge("Còn hiệu lực", "green")), ("Pha", "2")]))
    up = card("Tầng trên", table(["Mã", "Loại", "Nội dung", "Tài liệu"], [[code("BRQ-S4-19"), "BRQ", "Người dùng ghi nhận xét trên từng màn hình của prototype", "BRD-04"],
                                                                        [code("BRQ-S4-01"), "BRQ " + t("cha"), "Thiết kế giao diện và prototype từ SRS", "BRD tổng quan"], [code("BO-02"), "BO", "Giảm làm lại do hiểu sai yêu cầu", "BRD tổng quan"]]), flush=True)
    down = card("Tầng dưới", table(["Mã", "Loại", "Nội dung", "Tài liệu"], [[code("CMP-24"), "CMP", "Gói giai đoạn 4", "TSD"], [code("SCR-50"), "SCR", "Prototype và nhận xét", "SRS-04"],
                                                                          [code("TSK-0137"), "TSK", "Nhận xét trên prototype: lưu và xử lý", t("Kế hoạch đợt 3")], [code("TC-0214"), "TC", "Ghi nhận xét trống bị từ chối với ERR-S4-02", t("Bảng test case")]]), flush=True)
    return stack(q, info, grid(up, down, cls="g2"), card("Yêu cầu thay đổi liên quan", table(["CR", "Tiêu đề", "Trạng thái"], [[c.clink("CR-0007", "SCR-16"), "Thêm nhãn phân loại cho nhận xét trên prototype", crst("Đang thực hiện")]]), flush=True))


@screen("SCR-15", err="ERR-PRJ-06",
        empty=("Chưa có yêu cầu thay đổi nào", "Tạo CR khi cần sửa một tài liệu đã ký. Hệ thống tự tìm các tài liệu và cổng bị tác động.", ("Tạo CR", "SCR-16")))
def scr15(c):
    c.head("CR là cách duy nhất để sửa tài liệu đã ký mà không làm mất chữ ký ngoài ý muốn.", c.link("Tạo CR", "SCR-16", cls="btn primary"))
    rows = [[c.clink("CR-0007", "SCR-16", "Mở CR"), "Thêm nhãn phân loại cho nhận xét trên prototype", codes("FR-S4-09, SCR-50"), crst("Đang thực hiện"), "2, 4", "Thu Hà", "28/11/2026"],
            [code("CR-0006"), "Tăng phiên bản ở bước nộp thay vì khi ký", codes("FR-DOC-07"), crst("Đã đóng"), "2", "Minh An", "25/11/2026"],
            [code("CR-0005"), "Không lưu đăng nhập thuê bao Claude", codes("FR-AIC-03, SCR-20, API-01"), crst("Đã đóng"), "2", "Minh An", "25/11/2026"],
            [code("CR-0004"), "Cho phép ký thay khi người ký vắng mặt", codes("FR-GAT-09"), crst("Từ chối"), "", "Thu Hà", "22/11/2026"]]
    return stack(tabs([("Tất cả", 7), ("Mới", 0), ("Đang thực hiện", 1), ("Đã đóng", 5), ("Từ chối", 1)], 0, "Lọc theo trạng thái"),
                 table(["Mã", "Tiêu đề", "Mã bị thay đổi", "Trạng thái", "Cổng mở lại", "Người tạo", "Ngày tạo"], rows, caption="Hiện 4 trên 7 CR"))


@screen("SCR-16", sk="form", err="ERR-CHG-01",
        empty=("CR chưa có dòng tác động", "Chọn ít nhất một mã bị thay đổi để hệ thống tìm tài liệu và cổng bị tác động.", None))
def scr16(c):
    c.head("CR-0007 · tạo bởi Thu Hà ngày 28/11/2026 từ nhận xét #12 trên SCR-50", row(crst("Đang thực hiện"), c.link("Về danh sách CR", "SCR-15")),
           title="Chi tiết CR", crumbs=[c.link("Danh sách CR", "SCR-15", cls=""), "CR-0007"])
    f = card("Nội dung thay đổi", form(
        field("Tiêu đề", value="Thêm nhãn phân loại cho nhận xét trên prototype", req=True, srs=True),
        field("Mô tả thay đổi", "textarea", "Đơn vị nghiệp vụ muốn lọc nhận xét theo loại. Thêm trường «Nhãn» (Giao diện, Nội dung, Luồng) vào bảng trường của SCR-50 và thêm FR-S4-14.", req=True, srs=True, hint="10 đến 5.000 ký tự."),
        field("Mã bị thay đổi", "multi", ["FR-S4-09", "SCR-50"], req=True, srs=True, ph="Tìm theo mã", hint="Ít nhất 1 mã còn hiệu lực.")))
    imp = card("Danh sách tác động", table(["Đối tượng", "Loại", "Vì sao bị tác động", "Trạng thái", ""], [
        ["SRS-04 0.1", t("Tài liệu"), "Khai báo FR-S4-09, SCR-50", badge("Cần cập nhật", "yellow"), c.link("Mở tài liệu", "SCR-07", cls="btn sm")],
        ["Cổng 2", t("Cổng"), "SRS-04 thuộc cổng 2", badge("Mở lại", "yellow"), c.link("Mở giai đoạn", "SCR-06", cls="btn sm")],
        ["prototype/SCR-50", t("Thiết kế"), "Thiết kế của SCR-50", badge("Cần cập nhật", "yellow"), ""],
        ["TC-0214", "TC", "Kiểm FR-S4-09", badge("Thêm tay", "gray"), btn("Bỏ dòng", "subtle", sm=True)]])
        + '<div class="card-b">' + form(field("Lý do thêm hoặc bớt dòng tác động", value="TC-0214 kiểm ô nhận xét, cần thêm bước chọn nhãn", srs=True, hint="Bắt buộc với dòng sửa tay: 5 đến 500 ký tự.")) + "</div>", flush=True)
    dec = card("Quyết định", form(
        kv([("Người duyệt", "Minh An · " + t("Trưởng nhóm BA")), ("Thời điểm duyệt", "28/11/2026 21:40")]),
        field("Lý do từ chối", "textarea", "", srs=True, hint="Bắt buộc khi từ chối: 10 đến 2.000 ký tự."),
        actions=btn("Duyệt", "primary") + btn("Từ chối", "danger")))
    hist = card("Tiến trình", timeline([("blue", t("Tạo CR"), "28/11/2026 21:05 · Thu Hà", ""), ("green", t("Duyệt"), "28/11/2026 21:40 · Minh An", ""),
                                        ("yellow", t("Cổng 2 chuyển sang Mở lại"), "28/11/2026 21:40", ""), ("gray", t("Chờ: cổng 2 về Đã ký để đóng CR"), "", "")]))
    return split(stack(f, imp), stack(dec, hist))


@screen("SCR-17", sk="dash", err="ERR-PRJ-06",
        empty=("Chưa có lần chạy tác tử nào", "Báo cáo lấy số liệu từ các lần chạy tác tử. Số liệu có từ lần chạy đầu tiên.", ("Xem tiến độ tác tử", "SCR-22")))
def scr17(c):
    c.head("Thời gian và lượng sử dụng ghi từ mỗi lần chạy tác tử. Chi phí chỉ tính cho kết nối bằng khóa API, theo bảng giá đã cấu hình.",
           btn("Xuất XLSX") + c.link("Sửa bảng giá", "SCR-20"))
    rows = [["1. " + t("Thị trường và BRD"), "14", "3 giờ 12 phút", "4,81", "0,62", "21,40"], ["2. " + t("Nghiệp vụ và SRS"), "37", "9 giờ 05 phút", "15,20", "2,31", "71,05"],
            ["3. " + t("Kỹ thuật: TSD, DDD"), "22", "6 giờ 40 phút", "11,02", "1,74", "52,90"], ["4. " + t("UI/UX và prototype"), "19", "5 giờ 28 phút", "8,45", "2,96", "58,12"],
            ["5. " + t("Lập trình"), "96", "31 giờ 15 phút", "62,30", "9,88", "301,77"], ["6. " + t("Kiểm thử SIT, UAT"), "41", "8 giờ 02 phút", "12,74", "1,90", "55,63"]]
    by_agent = table(["Loại tác tử", "Số lần chạy#", "Thời gian chạy#", "Tỷ lệ kết quả được nhận#"], [[t("Tác tử soạn"), "148", "44 giờ 10 phút", "86 %"], [t("Tác tử review"), "52", "9 giờ 31 phút", "100 %"],
                                                                                                    [t("Tác tử code"), "96", "31 giờ 15 phút", "79 %"], [t("Tác tử dịch"), "29", "2 giờ 46 phút", "97 %"]])
    return stack(grid(stat("Tổng thời gian tác tử", "63 giờ 42 phút", "229 lần chạy"), stat("Token vào", "114,5 triệu"), stat("Token ra", "19,4 triệu"), stat("Chi phí ước tính", "560,87 USD", "theo bảng giá ngày 20/11/2026"), cls="g4"),
                 card("Theo giai đoạn", table(["Giai đoạn", "Số lần chạy#", "Thời gian chạy#", "Token vào (triệu)#", "Token ra (triệu)#", "Chi phí (USD)#"], rows), flush=True),
                 card("Theo loại tác tử", by_agent, flush=True))


@screen("SCR-18", sk="dash", err="ERR-PRJ-06",
        empty=("Chưa có lần nộp nào vào cổng", "Báo cáo có số liệu sau lần nộp đầu tiên vào một cổng.", ("Về tổng quan dự án", "SCR-04")))
def scr18(c):
    c.head("Tỷ lệ qua cổng lần đầu cho biết tài liệu do tác tử soạn đạt tới đâu trước khi con người sửa.", btn("Xuất XLSX"))
    rows = [["1", "3", "1", "0", badge("Không", "gray"), gate("Đã ký")], ["2", "4", "2", "1", badge("Không", "gray"), gate("Mở lại")], ["3", "1", "0", "0", badge("Có", "green"), gate("Đã ký")],
            ["4", "2", "1", "0", badge("Không", "gray"), gate("Đã ký")], ["5", "2", "0", "1", badge("Không", "gray"), gate("Đã ký")], ["6", "1", "0", "0", badge("Có", "green"), gate("Đã ký")],
            ["7", "1", "1", "0", "", gate("Đang soạn")], ["8", "1", "0", "0", "", gate("Chờ ký")]]
    return stack(grid(stat("Qua cổng lần đầu", "2 / 6", "33 % số cổng đã ký"), stat("Tổng số lần nộp", "15"), stat("Máy kiểm không đạt", "5", "lần nộp"), stat("Bị người ký trả lại", "2", "lần"), cls="g4"),
                 table(["Cổng#", "Số lần nộp#", "Máy kiểm không đạt#", "Số lần trả lại#", "Qua lần đầu", "Trạng thái"], rows),
                 row(c.link("Xem lịch sử hồ sơ ký", "SCR-12")))


def gate(s):
    from screens.core_a import gate as g
    return g(s)


@screen("SCR-19", err="ERR-PRJ-06",
        empty=("Chưa có người dùng nào", "Người dùng cục bộ được tạo ở bước thiết lập lần đầu.", None))
def scr19(c):
    c.head("Quyền hệ thống quyết định thao tác được làm. Vai trò ký quyết định cổng nào người đó được ký.", btn("Thêm người dùng", "primary"))
    def sel(v):
        return field("Quyền hệ thống", "checks", v, ["Quản trị dự án", "Người soạn", "Người ký", "Người xem"], srs=True)
    rows = [["Minh An", sel(["Quản trị dự án", "Người soạn", "Người ký"]), field("Vai trò ký", "multi", ["Chủ sản phẩm", "Trưởng nhóm BA", "Trưởng thiết kế", "Vận hành"], srs=True), badge("Đang dùng", "green")],
            ["Thu Hà", sel(["Người soạn", "Người ký"]), field("Vai trò ký", "multi", ["Đơn vị nghiệp vụ"], srs=True), badge("Chỉ ghi tên", "gray")],
            ["Quốc Bảo", sel(["Người ký"]), field("Vai trò ký", "multi", ["Trưởng nhóm kiểm thử", "An toàn thông tin"], srs=True), badge("Chỉ ghi tên", "gray")]]
    return stack(alert("blue", "Bản cài đặt này có một người dùng cục bộ", "Người dùng khác chỉ để ghi tên vào vai trò ký. Đăng nhập nhiều người sẽ có ở pha sau."),
                 table(["Người dùng", "Quyền hệ thống", "Vai trò ký", "Tình trạng"], rows), row(btn("Lưu thay đổi", "primary")))


@screen("SCR-20", sk="form", narrow=True, err="ERR-AIC-02",
        empty=("Chưa cấu hình kết nối Claude", "Chưa chạy được tác tử nào. Chọn cách kết nối và ít nhất một mô hình.", None))
def scr20(c):
    c.head("SDLC Studio gọi Claude qua Claude Code đã cài trên máy này. Dữ liệu dự án chỉ gửi tới các mô hình trong danh sách dưới đây.", btn("Lưu kết nối", "primary"))
    conn = card("Cách kết nối", form(
        field("Cách kết nối", "radio", "Tài khoản thuê bao", ["Tài khoản thuê bao", "Khóa API"], req=True, srs=True),
        field("Trạng thái đăng nhập Claude Code", "static", badge("Đã đăng nhập", "green") + f'<span class="dim">{t("Kiểm tra gần nhất")}: 28/11/2026 21:02</span>' + btn("Kiểm tra", sm=True), srs=True,
              hint="SDLC Studio không nhận và không lưu thông tin đăng nhập. Nếu chưa đăng nhập, mở Claude Code và chạy lệnh đăng nhập."),
        field("Khóa API", "password", "", srs=True, ph="Đã lưu: •••• 7f3a", hint="Chỉ dùng khi chọn khóa API. Khóa nằm trong kho bí mật của hệ điều hành, không ghi vào repo hay nhật ký.")))
    models = card("Mô hình", form(
        field("Danh sách mô hình được dùng", "checks", ["Claude Opus", "Claude Sonnet"], ["Claude Opus", "Claude Sonnet", "Claude Haiku"], req=True, srs=True, hint="Ít nhất 1 mô hình."),
        table(["Giai đoạn", "Tác tử soạn", "Tác tử review"], [[f"{t('Giai đoạn')} {i}",
              field("Mô hình cho tác tử soạn, tác tử review của từng giai đoạn", "select", "Claude Opus", ["Claude Opus", "Claude Sonnet"], srs=True),
              field("Mô hình cho tác tử soạn, tác tử review của từng giai đoạn", "select", "Claude Sonnet", ["Claude Opus", "Claude Sonnet"], srs=True)] for i in (1, 2)],
              caption="Hiện 2 trên 8 giai đoạn")))
    price = card("Bảng giá của kết nối API", form(
        table(["Mô hình", "Đơn giá vào (mỗi triệu token)", "Đơn giá ra (mỗi triệu token)"], [
            [m, field("Đơn giá vào, đơn giá ra theo mô hình", "number", a, srs=True), field("Đơn giá vào, đơn giá ra theo mô hình", "number", b, srs=True)] for m, a, b in [("Claude Opus", "5.0000", "25.0000"), ("Claude Sonnet", "3.0000", "15.0000")]]),
        field("Đơn vị tiền", value="USD", srs=True, hint="3 ký tự. Bảng giá chỉ dùng để ước tính chi phí.")))
    return stack(conn, models, price)


@screen("SCR-21", err="ERR-PRJ-06",
        empty=("Chưa cài gói miền nào", "Gói miền cung cấp template, bảng thuật ngữ và kiểm tra bổ sung. Cài gói miền bằng dòng lệnh.", None))
def scr21(c):
    c.head("Gói miền quyết định template tài liệu, thuật ngữ chuẩn và các kiểm tra bổ sung của dự án. Gói được chọn khi tạo dự án.")
    info = card("Gói đang dùng", kv([("Tên gói", "Phần mềm chung"), ("Phiên bản", "1.0.0"), ("Ngôn ngữ", "VI, EN"), ("Nguồn", code("packs/software-general"))]))
    tpl = table(["Template", "Loại tài liệu", "Định dạng xuất"], [[code("brd@1"), "BRD", "DOCX, HTML"], [code("srs@1"), "SRS", "DOCX, HTML, XLSX"], [code("tsd@1"), "TSD", "DOCX, HTML"], [code("uiux@1"), t("Thuyết minh UI/UX"), "HTML"]])
    gl = table(["Thuật ngữ chuẩn", "Tiếng Anh", "Không dùng"], [["ký duyệt", "sign-off", "phê chuẩn, chấp thuận"], ["cổng", "gate", "chốt chặn"], ["tác tử", "agent", "bot, trợ lý"], ["yêu cầu thay đổi", "change request", "đề nghị sửa"]])
    vg = table(["Từ mơ hồ", "Gợi ý viết lại"], [["nhanh", "Nêu thời gian và điều kiện đo"], ["thân thiện", "Nêu tiêu chí kiểm được"], ["phù hợp", "Nêu điều kiện cụ thể"]])
    return stack(info, tabs([("Template", 9), ("Bảng thuật ngữ", 64), ("Từ mơ hồ", 38), ("CHK bổ sung", 0)], 0, "Nội dung gói miền"),
                 card("Template", tpl, flush=True), grid(card("Bảng thuật ngữ", gl, flush=True), card("Danh mục từ mơ hồ", vg, flush=True), cls="g2"))


@screen("SCR-22", err="ERR-AIC-05",
        empty=("Chưa có lần chạy tác tử nào", "Chạy tác tử từ không gian làm việc của một giai đoạn. Tiến độ từng bước hiện ở đây.", ("Về không gian giai đoạn", "SCR-06")))
def scr22(c):
    c.head("Mỗi đơn vị công việc tác tử làm xong là một commit. Dừng tác tử không để lại tệp dở.")
    run = card("Đang chạy: tác tử soạn hạ tầng · giai đoạn 7", stack(
        row(badge("Đang chạy", "violet"), f'<span class="dim">{t("Bắt đầu")} 21:12 · Claude Opus · {t("đã chạy")} 28 {t("phút")}</span>'), prog(62, "violet"),
        timeline([("green", t("Đọc TSD và mô tả hạ tầng hiện có"), "21:12", ""), ("green", t("Soạn mô tả môi trường staging") + " · " + code("commit 9d1e2aa"), "21:25", ""),
                  ("violet", t("Đang soạn quy trình triển khai (bước 3 trên 5)"), "21:38", ""), ("gray", t("Soạn kế hoạch rollback"), "", "")])),
        extra=c.btn("Dừng", "danger", verb="dừng"))
    rows = [["#229", t("Tác tử phân tích"), "2", "28/11/2026 20:15", "12 phút", badge("Hoàn tất", "green"), "3", c.link("Xem tài liệu", "SCR-07", cls="btn sm")],
            ["#228", t("Tác tử review"), "2", "28/11/2026 19:02", "4 phút", badge("Hoàn tất", "green"), "0", c.link("Xem kết quả CHK", "SCR-10", cls="btn sm")],
            ["#227", t("Tác tử code"), "5", "27/11/2026 15:40", "31 phút", badge("Đã dừng", "gray"), "2", ""],
            ["#226", t("Tác tử dịch"), "2", "27/11/2026 11:40", "6 phút", badge("Lỗi", "red"), "0", ""]]
    return stack(run, card("Đã chạy", table(["Lần chạy", "Tác tử", "Giai đoạn#", "Bắt đầu", "Thời gian#", "Kết quả", "Số commit#", ""], rows), extra=c.link("Xem báo cáo thời gian và chi phí", "SCR-17", cls="btn sm"), flush=True))


@screen("SCR-23", err="ERR-PRJ-06",
        empty=("Chưa chạy bộ đề đánh giá", "Bộ đề đo chất lượng đầu ra của tác tử trên các bài toán mẫu. Chạy lần đầu để có mốc so sánh.", None))
def scr23(c):
    c.head("So điểm giữa các lần chạy để biết một thay đổi về skill, template hay mô hình làm kết quả tốt lên hay xấu đi.", btn("Chạy bộ đề đánh giá", "primary"))
    rows = [["1. " + t("Thị trường và BRD"), "12", "92 %", "92 %", badge("Không đổi", "gray")], ["2. " + t("Nghiệp vụ và SRS"), "18", "89 %", "94 %", badge("Tăng 5 điểm", "green")],
            ["3. " + t("Kỹ thuật: TSD, DDD"), "10", "90 %", "90 %", badge("Không đổi", "gray")], ["4. " + t("UI/UX và prototype"), "8", "88 %", "75 %", badge("Giảm 13 điểm", "red")]]
    runs = table(["Lần chạy", "Thời điểm", "Commit", "Mô hình", "Số bài#", "Điểm chung#"], [["#14", "28/11/2026 18:30", code("2bc4482"), "Claude Opus", "48", "88 %"], ["#13", "25/11/2026 09:10", code("fbaf7bc"), "Claude Opus", "48", "90 %"]])
    return stack(grid(stat("Lần chạy gần nhất", "#14", "28/11/2026 18:30"), stat("Điểm chung", "88 %", "lần trước 90 %"), stat("Bài không đạt", "6", "trên 48 bài"), cls="g4"),
                 card("So sánh lần #14 với lần #13", table(["Giai đoạn", "Số bài#", "Lần #13#", "Lần #14#", "Thay đổi"], rows, rowcls={3: "bad"}), flush=True),
                 card("Các lần chạy", runs, flush=True))
