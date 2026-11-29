/**
 * Bảng đường dẫn của giao diện web theo mục 5.16 của DDD-00. Mốc M0.3 có SCR-01 đến SCR-05 và
 * SCR-19; đường dẫn của màn hình mốc sau được thêm khi làm màn hình đó.
 */
import { Navigate, type RouteObject } from 'react-router';

import { NotFound } from './screens/NotFound.js';

/** Đường dẫn và màn hình tương ứng (cột SCR của bảng mục 5.16). */
export const ROUTE_TABLE = [] as const;

export const routes: RouteObject[] = [
  { path: '/', element: <Navigate to="/projects" replace /> },
  ...ROUTE_TABLE.map(({ path, element }) => ({ path, element })),
  { path: '*', element: <NotFound /> },
];
