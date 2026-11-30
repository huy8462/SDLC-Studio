// Trang tạm của máy chủ: đổi mã khởi động (phần sau dấu # của địa chỉ) lấy cookie phiên, rồi đọc
// trạng thái phiên. Mã nằm sau dấu # nên không được gửi tới máy chủ trong địa chỉ hay tiêu đề
// Referer; trang xóa nó khỏi thanh địa chỉ ngay sau khi đọc.
const status = document.getElementById('status');

async function main() {
  const token = new URLSearchParams(location.hash.slice(1)).get('token');
  if (token) {
    history.replaceState(null, '', location.pathname);
    const r = await fetch('/api/v1/session/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    if (!r.ok) {
      const body = await r.json().catch(() => ({}));
      status.textContent = `Không đổi được mã khởi động (${body.code ?? r.status}). Hãy chạy lại sdlc serve.`;
      return;
    }
  }
  const s = await fetch('/api/v1/session');
  if (!s.ok) {
    status.textContent = 'Chưa có phiên. Hãy mở địa chỉ có mã khởi động mà lệnh sdlc serve in ra.';
    return;
  }
  const session = await s.json();
  status.textContent = session.setupDone
    ? `Đã có phiên của ${session.user?.displayName ?? ''}. Phiên bản ${session.version}.`
    : `Đã có phiên. Bản cài đặt chưa thiết lập lần đầu (SCR-01). Phiên bản ${session.version}.`;
}

main().catch(() => {
  status.textContent = 'Không kết nối được tới máy chủ SDLC Studio.';
});
