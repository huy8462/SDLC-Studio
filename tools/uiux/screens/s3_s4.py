"""SCR-39 đến SCR-52: giai đoạn 3 (TSD, DDD) và giai đoạn 4 (UI/UX, prototype)."""
import json
from gen import screen, OUT, SCR, SCREENS
from ui import *


@screen("SCR-39", err="ERR-S3-02", err_detail="«PostgreSQL» đang thuộc cả «Bắt buộc dùng» và «Không được dùng».",
        empty=("Chưa có ràng buộc kỹ thuật nào", "Khai báo công nghệ bắt buộc dùng, không được dùng và hạ tầng sẵn có trước khi tác tử nêu phương án kiến trúc.", None))
def scr39(c):
    w = c.can("sửa")
    c.head("Tác tử kiến trúc chỉ đề xuất phương án nằm trong các ràng buộc này và cảnh báo khi một phương án chạm công nghệ bị cấm.", c.link("Sang so sánh phương án", "SCR-40", cls="btn primary"))
    add = card("Thêm ràng buộc", form(fgrid(
        field("Loại", "radio", "Bắt buộc dùng", ["Bắt buộc dùng", "Không được dùng", "Sẵn có"], req=True, srs=True, ro=not w),
        field("Tên công nghệ hoặc hạ tầng", value="", req=True, srs=True, ro=not w, hint="1 đến 100 ký tự."),
        field("Phiên bản", value="", srs=True, ro=not w), field("Ghi chú", value="", srs=True, ro=not w)), actions=c.btn("Thêm ràng buộc", "primary", verb="sửa")))
    def tb(rows):
        return table(["Tên công nghệ hoặc hạ tầng", "Phiên bản", "Ghi chú", ""], [r + [c.btn("Xóa", "subtle", verb="sửa", sm=True)] for r in rows])
    return stack(add, card("Bắt buộc dùng", tb([["Claude Code", "bản do người dùng cài", "Mọi lời gọi Claude đi qua đây (ADR-006)"], ["git", "2.40 trở lên", "Nguồn sự thật duy nhất"]]), flush=True),
                 card("Không được dùng", tb([["Dịch vụ do dự án SDLC Studio vận hành", "", "NFR-03"], ["Mô hình ngoài Claude", "", "NFR-01"]]), flush=True),
                 card("Sẵn có", tb([["Node.js", "22 LTS", "Máy của chủ sản phẩm"], ["Windows 11", "", "Máy tham chiếu"]]), flush=True))


@screen("SCR-40", err="ERR-S3-04",
        empty=("Chưa có phương án kiến trúc", "Chạy tác tử kiến trúc để nêu ít nhất hai phương án và đánh giá theo từng NFR.", ("Mở ràng buộc kỹ thuật", "SCR-39")))
def scr40(c):
    w = c.can("chọn")
    c.head("Mỗi phương án được chấm theo từng NFR kèm lý do. Lựa chọn của bạn được ghi thành một ADR.", c.link("Xem ADR", "SCR-41"))
    def m(v, why):
        cls = {"Đáp ứng": "cell-ok", "Một phần": "cell-part", "Không": "cell-no"}[v]
        return f'<div class="{cls}"><strong>{t(v)}</strong><br><span>{e(why)}</span></div>'
    cmp_ = table(["NFR", "A. Monolith cục bộ theo mô-đun", "B. Ứng dụng máy bàn", "C. Dịch vụ web nhiều người thuê"], [
        [code("NFR-03") + " " + t("Cài trong hạ tầng người dùng"), m("Đáp ứng", "Một tiến trình, một lệnh cài"), m("Đáp ứng", "Gói cài theo hệ điều hành"), m("Không", "Cần máy chủ do dự án vận hành")],
        [code("NFR-16") + " " + t("Khả năng cài đặt"), m("Đáp ứng", "Dưới 10 lệnh"), m("Một phần", "Phải ký gói cho 3 hệ điều hành"), m("Đáp ứng", "Không cần cài")],
        [code("NFR-19") + " " + t("Lõi tách khỏi giao diện"), m("Đáp ứng", "Lõi là thư viện, web và dòng lệnh cùng gọi"), m("Một phần", "Lõi dính vào vỏ ứng dụng"), m("Đáp ứng", "API riêng")]])
    pc = grid(card("A. Monolith cục bộ theo mô-đun", kv([("Ưu điểm", "Ít thành phần, một người bảo trì được"), ("Nhược điểm", "Chưa phục vụ nhiều người cùng lúc")])),
              card("C. Dịch vụ web nhiều người thuê", kv([("Ưu điểm", "Không cần cài"), ("Nhược điểm", "Trái NFR-03")]) + alert("red", "Phương án chạm ràng buộc «Không được dùng»", "Dịch vụ do dự án SDLC Studio vận hành")), cls="g2")
    pick = card("Chọn phương án", form(field("Phương án được chọn", "radio", "A. Monolith cục bộ theo mô-đun", ["A. Monolith cục bộ theo mô-đun", "B. Ứng dụng máy bàn", "C. Dịch vụ web nhiều người thuê"], req=True, srs=True, ro=not w),
                                       field("Lý do chọn", "textarea", "Đáp ứng mọi NFR bắt buộc với ít thành phần nhất; hợp với đội một người.", req=True, srs=True, ro=not w, hint="10 đến 2.000 ký tự; ghi vào phần «quyết định» của ADR."),
                                       actions=c.link("Chọn và tạo ADR", "SCR-41", cls="btn primary", ok=w)))
    return stack(card("Bảng so sánh theo NFR", cmp_, flush=True), pc, pick)


@screen("SCR-41", err="ERR-PRJ-06",
        empty=("Chưa có ADR nào", "ADR được tạo khi bạn chọn một phương án kiến trúc.", ("Mở so sánh phương án", "SCR-40")))
def scr41(c):
    c.head("Mỗi quyết định kiến trúc là một ADR: bối cảnh, các phương án, quyết định và hệ quả. ADR bị thay thế vẫn giữ lại để tra.", c.link("Xem sơ đồ kiến trúc", "SCR-42"))
    lst = table(["Mã", "Tiêu đề", "Trạng thái", "Ngày"], [[code("ADR-001"), "Monolith cục bộ theo mô-đun", badge("Đã chấp nhận", "green"), "25/11/2026"], [code("ADR-006"), "Gọi Claude qua Claude Code do người dùng cài", badge("Đã chấp nhận", "green"), "25/11/2026"],
                                                         [code("ADR-010"), "React, Vite và Mantine cho giao diện", badge("Đã chấp nhận", "green"), "25/11/2026"], [code("ADR-004"), "Lưu hồ sơ ký trong cơ sở dữ liệu SQLite", badge("Bị thay thế", "gray"), "24/11/2026"]])
    det = card("ADR-010: React, Vite và Mantine cho giao diện", kv([("Trạng thái", badge("Đã chấp nhận", "green")), ("Bối cảnh", "Giao diện có nhiều bảng và biểu mẫu; NFR-18 đòi khả năng truy cập; một người bảo trì."),
        ("Phương án", "Mantine; MUI; tự viết thành phần"), ("Quyết định", "Mantine: có sẵn bảng, biểu mẫu, hỗ trợ bàn phím và trình đọc màn hình; giấy phép MIT."),
        ("Hệ quả", "Bộ quy chuẩn giao diện của giai đoạn 4 đặt tên theo chủ đề của Mantine."), ("Yêu cầu liên quan", codes("NFR-17, NFR-18, CMP-16")), ("Thay thế", t("Không"))]))
    return split(stack(tabs([("Đã chấp nhận", 21), ("Đề xuất", 0), ("Bị thay thế", 1)], 0, "Trạng thái ADR"), lst), det, wide=True)


@screen("SCR-42", err="ERR-PRJ-06",
        empty=("Chưa có sơ đồ kiến trúc", "Tác tử kiến trúc vẽ sơ đồ và lập bảng thành phần sau khi phương án được chọn.", ("Mở so sánh phương án", "SCR-40")))
def scr42(c):
    c.head("Ba mức sơ đồ: ngữ cảnh, khối triển khai, thành phần. Bảng CMP nêu trách nhiệm của từng thành phần.", c.link("Xem bảng gán yêu cầu", "SCR-43"))
    fig = diagram([[("u", "Người dùng", "alt", "trình duyệt"), ("w", "Giao diện web", "", "React, Mantine"), ("s", "Máy chủ cục bộ", "", "Fastify"), ("c", "Lõi", "ok", "kiểm tra, cổng")],
                   [("cli", "Lệnh sdlc", "alt"), ("cc", "Claude Code", "warn", "tiến trình ngoài"), ("g", "Repo git", "ok", "nguồn sự thật"), ("b", "Trình duyệt máy", "warn", "chụp ảnh, a11y")]],
                  links=[("u", "w"), ("w", "s"), ("s", "c"), ("cli", "cc"), ("c", "b"), ("s", "g")], title="Sơ đồ khối triển khai")
    cmp_ = table(["Mã", "Thành phần", "Trách nhiệm", "Thư mục", "Pha#"], [[code("CMP-16"), "Giao diện web", "Hiển thị 77 màn hình", code("packages/web"), "0"], [code("CMP-19"), "Tự động hóa trình duyệt", "Chụp ảnh, kiểm tra khả năng truy cập", code("packages/core/browser"), "1"],
                                                                         [code("CMP-24"), "Gói giai đoạn 4", "Bộ quy chuẩn, luồng, prototype, nhận xét", code("packages/stages/s4"), "2"]])
    tech = table(["Công nghệ", "Phiên bản", "Giấy phép", "Dùng cho"], [["Mantine", "8", "MIT", "Thư viện thành phần giao diện"], ["Fastify", "5", "MIT", "Máy chủ cục bộ"], ["Playwright", "1", "Apache-2.0", "Tự động hóa trình duyệt"]])
    return stack(tabs(["Mức 1: ngữ cảnh", "Mức 2: khối triển khai", "Mức 3: thành phần"], 1, "Mức sơ đồ"), fig, card("Thành phần (CMP)", cmp_, flush=True), card("Công nghệ", tech, flush=True))


@screen("SCR-43", err="ERR-PRJ-06",
        empty=("Chưa gán yêu cầu vào thành phần", "Bảng gán được lập khi tác tử kiến trúc soạn TSD.", ("Xem sơ đồ kiến trúc", "SCR-42")))
def scr43(c):
    w = c.can("sửa")
    c.head("Mỗi FR và NFR phải nằm ở ít nhất một CMP, và mỗi CMP phải có ít nhất một yêu cầu. Cổng 3 chặn khi còn ô trống.", row(badge("1 yêu cầu chưa gán", "red"), c.btn("Lưu bảng gán", "primary", verb="sửa")))
    def x(v):
        return f'<input type="checkbox" aria-label="{t("Gán")}"{" checked" if v else ""}{"" if w else " disabled"}>'
    rows = [[code("FR-S4-01"), x(0), x(0), x(1)], [code("FR-S4-07"), x(0), x(1), x(1)], [code("FR-S4-08"), x(0), x(1), x(1)], [code("FR-S4-14"), x(0), x(0), x(0)], [code("NFR-18"), x(1), x(1), x(0)]]
    return stack(grid(stat("Yêu cầu đã gán", "232 / 233"), stat("Yêu cầu chưa gán", "1", "FR-S4-14"), stat("CMP chưa có yêu cầu", "0", "trên 28 CMP"), cls="g4"),
                 table(["Yêu cầu", "CMP-16 Giao diện web", "CMP-19 Tự động hóa trình duyệt", "CMP-24 Gói giai đoạn 4"], rows, caption="Hiện 5 yêu cầu và 3 trên 28 CMP", rowcls={3: "bad"}),
                 row(c.link("Xem mô hình dữ liệu", "SCR-44")))


@screen("SCR-44", err="ERR-PRJ-06",
        empty=("Chưa có mô hình dữ liệu", "Mô hình dữ liệu được lập khi tác tử thiết kế chi tiết soạn DDD.", ("Xem bảng gán yêu cầu", "SCR-43")))
def scr44(c):
    c.head("Thực thể, thuộc tính và nơi lưu. Với SDLC Studio, nơi lưu là tệp trong repo chứ không phải bảng cơ sở dữ liệu.", c.link("Xem đặc tả API", "SCR-45"))
    fig = diagram([[("t", "DesignTokens", "", "tokens.json"), ("a", "TokensApproval", "alt"), ("f", "ScreenFlow", "", "flows.yaml")], [("d", "ScreenDesign", "", "screens.yaml"), ("s", "Screenshot", "alt"), ("m", "DesignComment", "alt")]],
                  links=[("t", "a", "1 : 0..1"), ("d", "s", "1 : n"), ("f", "d"), ("d", "m", "1 : n")], title="Sơ đồ quan hệ thực thể của giai đoạn 4")
    attr = table(["Thuộc tính", "Kiểu", "Bắt buộc", "Ràng buộc", "Mô tả"], [[code("scr"), "code", "M", "", "Mã SCR"], [code("content"), "text", "M", "5..2.000 ký tự (ERR-S4-02)", "Nội dung"],
                                                                           [code("status"), "enum[new, fixed, to_cr, wont_fix]", "M", "", "Trạng thái"], [code("wontFixReason"), "string", "O", "Bắt buộc khi wont_fix", "Lý do không sửa"]])
    use = table(["Nơi sử dụng", "Loại"], [[code("GET /projects/{projectId}/s4/comments"), t("Điểm cuối")], [code("SCR-50"), t("Màn hình")], [code("CHK-S4-07"), t("Kiểm tra của cổng")]])
    return stack(fig, grid(card("Thuộc tính của DesignComment", attr, flush=True), card("Nơi sử dụng", use, flush=True), cls="g2"))


@screen("SCR-45", err="ERR-S3-03", err_detail="openapi.yaml dòng 1.204: thiếu khóa «responses».",
        empty=("Chưa có đặc tả API chi tiết", "Tác tử thiết kế chi tiết soạn đặc tả API từ danh mục API của SRS.", ("Xem mô hình dữ liệu", "SCR-44")))
def scr45(c):
    w = c.can("tạo cr")
    c.head("Đặc tả API chi tiết được đối chiếu với danh mục API và mã lỗi của SRS. Khác biệt phải được giải quyết bằng sửa đặc tả hoặc CR trên SRS.", row(badge("2 khác biệt", "red"), btn("Chạy đối chiếu")))
    ep = table(["Phương thức và đường dẫn", "Thao tác", "SCR", "FR", "Mã lỗi"], [[code("GET /projects/{projectId}/s4/comments"), "listDesignComments", code("SCR-50"), code("FR-S4-09"), ""],
                                                                              [code("POST /projects/{projectId}/s4/comments"), "addDesignComment", code("SCR-50"), code("FR-S4-09"), code("ERR-S4-02")],
                                                                              [code("POST /projects/{projectId}/s4/capture"), "captureScreens", codes("SCR-51, SCR-52"), codes("FR-S4-07, FR-S4-08"), code("ERR-S4-04")]])
    diff = table(["Đối tượng", "Trong SRS", "Trong đặc tả chi tiết", "Loại khác biệt", ""], [
        [code("FR-S4-14"), "Nhận xét có nhãn phân loại", "addDesignComment không có trường nhãn", badge("Thiếu ở đặc tả", "red"), btn("Mở đặc tả", sm=True)],
        [code("ERR-S4-04"), "Bỏ qua màn hình, tiếp tục màn hình sau", "captureScreens dừng ở lỗi đầu tiên", badge("Lệch hành vi", "yellow"), c.link("Tạo CR trên SRS", "SCR-16", cls="btn sm", ok=w)]], rowcls={0: "bad", 1: "flag"})
    return stack(grid(stat("Điểm cuối", "170"), stat("Tích hợp", "13"), stat("Khác biệt với SRS", "2"), cls="g4"), card("Điểm cuối theo mã API", ep, flush=True), card("Khác biệt với SRS", diff, flush=True), row(c.link("Xem mô hình mối đe dọa", "SCR-46")))


@screen("SCR-46", err="ERR-PRJ-06",
        empty=("Chưa có mô hình mối đe dọa", "Tác tử kiến trúc lập bảng tài sản, ranh giới tin cậy và mối đe dọa khi soạn TSD.", ("Xem sơ đồ kiến trúc", "SCR-42")))
def scr46(c):
    c.head("Mỗi mối đe dọa phải có ít nhất một biện pháp. Dòng chưa có biện pháp bị gắn cờ ở cổng 3.", badge("1 mối đe dọa chưa có biện pháp", "red"))
    assets = table(["Tài sản", "Ranh giới tin cậy", "Mức nhạy cảm"], [["Khóa API của Claude", "Kho bí mật của hệ điều hành", badge("Cao", "red")], ["Nội dung tài liệu dự án", "Repo trên máy người dùng", badge("Trung bình", "yellow")], ["Hồ sơ ký", "Lịch sử git", badge("Cao", "red")]])
    th = table(["Mã", "Mối đe dọa", "Tài sản", "Biện pháp", "Yêu cầu"], [
        ["T-01", "Khóa API lộ qua nhật ký hoặc repo", "Khóa API của Claude", "Chỉ hiện 4 ký tự cuối; quét bí mật trước mỗi commit", code("NFR-13")],
        ["T-04", "Máy khác trong mạng gọi máy chủ cục bộ", "Nội dung tài liệu dự án", "Chỉ nghe trên 127.0.0.1", code("NFR-14")],
        ["T-07", "Nội dung tài liệu chèn lệnh điều khiển tác tử", "Hồ sơ ký", "Tác tử không có quyền ký; chữ ký chỉ do người bấm", code("FR-GAT-09")],
        ["T-09", "Prototype tải tài nguyên từ mạng khi chụp ảnh", "Nội dung tài liệu dự án", '<span class="badge t-red">' + t("Chưa có biện pháp") + "</span>", ""]], rowcls={3: "bad"})
    return stack(card("Tài sản và ranh giới tin cậy", assets, flush=True), card("Mối đe dọa và biện pháp", th, flush=True), row(c.link("Về không gian giai đoạn", "SCR-06")))


# ---------------- Giai đoạn 4 ----------------

@screen("SCR-47", err="ERR-PRJ-06",
        empty=("Chưa có bộ quy chuẩn giao diện", "Tải nhận diện có sẵn nếu có, rồi để tác tử thiết kế soạn bộ quy chuẩn. Màn hình chỉ được thiết kế sau khi bộ quy chuẩn được duyệt.", None))
def scr47(c):
    w, a = c.can("sửa"), c.can("duyệt")
    tok = json.loads((OUT / "tokens.json").read_text(encoding="utf-8"))
    c.head("Mọi màn hình chỉ dùng giá trị có tên trong bộ này. Giai đoạn 5 dùng lại đúng tệp tokens.json.",
           row(badge("Đã duyệt", "green"), c.btn("Soạn lại bằng tác tử", verb="sửa"), c.btn("Duyệt bộ quy chuẩn", "primary", verb="duyệt"), c.link("Sang luồng màn hình", "SCR-48")))
    def sw(group):
        out = []
        for k, v in tok["color"][group].items():
            out.append(f'<div class="swatch"><span class="chip" style="background:var(--color-{group}-{k})"></span><span>{group}.{k}</span><span>{e(v["$value"])}</span></div>')
        return f'<div class="swatches">{"".join(out)}</div>'
    colors = card("Màu", stack(*[sw(g) for g in ("primary", "gray", "green", "red", "yellow", "violet")],
                               kv([("Nền trang", code("color.body")), ("Chữ chính", code("color.text")), ("Chữ phụ", code("color.dimmed")), ("Viền", code("color.border")), ("Tiêu điểm bàn phím", code("color.focus"))])))
    ty = card("Kiểu chữ", table(["Tên", "Cỡ", "Mẫu"], [[code(f"font-size.{k}"), e(v["$value"]), f'<span style="font-size:var(--font-size-{k})">{t("Cổng 4 chờ ký")} · FR-S4-01</span>'] for k, v in tok["typography"]["font-size"].items()]), flush=True)
    sp = card("Khoảng cách", table(["Tên", "Giá trị", "Mẫu"], [[code(f"spacing.{k}"), e(v["$value"]), f'<div class="spacebar" style="width:var(--spacing-{k})"></div>'] for k, v in tok["spacing"].items()]), flush=True)
    comp = card("Thành phần dùng lại", table(["Thành phần", "Mô tả", "Thành phần Mantine"], [[code(x["name"]), t(x["description"]), e(x["mantine"])] for x in tok["components"]]), flush=True)
    demo = card("Minh họa", stack(row(btn("Nút chính", "primary"), btn("Nút phụ"), btn("Nút nguy hiểm", "danger"), btn("Không có quyền", ok=False)),
                                  row(badge("Đã ký", "green"), badge("Chờ ký", "yellow"), badge("Đang soạn", "blue"), badge("Máy kiểm không đạt", "red"), badge("Chưa mở", "gray"), badge("Tác tử đang chạy", "violet"), code("FR-S4-01"))))
    ap = card("Trạng thái duyệt", kv([("Trạng thái", badge("Đã duyệt", "green")), ("Người duyệt", "Quốc Bảo · " + t("Trưởng thiết kế")), ("Thời điểm", "26/11/2026 14:30"), ("Dấu nội dung", code("sha256:8c1f…e2a0"))])
              + note("Sửa bộ quy chuẩn sau khi duyệt sẽ đưa nó về trạng thái chờ duyệt."))
    brand = card("Nhận diện có sẵn", form(field("Tệp nhận diện", "file", [], srs=True, ro=not w, hint="Màu, phông chữ, logo của tổ chức. Không bắt buộc.")))
    return split(stack(colors, demo, ty, sp, comp), stack(ap, brand))


@screen("SCR-48", err="ERR-PRJ-06",
        empty=("Chưa có luồng màn hình", "Tác tử thiết kế lập một luồng cho mỗi UC sau khi bộ quy chuẩn được duyệt.", ("Mở bộ quy chuẩn giao diện", "SCR-47")))
def scr48(c):
    c.head("Một luồng cho mỗi UC. Mỗi nút là một SCR, mỗi cạnh là một thao tác chuyển màn hình. Cổng 4 bấm thử từng luồng từ đầu tới cuối.", c.link("Xem danh sách SCR", "SCR-49"))
    lst = table(["UC", "Tên", "Số nút#", "Bấm thử"], [[code("UC-14.1"), "Soạn và duyệt bộ quy chuẩn giao diện", "2", ok()], [code("UC-14.4"), "Dùng thử prototype và ghi nhận xét", "3", ok()], [code("UC-14.5"), "Yêu cầu sửa một màn hình", "2", ok()],
                                                    [code("UC-4.1"), "Nộp vào cổng", "3", ok()]], caption="Hiện 4 trên 67 luồng")
    fig = diagram([[("a", "SCR-49", "", "Danh sách SCR"), ("b", "SCR-50", "", "Prototype và nhận xét"), ("c", "SCR-16", "alt", "Chi tiết CR")]], links=[("a", "b", "Mở prototype"), ("b", "c", "Chuyển thành CR")], w=190, title="Luồng màn hình của UC-14.4")
    return stack(lst, card("UC-14.4: dùng thử prototype và ghi nhận xét", fig + row(c.link("Mở thiết kế của SCR-50", "SCR-50", cls="btn sm"), c.link("Mở thiết kế của SCR-49", "SCR-49", cls="btn sm"))))


@screen("SCR-49", err="ERR-PRJ-06",
        empty=("Chưa có thiết kế màn hình nào", "Danh sách lấy mọi SCR của SRS đã ký. Chạy tác tử thiết kế để dựng thiết kế cho từng SCR.", ("Về không gian giai đoạn", "SCR-06")))
def scr49(c):
    c.head("Mỗi SCR cần đủ trạng thái: mặc định, đang tải, rỗng, lỗi và một trạng thái cho mỗi mức phân quyền. Trường trên thiết kế phải khớp bảng trường của SRS.",
           c.link("Mở prototype", "SCR-50", cls="btn primary") + c.link("Thư viện ảnh chụp", "SCR-51") + c.link("Kết quả khả năng truy cập", "SCR-52"))
    def r(code_, name, st, miss, extra, shots, a11y, cm):
        return [code(code_), e(name), st, miss, extra, shots, a11y, cm]
    rows = [r("SCR-47", "Bộ quy chuẩn giao diện", "6 / 6", "", "", "12 / 12", "0", "0"), r("SCR-49", "Danh sách SCR và trạng thái thiết kế", "5 / 5", "", "", "10 / 10", "0", "0"),
            r("SCR-50", "Prototype và nhận xét", "6 / 6", "", '<span class="badge t-red">Nhãn</span>', "12 / 12", "0", "2"), r("SCR-51", "Thư viện ảnh chụp", "4 / 5", "", "", "8 / 10", "1", "0"),
            r("SCR-52", "Kết quả khả năng truy cập", "0 / 5", "", "", "0 / 10", "", "0")]
    return stack(grid(stat("SCR đủ trạng thái", "74 / 77"), stat("SCR lệch bảng trường", "1"), stat("Vi phạm nghiêm trọng", "1"), stat("Nhận xét Mới", "2"), cls="g4"),
                 table(["Mã", "Màn hình", "Trạng thái đã có#", "Trường thiếu", "Trường thừa", "Ảnh chụp#", "Vi phạm khả năng truy cập#", "Nhận xét Mới#"], rows, caption="Hiện 5 trên 77 SCR", rowcls={2: "bad", 3: "flag", 4: "flag"}),
                 row(c.link("Xem luồng màn hình", "SCR-48")))


@screen("SCR-50", err="ERR-S4-02",
        empty=("Chưa có prototype", "Prototype được dựng khi tác tử thiết kế chạy xong. Sau đó bạn bấm thử và ghi nhận xét ngay tại đây.", ("Xem danh sách SCR", "SCR-49")))
def scr50(c):
    cm, hd = c.can("nhận xét"), c.can("xử lý")
    c.head("Bấm qua prototype như dùng sản phẩm thật. Nhận xét gắn với màn hình đang xem.", c.link("Xem danh sách SCR", "SCR-49"))
    frame = (f'<div class="frame"><div class="frame-bar"><strong>SCR-11</strong><span>{t("Ký duyệt")}</span>{badge("Mặc định", "gray", plain=True)}{badge("Máy tính 1440 × 900", "gray", plain=True)}'
             f'<span class="grow"></span><span>{codes("FR-GAT-07, FR-GAT-08, FR-GAT-12")}</span>{c.link("Mở đặc tả SCR", "SCR-34", cls="btn sm")}</div>'
             f'<div class="frame-body"><div class="ph"><h2>{t("Ký duyệt")}</h2><div class="row">{btn("Duyệt", "primary")}{btn("Trả lại", "danger")}</div></div>'
             f'<span class="sk w70"></span><span class="sk w90"></span><span class="sk w50"></span><span class="sk block"></span></div></div>')
    add = card("Nhận xét cho SCR-11", form(field("Nội dung nhận xét", "textarea", "", req=True, srs=True, ro=not cm, ph="Bạn thấy gì cần chỉnh ở màn hình này?", hint="5 đến 2.000 ký tự. Mã SCR được gắn tự động."),
                                           actions=c.btn("Gửi", "primary", verb="nhận xét")))
    lst = card("Nhận xét", stack(
        stack(row(badge("Mới", "blue"), code("SCR-11"), '<span class="dim">Thu Hà · 28/11/2026 20:48</span>'), p("Nút «Trả lại» nằm sát nút «Duyệt», dễ bấm nhầm. Nên tách xa hơn."),
              form(field("Cách xử lý", "radio", "Yêu cầu sửa", ["Yêu cầu sửa", "Chuyển thành CR", "Không sửa"], req=True, srs=True, ro=not hd),
                   field("Yêu cầu sửa màn hình", "textarea", "Tách nút «Trả lại» sang trái, cách nút «Duyệt» ít nhất một khoảng lg.", srs=True, ro=not hd, hint="Tác tử chỉ sửa màn hình này và giữ bộ quy chuẩn."),
                   field("Lý do không sửa", "textarea", "", srs=True, ro=not hd, hint="Bắt buộc khi chọn «Không sửa»: 5 đến 1.000 ký tự."),
                   actions=c.btn("Áp dụng", "primary", verb="xử lý") + c.link("Chuyển thành CR", "SCR-16", ok=hd)), cls="tight"),
        '<div class="hr"></div>',
        stack(row(badge("Chuyển thành CR", "violet"), code("SCR-50"), '<span class="dim">Thu Hà · 28/11/2026 20:40</span>'), p("Cần thêm nhãn để lọc nhận xét theo loại."), row(c.clink("CR-0007", "SCR-16")), cls="tight")),
        extra=tabs([("Mới", 2), ("Đã sửa", 9), ("Chuyển thành CR", 1), ("Không sửa", 1)], 0, "Trạng thái nhận xét"))
    return split(frame, stack(add, lst), wide=True)


@screen("SCR-51", err="ERR-S4-04", err_detail="SCR-52 · mặc định · Máy tính.",
        empty=("Chưa có ảnh chụp nào", "Ảnh được chụp từ prototype ở từng trạng thái và từng kích thước đã cấu hình.", ("Xem danh sách SCR", "SCR-49")))
def scr51(c):
    c.head("Ảnh chụp từng màn hình ở từng trạng thái và kích thước. Ảnh chụp trước lần sửa gần nhất của màn hình không còn được tính.",
           c.btn("Chụp lại tất cả", "primary", verb="chụp lại") + c.link("Kết quả khả năng truy cập", "SCR-52"))
    f = toolbar(field("Màn hình", "select", "SCR-50", ["Tất cả", "SCR-50", "SCR-51"]), field("Kích thước", "select", "Tất cả", ["Tất cả", "Máy tính 1440 × 900", "Điện thoại 390 × 844"]),
                field("Tình trạng", "select", "Tất cả", ["Tất cả", "Hiện tại", "Không còn hiện tại"]))
    def shot(st, vp, cur=True):
        phone = " phone" if "Điện thoại" in vp else ""
        return (f'<figure class="shot"><div class="img{phone}">SCR-50 · {t(st)}</div><figcaption class="row">{badge(vp, "gray", plain=True)}'
                f'{badge("Hiện tại", "green") if cur else badge("Không còn hiện tại", "yellow")}</figcaption></figure>')
    g = grid(shot("Mặc định", "Máy tính"), shot("Đang tải", "Máy tính"), shot("Rỗng", "Máy tính"), shot("Lỗi", "Máy tính", False), shot("Mặc định", "Điện thoại"), shot("Lỗi", "Điện thoại", False), cls="g4")
    return stack(grid(stat("Ảnh cần có", "782"), stat("Ảnh hiện tại", "770"), stat("Không còn hiện tại", "2"), stat("Còn thiếu", "10"), cls="g4"), f,
                 card("SCR-50 Prototype và nhận xét", g, extra=row(code("commit 9d1e2aa"), c.btn("Chụp lại", verb="chụp lại", sm=True))), row(c.link("Mở prototype", "SCR-50")))


@screen("SCR-52", err="ERR-S4-04", err_detail="SCR-52 · mặc định.",
        empty=("Chưa kiểm tra khả năng truy cập", "Kiểm tra chạy tự động trên từng màn hình của prototype theo WCAG 2.2 mức AA.", ("Xem danh sách SCR", "SCR-49")))
def scr52(c):
    c.head("Vi phạm ở hai mức cao nhất của công cụ là «nghiêm trọng» và chặn cổng 4.", c.btn("Kiểm tra lại", "primary", verb="kiểm tra lại") + c.link("Thư viện ảnh chụp", "SCR-51"))
    rows = [[code("SCR-51"), t("Mặc định"), code("color-contrast"), badge("serious", "red"), code("figcaption .badge"), "Tương phản 3,9:1, cần 4,5:1"],
            [code("SCR-13"), t("Mặc định"), code("scrollable-region-focusable"), badge("moderate", "yellow"), code(".tbl-wrap"), "Vùng cuộn không nhận tiêu điểm bàn phím"],
            [code("SCR-07"), t("Rỗng"), code("heading-order"), badge("minor", "gray"), code("h3"), "Bỏ qua một cấp tiêu đề"]]
    return stack(grid(stat("Màn hình đã kiểm tra", "391", "trạng thái"), stat("Nghiêm trọng", "1", "critical, serious"), stat("Vừa", "1", "moderate"), stat("Nhẹ", "1", "minor"), cls="g4"),
                 tabs([("Theo SCR", 3), ("Theo mức", 3)], 0, "Cách nhóm"), table(["SCR", "Trạng thái", "Quy tắc", "Mức", "Phần tử", "Mô tả"], rows, caption="Kiểm tra lúc 28/11/2026 21:05 trên commit 9d1e2aa", rowcls={0: "bad"}),
                 row(c.link("Mở màn hình có vi phạm", "SCR-50")))
