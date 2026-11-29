"""SCR-65 đến SCR-80: giai đoạn 7 (hạ tầng, hiệu năng, pentest, go-live) và giai đoạn 8 (vận hành, hướng dẫn sử dụng)."""
from gen import screen
from ui import *

REL = {"Dự kiến": "blue", "Đã triển khai": "green", "Triển khai thất bại": "red", "Đã rollback": "yellow"}


def rel(s):
    return badge(s, REL[s])


def has(v=True):
    return badge("Có", "green") if v else badge("Thiếu", "red")


@screen("SCR-65", err="ERR-S7-09", err_detail="Mô tả môi trường staging, dòng 14.",
        empty=("Chưa khai báo môi trường nào", "Tác tử hạ tầng soạn mô tả hạ tầng cho từng môi trường từ kiến trúc triển khai của TSD.", ("Về không gian giai đoạn", "SCR-06")))
def scr65(c):
    w = c.can("sửa")
    c.head("Mô tả hạ tầng của từng môi trường và chỗ khác với kiến trúc triển khai trong TSD. Mô tả không được chứa thông tin bí mật.",
           row(badge("Chờ duyệt", "yellow"), c.btn("Soạn bằng tác tử", verb="sửa"), c.btn("Duyệt mô tả hạ tầng", "primary", verb="duyệt")))
    envs = table(["Môi trường", "Mục đích", "Dùng dữ liệu mẫu", "Production", "Bản build đang chạy", ""], [["sit-local", "SIT", has(), badge("Không", "gray"), code("1.0.0-rc.3"), c.btn("Sửa", "subtle", verb="sửa", sm=True)],
        ["staging", "UAT, hiệu năng, pentest", has(), badge("Không", "gray"), code("1.0.0-rc.3"), c.btn("Sửa", "subtle", verb="sửa", sm=True)], ["production", "Người dùng thật", badge("Không", "gray"), badge("Có", "red"), code("(chưa triển khai)"), c.btn("Sửa", "subtle", verb="sửa", sm=True)]])
    desc = card("Mô tả hạ tầng: staging", kv([("Máy", "1 máy Windows 11, 16 GB RAM, ổ SSD"), ("Môi trường chạy", "Node.js 22 LTS; git 2.47; Claude Code do người dùng cài"), ("Mạng", "Máy chủ web chỉ nghe trên 127.0.0.1:4310"),
                                                 ("Bí mật", "Khóa API nằm trong kho bí mật của hệ điều hành; mô tả chỉ ghi tên mục"), ("Sao lưu", "Repo đẩy lên máy chủ git từ xa mỗi ngày")]))
    diff = card("Khác biệt với TSD", table(["Hạng mục", "Trong TSD", "Trong mô tả hạ tầng", "Cách xử lý"], [["Cổng mạng", "4310", "4310", badge("Khớp", "green")], ["Phiên bản Node.js", "22", "22 LTS", badge("Khớp", "green")],
                                                                                                          ["Trình duyệt máy", "Cài cùng lệnh cài đặt", "Cài tay trên staging", badge("Khác", "yellow")]], rowcls={2: "flag"}), flush=True)
    return stack(card("Môi trường", envs, flush=True), grid(desc, diff, cls="g2"), row(c.link("Xem quy trình triển khai", "SCR-66")))


@screen("SCR-66", err="ERR-PRJ-06",
        empty=("Chưa có quy trình triển khai", "Tác tử hạ tầng soạn các bước CI/CD cho từng môi trường sau khi mô tả hạ tầng được duyệt.", ("Mở môi trường và mô tả hạ tầng", "SCR-65")))
def scr66(c):
    c.head("Các bước từ commit tới từng môi trường. Bước tô vàng cần một người phê duyệt, máy không tự chạy qua.", c.link("Xem hiệu năng theo NFR", "SCR-67"))
    fig = diagram([[("a", "Commit lên main"), ("b", "Build, unit test"), ("c", "Cổng trong CI", "ok", "sdlc gate"), ("d", "Triển khai staging")], [("h", "Triển khai production", "warn", "cần phê duyệt"), ("g", "Cổng 7 Đã ký", "warn", "cần phê duyệt"), ("f", "Hiệu năng, quét bảo mật"), ("e", "SIT trên staging")]],
                  links=[("a", "b"), ("b", "c"), ("c", "d"), ("d", "e"), ("e", "f"), ("f", "g"), ("g", "h")], title="Quy trình triển khai")
    steps = table(["Bước#", "Việc làm", "Môi trường", "Người phê duyệt", "Lệnh"], [["1", "Build và unit test", "CI", "", code("pnpm build && pnpm test")], ["2", "Chạy cổng trong CI", "CI", "", code("sdlc gate run --ci")],
        ["3", "Triển khai staging", "staging", "", code("sdlc deploy staging")], ["4", "Triển khai production", "production", badge("Vận hành", "yellow"), code("sdlc deploy production")]], rowcls={3: "flag"})
    return stack(tabs(["staging", "production"], 1, "Môi trường"), fig, card("Các bước", steps, flush=True))


@screen("SCR-67", err="ERR-S7-06", err_detail="Công cụ kiểm thử tải: k6.",
        empty=("Chưa có kịch bản hiệu năng", "Tác tử kiểm thử hiệu năng lập một kịch bản cho mỗi NFR có ngưỡng đo, rồi chạy trên staging.", ("Xem quy trình triển khai", "SCR-66")))
def scr67(c):
    w = c.can("chạy")
    c.head("Mỗi NFR có ngưỡng đo được đối chiếu với giá trị đo trên một bản build và một cấu hình môi trường cụ thể.", c.btn("Chạy kiểm thử hiệu năng", "primary", verb="chạy"))
    rows = [[code("NFR-09"), "Mở tài liệu 300 mục, 100 lần", "P95 ≤ 2 giây", "1,3 giây", ok(), code("1.0.0-rc.3"), "staging", ""],
            [code("NFR-10"), "Kiểm tra truy vết 5.000 mã, 20.000 liên kết", "≤ 30 giây", "41 giây", ok(False), code("1.0.0-rc.3"), "staging", c.link("Tạo DEF", "SCR-62", cls="btn sm")],
            [code("NFR-09"), "Danh sách dự án, 100 lần", "P95 ≤ 2 giây", "0,4 giây", ok(), code("1.0.0-rc.3"), "staging", ""]]
    return stack(grid(stat("NFR có ngưỡng đo", "2"), stat("Kịch bản đạt", "2 / 3"), stat("Lần chạy gần nhất", "28/11/2026 20:10", "bản build 1.0.0-rc.3"), cls="g4"),
                 table(["NFR", "Kịch bản", "Ngưỡng", "Giá trị đo", "Kết quả", "Bản build", "Cấu hình môi trường", ""], rows, rowcls={1: "bad"}), row(c.link("Sang văn bản cho phép pentest", "SCR-68")))


@screen("SCR-68", sk="form", err="ERR-S7-05", err_detail="Trường sai: thời điểm kết thúc.",
        empty=("Chưa có văn bản cho phép pentest", "Mọi lần quét bảo mật chủ động đều cần một văn bản cho phép còn hiệu lực, ghi rõ phạm vi địa chỉ và thời gian.", None))
def scr68(c):
    w = c.can("nhập")
    c.head("Hệ thống từ chối mọi lần quét nằm ngoài địa chỉ hoặc thời gian ghi trong văn bản.", c.link("Sang phát hiện bảo mật", "SCR-69"))
    lst = table(["Hệ thống đích", "Phạm vi", "Production", "Từ", "Đến", "Người cho phép", "Hiệu lực"], [["SDLC Studio", "127.0.0.1, staging.sdlc.example", badge("Không", "gray"), "28/11/2026 08:00", "30/11/2026 18:00", "Nguyễn Minh An, Chủ sản phẩm", badge("Còn hiệu lực", "green")],
        ["SDLC Studio", "127.0.0.1", badge("Không", "gray"), "20/11/2026 08:00", "21/11/2026 18:00", "Nguyễn Minh An, Chủ sản phẩm", badge("Hết hiệu lực", "gray")]])
    f = card("Ghi nhận văn bản mới", form(
        field("Hệ thống đích", value="SDLC Studio", req=True, srs=True, ro=not w),
        field("Danh sách địa chỉ trong phạm vi", "textarea", "127.0.0.1\nstaging.sdlc.example", req=True, srs=True, ro=not w, hint="Mỗi dòng một tên miền hoặc một dải địa chỉ IP."),
        field("Gồm môi trường production", "check", False, req=True, srs=True, ro=not w, hint="Không chọn thì mọi lần quét vào production bị từ chối."),
        fgrid(field("Thời điểm bắt đầu", "datetime", "01/12/2026 08:00", req=True, srs=True, ro=not w, hint="dd/mm/yyyy hh:mm"), field("Thời điểm kết thúc", "datetime", "03/12/2026 18:00", req=True, srs=True, ro=not w, hint="Sau thời điểm bắt đầu.")),
        field("Người cho phép", value="Nguyễn Minh An, Chủ sản phẩm", req=True, srs=True, ro=not w, hint="Họ tên và chức danh."),
        field("Tệp văn bản", "file", ["van-ban-cho-phep-2026-12.pdf"], req=True, srs=True, ro=not w, hint="PDF hoặc ảnh; tối đa 20 MB."),
        actions=c.btn("Lưu văn bản", "primary", verb="nhập")))
    return stack(card("Văn bản đã ghi nhận", lst, flush=True), f)


@screen("SCR-69", err="ERR-S7-02",
        empty=("Chưa có phát hiện bảo mật", "Chạy quét trong phạm vi của văn bản cho phép, hoặc nhập báo cáo pentest do bên ngoài thực hiện.", ("Mở văn bản cho phép pentest", "SCR-68")))
def scr69(c):
    w = c.can("chạy quét")
    c.head("Quét chỉ chạy khi đích và thời điểm nằm trong một văn bản cho phép còn hiệu lực. Lần bị từ chối cũng được ghi lại.", c.link("Xem văn bản cho phép", "SCR-68"))
    run = card("Chạy quét", form(fgrid(field("Địa chỉ đích", "select", "staging.sdlc.example", ["staging.sdlc.example", "127.0.0.1"], srs=True, ro=not w), field("Công cụ", "select", "OWASP ZAP", ["OWASP ZAP", "Nuclei"], srs=True, ro=not w)),
                                    field("Tệp báo cáo pentest bên ngoài", "file", [], srs=True, ro=not w, hint="Nhập phát hiện từ báo cáo do bên ngoài thực hiện."),
                                    actions=c.btn("Chạy quét", "primary", verb="chạy quét") + c.btn("Nhập báo cáo", verb="chạy quét")))
    rows = [["SEC-012", "Thiếu tiêu đề Content-Security-Policy", sev_("Trung bình"), badge("Đã sửa, chờ kiểm chứng", "yellow"), code("CMP-16"), c.link("Tạo DEF", "SCR-62", cls="btn sm")],
            ["SEC-011", "Đường dẫn tệp không được chuẩn hóa ở điểm cuối xuất bản", sev_("Cao"), badge("Mở", "red"), code("CMP-12"), c.link("Tạo DEF", "SCR-62", cls="btn sm")], ["SEC-009", "Phiên bản thư viện có lỗ hổng đã công bố", sev_("Thấp"), badge("Đã đóng", "green"), code("CMP-01"), ""]]
    hist = table(["Thời điểm", "Đích", "Công cụ", "Kết quả"], [["28/11/2026 19:30", "staging.sdlc.example", "OWASP ZAP", badge("Hoàn tất", "green")], ["28/11/2026 19:12", "sdlc.example", "OWASP ZAP", badge("Từ chối: ngoài phạm vi", "red")]], rowcls={1: "bad"})
    return stack(run, grid(stat("Nghiêm trọng, Cao còn mở", "1"), stat("Biện pháp chưa kiểm chứng", "1"), stat("Lần quét", "4"), stat("Lần bị từ chối", "1"), cls="g4"),
                 card("Phát hiện", table(["Mã", "Phát hiện", "Mức", "Trạng thái", "CMP", ""], rows, rowcls={1: "bad", 0: "flag"}), flush=True), card("Lịch sử lần quét và lần từ chối", hist, flush=True))


def sev_(s):
    from screens.s5_s6 import sev
    return sev(s)


@screen("SCR-70", err="ERR-PRJ-06",
        empty=("Chưa có checklist go-live", "Checklist 8 mục được tạo khi giai đoạn 7 mở.", ("Về không gian giai đoạn", "SCR-06")))
def scr70(c):
    w = c.can("sửa")
    c.head("8 mục phải hoàn thành trước khi nộp vào cổng 7. Mục «tài liệu vận hành» lấy trạng thái từ cổng 8 và không sửa tay được.", row(badge("6 / 8 hoàn thành", "yellow"), c.btn("Thêm mục", verb="sửa")))
    def st(v):
        return badge("Hoàn thành", "green") if v else badge("Chưa hoàn thành", "yellow")
    items = [("Bản build", "Minh An", 1, "1.0.0-rc.3 · c7d2f41"), ("Cấu hình", "Minh An", 1, ""), ("Dữ liệu", "Thu Hà", 1, "Không có dữ liệu cần chuyển"), ("Sao lưu", "Minh An", 1, ""), ("Giám sát", "Minh An", 0, "Chờ khai báo cảnh báo"),
             ("Liên lạc", "Thu Hà", 1, ""), ("Rollback", "Minh An", 1, "Diễn tập đạt ngày 27/11/2026")]
    rows = [[t(n), e(o), st(v), e(note_), c.btn("Đổi trạng thái", "subtle", verb="sửa", sm=True)] for n, o, v, note_ in items]
    rows.append([t("Tài liệu vận hành"), "(" + t("cổng 8") + ")", st(0), t("Cổng 8 đang Chờ ký") + " · " + c.link("Mở tài liệu vận hành", "SCR-74", cls=""), badge("Chỉ đọc", "gray", plain=True)])
    return stack(table(["Mục", "Người chịu trách nhiệm", "Trạng thái", "Ghi chú", ""], rows, rowcls={4: "flag", 7: "flag"}), row(c.link("Mở rollback", "SCR-71"), c.link("Mở gói bằng chứng", "SCR-72")))


@screen("SCR-71", err="ERR-PRJ-06",
        empty=("Chưa có kế hoạch rollback", "Tác tử hạ tầng soạn kế hoạch rollback từ quy trình triển khai. Sau đó cần ít nhất một lần diễn tập đạt.", ("Xem quy trình triển khai", "SCR-66")))
def scr71(c):
    w = c.can("sửa")
    c.head("Kế hoạch quay về bản trước và biên bản các lần diễn tập. Không diễn tập trên production.", c.link("Về checklist go-live", "SCR-70"))
    plan = card("Kế hoạch rollback", '<ol class="stack tight">' + "".join(f"<li>{i}. {e(s)}</li>" for i, s in enumerate(["Dừng máy chủ web: sdlc stop", "Cài lại bản trước: npm install -g sdlc-studio@1.0.0-rc.2", "Khôi phục thư mục .sdlc từ commit trước lần triển khai", "Khởi động và chạy sdlc doctor"], 1)) + "</ol>"
                + kv([("Thời gian mục tiêu", "15 " + t("phút")), ("Điều kiện kích hoạt", "Triển khai thất bại hoặc sdlc doctor báo lỗi")]), extra=c.btn("Sửa", verb="sửa", sm=True))
    f = card("Biên bản diễn tập", form(fgrid(field("Bản build", value="1.0.0-rc.3 · c7d2f41", req=True, srs=True, ro=not w), field("Môi trường", "select", "staging", ["", "sit-local", "staging"], req=True, srs=True, ro=not w, hint="Không chọn được production."),
                                             field("Ngày diễn tập", "date", "28/11/2026", req=True, srs=True, ro=not w), field("Thời gian thực tế", "number", "", req=True, srs=True, ro=not w, hint="Phút, lớn hơn 0.")),
                                       field("Kết quả", "radio", "", ["Đạt", "Không đạt"], req=True, srs=True, ro=not w), field("Ghi chú", "textarea", "", srs=True, ro=not w, hint="Bắt buộc khi Không đạt."),
                                       actions=c.btn("Lưu biên bản", "primary", verb="sửa")))
    hist = card("Lịch sử diễn tập", table(["Ngày", "Bản build", "Môi trường", "Thời gian thực tế#", "Kết quả"], [["27/11/2026", code("1.0.0-rc.2"), "staging", "11 phút", ok()], ["25/11/2026", code("1.0.0-rc.1"), "staging", "24 phút", ok(False)]]), flush=True)
    return stack(plan, grid(f, hist, cls="g2"))


@screen("SCR-72", err="ERR-PRJ-06",
        empty=("Chưa lập gói bằng chứng", "Gói bằng chứng gom 9 thành phần của bản phát hành vào một tệp để người ký cổng 7 xem.", ("Về checklist go-live", "SCR-70")))
def scr72(c):
    c.head("9 thành phần của REL-1.0.0. Thành phần nào thiếu thì chưa nộp được vào cổng 7.", row(badge("8 / 9 thành phần", "yellow"), btn("Lập gói", "primary"), btn("Tải tệp")))
    comp = [("Phạm vi thay đổi theo FR", 1, "213 FR"), ("Hồ sơ ký của cổng 1 đến 6", 1, "11 hồ sơ còn hiệu lực"), ("Biên bản nghiệm thu", 1, "1.0"), ("Báo cáo hiệu năng", 1, "1 NFR không đạt"), ("Báo cáo bảo mật", 1, "1 phát hiện mức Cao còn mở"),
            ("DEF còn mở", 1, "1 DEF hoãn"), ("Checklist go-live", 0, "6 / 8 mục"), ("Kế hoạch rollback", 1, ""), ("Biên bản diễn tập rollback", 1, "27/11/2026, đạt")]
    rows = [[str(i), t(n), has(v), e(x)] for i, (n, v, x) in enumerate(comp, 1)]
    return stack(table(["STT#", "Thành phần", "Tình trạng", "Ghi chú"], rows, rowcls={6: "bad"}),
                 card("Tệp đã lập", table(["Tệp", "REL", "Commit", "Thời điểm"], [["goi-bang-chung-REL-1.0.0.zip", "REL-1.0.0", code("c7d2f41"), "28/11/2026 20:45"]]), flush=True),
                 row(c.link("Nộp vào cổng 7", "SCR-06", cls="btn primary"), c.link("Xem bản phát hành", "SCR-73")))


@screen("SCR-73", err="ERR-S7-08",
        empty=("Chưa có bản phát hành nào", "REL đầu tiên được tạo ở trạng thái Dự kiến khi giai đoạn 7 mở.", ("Về không gian giai đoạn", "SCR-06")))
def scr73(c):
    w = c.can("ghi kết quả")
    c.head("Mỗi bản phát hành ghi rõ FR và DEF nằm trong đó. Chỉ ghi được kết quả triển khai sau khi cổng 7 được ký.", c.link("Xem release notes", "SCR-79"))
    lst = table(["REL", "Bản build", "Số FR#", "Số DEF đã sửa#", "Trạng thái", "Ngày triển khai"], [[code("REL-1.0.0"), code("1.0.0-rc.3"), "213", "30", rel("Dự kiến"), ""], [code("REL-0.9.0"), code("0.9.0"), "128", "14", rel("Đã triển khai"), "10/11/2026"], [code("REL-0.8.1"), code("0.8.1"), "96", "3", rel("Đã rollback"), "02/11/2026"]])
    det = card("REL-1.0.0: nội dung", table(["Mã", "Loại", "Nội dung"], [[code("FR-S4-09"), "FR", "Ghi nhận xét trên từng màn hình của prototype"], [code("FR-S4-10"), "FR", "Yêu cầu tác tử sửa một màn hình bằng lời"], [code("DEF-0030"), "DEF", "Nhận xét 4 ký tự vẫn được lưu"]], caption="Hiện 3 trên 243 mục"), flush=True)
    f = card("Ghi kết quả triển khai", form(field("Kết quả", "radio", "", ["Đã triển khai", "Triển khai thất bại", "Đã rollback"], req=True, srs=True, ro=not w),
                                           fgrid(field("Thời điểm triển khai", "datetime", "28/11/2026 21:40", req=True, srs=True, ro=not w), field("Người thực hiện", "select", "Minh An", ["Minh An", "Thu Hà"], req=True, srs=True, ro=not w)),
                                           field("Ghi chú", "textarea", "", srs=True, ro=not w, hint="Bắt buộc khi kết quả không phải «Đã triển khai»."), actions=c.btn("Ghi kết quả", "primary", verb="ghi kết quả")))
    return stack(lst, split(det, f))


# ---------------- Giai đoạn 8 ----------------

@screen("SCR-74", sk="doc", err="ERR-S8-08",
        empty=("Chưa có tài liệu vận hành", "Tác tử soạn tài liệu vận hành từ TSD, DDD và mô tả hạ tầng. Giai đoạn 8 chạy song song với giai đoạn 7.", ("Về không gian giai đoạn", "SCR-06")))
def scr74(c):
    w = c.can("sửa")
    c.head("8 mục cố định và các mục OPS. Mục loại thao tác phải có các bước, bước quay lui và một lần chạy thử đạt.", row(badge("Chờ ký", "yellow"), c.link("Cảnh báo và mục xử lý", "SCR-75"), c.link("Kết quả chạy thử", "SCR-76")))
    toc = ('<nav class="toc" aria-label="' + t("Mục lục") + '">' + "".join(f'<a href="#" class="{cl}"{cur}><span>{e(n)}</span>{x}</a>' for n, cl, cur, x in [
        ("1. Tổng quan hệ thống", "", "", ""), ("2. Cài đặt và cấu hình", "", "", ""), ("3. Khởi động và dừng", "", "", ""), ("OPS-03 Khởi động lại máy chủ", "lv2", ' aria-current="true"', badge("Đạt", "green", plain=True)),
        ("4. Sao lưu và khôi phục", "", "", ""), ("OPS-05 Khôi phục từ bản sao lưu", "lv2", "", badge("Chưa chạy thử", "red", plain=True)), ("5. Giám sát và cảnh báo", "", "", ""), ("6. Xử lý sự cố", "", "", ""), ("7. Nâng cấp và quay lui", "", "", ""), ("8. Liên hệ", "", "", "")]) + "</nav>")
    ed = card("OPS-03 Khởi động lại máy chủ", form(
        fgrid(field("Loại mục", "radio", "Thao tác", ["Thao tác", "Tham khảo"], srs=True, ro=not w), field("CMP liên quan", "multi", ["CMP-15"], srs=True, ro=not w)),
        field("Các bước", "textarea", "1. Chạy: sdlc stop\n2. Chờ lệnh báo «đã dừng»\n3. Chạy: sdlc start\n4. Mở http://127.0.0.1:4310 và kiểm tra trang danh sách dự án", srs=True, ro=not w),
        field("Bước quay lui", "textarea", "Nếu máy chủ không lên: chạy sdlc doctor và làm theo OPS-07.", srs=True, ro=not w),
        actions=c.btn("Lưu mục", "primary", verb="sửa") + c.btn("Viết lại bằng tác tử", verb="sửa")), extra=row(badge("Thao tác", "blue", plain=True), badge("Chạy thử đạt", "green")))
    return f'<div class="doc">{toc}<div class="stack">{ed}</div></div>'


@screen("SCR-75", err="ERR-S8-01",
        empty=("Chưa khai báo cảnh báo nào", "Khai báo các cảnh báo hệ thống có thể phát ra. Mỗi cảnh báo cần một mục OPS nêu bước xử lý.", None))
def scr75(c):
    w = c.can("khai báo")
    c.head("Mỗi cảnh báo phải dẫn tới một mục OPS có bước xử lý. Cảnh báo chưa có bước xử lý chặn cổng 8.", row(badge("1 cảnh báo chưa có bước xử lý", "red"), c.link("Mở tài liệu vận hành", "SCR-74")))
    lvl = {"Thông tin": "gray", "Cảnh báo": "yellow", "Nghiêm trọng": "red"}
    lst = table(["Tên cảnh báo", "Mức", "Nguồn phát", "CMP", "Mục OPS xử lý"], [["Mất kết nối tới Claude", badge("Cảnh báo", lvl["Cảnh báo"]), "CMP-09", code("CMP-09"), code("OPS-11")], ["Không ghi được vào repo", badge("Nghiêm trọng", lvl["Nghiêm trọng"]), "CMP-02", code("CMP-02"), code("OPS-07")],
        ["Hết hạn mức sử dụng Claude", badge("Cảnh báo", lvl["Cảnh báo"]), "CMP-09", code("CMP-09"), '<span class="badge t-red">' + t("Chưa có bước xử lý") + "</span>"]], rowcls={2: "bad"})
    f = card("Khai báo cảnh báo", form(field("Tên cảnh báo", value="", req=True, srs=True, ro=not w, hint="3 đến 150 ký tự; không trùng."), field("Ý nghĩa", "textarea", "", req=True, srs=True, ro=not w, hint="10 đến 2.000 ký tự."),
                                      fgrid(field("Mức", "radio", "Cảnh báo", ["Thông tin", "Cảnh báo", "Nghiêm trọng"], req=True, srs=True, ro=not w), field("Nguồn phát", value="", srs=True, ro=not w, hint="Tên công cụ hoặc thành phần phát cảnh báo.")),
                                      field("CMP liên quan", "multi", [], srs=True, ro=not w, ph="Tìm CMP", hint="Chỉ chọn CMP của TSD đã ký."), actions=c.btn("Lưu cảnh báo", "primary", verb="khai báo")))
    return split(card("Cảnh báo đã khai báo", lst, flush=True), f, wide=True)


@screen("SCR-76", err="ERR-S8-02",
        empty=("Chưa có mục OPS loại thao tác", "Kết quả chạy thử ghi cho các mục OPS loại thao tác trong tài liệu vận hành.", ("Mở tài liệu vận hành", "SCR-74")))
def scr76(c):
    w = c.can("ghi kết quả")
    c.head("Mỗi mục thao tác cần một lần chạy thử đạt trên bản build hiện tại. Kết quả trên bản build cũ không còn hiệu lực.", row(badge("2 mục chưa có kết quả hiệu lực", "red"), c.link("Mở tài liệu vận hành", "SCR-74")))
    lst = table(["Mục OPS", "Tên", "Lần chạy thử gần nhất", "Bản build", "Kết quả", "Hiệu lực"], [[code("OPS-03"), "Khởi động lại máy chủ", "28/11/2026", code("1.0.0-rc.3"), ok(), badge("Còn hiệu lực", "green")],
        [code("OPS-05"), "Khôi phục từ bản sao lưu", "", "", badge("Chưa chạy thử", "gray"), badge("Chưa có", "red")], [code("OPS-07"), "Xử lý khi không ghi được vào repo", "24/11/2026", code("1.0.0-rc.1"), ok(), badge("Hết hiệu lực", "yellow")]], rowcls={1: "bad", 2: "flag"})
    f = card("Ghi kết quả chạy thử", form(field("Mục OPS", "select", "OPS-05 Khôi phục từ bản sao lưu", ["OPS-03 Khởi động lại máy chủ", "OPS-05 Khôi phục từ bản sao lưu"], req=True, srs=True, ro=not w),
                                         fgrid(field("Người chạy", "select", "Minh An", ["Minh An", "Thu Hà"], req=True, srs=True, ro=not w), field("Ngày chạy", "date", "28/11/2026", req=True, srs=True, ro=not w, hint="dd/mm/yyyy"),
                                               field("Môi trường", "select", "", ["", "sit-local", "staging"], req=True, srs=True, ro=not w, hint="Không chọn được production."), field("Bản build", value="1.0.0-rc.3 · c7d2f41", req=True, srs=True, ro=not w)),
                                         field("Kết quả", "radio", "", ["Đạt", "Không đạt"], req=True, srs=True, ro=not w), field("Ghi chú", "textarea", "", srs=True, ro=not w, hint="Bắt buộc khi Không đạt: ghi bước không đạt và hiện tượng."),
                                         actions=c.btn("Ghi kết quả", "primary", verb="ghi kết quả")))
    hist = card("Lịch sử chạy thử", table(["Mục OPS", "Ngày chạy", "Người chạy", "Môi trường", "Kết quả"], [[code("OPS-03"), "28/11/2026", "Minh An", "staging", ok()], [code("OPS-03"), "24/11/2026", "Minh An", "staging", ok(False)]]), flush=True)
    return stack(lst, grid(f, hist, cls="g2"))


@screen("SCR-77", sk="doc", err="ERR-PRJ-06",
        empty=("Chưa có hướng dẫn sử dụng", "Tác tử soạn hướng dẫn sử dụng theo vai trò và UC, lấy bước từ SRS và ảnh từ bản build.", ("Về không gian giai đoạn", "SCR-06")))
def scr77(c):
    w = c.can("sửa")
    c.head("Mục lục theo vai trò và UC. Mỗi màn hình dành cho người dùng cuối phải có ít nhất một mục UG.", row(badge("2 SCR chưa có mục UG", "red"), btn("Xuất HTML"), btn("Xuất DOCX"), c.link("Thư viện ảnh chụp", "SCR-78")))
    toc = ('<nav class="toc" aria-label="' + t("Mục lục") + '">' + "".join(f'<a href="#" class="{cl}"{cur}><span>{e(n)}</span></a>' for n, cl, cur in [
        ("Người soạn", "", ""), ("UG-12 Nộp tài liệu vào cổng", "lv2", ""), ("UG-31 Ghi nhận xét trên prototype", "lv2", ' aria-current="true"'), ("Người ký", "", ""), ("UG-14 Ký duyệt hoặc trả lại", "lv2", ""),
        ("Xử lý lỗi", "", ""), ("UG-90 Thông báo lỗi và cách xử lý", "lv2", "")]) + "</nav>")
    ed = card("UG-31 Ghi nhận xét trên prototype", form(kv([("UC", code("UC-14.4")), ("Màn hình", code("SCR-50")), ("Vai trò", "Người soạn, Người ký")]),
        field("Các bước", "textarea", "1. Mở Prototype và nhận xét từ giai đoạn 4\n2. Bấm tới màn hình cần nhận xét\n3. Nhập nội dung vào ô «Nhận xét» rồi bấm Gửi", srs=True, ro=not w),
        table(["Bước#", "Ảnh", "Bản build", "Ngôn ngữ"], [["1", code("SCR-50-vi-1.png"), code("1.0.0-rc.3"), "VI, EN"], ["3", code("SCR-50-vi-3.png"), code("1.0.0-rc.2"), badge("Cần chụp lại", "yellow")]]),
        actions=c.btn("Lưu mục", "primary", verb="sửa") + c.btn("Viết lại bằng tác tử", verb="sửa")))
    errs = card("Mục xử lý lỗi theo ERR", table(["ERR", "Thông báo", "Cách xử lý trong hướng dẫn"], [[code("ERR-S4-02"), "Cần nhập nội dung nhận xét", "Nhập ít nhất 5 ký tự"], [code("ERR-S4-03"), "Cần nhập lý do không sửa", "Nhập lý do rồi bấm lại"]]), flush=True)
    miss = card("SCR chưa có mục UG", table(["SCR", "Tên"], [[code("SCR-51"), "Thư viện ảnh chụp"], [code("SCR-52"), "Kết quả khả năng truy cập"]], rowcls={0: "bad", 1: "bad"}), flush=True)
    return f'<div class="doc">{toc}<div class="stack">{ed}{errs}{miss}</div></div>'


@screen("SCR-78", err="ERR-S8-03",
        empty=("Chưa có ảnh hướng dẫn nào", "Ảnh được chụp từ bản build đang chạy trên môi trường dùng dữ liệu mẫu, theo các bước của từng mục UG.", ("Mở hướng dẫn sử dụng", "SCR-77")))
def scr78(c):
    sh, ed = c.can("chụp"), c.can("sửa")
    c.head("Ảnh trong hướng dẫn sử dụng chụp từ bản build thật, mỗi ngôn ngữ giao diện một bộ. Chỉ chụp trên môi trường dùng dữ liệu mẫu.", c.link("Mở hướng dẫn sử dụng", "SCR-77"))
    f = card("Chụp ảnh", form(fgrid(field("Bản build", value="1.0.0-rc.3 · c7d2f41", req=True, srs=True, ro=not sh, hint="Phải trùng bản build đang chạy trên môi trường."), field("Môi trường", "select", "staging", ["", "sit-local", "staging"], req=True, srs=True, ro=not sh)),
                                    field("Phạm vi", "radio", "SCR đã đổi", ["Tất cả SCR", "SCR đã đổi", "SCR tự chọn"], req=True, srs=True, ro=not sh),
                                    field("Danh sách SCR", "multi", [], srs=True, ro=not sh, ph="Tìm SCR", hint="Bắt buộc khi chọn «SCR tự chọn». Chỉ SCR dành cho người dùng cuối."),
                                    field("Ngôn ngữ giao diện", "checks", ["Tiếng Việt", "Tiếng Anh"], ["Tiếng Việt", "Tiếng Anh"], req=True, srs=True, ro=not sh), actions=c.btn("Chụp", "primary", verb="chụp")))
    def shot(name, lang, cur=True):
        return (f'<figure class="shot"><div class="img">{e(name)}</div><figcaption class="row">{badge(lang, "gray", plain=True)}{badge("1.0.0-rc.3", "green", plain=True) if cur else badge("Cần chụp lại", "yellow")}'
                f'{c.btn("Sửa vùng đánh dấu", "subtle", verb="sửa", sm=True)}</figcaption></figure>')
    g = card("SCR-50 Prototype và nhận xét", grid(shot("UG-31 · bước 1", "VI"), shot("UG-31 · bước 1", "EN"), shot("UG-31 · bước 3", "VI", False), shot("UG-31 · bước 3", "EN", False), cls="g4"))
    fail = card("Bước không chụp được", table(["Mục UG", "Bước#", "Lý do"], [[code("UG-14"), "4", "Không tìm thấy nút «Trả lại» sau 1 lần gọi lại"]], rowcls={0: "bad"}), flush=True)
    return stack(split(g, f, wide=True), fail)


@screen("SCR-79", sk="doc", err="ERR-S8-07",
        empty=("Chưa có release notes", "Release notes được soạn cho từng bản phát hành từ danh sách FR và DEF của bản đó.", ("Xem bản phát hành", "SCR-73")))
def scr79(c):
    w = c.can("sửa")
    c.head("Release notes của từng bản phát hành. FR và DEF thuộc bản phát hành mà chưa được nêu sẽ bị gắn cờ.", row(badge("1 mục chưa được nêu", "red"), c.btn("Soạn bằng tác tử", verb="sửa"), c.link("Mục cần cập nhật", "SCR-80")))
    lst = table(["REL", "Trạng thái", "Release notes"], [[c.clink("REL-1.0.0", "SCR-73", "Mở bản phát hành"), badge("Dự kiến", "blue"), badge("Bản nháp", "gray")], [code("REL-0.9.0"), badge("Đã triển khai", "green"), badge("Đã ký", "green")]])
    ed = card("Release notes của REL-1.0.0", form(field("Nội dung", "textarea", "## Tính năng mới\n- Ghi nhận xét trên từng màn hình của prototype (FR-S4-09)\n- Yêu cầu tác tử sửa một màn hình bằng lời (FR-S4-10)\n\n## Lỗi đã sửa\n- Nhận xét 4 ký tự vẫn được lưu (DEF-0030)", srs=True, ro=not w),
                                                   actions=c.btn("Lưu", "primary", verb="sửa")))
    miss = card("FR và DEF chưa được nêu", table(["Mã", "Loại", "Nội dung"], [[code("DEF-0031"), "DEF", "Chọn «Không sửa» không cần lý do"]], rowcls={0: "bad"}), flush=True)
    return split(stack(ed, miss), card("Bản phát hành", lst, flush=True))


@screen("SCR-80", err="ERR-PRJ-06",
        empty=("Không có mục nào cần cập nhật", "Khi một bản phát hành mới đổi SCR, FR hoặc CMP, các mục OPS và UG liên quan sẽ hiện ở đây.", ("Xem release notes", "SCR-79")))
def scr80(c):
    w = c.can("đổi trạng thái")
    c.head("Với mỗi bản phát hành, hệ thống so SCR, FR, CMP đã đổi với tài liệu vận hành và hướng dẫn sử dụng để chỉ ra mục cần sửa.", toolbar(field("Bản phát hành", "select", "REL-1.0.0", ["REL-1.0.0", "REL-0.9.0"])))
    ch = table(["Đã đổi", "Loại", "Thay đổi"], [[code("SCR-50"), "SCR", "Thêm trường «Nhãn» (CR-0007)"], [code("FR-S4-14"), "FR", "Yêu cầu mới"], [code("CMP-24"), "CMP", "Thêm điểm cuối"]])
    def sel(v):
        return field("Trạng thái", "select", v, ["Cần cập nhật", "Đã cập nhật", "Không cần"], srs=True, ro=not w)
    upd = table(["Mục", "Loại", "Lý do", "Trạng thái", ""], [[code("UG-31"), "UG", "Dẫn tới SCR-50 đã đổi", sel("Cần cập nhật"), c.link("Mở hướng dẫn sử dụng", "SCR-77", cls="btn sm")],
                                                             [code("UG-90"), "UG", "Bảng ERR của SRS-04 đã đổi", sel("Đã cập nhật"), ""], [code("OPS-11"), "OPS", "Dẫn tới CMP-24 đã đổi", sel("Không cần"), c.link("Mở tài liệu vận hành", "SCR-74", cls="btn sm")]], rowcls={0: "flag"})
    shots = table(["Ảnh", "Mục UG", "Lý do", ""], [[code("SCR-50-vi-3.png"), code("UG-31"), "Chụp từ bản build 1.0.0-rc.2", c.link("Chụp lại", "SCR-78", cls="btn sm")]], rowcls={0: "flag"})
    return stack(grid(stat("SCR, FR, CMP đã đổi", "3"), stat("Mục cần cập nhật", "1", "trên 3 mục liên quan"), stat("Ảnh cần chụp lại", "2"), cls="g4"),
                 card("Đã đổi trong REL-1.0.0", ch, flush=True), card("Mục OPS, UG cần cập nhật", upd, flush=True), card("Ảnh cần chụp lại", shots, flush=True))
