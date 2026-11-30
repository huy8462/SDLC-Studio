// Tiến trình con của kiểm thử ghi đồng thời: thêm `count` dự án vào config.yaml của `root`.
import { systemClock } from '../../kernel/index.js';
import { addProjectRef } from '../config.js';
import { installPaths } from '../paths.js';

const [root = '', prefix = 'P', count = '1'] = process.argv.slice(2);
const paths = installPaths(root);
for (let i = 0; i < Number(count); i += 1) {
  const code = `${prefix}-${String(i).padStart(3, '0')}`;
  const r = await addProjectRef(paths, { code, repoPath: `${root}/repo-${code}` }, systemClock, {
    lock: { pollMs: 5 },
  });
  if (!r.ok) {
    console.error(JSON.stringify(r.error));
    process.exit(1);
  }
}
