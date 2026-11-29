/** Bảng mọi điểm cuối đã làm: `operationId` tới hàm xử lý. */
import type { RouteTable } from '../app.js';
import { projectRoutes } from './projects.js';
import { sessionRoutes } from './session.js';

export const ROUTES: RouteTable = {
  ...sessionRoutes,
  ...projectRoutes,
};
