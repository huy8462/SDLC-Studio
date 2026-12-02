#!/usr/bin/env node
// Dựng DA-MAU đúng trạng thái cho từng UC (hoặc từng bước) của buổi UAT Pha 4 (TSK-156, phương án B,
// 13 UC xương sống). Môi trường UAT là một bộ khung SIT (`tools/dev/sit-harness.mjs`) chạy trên máy
// Windows của chủ sản phẩm; lệnh này gọi `/__sit/reset` của bộ khung với trạng thái chuẩn và bộ dữ liệu.
//
//   node tools/dev/uat-state.mjs [--url http://127.0.0.1:4690] UC-4.2 [bước]
//   node tools/dev/uat-state.mjs --list
//
// Bảng dưới là nguồn của mục "Chuẩn bị" trong tools/dev/p4-uat-huong-dan.md.

/** Chuẩn bị theo UC; `steps` ghi đè cho bước cần trạng thái riêng. */
export const UAT_PREP = {
  'UC-1.1': { reset: { state: 'S0' } },
  'UC-2.2': {
    reset: { state: 'S1', fixture: 'brd-mau' },
    steps: { 4: { reset: { state: 'S3' } } },
  },
  'UC-3.1': { reset: { state: 'S1', fixture: 'trc-loi' } },
  'UC-4.1': {
    reset: { state: 'S1', fixture: ['brd-mau', 'so-lieu-5'] },
    steps: { 3: { reset: { state: 'S3', fixture: 'cr-so-lieu' } } },
  },
  'UC-4.2': {
    reset: { state: 'G1-CO-CO' },
    steps: {
      2: { reset: { state: 'G1-CHO-KY' } },
      3: { reset: { state: 'G2-CHO-KY' } },
      4: { reset: { state: 'G1-CHO-KY' } },
      5: { reset: { state: 'G1-CHO-KY' } },
      6: { reset: { state: 'G1-CHO-KY' }, note: 'Sửa BRD ngoài hệ thống trước khi bấm Duyệt' },
    },
  },
  'UC-5.1': { reset: { state: 'S3' } },
  'UC-6.1': { reset: { state: 'S3' } },
  'UC-11.3': { reset: { state: 'S1', fixture: 'brd-mau' } },
  'UC-12.3': { reset: { state: 'S2' } },
  'UC-13.4': { reset: { state: 'S3', fixture: 'tsd-mau' } },
  'UC-14.4': { reset: { state: 'S4' } },
  'UC-15.3': { reset: { state: 'S5' } },
  'UC-16.4': { reset: { state: 'S6' } },
};

function prepOf(uc, step) {
  const p = UAT_PREP[uc];
  if (!p) throw new Error(`UC ngoài phạm vi UAT: ${uc} (xem --list)`);
  return (step && p.steps?.[step]) || p;
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--list')) {
    for (const [uc, p] of Object.entries(UAT_PREP))
      console.log(
        uc,
        JSON.stringify(p.reset),
        p.steps ? `(bước riêng: ${Object.keys(p.steps)})` : '',
      );
    return;
  }
  const i = argv.indexOf('--url');
  const url = i >= 0 ? argv[i + 1] : 'http://127.0.0.1:4690';
  const rest = argv.filter((_, k) => k !== i && k !== i + 1);
  const [uc, step] = rest;
  if (!uc) throw new Error('Cần mã UC, ví dụ UC-4.2');
  const prep = prepOf(uc, step);
  const r = await fetch(`${url}/__sit/reset`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(prep.reset),
  });
  const body = await r.json();
  if (!r.ok) throw new Error(`Không dựng được: ${JSON.stringify(body)}`);
  console.log(`${uc}${step ? ` bước ${step}` : ''}: đã dựng ${JSON.stringify(body)}`);
  if (prep.note) console.log(`Lưu ý: ${prep.note}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
