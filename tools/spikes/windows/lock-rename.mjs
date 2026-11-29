#!/usr/bin/env node
// TSK-004, phép thử 2 (bước 2): khóa ghi bằng tệp tạo với cờ độc quyền, và ghi nguyên tử bằng đổi tên đè.
//
// Cách dùng (từ thư mục tools/spikes): node windows/lock-rename.mjs [--rounds 50] [--procs 2]
//
// Phần A. Nhiều tiến trình cùng mở tệp khóa với cờ `wx` (O_CREAT | O_EXCL) vào cùng một thời điểm:
//         mỗi vòng phải có đúng một tiến trình thắng.
// Phần B. Ghi tệp tạm rồi `rename` đè lên tệp đích trong bốn hoàn cảnh:
//         B1 không ai mở; B2 một tiến trình Node khác đang mở để đọc; B3 một tiến trình khác giữ tệp
//         theo kiểu trình soạn thảo không cho xóa (Windows: FileShare.Read); B4 như B3 nhưng có thử lại
//         tới khi bên kia nhả tệp. Sau mỗi trường hợp không được còn tệp tạm.

import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { saveResult } from './common.mjs';

const SELF = fileURLToPath(import.meta.url);
const IS_WIN = process.platform === 'win32';
const argv = process.argv.slice(2);
const num = (flag, def) => (argv.includes(flag) ? Number(argv[argv.indexOf(flag) + 1]) : def);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------------------------
// Vai tiến trình con
// ---------------------------------------------------------------------------------------------
if (argv[0] === '--child-lock') {
  // Chờ tới đúng mốc thời gian rồi thử lấy khóa; in kết quả một dòng.
  const [, lockFile, startAt] = argv;
  while (Date.now() < Number(startAt)) {
    /* chờ bận để các tiến trình xuất phát sát nhau */
  }
  try {
    const fd = fs.openSync(lockFile, 'wx');
    fs.writeSync(fd, JSON.stringify({ pid: process.pid, at: new Date().toISOString() }));
    fs.closeSync(fd);
    process.stdout.write('WON\n');
  } catch (e) {
    process.stdout.write(`LOST ${e.code}\n`);
  }
  process.exit(0);
}

if (argv[0] === '--child-hold') {
  // Giữ tệp mở để đọc bằng Node trong một khoảng thời gian.
  const [, file, ms] = argv;
  const fd = fs.openSync(file, 'r');
  process.stdout.write('HOLDING\n');
  setTimeout(() => {
    fs.closeSync(fd);
    process.exit(0);
  }, Number(ms));
} else {
  await main();
}

// ---------------------------------------------------------------------------------------------
// Ghi nguyên tử: ghi tệp tạm cùng thư mục, fsync, đổi tên đè; lỗi thì xóa tệp tạm.
// ---------------------------------------------------------------------------------------------
async function atomicWrite(file, content, { retries = 0, delayMs = 50 } = {}) {
  const tmp = `${file}.${process.pid}.${Date.now().toString(36)}.tmp`;
  const fd = fs.openSync(tmp, 'wx');
  try {
    fs.writeSync(fd, content);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  let attempt = 0;
  const started = Date.now();
  for (;;) {
    try {
      fs.renameSync(tmp, file);
      return { ok: true, attempts: attempt + 1, waitedMs: Date.now() - started };
    } catch (e) {
      const retryable = ['EPERM', 'EBUSY', 'EACCES'].includes(e.code);
      if (!retryable || attempt >= retries) {
        fs.rmSync(tmp, { force: true });
        return { ok: false, attempts: attempt + 1, waitedMs: Date.now() - started, code: e.code };
      }
      attempt += 1;
      await sleep(delayMs);
    }
  }
}

function tmpLeft(dir) {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.tmp'));
}

function waitLine(child, text, timeoutMs = 15_000) {
  return new Promise((resolve, reject) => {
    let buf = '';
    const t = setTimeout(
      () => reject(new Error(`không thấy "${text}" sau ${timeoutMs} ms: ${buf}`)),
      timeoutMs,
    );
    child.stdout.on('data', (d) => {
      buf += d;
      if (buf.includes(text)) {
        clearTimeout(t);
        resolve();
      }
    });
    child.on('error', (e) => {
      clearTimeout(t);
      reject(e);
    });
  });
}

// Giữ tệp theo kiểu không chia sẻ quyền xóa. Windows: PowerShell mở với FileShare.Read.
function holdExclusive(file, ms) {
  if (!IS_WIN) return null;
  const script = `$f=[System.IO.File]::Open('${file.replaceAll("'", "''")}','Open','Read','Read'); Write-Output 'HOLDING'; Start-Sleep -Milliseconds ${ms}; $f.Close()`;
  return spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
}

async function main() {
  const ROUNDS = num('--rounds', 50);
  const PROCS = num('--procs', 2);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdlc-spike-khóa ghi '));
  const out = { rounds: ROUNDS, procs: PROCS };
  console.log(`Thư mục thử: ${dir}`);

  // ----- Phần A: tranh khóa -----
  for (const procs of [PROCS, 8]) {
    const winners = { 0: 0, 1: 0, many: 0 };
    const loseCodes = {};
    const t0 = Date.now();
    for (let r = 0; r < ROUNDS; r += 1) {
      const lock = path.join(dir, `run-${procs}-${r}.lock`);
      const startAt = Date.now() + 400;
      const results = await Promise.all(
        Array.from(
          { length: procs },
          () =>
            new Promise((resolve) => {
              const c = spawn(process.execPath, [SELF, '--child-lock', lock, String(startAt)], {
                stdio: ['ignore', 'pipe', 'inherit'],
                windowsHide: true,
              });
              let buf = '';
              c.stdout.on('data', (d) => {
                buf += d;
              });
              c.on('close', () => resolve(buf.trim()));
            }),
        ),
      );
      const won = results.filter((x) => x === 'WON').length;
      for (const x of results)
        if (x.startsWith('LOST')) loseCodes[x.slice(5)] = (loseCodes[x.slice(5)] || 0) + 1;
      if (won === 1) winners[1] += 1;
      else if (won === 0) winners[0] += 1;
      else winners.many += 1;
      fs.rmSync(lock, { force: true });
    }
    const key = `lock${procs}`;
    out[key] = {
      procs,
      rounds: ROUNDS,
      exactlyOne: winners[1],
      none: winners[0],
      moreThanOne: winners.many,
      loseCodes,
      ms: Date.now() - t0,
      pass: winners[1] === ROUNDS,
    };
    console.log(
      `  ${out[key].pass ? 'ĐẠT       ' : 'KHÔNG ĐẠT '} A. ${procs} tiến trình tranh khóa, ${ROUNDS} vòng: đúng một thắng ${winners[1]}, không ai ${winners[0]}, nhiều hơn một ${winners.many}; mã lỗi bên thua ${JSON.stringify(loseCodes)}`,
    );
  }

  // Khóa cũ còn lại sau khi tiến trình chết: tệp khóa không tự mất, phải có cách nhận biết.
  {
    const lock = path.join(dir, 'stale.lock');
    const c = spawn(process.execPath, [SELF, '--child-lock', lock, String(Date.now())], {
      stdio: ['ignore', 'pipe', 'inherit'],
      windowsHide: true,
    });
    await new Promise((r) => c.on('close', r));
    const info = JSON.parse(fs.readFileSync(lock, 'utf8'));
    let ownerAlive = true;
    try {
      process.kill(info.pid, 0);
    } catch (e) {
      ownerAlive = e.code === 'EPERM';
    }
    out.staleLock = {
      lockFileRemainsAfterOwnerExit: fs.existsSync(lock),
      ownerPidDetectedDead: !ownerAlive,
      pass: fs.existsSync(lock) && !ownerAlive,
    };
    console.log(
      `  ${out.staleLock.pass ? 'ĐẠT       ' : 'KHÔNG ĐẠT '} A. Khóa cũ: tệp khóa còn sau khi chủ thoát=${out.staleLock.lockFileRemainsAfterOwnerExit}, nhận biết chủ đã chết qua pid=${out.staleLock.ownerPidDetectedDead}`,
    );
    fs.rmSync(lock, { force: true });
  }

  // ----- Phần B: đổi tên đè -----
  const target = path.join(dir, 'tài liệu đang mở.md');
  fs.writeFileSync(target, 'bản 0\n', 'utf8');

  // B1: không ai mở
  {
    const r = await atomicWrite(target, 'bản 1\n');
    const ok = r.ok && fs.readFileSync(target, 'utf8') === 'bản 1\n' && tmpLeft(dir).length === 0;
    out.renamePlain = { ...r, tmpLeft: tmpLeft(dir).length, pass: ok };
    console.log(
      `  ${ok ? 'ĐẠT       ' : 'KHÔNG ĐẠT '} B1. Đổi tên đè khi không ai mở: ${JSON.stringify(r)}`,
    );
  }

  // B2: tiến trình Node khác đang mở để đọc.
  // Lần chạy đầu trên Windows Server 2022 cho EPERM ngay, nên B2 chỉ đòi thất bại sạch
  // (tệp đích nguyên vẹn, không còn tệp tạm), còn B2b đòi thành công khi có thử lại.
  {
    const holder = spawn(process.execPath, [SELF, '--child-hold', target, '3000'], {
      stdio: ['ignore', 'pipe', 'inherit'],
      windowsHide: true,
    });
    await waitLine(holder, 'HOLDING');
    const before = fs.readFileSync(target, 'utf8');
    const r = await atomicWrite(target, 'bản 2\n');
    const after = fs.readFileSync(target, 'utf8');
    const left = tmpLeft(dir).length;
    const ok = left === 0 && (r.ok ? after === 'bản 2\n' : after === before);
    out.renameWhileNodeReader = {
      ...r,
      targetIntact: r.ok || after === before,
      tmpLeft: left,
      pass: ok,
    };
    console.log(
      `  ${ok ? 'ĐẠT       ' : 'KHÔNG ĐẠT '} B2. Đổi tên đè khi tiến trình Node khác đang mở đọc, không thử lại: ${JSON.stringify(r)}; tệp tạm còn=${left}`,
    );
    const r2 = await atomicWrite(target, 'bản 2b\n', { retries: 100, delayMs: 50 });
    const ok2 =
      r2.ok && fs.readFileSync(target, 'utf8') === 'bản 2b\n' && tmpLeft(dir).length === 0;
    out.renameWhileNodeReaderWithRetry = { ...r2, tmpLeft: tmpLeft(dir).length, pass: ok2 };
    console.log(
      `  ${ok2 ? 'ĐẠT       ' : 'KHÔNG ĐẠT '} B2b. Như B2, thử lại mỗi 50 ms tới 5 giây: ${JSON.stringify(r2)}`,
    );
    await new Promise((res) => holder.on('close', res));
  }

  // B3 và B4: tệp bị giữ không cho xóa (chỉ có nghĩa trên Windows)
  if (IS_WIN) {
    {
      const holder = holdExclusive(target, 4000);
      await waitLine(holder, 'HOLDING');
      const before = fs.readFileSync(target, 'utf8');
      const r = await atomicWrite(target, 'bản 3\n');
      const after = fs.readFileSync(target, 'utf8');
      const left = tmpLeft(dir).length;
      // Mong đợi: thất bại rõ ràng (EPERM hoặc EBUSY), tệp đích nguyên vẹn, không còn tệp tạm.
      const ok =
        (r.ok && after === 'bản 3\n' && left === 0) || (!r.ok && after === before && left === 0);
      out.renameWhileLockedNoRetry = {
        ...r,
        targetIntact: after === before || r.ok,
        tmpLeft: left,
        pass: ok,
      };
      console.log(
        `  ${ok ? 'ĐẠT       ' : 'KHÔNG ĐẠT '} B3. Đổi tên đè khi tệp bị giữ, không thử lại: ${JSON.stringify(r)}; tệp đích nguyên vẹn=${after === before}; tệp tạm còn=${left}`,
      );
      await new Promise((res) => holder.on('close', res));
    }
    {
      const holder = holdExclusive(target, 1500);
      await waitLine(holder, 'HOLDING');
      const r = await atomicWrite(target, 'bản 4\n', { retries: 100, delayMs: 50 });
      const ok = r.ok && fs.readFileSync(target, 'utf8') === 'bản 4\n' && tmpLeft(dir).length === 0;
      out.renameWhileLockedWithRetry = { ...r, tmpLeft: tmpLeft(dir).length, pass: ok };
      console.log(
        `  ${ok ? 'ĐẠT       ' : 'KHÔNG ĐẠT '} B4. Đổi tên đè khi tệp bị giữ, thử lại mỗi 50 ms: ${JSON.stringify(r)}`,
      );
      await new Promise((res) => holder.on('close', res));
    }
    // B5: mở tệp bằng Notepad thật (Notepad đọc xong là nhả tệp) nếu có.
    try {
      const np = spawn('notepad.exe', [target], { stdio: 'ignore', windowsHide: false });
      await sleep(2500);
      const r = await atomicWrite(target, 'bản 5\n');
      const ok = r.ok && tmpLeft(dir).length === 0;
      out.renameWhileNotepad = { ...r, tmpLeft: tmpLeft(dir).length, pass: ok };
      console.log(
        `  ${ok ? 'ĐẠT       ' : 'KHÔNG ĐẠT '} B5. Đổi tên đè khi tệp đang mở ở Notepad: ${JSON.stringify(r)}`,
      );
      try {
        execFileSync('taskkill.exe', ['/PID', String(np.pid), '/T', '/F'], {
          windowsHide: true,
          stdio: 'ignore',
        });
      } catch {
        /* đã đóng */
      }
    } catch (e) {
      out.renameWhileNotepad = { skipped: true, reason: String(e.message).slice(0, 200) };
    }
  } else {
    out.renameWhileLockedNoRetry = { skipped: true, reason: 'chỉ thử trên Windows' };
    out.renameWhileLockedWithRetry = { skipped: true, reason: 'chỉ thử trên Windows' };
    console.log('  BỎ QUA     B3, B4, B5: chỉ thử trên Windows');
  }

  await sleep(300);
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  out.cleaned = !fs.existsSync(dir);
  const pass =
    Object.values(out).every((v) => !(v && typeof v === 'object' && v.pass === false)) &&
    out.cleaned;
  saveResult('lockRename', { pass, ...out });
  console.log(pass ? '\nKẾT QUẢ: ĐẠT' : '\nKẾT QUẢ: KHÔNG ĐẠT');
  process.exit(pass ? 0 : 1);
}
