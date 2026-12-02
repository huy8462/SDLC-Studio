// Nạp trước vào tiến trình của hệ thống được kiểm thử trong bộ khung SIT (`node --import`; TSK-153), chỉ
// ở môi trường SIT cục bộ:
//
// - Đồng hồ: TC đặt "ngày hệ thống" (TC-S1-055 đến 058) qua `/__sit/clock`; bộ khung ghi độ lệch vào
//   `$SDLC_SIM_DIR/clock.json` ({offsetMs}), `Date` của tiến trình cộng độ lệch đó, commit do hệ thống
//   tạo mang ngày đã đặt (GIT_AUTHOR_DATE, GIT_COMMITTER_DATE).
// - Máy chủ web giả lập `may-chu-gia-lap.test` của bộ dữ liệu giai đoạn 1: yêu cầu HTTP tới tên này được
//   chuyển tới máy chủ giả lập của bộ khung (`127.0.0.1:$SDLC_SIM_MOCK_PORT`). Địa chỉ IP viết thẳng
//   không qua bước phân giải tên, nên bộ chặn dải nội bộ của API-06 chỉ được bỏ qua cho tên này.
import { readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import { syncBuiltinESMExports } from 'node:module';
import { join } from 'node:path';

const SIM_DIR = process.env.SDLC_SIM_DIR ?? '';
const MOCK_PORT = process.env.SDLC_SIM_MOCK_PORT ?? '';
export const MOCK_HOST = 'may-chu-gia-lap.test';

const RealDate = Date;
const clockFile = join(SIM_DIR, 'clock.json');
let offset = 0;
let checkedAt = 0;
let mtime = 0;
function currentOffset() {
  const t = RealDate.now();
  if (t - checkedAt < 250) return offset;
  checkedAt = t;
  try {
    const m = statSync(clockFile).mtimeMs;
    if (m !== mtime) {
      mtime = m;
      offset = Number(JSON.parse(readFileSync(clockFile, 'utf8')).offsetMs) || 0;
    }
  } catch {
    offset = 0;
    mtime = 0;
  }
  // Commit của hệ thống (git chạy ở tiến trình con) cũng mang ngày đã đặt.
  if (offset !== 0) {
    const d = `@${Math.floor((t + offset) / 1000)} +0000`;
    process.env.GIT_AUTHOR_DATE = d;
    process.env.GIT_COMMITTER_DATE = d;
  } else {
    delete process.env.GIT_AUTHOR_DATE;
    delete process.env.GIT_COMMITTER_DATE;
  }
  return offset;
}

// Phiên đăng nhập (session.js của máy chủ) dùng giờ thật: đặt ngày hệ thống xa hơn thời gian chờ 12 giờ
// của phiên không làm phiên của bộ khung hết hạn (SYS-04) và mất luôn cho các TC sau.
const SESSION_MODULE = /[\\/]server[\\/]dist[\\/]session\.js/;
function shift() {
  const o = currentOffset();
  return o !== 0 && SESSION_MODULE.test(new Error().stack ?? '') ? 0 : o;
}

class SitDate extends RealDate {
  constructor(...args) {
    if (args.length === 0) super(RealDate.now() + shift());
    else super(...args);
  }
  static now() {
    return RealDate.now() + shift();
  }
}
if (SIM_DIR) globalThis.Date = SitDate;

if (MOCK_PORT) {
  const original = http.request;
  http.request = function request(url, options, cb) {
    if (url instanceof URL && url.hostname === MOCK_HOST) {
      url = new URL(`${url.pathname}${url.search}`, `http://127.0.0.1:${MOCK_PORT}`);
    } else if (typeof url === 'string' && new URL(url).hostname === MOCK_HOST) {
      const u = new URL(url);
      url = `http://127.0.0.1:${MOCK_PORT}${u.pathname}${u.search}`;
    }
    return original.call(this, url, options, cb);
  };
  syncBuiltinESMExports();
}
