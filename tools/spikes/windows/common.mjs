// Phần dùng chung của các phép thử trong tools/spikes/windows: ghi kết quả ra tệp JSON theo hệ điều hành.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, '..', '..', '..');
export const RESULTS_FILE = path.join(HERE, 'results', `results-${process.platform}.json`);

// Bỏ đường dẫn máy và tên người dùng khỏi dữ liệu trước khi ghi vào repo.
export function scrub(value) {
  const user = os.userInfo().username;
  const home = os.homedir();
  const walk = (v) => {
    if (typeof v === 'string') {
      let t = v.split(home).join('<HOME>').split(home.replaceAll('\\', '/')).join('<HOME>');
      if (user && user.length >= 3) t = t.split(user).join('<USER>');
      return t;
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object')
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(value);
}

export function saveResult(name, data) {
  let store = {};
  try {
    store = JSON.parse(fs.readFileSync(RESULTS_FILE, 'utf8'));
  } catch {
    /* lần chạy đầu */
  }
  store[name] = scrub({
    ...data,
    ranAt: new Date().toISOString(),
    node: process.version,
    platform: process.platform,
    osRelease: os.release(),
  });
  fs.mkdirSync(path.dirname(RESULTS_FILE), { recursive: true });
  fs.writeFileSync(RESULTS_FILE, JSON.stringify(store, null, 2) + '\n', 'utf8');
}
