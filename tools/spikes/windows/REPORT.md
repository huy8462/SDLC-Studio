# Báo cáo phép thử 2 và 3: git, cây làm việc phụ, khóa ghi và kho bí mật trên Windows

| Mục | Nội dung |
|---|---|
| Mã việc | TSK-004 (đợt P0, mốc M0.1) |
| Rủi ro được thử | Rủi ro 5 ở mục 13 của TSD; ADR-005, ADR-008, ADR-013, ADR-018 |
| Ngày chạy | 29/11/2026 |
| Máy chạy | Máy của chủ sản phẩm: Windows Server 2022 (10.0.20348), Node.js 24.21.0, git 2.55.0.windows.5 |
| Dữ liệu gốc | `tools/spikes/windows/results/results-win32.json` (đã bỏ đường dẫn máy và tên người dùng) |
| Kết luận | **Cả ba phép thử đạt.** Có hai điều chỉnh thiết kế cần một CR nhỏ (mục 5) |

## 1. Cách chạy lại

```text
cd tools/spikes
npm install
node windows/worktree.mjs
node windows/lock-rename.mjs
node windows/keyring.mjs
```

Mỗi tập lệnh thoát với mã 0 khi đạt và ghi kết quả vào `windows/results/results-<hệ điều hành>.json`. Tập lệnh chạy được trên macOS và Linux để kiểm chéo, nhưng kết luận dưới đây chỉ lấy từ lần chạy trên Windows.

## 2. Phép thử 2a: git và cây làm việc phụ (`worktree.mjs`)

Repo tạm đặt ở `%TEMP%\SDLC Studio thử nghiệm <mã>\Dự án mẫu số 1` (có dấu tiếng Việt và khoảng trắng, dài 88 ký tự). Cây làm việc phụ đặt ở `%APPDATA%\sdlc-studio-spike-<mã>\wt\TSK-001` đến `TSK-020`.

| Bước | Kết quả | Thời gian |
|---|---|---|
| Tạo repo trong thư mục có dấu tiếng Việt và khoảng trắng, commit đầu | Đạt | 0,6 giây |
| `rev-parse --show-toplevel` và `log --format` đọc lại đúng UTF-8 (đường dẫn, tên tác giả "Nguyễn Văn Thử", thông điệp có dấu) | Đạt | 0,3 giây |
| Tạo 20 cây làm việc phụ, mỗi cây một nhánh `tsk/TSK-0xx` | Đạt | 9,7 giây (khoảng 0,5 giây mỗi cây) |
| Commit trong từng cây bằng `--author` tùy ý, người commit là "SDLC Studio" đặt qua `-c user.name`, không đụng cấu hình git của người dùng | Đạt | 14,6 giây (20 cây, mỗi cây 3 lệnh git) |
| Dò độ dài đường dẫn (bảng dưới) | Đạt | 4,2 giây |
| `merge --ff-only` một nhánh `tsk` vào `main` | Đạt | 0,5 giây |
| `worktree remove --force` 20 cây rồi `worktree prune` | Đạt | 4,6 giây |
| Không còn thư mục dưới `wt`, không còn mục trong `.git/worktrees` | Đạt | |
| Xóa nhánh, xóa thư mục tạm | Đạt | 3,9 giây |

Cấu hình cố định dùng cho mọi lệnh git trong phép thử (đề xuất giữ cho CMP-02): `--no-pager -c core.quotepath=false -c core.hooksPath= -c i18n.logOutputEncoding=utf-8 -c commit.gpgsign=false`, biến môi trường `GIT_TERMINAL_PROMPT=0`.

### Độ dài đường dẫn

Máy thử không bật `LongPathsEnabled` trong registry (giá trị mặc định của Windows). Mỗi dòng là một tệp có độ dài đường dẫn tuyệt đối đúng bằng mốc.

| Độ dài tuyệt đối | Node.js ghi và đọc | `git add` mặc định | `git add` với `core.longpaths=true` |
|---|---|---|---|
| 200 | Được | Được | Được |
| 240 | Được | **Lỗi** | Được |
| 248, 255, 259, 260, 261 | Được | **Lỗi** | Được |
| 300, 400 | Được | **Lỗi** | Được |

Commit và `status` với `core.longpaths=true` chạy đúng trên cây có tệp 400 ký tự; `worktree remove` cũng gỡ được cây đó.

Phép thử không dò các mốc giữa 200 và 240, nên giới hạn thật của git khi không bật `core.longpaths` nằm đâu đó trong khoảng này; con số an toàn đã đo được là 200.

## 3. Phép thử 2b: khóa ghi và ghi nguyên tử (`lock-rename.mjs`)

### Khóa ghi bằng tệp tạo với cờ độc quyền (`fs.open(path, 'wx')`)

| Trường hợp | Kết quả |
|---|---|
| 2 tiến trình cùng lấy khóa, 50 vòng | Đạt: 50 trên 50 vòng có đúng một tiến trình thắng; bên thua nhận `EEXIST` |
| 8 tiến trình cùng lấy khóa, 50 vòng | Đạt: 50 trên 50 vòng có đúng một tiến trình thắng; 350 lần thua đều là `EEXIST` |
| Tiến trình giữ khóa thoát mà không xóa tệp khóa | Tệp khóa còn nguyên (đúng như dự kiến); nhận biết được khóa cũ bằng cách ghi `pid` vào tệp khóa và kiểm tiến trình đó còn sống không |

### Ghi nguyên tử: ghi tệp tạm cùng thư mục, `fsync`, rồi `rename` đè

| Mã | Hoàn cảnh của tệp đích | Không thử lại | Thử lại mỗi 50 ms |
|---|---|---|---|
| B1 | Không ai mở | Được ngay | |
| B2, B2b | Một tiến trình Node.js khác đang mở để đọc (giữ 3 giây) | **`EPERM`**; tệp đích nguyên vẹn, không còn tệp tạm | Được sau 52 lần, 3,0 giây, tức ngay khi bên kia đóng tệp |
| B3, B4 | Một tiến trình khác giữ tệp không cho xóa (`FileShare.Read`, kiểu Word hoặc Excel) | **`EPERM`**; tệp đích nguyên vẹn, không còn tệp tạm | Được sau 29 lần, 1,6 giây, ngay khi bên kia nhả tệp |
| B5 | Đang mở ở Notepad | Được ngay (Notepad đọc xong là đóng tệp) | |

Điểm khác với giả định khi thiết kế: trên Windows, `rename` đè lên một tệp đang được **bất kỳ** tiến trình nào mở đều bị từ chối, kể cả khi bên kia chỉ mở để đọc bằng Node.js. Thao tác thất bại sạch (không hỏng tệp đích, không để lại tệp tạm) nhưng không tự thành công.

## 4. Phép thử 3: kho bí mật của hệ điều hành (`keyring.mjs`)

Thư viện `@napi-rs/keyring` 2.1.2 (giấy phép MIT), tệp nhị phân dựng sẵn cho Windows x64 nạp được ngay sau `npm install`, không cần công cụ biên dịch.

| Bước | Kết quả |
|---|---|
| Nạp thư viện | Đạt (33 ms) |
| Đọc mục chưa có | Trả `null`, không ném lỗi |
| Ghi giá trị 108 ký tự (cỡ một khóa API của Claude) | Đạt (7 ms) |
| Đọc lại bằng một đối tượng `Entry` mới | Đúng nguyên giá trị (2 ms) |
| Ghi đè bằng giá trị có dấu tiếng Việt và ký hiệu Unicode, đọc lại | Đúng nguyên giá trị |
| Xóa | Trả `true`; đọc lại trả `null` |
| Xóa lần hai | Trả `false`, không ném lỗi |

Sau phép thử, `cmdkey /list` không còn mục `sdlc-studio-spike`. Không có cửa sổ hỏi quyền và không bị phần mềm diệt virus chặn.

Trên máy Linux không có Secret Service (máy dựng trên đám mây), cùng tập lệnh cho lỗi `Couldn't access platform storage: AccessDenied` ở bước ghi. Đây đúng là tình huống ADR-013 đã lường (dùng tệp chỉ chủ sở hữu đọc được và ghi cảnh báo), và là dấu hiệu để CMP-13 nhận biết.

## 5. Kết luận theo điều kiện hoàn thành của TSK-004

| Câu hỏi | Kết luận |
|---|---|
| Độ dài đường dẫn tối đa an toàn | **200 ký tự** tuyệt đối nếu không cấu hình gì. Với `core.longpaths=true`, đã thử tới 400 ký tự đều chạy đúng, kể cả khi Windows không bật `LongPathsEnabled` |
| Cách đặt thư mục cây làm việc phụ | `%APPDATA%\sdlc-studio\wt\<mã ngắn>` dùng được: gốc cây dài khoảng 80 ký tự, còn khoảng 120 ký tự cho đường dẫn bên trong repo trước mốc 200. Thư mục repo có dấu tiếng Việt và khoảng trắng không gây lỗi |
| Khóa ghi | Tệp tạo với cờ `wx` đủ tin cậy giữa các tiến trình. Tệp khóa phải ghi `pid` để nhận biết khóa cũ |
| Ghi nguyên tử | Đổi tên đè dùng được, với điều kiện **có thử lại** khi gặp `EPERM`, `EBUSY`, `EACCES` |
| Kho bí mật | `@napi-rs/keyring` dùng được trên máy chủ sản phẩm với Windows Credential Manager; giữ nguyên ADR-013 |

### Đề xuất điều chỉnh thiết kế (cần CR, chờ chủ sản phẩm duyệt)

Phép thử đạt nên không phải đổi phương án, nhưng có hai chỗ cần ghi thêm vào thiết kế trước khi viết CMP-02 và CMP-01:

| STT | Chỗ sửa | Nội dung đề xuất | Căn cứ |
|---|---|---|---|
| 1 | ADR-005 (cấu hình cố định của lệnh git) và ADR-018 (quy ước đường dẫn) | Thêm `core.longpaths=true` vào cấu hình cố định của mọi lệnh git mà CMP-02 gọi, và ghi `core.longpaths=true` vào cấu hình cục bộ của repo khi tạo dự án, vì tác tử code (ADR-007) tự gọi git trong cây làm việc phụ mà không qua CMP-02. Giữ quy ước đường dẫn cây làm việc phụ ngắn | Bảng độ dài đường dẫn ở mục 2 |
| 2 | DDD-00, phần ghi tệp của kho tài liệu và hồ sơ (`.sdlc`) | Ghi nguyên tử bằng đổi tên đè phải thử lại khi gặp `EPERM`, `EBUSY`, `EACCES`: mỗi 50 ms, tối đa 5 giây; hết thời gian thì xóa tệp tạm và báo lỗi "tệp đang được chương trình khác mở". Tiến trình của chính SDLC Studio không giữ tệp mở lâu hơn một lần đọc | Bảng B2 đến B4 ở mục 3 |

### Điểm lệch so với danh sách tệp dự kiến của TSK

- Thêm `tools/spikes/package.json` và `package-lock.json`: gói riêng, không thuộc workspaces của sản phẩm, để phép thử cài `execa` và `@napi-rs/keyring` mà không đưa thư viện vào sản phẩm trước khi có TSK dùng tới. Vì vậy `THIRD-PARTY.md` chưa liệt kê hai thư viện này (cả hai giấy phép MIT).
- Thêm `tools/spikes/windows/common.mjs` (ghi kết quả) và thư mục `results/`.
- Thêm hai dòng vào `.prettierignore` để Prettier không định dạng lại dữ liệu ghi từ lần chạy thật.
