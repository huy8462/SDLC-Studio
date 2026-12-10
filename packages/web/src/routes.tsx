/**
 * Bảng đường dẫn của giao diện web theo mục 5.16 của DDD-00. Mốc M0.3 có SCR-01 đến SCR-05 và
 * SCR-19; mốc M0.4 thêm SCR-07, SCR-20 và danh sách tài liệu của giai đoạn (phần đầu của SCR-06); mốc M1.1
 * thêm SCR-08, SCR-13, SCR-14; mốc M1.2 thay danh sách tài liệu bằng SCR-06 đầy đủ và thêm SCR-10, SCR-11, SCR-12, SCR-18; mốc M1.3 thêm SCR-22; mốc M1.4 thêm SCR-09, SCR-21; mốc M1.5 thêm SCR-15, SCR-16, SCR-23; mốc M1.6 thêm màn hình của gói giai đoạn 1 (SCR-25 đến SCR-29) dưới `/p/:projectId/stage/1/`; mốc M1.7 thêm màn hình của gói giai đoạn 2 (SCR-31 đến SCR-37) dưới `/p/:projectId/stage/2/`; mốc M2.2 thêm SCR-39 đến SCR-46 dưới `/p/:projectId/stage/3/`; mốc M2.3 thêm SCR-47 đến SCR-52 dưới `/p/:projectId/stage/4/`; mốc M2.4 thêm SCR-57 đến SCR-59 dưới `/p/:projectId/stage/6/`; mốc M3.2 thêm SCR-53, SCR-56 dưới `/p/:projectId/stage/5/`; mốc M3.4 thêm SCR-60 đến SCR-64 dưới `/p/:projectId/stage/6/`; mốc M4.1 thêm SCR-65 dưới `/p/:projectId/stage/7/`; mốc M4.3 thêm SCR-66, SCR-67; mốc M4.4 thêm SCR-68 đến SCR-73; TSK-175 thêm SCR-74 đến SCR-80 dưới `/p/:projectId/stage/8/`; đường dẫn của màn hình mốc sau được thêm khi làm màn hình đó.
 */
import { Navigate, type RouteObject } from 'react-router';

import { AgentRuns } from './screens/AgentRuns.js';
import { Clarify } from './screens/s1/Clarify.js';
import { IdeaBrief } from './screens/s1/IdeaBrief.js';
import { Market } from './screens/s1/Market.js';
import { Objectives } from './screens/s1/Objectives.js';
import { OpenItems } from './screens/s1/OpenItems.js';
import { Apis } from './screens/s2/Apis.js';
import { BrdReview } from './screens/s2/BrdReview.js';
import { Diagrams } from './screens/s2/Diagrams.js';
import { Functions } from './screens/s2/Functions.js';
import { Quality } from './screens/s2/Quality.js';
import { Screens } from './screens/s2/Screens.js';
import { SpecTables } from './screens/s2/SpecTables.js';
import { Adrs } from './screens/s3/Adrs.js';
import { ApiSpec } from './screens/s3/ApiSpec.js';
import { ArchOptions } from './screens/s3/ArchOptions.js';
import { Architecture } from './screens/s3/Architecture.js';
import { Assignment } from './screens/s3/Assignment.js';
import { Constraints } from './screens/s3/Constraints.js';
import { DataModel } from './screens/s3/DataModel.js';
import { Threats } from './screens/s3/Threats.js';
import { A11y } from './screens/s4/A11y.js';
import { Prototype } from './screens/s4/Prototype.js';
import { Screenshots } from './screens/s4/Screenshots.js';
import { CodeTraceScreen } from './screens/s5/CodeTrace.js';
import { TaskDetailScreen } from './screens/s5/TaskDetail.js';
import { ToolConfigScreen } from './screens/s5/ToolConfig.js';
import { WorkPlanScreen } from './screens/s5/WorkPlan.js';
import { DesignTokens } from './screens/s4/DesignTokens.js';
import { ScreenFlows } from './screens/s4/ScreenFlows.js';
import { ScreenList } from './screens/s4/ScreenList.js';
import { Acceptance } from './screens/s6/Acceptance.js';
import { Coverage } from './screens/s6/Coverage.js';
import { Defects } from './screens/s6/Defects.js';
import { ManualResult } from './screens/s6/ManualResult.js';
import { TestCases } from './screens/s6/TestCases.js';
import { TestPlan } from './screens/s6/TestPlan.js';
import { TestRun } from './screens/s6/TestRun.js';
import { Uat } from './screens/s6/Uat.js';
import { Checklist } from './screens/s7/Checklist.js';
import { Environments } from './screens/s7/Environments.js';
import { EvidencePack } from './screens/s7/EvidencePack.js';
import { Findings } from './screens/s7/Findings.js';
import { Performance } from './screens/s7/Performance.js';
import { Permits } from './screens/s7/Permits.js';
import { Pipeline } from './screens/s7/Pipeline.js';
import { Releases } from './screens/s7/Releases.js';
import { Rollback } from './screens/s7/Rollback.js';
import { Alerts } from './screens/s8/Alerts.js';
import { Gallery } from './screens/s8/Gallery.js';
import { OpsDocs } from './screens/s8/OpsDocs.js';
import { ReleaseNotes } from './screens/s8/ReleaseNotes.js';
import { Trials } from './screens/s8/Trials.js';
import { Updates } from './screens/s8/Updates.js';
import { UserGuide } from './screens/s8/UserGuide.js';
import { ClaudeConnection } from './screens/ClaudeConnection.js';
import { CodeLookup } from './screens/CodeLookup.js';
import { CrDetail } from './screens/CrDetail.js';
import { CrList } from './screens/CrList.js';
import { DocumentView } from './screens/DocumentView.js';
import { DomainPacks } from './screens/DomainPacks.js';
import { Evals } from './screens/Evals.js';
import { Export } from './screens/Export.js';
import { GateChecks } from './screens/GateChecks.js';
import { GateReport } from './screens/GateReport.js';
import { UsageReport } from './screens/UsageReport.js';
import { GateSign } from './screens/GateSign.js';
import { NotFound } from './screens/NotFound.js';
import { ProjectCreate } from './screens/ProjectCreate.js';
import { ProjectList } from './screens/ProjectList.js';
import { ProjectOverview } from './screens/ProjectOverview.js';
import { ProjectSettings } from './screens/ProjectSettings.js';
import { Setup } from './screens/Setup.js';
import { SignoffHistory } from './screens/SignoffHistory.js';
import { StageWorkspace } from './screens/StageWorkspace.js';
import { TraceMatrix } from './screens/TraceMatrix.js';
import { UsersRoles } from './screens/UsersRoles.js';
import { VersionDiff } from './screens/VersionDiff.js';

/** Đường dẫn và màn hình tương ứng (cột SCR của bảng mục 5.16). */
export const ROUTE_TABLE = [
  { path: '/setup', scr: 'SCR-01', element: <Setup /> },
  { path: '/projects', scr: 'SCR-02', element: <ProjectList /> },
  { path: '/projects/new', scr: 'SCR-03', element: <ProjectCreate /> },
  { path: '/p/:projectId', scr: 'SCR-04', element: <ProjectOverview /> },
  { path: '/p/:projectId/settings', scr: 'SCR-05', element: <ProjectSettings /> },
  { path: '/p/:projectId/settings/users', scr: 'SCR-19', element: <UsersRoles /> },
  { path: '/p/:projectId/settings/claude', scr: 'SCR-20', element: <ClaudeConnection /> },
  { path: '/p/:projectId/settings/pack', scr: 'SCR-21', element: <DomainPacks /> },
  { path: '/p/:projectId/stage/:n', scr: 'SCR-06', element: <StageWorkspace /> },
  { path: '/p/:projectId/stage/1/idea', scr: 'SCR-25', element: <IdeaBrief /> },
  { path: '/p/:projectId/stage/1/clarify', scr: 'SCR-26', element: <Clarify /> },
  { path: '/p/:projectId/stage/1/market', scr: 'SCR-27', element: <Market /> },
  { path: '/p/:projectId/stage/1/objectives', scr: 'SCR-28', element: <Objectives /> },
  { path: '/p/:projectId/stage/1/open-items', scr: 'SCR-29', element: <OpenItems /> },
  { path: '/p/:projectId/stage/2/brd-review', scr: 'SCR-31', element: <BrdReview /> },
  { path: '/p/:projectId/stage/2/functions', scr: 'SCR-32', element: <Functions /> },
  { path: '/p/:projectId/stage/2/spec', scr: 'SCR-33', element: <SpecTables /> },
  { path: '/p/:projectId/stage/2/screens', scr: 'SCR-34', element: <Screens /> },
  { path: '/p/:projectId/stage/2/api', scr: 'SCR-35', element: <Apis /> },
  { path: '/p/:projectId/stage/2/diagrams', scr: 'SCR-36', element: <Diagrams /> },
  { path: '/p/:projectId/stage/2/quality', scr: 'SCR-37', element: <Quality /> },
  { path: '/p/:projectId/stage/3/constraints', scr: 'SCR-39', element: <Constraints /> },
  { path: '/p/:projectId/stage/3/options', scr: 'SCR-40', element: <ArchOptions /> },
  { path: '/p/:projectId/stage/3/adrs/:adr?', scr: 'SCR-41', element: <Adrs /> },
  { path: '/p/:projectId/stage/3/architecture', scr: 'SCR-42', element: <Architecture /> },
  { path: '/p/:projectId/stage/3/assignment', scr: 'SCR-43', element: <Assignment /> },
  { path: '/p/:projectId/stage/3/data-model', scr: 'SCR-44', element: <DataModel /> },
  { path: '/p/:projectId/stage/3/api-spec', scr: 'SCR-45', element: <ApiSpec /> },
  { path: '/p/:projectId/stage/3/threats', scr: 'SCR-46', element: <Threats /> },
  { path: '/p/:projectId/stage/4/tokens', scr: 'SCR-47', element: <DesignTokens /> },
  { path: '/p/:projectId/stage/4/flows', scr: 'SCR-48', element: <ScreenFlows /> },
  { path: '/p/:projectId/stage/4/screens', scr: 'SCR-49', element: <ScreenList /> },
  { path: '/p/:projectId/stage/4/prototype/:scr?', scr: 'SCR-50', element: <Prototype /> },
  { path: '/p/:projectId/stage/4/screenshots', scr: 'SCR-51', element: <Screenshots /> },
  { path: '/p/:projectId/stage/4/a11y', scr: 'SCR-52', element: <A11y /> },
  { path: '/p/:projectId/stage/5/plans', scr: 'SCR-53', element: <WorkPlanScreen /> },
  { path: '/p/:projectId/stage/5/plans/:planId', scr: 'SCR-53', element: <WorkPlanScreen /> },
  { path: '/p/:projectId/stage/5/tasks/:tsk', scr: 'SCR-54', element: <TaskDetailScreen /> },
  { path: '/p/:projectId/stage/5/trace', scr: 'SCR-55', element: <CodeTraceScreen /> },
  { path: '/p/:projectId/stage/5/tools', scr: 'SCR-56', element: <ToolConfigScreen /> },
  { path: '/p/:projectId/stage/6/test-plan', scr: 'SCR-57', element: <TestPlan /> },
  { path: '/p/:projectId/stage/6/test-cases/:tc?', scr: 'SCR-58', element: <TestCases /> },
  { path: '/p/:projectId/stage/6/coverage', scr: 'SCR-59', element: <Coverage /> },
  { path: '/p/:projectId/stage/6/runs/:seq?', scr: 'SCR-60', element: <TestRun /> },
  {
    path: '/p/:projectId/stage/6/runs/:seq/results/:tc',
    scr: 'SCR-61',
    element: <ManualResult />,
  },
  { path: '/p/:projectId/stage/6/defects/:def?', scr: 'SCR-62', element: <Defects /> },
  { path: '/p/:projectId/stage/6/uat/:uc?', scr: 'SCR-63', element: <Uat /> },
  { path: '/p/:projectId/stage/6/acceptance', scr: 'SCR-64', element: <Acceptance /> },
  { path: '/p/:projectId/stage/7/environments', scr: 'SCR-65', element: <Environments /> },
  { path: '/p/:projectId/stage/7/pipeline', scr: 'SCR-66', element: <Pipeline /> },
  { path: '/p/:projectId/stage/7/performance', scr: 'SCR-67', element: <Performance /> },
  { path: '/p/:projectId/stage/7/permits', scr: 'SCR-68', element: <Permits /> },
  { path: '/p/:projectId/stage/7/findings', scr: 'SCR-69', element: <Findings /> },
  { path: '/p/:projectId/stage/7/checklist', scr: 'SCR-70', element: <Checklist /> },
  { path: '/p/:projectId/stage/7/rollback', scr: 'SCR-71', element: <Rollback /> },
  { path: '/p/:projectId/stage/7/evidence', scr: 'SCR-72', element: <EvidencePack /> },
  { path: '/p/:projectId/stage/7/releases', scr: 'SCR-73', element: <Releases /> },
  { path: '/p/:projectId/stage/8/ops', scr: 'SCR-74', element: <OpsDocs /> },
  { path: '/p/:projectId/stage/8/alerts', scr: 'SCR-75', element: <Alerts /> },
  { path: '/p/:projectId/stage/8/trials', scr: 'SCR-76', element: <Trials /> },
  { path: '/p/:projectId/stage/8/user-guide', scr: 'SCR-77', element: <UserGuide /> },
  { path: '/p/:projectId/stage/8/gallery', scr: 'SCR-78', element: <Gallery /> },
  { path: '/p/:projectId/stage/8/release-notes', scr: 'SCR-79', element: <ReleaseNotes /> },
  { path: '/p/:projectId/stage/8/updates', scr: 'SCR-80', element: <Updates /> },
  { path: '/p/:projectId/doc/:docId', scr: 'SCR-07', element: <DocumentView /> },
  { path: '/p/:projectId/doc/:docId/diff', scr: 'SCR-08', element: <VersionDiff /> },
  { path: '/p/:projectId/export', scr: 'SCR-09', element: <Export /> },
  { path: '/p/:projectId/gate/:n/checks/:seq?', scr: 'SCR-10', element: <GateChecks /> },
  { path: '/p/:projectId/gate/:n/sign/:seq?', scr: 'SCR-11', element: <GateSign /> },
  { path: '/p/:projectId/gate/:n/signoffs', scr: 'SCR-12', element: <SignoffHistory /> },
  { path: '/p/:projectId/trace/matrix', scr: 'SCR-13', element: <TraceMatrix /> },
  { path: '/p/:projectId/trace/codes/:code?', scr: 'SCR-14', element: <CodeLookup /> },
  { path: '/p/:projectId/cr', scr: 'SCR-15', element: <CrList /> },
  { path: '/p/:projectId/cr/new', scr: 'SCR-16', element: <CrDetail /> },
  { path: '/p/:projectId/cr/:crCode', scr: 'SCR-16', element: <CrDetail /> },
  { path: '/p/:projectId/reports/usage', scr: 'SCR-17', element: <UsageReport /> },
  { path: '/p/:projectId/reports/gates', scr: 'SCR-18', element: <GateReport /> },
  { path: '/p/:projectId/runs/:runId?', scr: 'SCR-22', element: <AgentRuns /> },
  { path: '/evals', scr: 'SCR-23', element: <Evals /> },
] as const;

export const routes: RouteObject[] = [
  { path: '/', element: <Navigate to="/projects" replace /> },
  ...ROUTE_TABLE.map(({ path, element }) => ({ path, element })),
  { path: '*', element: <NotFound /> },
];
