/** Bảng mọi điểm cuối đã làm: `operationId` tới hàm xử lý. */
import type { RouteTable } from '../app.js';
import { connectionRoutes } from './connection.js';
import { crRoutes } from './crs.js';
import { evalRoutes } from './eval.js';
import { exportRoutes } from './exports.js';
import { gateRoutes } from './gates.js';
import { localeRoutes } from './locale.js';
import { documentReadRoutes } from './documents.js';
import { documentWriteRoutes } from './documents-write.js';
import { projectRoutes } from './projects.js';
import { reportRoutes } from './reports.js';
import { runRoutes } from './runs.js';
import { sessionRoutes } from './session.js';
import { s1Routes, s2Routes, s3Routes, s4Routes, s5Routes, s6Routes, s7Routes } from './stages.js';
import { s8Routes } from './s8.js';
import { traceRoutes } from './trace.js';

export const ROUTES: RouteTable = {
  ...sessionRoutes,
  ...projectRoutes,
  ...documentReadRoutes,
  ...documentWriteRoutes,
  ...traceRoutes,
  ...gateRoutes,
  ...reportRoutes,
  ...runRoutes,
  ...connectionRoutes,
  ...evalRoutes,
  ...exportRoutes,
  ...localeRoutes,
  ...crRoutes,
  ...s1Routes,
  ...s2Routes,
  ...s3Routes,
  ...s4Routes,
  ...s5Routes,
  ...s6Routes,
  ...s7Routes,
  ...s8Routes,
};
