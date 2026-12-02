/* global __ENV */
// Kịch bản tải cho NFR-09 của SDLC Studio (TSK-161): P95 tối đa 2 giây cho danh sách dự án, tổng quan
// dự án và mở một tài liệu có tối đa 300 mục, đo trên bản cài ở môi trường SIT cục bộ.
// Chép vào docs/RELEASE/perf/ của dự án mẫu (cùng scenarios.yaml) rồi chạy trên SCR-67.
// Biến: BASE_URL, SUT_HEADERS (JSON tiêu đề xác thực, từ kho bí mật theo secretRef của môi trường),
// SDLC_PROJECT (mặc định SDLC-STUDIO), SDLC_DOC (mặc định SRS-00). K6_VUS, K6_DURATION do sản phẩm đặt.
import http from 'k6/http';
import { check } from 'k6';

const BASE = `${__ENV.BASE_URL}/api/v1`;
const HEADERS = JSON.parse(__ENV.SUT_HEADERS || '{}');
const PROJECT = __ENV.SDLC_PROJECT || 'SDLC-STUDIO';
const DOC = __ENV.SDLC_DOC || 'SRS-00';
const params = { headers: HEADERS };

export default function () {
  const list = http.get(`${BASE}/projects`, params);
  check(list, { 'danh sách dự án 200': (r) => r.status === 200 });
  const overview = http.get(`${BASE}/projects/${PROJECT}/overview`, params);
  check(overview, { 'tổng quan 200': (r) => r.status === 200 });
  const doc = http.get(`${BASE}/projects/${PROJECT}/documents/${DOC}`, params);
  check(doc, { 'mở tài liệu 200': (r) => r.status === 200 });
}
