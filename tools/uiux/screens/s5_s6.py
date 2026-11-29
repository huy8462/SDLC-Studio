"""SCR-53 đến SCR-64: giai đoạn 5 (lập trình) và giai đoạn 6 (kiểm thử SIT, UAT)."""
from gen import screen
from ui import *

TSK = {"Mới": "gray", "Đang làm": "violet", "Chờ nhận": "yellow", "Đã nhận": "green", "Trả lại": "red"}
DEF = {"Mới": "blue", "Đang sửa": "violet", "Chờ kiểm thử lại": "yellow", "Đã đóng": "green", "Không phải lỗi": "gray", "Hoãn": "gray"}
SEV = {"Nghiêm trọng": "red", "Cao": "red", "Trung bình": "yellow", "Thấp": "gray"}


def tsk(s):
    return badge(s, TSK[s])


def dfs(s):
    return badge(s, DEF[s])


def sev(s):
    return badge(s, SEV[s])


@screen("SCR-53", err="ERR-S5-08", err_detail="Mục thiết kế chưa phủ: POST /s4/comments/{id}/resolve. TSK thiếu bước thực hiện: TSK-0139.",
        empty=("Chưa có kế hoạch triển khai", "Chọn các FR của đợt rồi để tác tử lập kế hoạch soạn phần tổng quan, các TSK và bước thực hiện.", None))
def scr53(c):
    w, a, r = c.can("sửa"), c.can("duyệt"), c.can("mở bản sửa đổi")
    c.head("Kế hoạch triển khai chi tiết của đợt: cách tiếp cận, thứ tự xây theo lớp, các TSK và bước thực hiện. Tác tử code chỉ được giao việc sau khi kế hoạch được duyệt.",
           row(badge("Bản 2 · Đã duyệt", "green"), c.btn("Lập kế hoạch bằng tác tử", verb="sửa"), c.btn("Duyệt kế hoạch", "primary", verb="duyệt"), c.btn("Mở bản sửa đổi", verb="mở bản sửa đổi")))
    stats = grid(stat("TSK của đợt", "6", "2 Đã nhận, 1 Chờ nhận, 1 Đang làm, 2 Mới"), stat("Sẵn sàng đang chờ phụ thuộc", "1", "TSK-0138 chờ TSK-0137"),
                 stat("Cần rà lại", "1", "do CR-0007", "yellow"), stat("Mục thiết kế đã phủ", "11 / 13", "1 chưa phủ, 1 để lại", "red"), cls="g4")
    pick = card("FR của đợt 3", form(field("FR của đợt", "multi", ["FR-S4-09", "FR-S4-10", "FR-S4-14", "FR-S4-07", "FR-S4-08"], req=True, srs=True, ro=not w, ph="Tìm FR",
                                           hint="Ít nhất 1 FR của bản SRS Đã ký. Khi duyệt, mỗi FR phải có ít nhất một TSK.")), extra=badge("1 FR chưa có TSK", "red"))
    over = card("Tổng quan kế hoạch", form(
        field("Cách tiếp cận", "textarea", "Xây lõi lưu nhận xét trước, rồi API, rồi màn hình SCR-50. Phần chụp ảnh và kiểm tra khả năng truy cập dùng chung trình duyệt máy của CMP-19 nên làm trước để các TSK giao diện có ảnh đối chiếu.",
              req=True, srs=True, ro=not w, hint="50 đến 10.000 ký tự. Tác tử lập kế hoạch soạn, bạn sửa trước khi duyệt."),
        fgrid(field("Thứ tự xây theo lớp", "multi", ["Cơ sở dữ liệu", "Backend", "API", "Frontend", "Tích hợp", "Khác"], req=True, srs=True, ro=not w, hint="Kéo để sắp lại. Phải có đủ mọi lớp đang có TSK."),
              field("Mốc", "multi", ["M1: lưu và xử lý nhận xét", "M2: chụp ảnh và khả năng truy cập"], srs=True, ro=not w, hint="Mỗi tên 1 đến 100 ký tự, không trùng.")),
        field("Rủi ro và giả định", "textarea", "Giả định: axe-core chạy được trong trình duyệt máy mà không cần mạng. Rủi ro: ảnh chụp toàn trang của màn hình dài làm repo phình.", srs=True, ro=not w, hint="Tối đa 10.000 ký tự."))
        + kv([("Số bản", "2"), ("Mã commit cơ sở", code("2892531")), ("Tệp xuất", code("docs/PLAN/dot-3.md"))]))
    act = lambda: row(c.btn("Tách", "subtle", verb="sửa", sm=True), c.btn("Gộp", "subtle", verb="sửa", sm=True))
    rows = [[c.clink("TSK-0137", "SCR-54", "Mở TSK"), "Nhận xét trên prototype: lưu và xử lý", t("Backend"), "M1", code("CMP-24"), codes("FR-S4-09"), "", "4", tsk("Chờ nhận"), "", act()],
            [c.clink("TSK-0138", "SCR-54", "Mở TSK cần rà lại"), "Sửa một màn hình bằng lời, giới hạn phạm vi ghi", t("Backend"), "M1", code("CMP-24"), codes("FR-S4-10"), code("TSK-0137"), "5", tsk("Mới"), badge("Cần rà lại", "yellow"), act()],
            [code("TSK-0139"), "Màn hình SCR-50: khung xem và bảng nhận xét", t("Frontend"), "M1", code("CMP-24"), codes("FR-S4-09"), code("TSK-0137"), "12", tsk("Mới"), badge("Nên tách", "yellow"), act()],
            [code("TSK-0135"), "Chụp ảnh từng màn hình qua trình duyệt máy", t("Tích hợp"), "M2", code("CMP-19"), codes("FR-S4-07"), "", "3", tsk("Đã nhận"), "", ""],
            [code("TSK-0136"), "Kiểm tra khả năng truy cập bằng axe-core", t("Tích hợp"), "M2", code("CMP-19"), codes("FR-S4-08"), code("TSK-0135"), "3", tsk("Đang làm"), "", ""]]
    tbl = table(["Mã", "Công việc", "Lớp", "Mốc", "CMP", "FR", "Phụ thuộc", "Số bước#", "Trạng thái", "Dấu", ""], rows, caption="Thứ tự thực hiện từ trên xuống; kéo để sắp lại", rowcls={1: "flag", 2: "flag"})
    one = card("TSK-0138: lớp, mốc và bước thực hiện", form(
        fgrid(field("Lớp", "select", "Backend", ["Cơ sở dữ liệu", "Backend", "API", "Frontend", "Tích hợp", "Khác"], req=True, srs=True, ro=not w),
              field("Mốc", "select", "M1: lưu và xử lý nhận xét", ["M1: lưu và xử lý nhận xét", "M2: chụp ảnh và khả năng truy cập"], srs=True, ro=not w)),
        field("Mục thiết kế phải hiện thực", "multi", ["DesignComment", "POST /s4/screens/{scr}/revise", "SCR-49"], srs=True, ro=not w, hint="Thực thể, điểm cuối, SCR, API có trong SRS và DDD."),
        '<h3 class="h3">' + t("Bước 2 trên 5") + "</h3>",
        field("Bước: việc làm", "textarea", "Viết reviseScreen: chỉ cho tác tử ghi vào thư mục của SCR được yêu cầu; từ chối khi thay đổi chạm tokens.json hoặc SCR khác.", req=True, srs=True, ro=not w, hint="10 đến 2.000 ký tự. Mỗi TSK cần ít nhất 1 bước."),
        fgrid(field("Bước: tệp dự kiến", "multi", ["packages/stages/s4/revise.ts", "packages/stages/s4/revise.test.ts"], srs=True, ro=not w, hint="Đường dẫn trong repo, ngoài docs và .sdlc."),
              field("Bước: mã BR của test", "multi", ["BR-S4-05"], srs=True, ro=not w)),
        field("Bước: cách kiểm tra xong", "text", "Unit test BR-S4-05 đạt; yêu cầu sửa SCR-49 không đổi tệp nào ngoài prototype/SCR-49/.", req=True, srs=True, ro=not w, hint="1 đến 500 ký tự."),
        actions=c.btn("Lưu TSK", "primary", verb="sửa")))
    cov = card("Bảng phủ thiết kế", table(["Mục thiết kế", "Loại", "TSK hiện thực", "Tình trạng"],
               [[code("DesignComment"), t("Thực thể"), codes("TSK-0137"), badge("Đã phủ", "green")], [code("POST /s4/comments"), t("Điểm cuối"), codes("TSK-0137"), badge("Đã phủ", "green")],
                [code("POST /s4/comments/{id}/resolve"), t("Điểm cuối"), "", badge("Chưa phủ", "red")], [code("SCR-52"), "SCR", "", badge("Để lại", "gray")]], rowcls={2: "bad"})
               + form(field("Lý do để lại", "text", "SCR-52 thuộc FR-S4-08, làm ở đợt 4 cùng báo cáo khả năng truy cập.", srs=True, ro=not w, hint="Bắt buộc khi ghi một mục là để lại: 10 đến 1.000 ký tự."),
                      actions=c.btn("Ghi mục để lại", verb="sửa")), flush=False)
    prog_ = card("Tiến độ theo lớp và theo mốc", table(["Nhóm", "Mới#", "Đang làm#", "Chờ nhận#", "Đã nhận#"],
                 [[t("Backend"), "1", "0", "1", "1"], [t("Frontend"), "1", "0", "0", "0"], [t("Tích hợp"), "0", "1", "0", "1"], ["M1", "2", "0", "1", "1"], ["M2", "0", "1", "0", "1"]]), flush=True)
    rev = card("Bản sửa đổi", table(["Bản", "Lý do", "Người duyệt", "Thời điểm", "TSK thay đổi"],
               [["2", "CR-0007 đổi BR-S4-05: giới hạn phạm vi ghi khi sửa một màn hình", "Minh An", "28/11/2026 21:50", codes("TSK-0138")], ["1", t("Lần duyệt đầu"), "Minh An", "26/11/2026 10:05", ""]])
               + form(field("Lý do sửa đổi", "textarea", "", srs=True, ro=not r, ph="Vì sao cần đổi kế hoạch đã duyệt", hint="Bắt buộc khi mở bản sửa đổi: 10 đến 5.000 ký tự. Mỗi kế hoạch có tối đa 1 bản sửa đổi chưa duyệt."),
                      actions=c.btn("Mở bản sửa đổi", verb="mở bản sửa đổi")), flush=False)
    return stack(stats, pick, over, tbl, one, grid(cov, stack(prog_, rev), cls="g2"), row(c.link("Xem truy vết FR tới mã nguồn", "SCR-55")))


@screen("SCR-54", sk="doc", err="ERR-S5-09", err_detail="Nguyên nhân: TSK mang dấu cần rà lại do CR-0007.",
        empty=("TSK chưa được giao", "Giao việc để tác tử code bắt đầu trên một nhánh riêng. Thay đổi mã và kết quả kiểm tra sẽ hiện ở đây.", ("Về kế hoạch và bảng TSK", "SCR-53")))
def scr54(c):
    w = c.can("thao tác")
    c.head("TSK-0137 · CMP-24 · FR-S4-09 · nhánh tsk/0137-design-comments", row(tsk("Chờ nhận"), c.btn("Giao việc", verb="thao tác"), c.btn("Dừng", verb="thao tác"), c.link("Tạo CR", "SCR-16", ok=w)),
           title="TSK-0137: nhận xét trên prototype", crumbs=[c.link("Kế hoạch và bảng TSK", "SCR-53", cls=""), "TSK-0137"])
    flag = alert("yellow", "Cần rà lại trước lần giao kế", raw=t("CR-0007 đã đổi BR-S4-06 mà TSK này tham chiếu. Xem thay đổi rồi xác nhận, hoặc sửa bước thực hiện bằng một bản sửa đổi kế hoạch.")
                 + " " + row(c.link("Xem yêu cầu thay đổi", "SCR-16", cls="btn sm"), c.btn("Xác nhận đã rà", verb="thao tác", sm=True)))
    steps = card("Bước thực hiện", table(["STT#", "Việc làm", "Tệp dự kiến", "BR của test", "Cách kiểm tra xong", "Kết quả"],
                 [["1", "Thêm thực thể DesignComment và đọc, ghi comments.yaml", code("packages/stages/s4/comments.ts"), "", "Đọc lại đúng nhận xét vừa ghi", ok()],
                  ["2", "addDesignComment: từ chối nội dung dưới 5 ký tự", code("packages/stages/s4/comments.ts"), codes("BR-S4-06"), "Unit test ERR-S4-02 đạt", ok()],
                  ["3", "resolveDesignComment: Không sửa đòi lý do", code("packages/stages/s4/comments.ts"), codes("BR-S4-23"), "Unit test ERR-S4-03 đạt", ok()],
                  ["4", "Nối SCR-50 với hai điểm cuối", code("packages/web/src/screens/Scr50.tsx"), "", "Ghi và xử lý một nhận xét trên bản build", ok(False)]], rowcls={3: "bad"}), flush=True)
    design = card("Mục thiết kế phải hiện thực", row(code("DesignComment"), code("POST /s4/comments"), code("SCR-50")))
    ctx = card("Gói ngữ cảnh", table(["Nguồn", "Nội dung"], [["SRS-04", codes("FR-S4-09, BR-S4-05, BR-S4-06, BR-S4-23, ERR-S4-02, ERR-S4-03")], ["DDD-04", "DesignComment; addDesignComment, resolveDesignComment"],
                                                         ["UIUX", "tokens.json; " + t("ảnh chụp của") + " SCR-50"], ["TSD", codes("CMP-24, ADR-001")]]), flush=True)
    files = card("Thay đổi mã theo tệp", table(["Tệp", "Thêm#", "Bớt#", "Ghi chú"], [[code("packages/stages/s4/comments.ts"), "+148", "-0", ""], [code("packages/stages/s4/comments.test.ts"), "+96", "-0", ""], [code("packages/web/src/screens/Scr50.tsx"), "+71", "-12", ""],
                                                                              [code("packages/web/src/theme.ts"), "+4", "-1", badge("Ngoài danh sách dự kiến", "yellow")]], rowcls={3: "flag"}), flush=True)
    checks = card("Kết quả kiểm tra", table(["Kiểm tra", "Loại", "Kết quả", "Chi tiết"], [[t("Build"), t("Chặn"), ok(), ""], [t("Unit test"), t("Chặn"), ok(), "214 / 214"], [t("Quy chuẩn mã"), t("Chặn"), ok(), ""],
                                                                                        [t("Hợp đồng API"), t("Chặn"), ok(False), "addDesignComment: thiếu mã lỗi ERR-S4-02"], [t("Quét bí mật"), t("Chặn"), ok(), ""], [t("Review của tác tử"), t("Gắn cờ"), badge("Gắn cờ", "yellow"), "1 điểm"]], rowcls={3: "bad"}), flush=True)
    dec = card("Nhận hoặc trả lại", form(
        alert("yellow", "Còn 1 kiểm tra loại Chặn chưa đạt", "Chưa nhận được TSK này. Trả lại để tác tử sửa, hoặc tự sửa mã trên nhánh."),
        field("Lý do trả lại", "textarea", "Thêm phản hồi ERR-S4-02 khi nội dung nhận xét dưới 5 ký tự, theo openapi.yaml.", srs=True, ro=not w, hint="Bắt buộc khi trả lại: 10 đến 5.000 ký tự. Lý do được chuyển cho tác tử code ở lần chạy sau."),
        actions=c.btn("Nhận", "primary", verb="thao tác") + c.btn("Trả lại", "danger", verb="thao tác")))
    prog_ = card("Tiến độ tác tử", timeline([("green", t("Đọc gói ngữ cảnh"), "27/11/2026 15:40", ""), ("green", t("Viết mã và unit test") + " · " + code("3 commit"), "27/11/2026 16:02", ""), ("yellow", t("Chạy kiểm tra: 1 kiểm tra không đạt"), "27/11/2026 16:11", "")])
                 + row(c.link("Xem tiến độ tác tử", "SCR-22", cls="btn sm"), c.link("Xem kết quả CHK", "SCR-10", cls="btn sm")))
    return stack(flag, split(stack(steps, design, ctx, files, checks), stack(dec, prog_), wide=True))


@screen("SCR-55", err="ERR-PRJ-06",
        empty=("Chưa có mã nguồn nào gắn với FR", "Truy vết được dựng khi TSK đầu tiên được nhận và gộp vào nhánh chính.", ("Về kế hoạch và bảng TSK", "SCR-53")))
def scr55(c):
    c.head("Mỗi FR dẫn tới TSK, tệp mã nguồn đã đổi và unit test. Mỗi BR phải có unit test ghi mã BR đó.", btn("Xuất XLSX"))
    fr = table(["FR", "TSK", "Tệp mã nguồn đã đổi", "Unit test"], [[c.clink("FR-S4-07", "SCR-14", "Tra cứu mã"), c.clink("TSK-0135", "SCR-54", "Mở TSK"), code("packages/core/browser/capture.ts"), code("capture.test.ts") + " · 18"],
                                                                 [code("FR-S4-08"), code("TSK-0136"), code("packages/core/browser/a11y.ts"), code("a11y.test.ts") + " · 11"],
                                                                 [code("FR-S4-09"), code("TSK-0137"), code("packages/stages/s4/comments.ts"), code("comments.test.ts") + " · 14"], [code("FR-S4-14"), '<span class="badge t-red">' + t("Chưa có TSK") + "</span>", "", ""]], rowcls={3: "bad"})
    br = table(["BR", "Unit test ghi mã BR", "Kết quả"], [[code("BR-S4-22"), code("capture.test.ts › BR-S4-22 số ảnh cần có"), ok()], [code("BR-S4-23"), code("comments.test.ts › BR-S4-23 lý do không sửa"), ok()], [code("BR-S4-24"), '<span class="badge t-red">' + t("Chưa có unit test") + "</span>", ""]], rowcls={2: "bad"})
    return stack(tabs([("Theo FR", 213), ("Theo BR", 96)], 0, "Cách xem"), card("FR tới mã nguồn", fr, flush=True), card("BR tới unit test", br, flush=True))


@screen("SCR-56", sk="form", err="ERR-S5-05", err_detail="Loại kiểm tra: hợp đồng API.",
        empty=("Chưa cấu hình công cụ kiểm tra nào", "Mỗi loại kiểm tra cần một lệnh chạy. Loại chưa cấu hình sẽ có kết quả «không chạy được».", None))
def scr56(c):
    c.head("SDLC Studio không kèm sẵn công cụ kiểm tra. Bạn khai báo lệnh của dự án cho từng loại; hệ thống chạy và đọc kết quả.", btn("Lưu cấu hình", "primary"))
    def blk(name, cmd, cwd, to, read, high=None):
        items = [field("Lệnh chạy", value=cmd, req=True, srs=True, hint="Không chứa thông tin bí mật."), field("Thư mục chạy", value=cwd, req=True, srs=True),
                 field("Thời gian chờ", "number", to, req=True, srs=True, hint="Phút, từ 1 đến 240."), field("Cách đọc kết quả", "select", read, ["Theo mã thoát", "Theo tệp báo cáo có cấu trúc"], req=True, srs=True)]
        if high is not None:
            items.append(field('Mức được coi là "cao"', value=high, req=True, srs=True, hint="Tên mức trong thang của công cụ."))
        return card(name, form(fgrid(*items)), extra=badge("Đã cấu hình", "green") if cmd else badge("Chưa cấu hình", "red"))
    return stack(tabs(["Build", "Unit test", "Quy chuẩn mã", "Hợp đồng API", "Migration", "Quét mã tĩnh", "Quét bí mật", "Quét thư viện phụ thuộc"], 0, "Loại kiểm tra"),
                 blk("Build", "pnpm build", "Gốc repo", 30, "Theo mã thoát"), blk("Unit test", "pnpm test --reporter=junit", "Gốc repo", 30, "Theo tệp báo cáo có cấu trúc"),
                 blk("Quét thư viện phụ thuộc", "pnpm audit --json", "Gốc repo", 10, "Theo tệp báo cáo có cấu trúc", "high"), blk("Hợp đồng API", "", "Gốc repo", 30, "Theo mã thoát"))


# ---------------- Giai đoạn 6 ----------------

@screen("SCR-57", sk="doc", err="ERR-PRJ-06",
        empty=("Chưa có kế hoạch kiểm thử", "Kế hoạch kiểm thử mở ngay sau khi SRS được ký. Tác tử soạn bản nháp từ SRS.", ("Về không gian giai đoạn", "SCR-06")))
def scr57(c):
    c.head("Phạm vi, môi trường và tiêu chí vào, ra của SIT và UAT. Kế hoạch được duyệt trước khi sinh test case.", row(badge("Đã duyệt", "green"), c.btn("Sửa kế hoạch", verb="sửa"), c.link("Sang bảng test case", "SCR-58", cls="btn primary")))
    return stack(grid(card("Phạm vi", kv([("Trong phạm vi", "213 FR, 96 BR của Pha 0 đến Pha 2"), ("Ngoài phạm vi", "Hiệu năng và bảo mật (giai đoạn 7)"), ("Loại kiểm thử", "SIT tự động và thủ công; UAT theo UC")])),
                      card("Môi trường", table(["Môi trường", "Dùng cho", "Dữ liệu"], [["sit-local", "SIT", t("Dữ liệu mẫu")], ["uat-local", "UAT", t("Dữ liệu mẫu")]]), flush=True), cls="g2"),
                 card("Tiêu chí vào và ra", table(["Giai đoạn kiểm thử", "Tiêu chí vào", "Tiêu chí ra"], [["SIT", "Bản build qua mọi kiểm tra Chặn của cổng 5", "100 % TC ưu tiên cao đã chạy; không còn DEF Nghiêm trọng, Cao"],
                                                                                                      ["UAT", "Không còn DEF Nghiêm trọng, Cao chưa đóng", "Mọi bước UAT của mọi UC có kết quả; biên bản nghiệm thu đủ 5 mục"]]), flush=True),
                 card("Trạng thái duyệt", kv([("Trạng thái", badge("Đã duyệt", "green")), ("Người duyệt", "Quốc Bảo · " + t("Trưởng nhóm kiểm thử")), ("Thời điểm", "26/11/2026 09:15")])))


@screen("SCR-58", err="ERR-PRJ-06",
        empty=("Chưa có test case nào", "Tác tử sinh test case từ FR, BR, màn hình và API của SRS sau khi kế hoạch kiểm thử được duyệt.", ("Mở kế hoạch kiểm thử", "SCR-57")))
def scr58(c):
    w, a = c.can("sửa"), c.can("duyệt")
    c.head("Mỗi test case dẫn về mã yêu cầu. Kết quả mong đợi lấy từ SRS; sửa kết quả mong đợi luôn để lại lịch sử.",
           row(badge("12 TC chờ duyệt", "yellow"), c.btn("Sinh test case bằng tác tử", verb="sửa"), c.btn("Duyệt test case", "primary", verb="duyệt")))
    f = toolbar(field("Mã yêu cầu", "search", "FR-S4-09", ph="FR-S4-09"), field("Loại", "select", "Tất cả", ["Tất cả", "Chức năng", "Biên", "Phân quyền", "Lỗi"]), field("Cách chạy", "select", "Tất cả", ["Tất cả", "Tự động", "Thủ công"]))
    rows = [[code("TC-0213"), "Ghi nhận xét hợp lệ, trạng thái Mới", codes("FR-S4-09"), t("Chức năng"), t("Tự động"), t("Cao"), badge("Đã duyệt", "green")],
            [code("TC-0214"), "Nhận xét 4 ký tự bị từ chối", codes("FR-S4-09, ERR-S4-02"), t("Biên"), t("Tự động"), t("Cao"), badge("Đã duyệt", "green")],
            [code("TC-0215"), "Chọn «Không sửa» không nhập lý do", codes("BR-S4-23, ERR-S4-03"), t("Lỗi"), t("Thủ công"), t("Trung bình"), badge("Chờ duyệt", "yellow")]]
    det = card("TC-0214: nhận xét 4 ký tự bị từ chối", stack(
        table(["Bước#", "Thao tác", "Kết quả mong đợi"], [["1", "Mở SCR-50 trên màn hình SCR-11", "Ô nhận xét trống"], ["2", "Nhập «abcd», bấm Gửi", "Hiện «Cần nhập nội dung nhận xét»; không lưu"]]),
        h2("Lịch sử sửa kết quả mong đợi"), timeline([("yellow", "Bước 2: «Cần nhập nhận xét» → «Cần nhập nội dung nhận xét»", "26/11/2026 10:02 · Thu Hà", t("Lý do") + ": khớp bảng ERR của SRS-04")])),
        extra=c.btn("Sửa", verb="sửa", sm=True))
    return stack(f, table(["Mã", "Tên", "Mã yêu cầu", "Loại", "Cách chạy", "Ưu tiên", "Duyệt"], rows, caption="Hiện 3 trên 318 TC"), det, row(c.link("Xem ma trận độ phủ", "SCR-59")))


@screen("SCR-59", err="ERR-PRJ-06",
        empty=("Chưa có test case để tính độ phủ", "Ma trận lấy mọi FR, BR, SCR, API của SRS và đếm test case của từng mã.", ("Mở bảng test case", "SCR-58")))
def scr59(c):
    c.head("Mã chưa có test case bị tô đỏ và chặn cổng 6.", row(badge("3 mã chưa có TC", "red"), btn("Xuất XLSX")))
    rows = [[code("FR-S4-09"), "FR", "4", ok(), "28/11/2026"], [code("BR-S4-23"), "BR", "1", ok(), "28/11/2026"], [code("SCR-50"), "SCR", "9", ok(False), "28/11/2026"], [code("API-07"), "API", "3", ok(), "27/11/2026"],
            [code("FR-S4-14"), "FR", "0", '<span class="badge t-red">' + t("Chưa có TC") + "</span>", ""]]
    return stack(grid(stat("FR có TC", "212 / 213"), stat("BR có TC", "95 / 96"), stat("SCR có TC", "76 / 77"), stat("API có TC", "13 / 13"), cls="g4"),
                 tabs([("Tất cả", 399), ("FR", 213), ("BR", 96), ("SCR", 77), ("API", 13)], 0, "Loại mã"),
                 table(["Mã", "Loại", "Số TC#", "Kết quả lần chạy gần nhất", "Ngày chạy"], rows, caption="Hiện 5 trên 399 mã", rowcls={2: "flag", 4: "bad"}), row(c.link("Mở đợt chạy SIT", "SCR-60")))


@screen("SCR-60", err="ERR-S6-07",
        empty=("Chưa có đợt chạy SIT nào", "Chọn bản build và môi trường rồi bắt đầu đợt chạy. Test case tự động chạy ngay; test case thủ công chờ bạn nhập kết quả.", None))
def scr60(c):
    w = c.can("chạy")
    c.head("Mỗi đợt chạy gắn với một bản build và một môi trường. Kết quả được tính theo test case và theo FR.", c.btn("Bắt đầu đợt chạy", "primary", verb="chạy"))
    pick = toolbar(field("Bản build", "select", "1.0.0-rc.2 · a41c9e0", ["1.0.0-rc.2 · a41c9e0", "1.0.0-rc.1 · 77b0c12"], srs=True, ro=not w), field("Môi trường", "select", "sit-local", ["sit-local", "uat-local"], srs=True, ro=not w))
    rows = [[code("TC-0213"), codes("FR-S4-09"), t("Tự động"), ok(), "1,2 giây", btn("Bằng chứng", "subtle", sm=True)], [code("TC-0214"), codes("FR-S4-09"), t("Tự động"), ok(False), "0,9 giây", c.link("Ghi DEF", "SCR-62", cls="btn sm")],
            [code("TC-0215"), codes("BR-S4-23"), t("Thủ công"), badge("Chờ nhập", "yellow"), "", c.link("Nhập kết quả", "SCR-61", cls="btn sm")],
            [code("TC-0190"), codes("FR-GAT-04"), t("Tự động"), badge("Không ổn định", "yellow"), "3 lần: đạt, không đạt, đạt", btn("Bằng chứng", "subtle", sm=True)]]
    fr = table(["FR", "Số TC#", "Đạt#", "Không đạt#", "Kết quả"], [[code("FR-S4-09"), "4", "3", "1", ok(False)], [code("FR-S4-10"), "3", "3", "0", ok()]])
    return stack(pick, card("Đợt chạy #7 · 1.0.0-rc.2 · sit-local", stack(row(badge("Đang chạy", "violet"), '<span class="dim">296 / 318 TC</span>'), prog(93, "violet")), h=2),
                 grid(stat("Tỷ lệ đạt", "94 %", "279 trên 296 TC đã chạy"), stat("Không đạt", "17"), stat("Chờ nhập thủ công", "22"), stat("Không ổn định", "1"), cls="g4"),
                 tabs(["Theo TC", "Theo FR"], 0, "Cách xem"), table(["TC", "Mã yêu cầu", "Cách chạy", "Kết quả", "Thời gian", ""], rows, rowcls={1: "bad", 3: "flag"}), card("Theo FR", fr, flush=True))


def step_form(c, verb, n, act, exp, res="", cm=""):
    w = c.can(verb) if verb else True
    return card(f"Bước {n}", form(kv([("Thao tác", e(act)), ("Kết quả mong đợi", e(exp))]),
                                  field("Kết quả", "radio", res, ["Đạt", "Không đạt"], req=True, srs=True, ro=not w),
                                  field("Nhận xét", "textarea", cm, srs=True, ro=not w, hint="Bắt buộc khi Không đạt: 5 đến 2.000 ký tự."),
                                  field("Bằng chứng", "file", [], srs=True, ro=not w, hint="Mỗi tệp tối đa 20 MB.")), h=3)


@screen("SCR-61", sk="form", narrow=True, err="ERR-S6-06",
        empty=("Không còn test case thủ công nào chờ nhập", "Mọi test case thủ công của đợt chạy này đã có kết quả.", ("Về đợt chạy SIT", "SCR-60")))
def scr61(c):
    c.head("TC-0215 · BR-S4-23, ERR-S4-03 · đợt chạy #7 · 1.0.0-rc.2 · sit-local", c.link("Về đợt chạy SIT", "SCR-60"), title="Nhập kết quả thủ công: TC-0215",
           crumbs=[c.link("Đợt chạy SIT", "SCR-60", cls=""), "TC-0215"])
    return stack(step_form(c, None, 1, "Mở một nhận xét ở trạng thái Mới trên SCR-50", "Hiện ba cách xử lý", "Đạt"),
                 step_form(c, None, 2, "Chọn «Không sửa», để trống lý do, bấm Áp dụng", "Hiện «Cần nhập lý do không sửa»; trạng thái nhận xét không đổi", "Không đạt", "Nhận xét chuyển sang Không sửa dù lý do trống."),
                 row(btn("Lưu kết quả", "primary"), c.link("Ghi DEF từ bước không đạt", "SCR-62")))


@screen("SCR-62", err="ERR-S6-03",
        empty=("Sổ lỗi đang trống", "Ghi DEF từ một test case không đạt hoặc một bước UAT không đạt.", ("Mở đợt chạy SIT", "SCR-60")))
def scr62(c):
    w, d = c.can("sửa"), c.can("quyết định hoãn")
    c.head("Mỗi lỗi dẫn về test case phát hiện và mã yêu cầu. Lỗi ngoài yêu cầu phải kèm một CR bổ sung yêu cầu.", row(badge("Lỗi lọt sau SIT: 1", "red"), c.btn("Ghi DEF", "primary", verb="sửa")))
    f = toolbar(field("Trạng thái", "select", "Đang mở", ["Tất cả", "Đang mở", "Đã đóng"]), field("Mức", "select", "Tất cả", ["Tất cả", "Nghiêm trọng", "Cao", "Trung bình", "Thấp"]), field("Mã yêu cầu", "search", "", ph="FR-S4-09"))
    rows = [[code("DEF-0031"), "Chọn «Không sửa» không cần lý do", codes("BR-S4-23"), sev("Cao"), dfs("Đang sửa"), "1.0.0-rc.2"], [code("DEF-0030"), "Nhận xét 4 ký tự vẫn được lưu", codes("FR-S4-09"), sev("Trung bình"), dfs("Chờ kiểm thử lại"), "1.0.0-rc.2"],
            [code("DEF-0027"), "Bảng trên điện thoại tràn ngang", codes("NFR-18"), sev("Thấp"), dfs("Hoãn"), "1.0.0-rc.1"]]
    det = card("DEF-0031", form(
        field("Tiêu đề", value="Chọn «Không sửa» không cần lý do", req=True, srs=True, ro=not w),
        fgrid(field("TC phát hiện hoặc bước UAT", "select", "TC-0215 · bước 2", ["TC-0215 · bước 2"], req=True, srs=True, ro=not w), field("Mã yêu cầu", "multi", ["BR-S4-23", "ERR-S4-03"], req=True, srs=True, ro=not w),
              field("Bản build", value="1.0.0-rc.2 · a41c9e0", req=True, srs=True, ro=not w), field("Mức nghiêm trọng", "select", "Cao", ["Nghiêm trọng", "Cao", "Trung bình", "Thấp"], req=True, srs=True, ro=not w)),
        field("Ngoài yêu cầu", "check", False, srs=True, ro=not w, hint="Khi chọn, bắt buộc có mã CR đề xuất bổ sung yêu cầu."),
        field("Bước tái hiện", "textarea", "1. Mở một nhận xét ở trạng thái Mới trên SCR-50\n2. Chọn «Không sửa», để trống lý do, bấm Áp dụng", req=True, srs=True, ro=not w),
        field("Bằng chứng", "file", ["tc-0215-buoc-2.png"], srs=True, ro=not w),
        fgrid(field("Lý do", "textarea", "", srs=True, ro=not d, hint="Bắt buộc khi chuyển sang Hoãn hoặc Không phải lỗi."), field("Người quyết định", "select", "", ["", "Minh An", "Quốc Bảo"], srs=True, ro=not d, hint="Với Hoãn: người giữ vai trò ký của cổng 6.")),
        actions=c.btn("Lưu", "primary", verb="sửa") + c.btn("Chuyển sang Hoãn", verb="quyết định hoãn") + c.btn("Không phải lỗi", verb="sửa") + c.link("Tạo CR bổ sung yêu cầu", "SCR-16", ok=w)))
    hist = card("Lịch sử trạng thái", timeline([("blue", dfs("Mới"), "28/11/2026 20:05 · Thu Hà", ""), ("violet", dfs("Đang sửa"), "28/11/2026 20:30 · Minh An", t("Giao lại cho tác tử code qua") + " TSK-0137")]))
    return stack(f, table(["Mã", "Tiêu đề", "Mã yêu cầu", "Mức", "Trạng thái", "Bản build"], rows, caption="Hiện 3 trên 31 DEF"), split(det, hist))


@screen("SCR-63", err="ERR-S6-02", err_detail="DEF-0031.",
        empty=("Chưa có kịch bản UAT", "Kịch bản UAT được lập theo từng UC của SRS khi phiên UAT mở.", ("Mở sổ lỗi", "SCR-62")))
def scr63(c):
    c.head("Đi từng bước của kịch bản trên bản build UAT và ghi kết quả. Bước không đạt cần nhận xét để lập lỗi.", row(badge("UC-14.4 · 2 / 5 bước", "blue"), c.link("Lập biên bản nghiệm thu", "SCR-64", cls="btn primary")))
    lst = table(["UC", "Kịch bản", "Số bước#", "Kết quả"], [[code("UC-14.1"), "Soạn và duyệt bộ quy chuẩn giao diện", "4", ok()], [code("UC-14.4"), "Dùng thử prototype và ghi nhận xét", "5", badge("Đang làm", "blue")], [code("UC-14.5"), "Yêu cầu sửa một màn hình", "3", badge("Chưa làm", "gray")]])
    s1 = step_form(c, "ghi kết quả", "2 · FR-S4-09", "Nhập nhận xét cho màn hình đang xem và bấm Gửi", "Nhận xét xuất hiện ở trạng thái Mới, gắn mã SCR", "Đạt")
    s2 = step_form(c, "ghi kết quả", "3 · FR-S4-09", "Chọn «Chuyển thành CR» cho nhận xét vừa ghi", "Mở Chi tiết CR đã điền mã SCR và nội dung nhận xét", "")
    return split(stack(s1, s2, row(c.btn("Lưu kết quả", "primary", verb="ghi kết quả"), c.link("Ghi DEF từ bước không đạt", "SCR-62"))), card("Kịch bản theo UC", lst, flush=True), wide=True)


@screen("SCR-64", sk="doc", err="ERR-PRJ-06",
        empty=("Chưa lập biên bản nghiệm thu", "Biên bản được lập từ kết quả UAT khi mọi bước của mọi UC đã có kết quả.", ("Mở phiên UAT", "SCR-63")))
def scr64(c):
    c.head("Biên bản gồm 5 mục và là tài liệu được ký ở cổng 6.", btn("Xuất DOCX") + c.link("Nộp vào cổng 6", "SCR-06", cls="btn primary"))
    uc = table(["UC", "Số bước#", "Đạt#", "Không đạt#", "Kết quả"], [[code("UC-14.1"), "4", "4", "0", ok()], [code("UC-14.4"), "5", "5", "0", ok()], [code("UC-14.5"), "3", "3", "0", ok()]], caption="Hiện 3 trên 67 UC")
    df = table(["DEF", "Tiêu đề", "Mức", "Quyết định", "Người quyết định"], [[c.clink("DEF-0027", "SCR-62", "Mở DEF"), "Bảng trên điện thoại tràn ngang", sev("Thấp"), dfs("Hoãn"), "Quốc Bảo"]])
    return stack(card("1. Phạm vi", p("67 UC của Pha 0 đến Pha 2 theo kế hoạch kiểm thử 1.0.")), card("2. Bản build", kv([("Bản build", code("1.0.0-rc.3 · c7d2f41")), ("Môi trường", "uat-local"), ("Thời gian UAT", "27/11/2026 đến 28/11/2026")])),
                 card("3. Kết quả theo UC", uc, flush=True), card("4. DEF còn mở và quyết định", df, flush=True),
                 card("5. Kết luận", p("Chấp nhận bản build 1.0.0-rc.3 để chuyển sang giai đoạn 7. Một lỗi mức Thấp được hoãn sang bản 1.0.1.")))
