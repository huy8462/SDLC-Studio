---
sdlc: 1
id: DDD-05
type: DDD
stage: 3
title: "DDD-05. Stage 5 pack: programming"
language: en
version: "0.2"
translationOf: DDD-05
sourceHashes:
  "1": 16d412948b732977abae4fd0c245243e5a2ae111e6b3c2bcd2d926c178c69eab
  "2": d11d8d5b8b45414cee64a729b1f9be0b256d5528a2ea569e529bbcdfe653f5cd
  "3": 651e6ef1ca7d553af8f254a90b08772be5e5549dd2e497b56c0cc7881b203c9c
  "4": b443a2ae4f831e8eace7764e7f39aea494ffa0467ddd32082dbaedf6b5340101
  "5": 6f433417752bbfdce1c006c67b5e5abcb15c76e1bcf5e726de00ff0302e4fd9b
  "6": 8485bf79e01bd689c7dec144f2e1fafef295a6e036373101677daf9caaecccb2
  "7": 16c9496f07a09d1f5775e790ca5227caa82cecfeed8d0243f6427ceea8816f4a
  "8": 469adb56afbfb63e98495bf62554e76dfa50274a187a515ce9355bb0ed712c07
  "9": 0de615e788c3f34864d28f7f12e55d521d7cd5041e36219c80e8926bdf650f76
  bang-ghi-nhan-thay-doi: 73b342532ca948a05019f2ed226bd5182a5b7753f72b98a231f8b9b6b4ad6a39
---
# DDD-05. Stage 5 pack: programming

| Attribute | Value |
|---|---|
| Document code | DDD-05 |
| Version | 0.2 |
| Status | Version 0.1 signed on 29/11/2026. Version 0.2 adds the detailed implementation plan under change request no. 3; the product owner signed the change on 29/11/2026 |
| Date created | 29/11/2026 |
| Parent document | [DDD overview](DDD-SDLC-Studio-tong-quan.vi.md) version 0.2 |
| Source SRS | [SRS-05](../SRS/SRS-05-lap-trinh.vi.md) version 0.2 (version 0.1 signed on 28/11/2026; version 0.2 signed on 29/11/2026) |
| Component | CMP-25 (`packages/stages/s5`) |

## Change log

<!-- sdlc:changelog -->
| Old version | Date of change | Location of change | Description of change | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 29/11/2026 | Whole document | First draft prepared | The product owner signed the SRS set and requested the TSD and DDD | 0.1 |
| 0.1 | 29/11/2026 | Sections 1 to 9 | Change request no. 3: design of the detailed implementation plan. Added entities `TaskStep`, `PlanRevision`, `DeferredItem`; added attributes to `WorkPlan` and `Task`; added 5 endpoints, changed 4 endpoints; rewrote section 5.1; added sections 5.8, 5.9; changed section 5.3; added the UC-15.5 sequence diagram, changed UC-15.1 and UC-15.2; added CHK-S5-13, CHK-S5-14; API-08 receives the implementation steps | SRS-05 version 0.2; ADR-023 | 0.2 |

## 1. Scope

This document designs CMP-25, implementing the 23 FRs of group S5, the 14 CHK-S5 checks, the 5 UCs from UC-15.1 to UC-15.5 and the two integrations API-08, API-09. Construction of the pack starts in Phase 3; the details of calling external tools are reviewed again through a CR when that phase arrives (section 1.4 of the DDD overview).

## 2. Registration with the core

### 2.1. Stage outputs

The output of stage 5 is the project's source code, located outside `docs/` and `.sdlc/`. The stage has no signed text document; the "documents of gate 5" in the sense of BR-COR-04 are the whole source tree outside `docs/` and `.sdlc/`. The stage records are in `.sdlc/stages/S5/`: `plans/`, `tasks/`, `context/`, `checks/`. The detailed implementation plan of an iteration (FR-S5-18) consists of the file `plans/<đợt>.yaml` and the files `tasks/TSK-<nnn>.yaml` of that iteration; `plans/<đợt>.md` is a reading copy that CMP-25 regenerates on each approval and is not a data source (ADR-023). Tool configuration is in `.sdlc/project/tools.yaml`.

A TSK code is declared by a file `tasks/TSK-<nnn>.yaml`; the pack registers a loader so that the CMP-03 index sees TSKs as a layer of the traceability chain, with links up to `frCodes`, `defCodes` and `cmp`.

### 2.2. Agents

| Type | Skill | Input | May write | Commit unit | Precondition |
|---|---|---|---|---|---|
| `plan` | `skills/work-plan` | DDD, assignment table, `entities.yaml`, `openapi.yaml`, SCR list of the UI design, FRs of the iteration, DEFs selected for fixing, existing source tree | `plans/<đợt>.yaml`, `tasks/` through the intermediate file `plan.json`: the overview, the TSKs with their layer, the design items to realise and the implementation steps | Document | Gate 3 and gate 4 Signed |
| `code` | `skills/code-task` | The implementation steps and context pack of the TSK, the most recent return reason | Working tree of the branch `tsk/<mã TSK>`, outside `docs/` and `.sdlc/` | TSK (the agent commits on the TSK branch itself) | Section 5.3 |
| `review` | `skills/review-task` | Diff of the TSK branch against the main branch, TSK description | `review.json` | (no commit) | After the TSK checks have finished |

The `plan` agent does not write directly to `.sdlc/`: it writes `plan.json` in the working tree of the run; CMP-25 validates the schema, then creates the plan file and the TSK files and assigns TSK codes through `counters.yaml`. The `code` agent is the only exception to the rule "the core commits on behalf of agents": it commits on the TSK's own branch, and the core is the only party that merges that branch into the main branch (BR-S5-05, ADR-007).

## 3. Data model

### 3.1. Relationship diagram

<!-- sdlc:diagram type=er ref=DDD-05 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    WorkPlan }o--o{ DeferredItem : deferred
    WorkPlan }o--o{ PlanRevision : revisions
    WorkPlan }o--|| User : approvedBy
    PlanRevision }o--|| User : openedBy
    PlanRevision }o--|| User : approvedBy
    Task }o--o{ TaskStep : steps
    ContextPack }o--o{ ContextItem : items
    TaskCheckResult }o--o{ ToolFinding : findings
    TaskReview }o--o{ TaskFlag : flags
    ToolConfig
```
<!-- GEN:ER:END -->

### 3.2. Entities

<!-- GEN:ENTITIES:BEGIN -->
#### Work plan (`WorkPlan`)

Stored in: `.sdlc/stages/S5/plans/<đợt>.yaml`. Managing component: CMP-25. The detailed implementation plan of the iteration (FR-S5-18).

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `batch` | string | M | Unique | Iteration |
| `frCodes` | list:code | M | At least 1 | FRs of the iteration |
| `defCodes` | list:code | O |  | DEFs of the iteration |
| `version` | integer | M | From 1; increases by 1 with each approved revision | Plan version number |
| `status` | enum[draft, approved, revising] | M |  | Not approved, Approved, Under revision |
| `approach` | text | M | 50..10,000 characters | Approach |
| `buildOrder` | list:string | M | Values of Task.layer; contains every layer that has TSKs | Build order by layer |
| `milestones` | list:string | O | Each name 1..100 characters, no duplicates | Milestones |
| `risks` | text | O | At most 10,000 characters | Risks and assumptions |
| `baselineCommit` | commit | M |  | Baseline commit hash: the main branch commit against which the plan most recently reconciled the design |
| `deferred` | list:DeferredItem | O |  | Deferred design items |
| `revisions` | list:PlanRevision | O | At most 1 unapproved revision | Revisions |
| `approvedBy` | ref:User | O |  | Approver |
| `approvedAt` | datetime | O |  | Approval time |

#### Deferred design item (`DeferredItem`)

Stored in: Inside WorkPlan. Managing component: CMP-25.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `ref` | string | M | Same as an element of Task.designRefs | Design item |
| `reason` | string | M | 10..1,000 characters (ERR-S5-08) | Deferral reason |

#### Plan revision (`PlanRevision`)

Stored in: Inside WorkPlan; content being drafted in `.sdlc/stages/S5/plans/<đợt>.revision.yaml`. Managing component: CMP-25.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `number` | integer | M | Equals WorkPlan.version after approval | Version number |
| `reason` | text | M | 10..5,000 characters (ERR-S5-10) | Revision reason |
| `openedBy` | ref:User | M |  | Opened by |
| `openedAt` | datetime | M |  | Opening time |
| `approvedBy` | ref:User | O |  | Approver |
| `approvedAt` | datetime | O |  | Approval time |
| `changedTasks` | list:code | M |  | TSKs added, edited, removed |

#### TSK (`Task`)

Stored in: `.sdlc/stages/S5/tasks/TSK-<nnn>.yaml`. Managing component: CMP-25. The TSK layer of the traceability chain.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `code` | string | M | `^TSK-[0-9]{3,}$`; never reassigned | Code |
| `batch` | string | M |  | Iteration |
| `description` | text | M |  | Description |
| `layer` | enum[database, backend, api, frontend, integration, other] | M |  | Layer (BR-S5-25) |
| `milestone` | string | O | Present in WorkPlan.milestones | Milestone |
| `cmp` | code | M | Existing CMP | Component |
| `frCodes` | list:code | O | At least 1 FR or 1 DEF | Related FRs |
| `defCodes` | list:code | O |  | Related DEFs |
| `designRefs` | list:string | O | Each element is an existing entity name, endpoint operationId, SCR code or API code | Design items to realise |
| `dependsOn` | list:code | O | Must not form a cycle (ERR-S5-07) | Prerequisite TSKs |
| `steps` | list:TaskStep | O | At least 1 when the plan is approved (ERR-S5-08) | Implementation steps |
| `doneCriteria` | text | M |  | Completion condition |
| `needsReview` | boolean | M | Default false | Re-review marker (FR-S5-22) |
| `reviewCauses` | list:string | O | Present when needsReview is true | CR codes and changed codes that require the TSK to be re-reviewed |
| `status` | enum[new, ready, in_progress, awaiting_accept, accepted, not_applicable] | M |  | State |
| `branch` | string | O | `tsk/<mã>` | Branch |
| `returnCount` | integer | M | Default 0 | Number of returns |
| `lastReturnReason` | text | O |  | Most recent return reason |
| `mergeCommit` | commit | O | Present when accepted | Branch merge commit |

#### Implementation step (`TaskStep`)

Stored in: Inside Task. Managing component: CMP-25.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `order` | integer | M | From 1, consecutive within a TSK | Sequence number |
| `action` | text | M | 10..2,000 characters | Work to do |
| `files` | list:path | O | Relative to the repo root; outside `docs/` and `.sdlc/` | Files expected to be created or edited |
| `brCodes` | list:code | O | Existing BR referenced by an FR of the TSK | BRs whose codes the tests of the step must record |
| `verify` | string | M | 1..500 characters | How to verify the step is done |

#### Context pack (`ContextPack`)

Stored in: `.sdlc/stages/S5/context/TSK-<nnn>.yaml`. Managing component: CMP-25.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `task` | code | M |  | TSK |
| `items` | list:ContextItem | M |  | List of items |

#### Context pack item (`ContextItem`)

Stored in: Inside ContextPack. Managing component: CMP-25.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `docId` | string | M |  | Document |
| `sectionId` | string | M |  | Section |
| `commit` | commit | M |  | Commit hash of the content |
| `source` | enum[system, user_add, user_remove] | M |  | Built by the system, or added or removed by the user |

#### TSK check result (`TaskCheckResult`)

Stored in: `.sdlc/stages/S5/checks/TSK-<nnn>/<số>.yaml`. Managing component: CMP-25. Output of API-09.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `task` | code | M |  | TSK |
| `commit` | commit | M |  | Commit checked |
| `checkType` | enum[build, unit_test, lint, api_contract, migration, sast, secrets, dependencies] | M |  | Check type |
| `tool` | string | M |  | Tool |
| `outcome` | enum[pass, fail, not_run] | M |  | Outcome |
| `findings` | list:ToolFinding | M |  | Findings |
| `coveragePercent` | decimal | O | 0..100, one decimal place; when ToolConfig has coverageReport | Line coverage |

#### TSK review result (`TaskReview`)

Stored in: `.sdlc/stages/S5/reviews/TSK-<nnn>.yaml`. Managing component: CMP-25. The latest review by the review agent on the TSK branch; overwritten on each review.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `task` | code | M |  | TSK |
| `commit` | commit | M |  | Head commit of the TSK branch that was reviewed |
| `runId` | string | M |  | Run of the review agent |
| `flags` | list:TaskFlag | M |  | Flags |

#### TSK review flag (`TaskFlag`)

Stored in: Inside TaskReview. Managing component: CMP-25.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `check` | code | M | Code of a stage 5 Flag-type CHK | Check |
| `file` | path | O |  | File |
| `line` | integer | O | From 1 | Line |
| `content` | text | M |  | Content |

#### Tool finding (`ToolFinding`)

Stored in: Inside TaskCheckResult and ScanRun. Managing component: CMP-18.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `level` | enum[note, warning, error] | M | error is the "high" level (BR-S5-24) | SARIF level |
| `location` | string | O |  | Location |
| `description` | text | M |  | Description |

#### Check tool configuration (`ToolConfig`)

Stored in: `.sdlc/project/tools.yaml`. Managing component: CMP-25. Shared by API-09, API-11, API-12.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `checkType` | string | M | Same as TaskCheckResult.checkType, or load_test, active_scan | Check type |
| `tool` | string | O | Defaults to the file name of the command's first argument | Tool name |
| `command` | list:string | M | Argument list, not passed through a command interpreter | Run command |
| `cwd` | path | M | Relative to the repo root | Working folder |
| `timeoutSeconds` | integer | M | 1..86,400 | Timeout |
| `resultMode` | enum[exit_code, sarif, junit, json_map] | M |  | Result reading method |
| `reportPath` | path | O | Required when resultMode is not exit_code and the command has no {report} (report in a temporary folder) | Report file |
| `highLevel` | enum[note, warning, error] | O | Default error; required for sast, secrets, dependencies | Level regarded as "high" |
| `jsonPath` | string | O | For json_map; dot-separated keys, empty means the root is the array | Location of the difference array |
| `coverageReport` | path | O | Relative to the repo root; Istanbul json-summary file (total.lines.pct) | Coverage summary file |
<!-- GEN:ENTITIES:END -->

The "code change" of SRS-05 is not stored as a file: it is read from the git history of the main branch (commits, changed files, codes recorded in messages and in test files) through the function `codeChanges(task)`.

## 4. States

<!-- sdlc:diagram type=state ref=Kế hoạch công việc -->
```mermaid
stateDiagram-v2
    [*] --> ChuaDuyet: agent drafts the plan of the iteration
    ChuaDuyet --> ChuaDuyet: edit the overview, edit, merge, split, reorder TSKs, edit implementation steps
    ChuaDuyet --> DaDuyet: technical lead approves, every FR of the iteration has a TSK, design coverage 100.0 %, dependencies form no cycle
    DaDuyet --> DangSuaDoi: revision opened with a reason
    DangSuaDoi --> DaDuyet: revision approved, version number increases by 1
    DangSuaDoi --> DaDuyet: revision cancelled, version number unchanged
```

`WorkPlan.status` takes `draft`, `approved`, `revising`, corresponding to the three states above.

<!-- sdlc:diagram type=state ref=TSK -->
```mermaid
stateDiagram-v2
    [*] --> Moi
    Moi --> SanSang: plan or revision approved
    SanSang --> DangLam: work assigned
    DangLam --> ChoNhan: agent finished, check results and review available
    ChoNhan --> DangLam: returned with a reason
    ChoNhan --> DaNhan: developer accepts, branch merged successfully
    Moi --> KhongApDung: merged or removed before approval
    SanSang --> KhongApDung: merged or removed in an approved revision
```

`Task.status` is stored in the TSK file because each transition is an event with an actor; each transition is a commit with `Sdlc-Task`. The valid transition table is exactly as in the diagram; any other transition is rejected with ERR-DOC-01. `Task.needsReview` is a marker independent of the state (FR-S5-22): it does not change `status` and only blocks assigning the TSK.

## 5. Rules and algorithms

### 5.1. Detailed implementation plan (FR-S5-01, FR-S5-02, FR-S5-17 to FR-S5-20, BR-S5-22, BR-S5-25 to BR-S5-27)

Creating the plan. The `plan` agent writes `plan.json` containing: `approach`, `buildOrder`, `milestones`, `risks` and the TSK list; each TSK has `description`, `layer`, `milestone`, `cmp`, `frCodes`, `defCodes`, `designRefs`, `dependsOn`, `steps`, `doneCriteria`. CMP-25 validates `plan.json` against the schema, checks that every code and every element of `designRefs` exists in the CMP-03 index, then creates the plan file in `draft` with `version = 1`, `baselineCommit` set to the head commit of the main branch when the agent ran, and the TSK files in `new`. If `plan.json` fails the schema, the run ends in the error state and no file is created.

An element of `designRefs` takes one of four forms: an entity name in `entities.yaml`, the `operationId` of an endpoint in `openapi.yaml`, an SCR code, an API code. The layer of a TSK (BR-S5-25) does not constrain the form of `designRefs`: a TSK of layer `backend` may declare both entities and endpoints.

`saveTasks(planId, tasks)` and `saveWorkPlan(planId, ...)` write directly to the plan file and the TSK files when the plan is in `draft`; when the plan is in `revising` they write to the draft file of the revision (section 5.8); when the plan is in `approved` they are rejected with ERR-S5-10. Merging: the merged TSKs move to `not_applicable`; the receiving TSK takes the union of `frCodes` and `designRefs` and appends the `steps` in order, renumbering `order`. Splitting: the new TSK receives a new code, the old TSK keeps its code. TSK codes are not reused.

Design coverage table, `planCoverage(plan)` (FR-S5-20, BR-S5-26):

1. Set of design items of the iteration: for each FR in `frCodes`, take from the CMP-03 index the SCRs and APIs that the FR links down to; the endpoints whose `x-fr` contains that FR; the entities that those endpoints reference in their input or output, following `$ref` one level. Remove duplicates.
2. For each item: `tasks` is the TSKs of the plan not in `not_applicable` that have the item in `designRefs`; `earlier` is the `accepted` TSKs of other iterations that have the item in `designRefs`; `deferred` is the row of the item in `WorkPlan.deferred`.
3. An item is covered when one of the three lists above is not empty. `coveragePercent` = number of covered items ÷ total number of items × 100, rounded to 1 decimal place; an iteration with no design items gets 100.0.

The function does not call a model and reads files only at the current commit, so two runs on the same commit give the same result (NFR-11). `getWorkPlan` returns the plan together with this table, the progress (section 5.9) and `warnings`: the TSKs with more than 10 steps or more than 15 distinct expected files in `steps[].files` (BR-S5-27; both thresholds are configuration constants of the pack, Open item 58).

`approveWorkPlan` checks in order:

1. Each FR in `WorkPlan.frCodes` has at least one TSK not in `not_applicable`; each TSK has at least one FR or one DEF and an existing CMP; the `dependsOn` graph has no cycle (topological sort with Kahn's algorithm; remaining vertices mean a cycle). Failure: ERR-S5-07 with the list of FRs lacking a TSK or the dependency cycle.
2. Each TSK not in `not_applicable` has a `layer` and at least one element in `steps`, with `order` consecutive from 1; `buildOrder` contains every `layer` in use; `approach` and the reason of each `deferred` row have valid lengths; `coveragePercent` equals 100.0. Failure: ERR-S5-08 with the list of uncovered items, TSKs or fields.

On success: record the approver, set `status = approved`, move every `new` TSK to `ready`, regenerate `plans/<đợt>.md`, all in one commit. When the plan is in `revising`, the same operation approves the revision as described in section 5.8.

The reading copy `plans/<đợt>.md` has the sections: scope of the iteration; approach; build order by layer and milestones; TSK table in topological order; for each TSK, the table of its steps; design coverage table; deferred items; risks and assumptions; revision history.

### 5.2. Context pack (FR-S5-03, FR-S5-14)

`buildContextPack(task)`:

1. From `frCodes`: the SRS section declaring each FR; the BRs, SCRs, APIs, ERRs that the FR links down to and the sections declaring them.
2. From `cmp`: the DDD section designing that CMP; the entities managed by the CMP; the endpoints whose `x-cmp` is that CMP; the ADRs recorded in the row of the CMP.
3. From `defCodes`: the DEF file and the TC that detected the defect.
4. When an SCR is present: `tokens.json`, the row of the SCR in `screens.yaml` and the screenshot of the `default` state.
5. Each item is recorded as a `ContextItem` with the commit at build time. Users add or remove items on SCR-54; manually edited rows record `source`.

The context pack is frozen when the work is assigned: reassigning after a return reuses the old pack, unless the user clicks rebuild.

### 5.3. Assigning a TSK (FR-S5-04, FR-S5-05, FR-S5-16)

`assignTask(tsk)` checks in order: the plan has been approved at least once (ERR-S5-01); every TSK in `dependsOn` is in `accepted` (ERR-S5-02); the TSK has at least one step in `steps`, is not in the `changedTasks` of an unapproved revision, and `needsReview` is false after running `checkDesignDrift` of section 5.8 (ERR-S5-09, BR-S5-08); every Blocking check type of BR-S5-23 has a `ToolConfig` (ERR-S5-05); the Claude connection and the model (ERR-AIC-01, ERR-AIC-04). Then:

1. Create the branch `tsk/<mã TSK>` from the head commit of the main branch if it does not exist yet, and a secondary working tree for that branch. Reassignment reuses the branch.
2. Move the TSK to `in_progress`.
3. Call `codeAgent.runTask` (API-08) through the orchestrator with agent type `code`; the input contains the `steps` of the TSK in `order` sequence. The `code-task` skill requires the agent to work through the steps one by one and to record in the run log which steps it did differently from the plan, with the reason. The orchestrator does not use the "one drafting agent" lock: several mutually independent TSKs can run in parallel, each TSK in its own working tree.
4. When the session ends in the completed state: check that every commit on the branch has a message following the convention and does not touch `docs/` or `.sdlc/` (if it does, those commits are reported in the result and the TSK cannot move to Awaiting acceptance); run `runTaskChecks`; run the `review` agent; move the TSK to `awaiting_accept`.

Commit convention (FR-S5-06): first line `<TSK>: <tóm tắt>`; last line `Refs: <FR hoặc DEF>[, <BR>...]`. A TSK with `defCodes` must have at least one changed test file, and that file contains the DEF code (FR-S5-16). BR codes in unit tests are recognised by strings matching the code pattern in the test name or in the comment directly above the test (FR-S5-07).

### 5.4. TSK checks (FR-S5-08 to FR-S5-10, BR-S5-23, BR-S5-24)

`runTaskChecks(tsk)` runs each `ToolConfig` in turn in the working tree of the TSK branch through `tools.run` (API-09) and records one `TaskCheckResult` per type:

| Check type | Blocking | Default tool of the sample project (ADR-016) | Result reading method |
|---|---|---|---|
| `build` | Yes | `npm run build` | Exit code |
| `unit_test` | Yes | `vitest run --reporter=junit` | JUnit file: number of failed tests equals 0 |
| `lint` | Yes | `eslint . --format sarif` | SARIF |
| `api_contract` | Yes | Contract test comparing registered endpoints with `openapi.yaml` | JSON file with mapping: number of differences |
| `migration` | Yes | Compare the actual schema file with `entities.yaml` | JSON file with mapping: number of differences |
| `sast` | Yes | Semgrep | SARIF |
| `secrets` | Yes | Gitleaks | SARIF: number of findings equals 0 |
| `dependencies` | Yes | OSV-Scanner | SARIF |

For SARIF: fail when there is a finding at the `highLevel` of the `ToolConfig` or above (default `error`). Timeout exceeded or unable to start: `not_run` and ERR-S5-05. Other projects configure other tools on SCR-56; the core only knows the command, the reading method and the threshold.

### 5.5. Accepting and returning (FR-S5-15)

`acceptTask(tsk)`: the caller holds the Developer role; the TSK is in `awaiting_accept`; the most recent check results were run on exactly the head commit of the TSK branch and every Blocking type is `pass` (ERR-S5-06). Merge with `git.mergeTask` using the message `<TSK>: merge` and a `Refs` line collected from the commits of the branch; on conflict, abort the merge, the TSK stays in Awaiting acceptance and ERR-S5-04 is returned. On success: record `mergeCommit`, move to `accepted`, remove the secondary working tree, delete the branch.

`returnTask(tsk, reason)`: reason of 10 to 2,000 characters (ERR-S5-03); increment `returnCount`; record `lastReturnReason`; move back to `in_progress`. The next assignment passes this reason into the input of API-08.

### 5.6. Traceability from FR to source code (FR-S5-12)

`getCodeTrace(phase)`: for each FR of the phase: the TSKs with the FR in `frCodes`; the files changed in the merge commits of those TSKs; the tests carrying the FR code or the code of a BR of the FR. FRs without an `accepted` TSK are marked. Data is read from the git history using the `Sdlc-Task` and `Refs` lines.

### 5.7. Specific permissions

| Action | Permission |
|---|---|
| Edit the plan; open, edit and cancel revisions; assign TSKs; run checks; configure tools | Author |
| Approve the plan and approve revisions | Signer holding the Technical lead signing role of gate 5 |
| Accept and return TSKs; confirm a TSK has been re-reviewed | Signer holding the Developer or Technical lead signing role of gate 5 |

### 5.8. Revisions and the re-review marker (FR-S5-21, FR-S5-22)

`openPlanRevision(planId, reason)`: the plan must be in `approved` and the reason must be 10 to 5,000 characters long, otherwise ERR-S5-10. The system moves the plan to `revising` and creates the draft file `plans/<đợt>.revision.yaml` containing the reason, the opener, the opening time, a copy of the overview and the list of changed TSKs (initially empty).

While in `revising`, `saveWorkPlan` and `saveTasks` write only to the draft file; the plan file and the TSK files are not changed yet. Rules by the current state of the TSK:

| TSK state | Allowed in the revision |
|---|---|
| (new TSK) | Add; the code is assigned when the revision is approved |
| `new`, `ready` | Edit any attribute, merge, split, remove |
| `in_progress`, `awaiting_accept` | Edit `steps` only; takes effect from the next assignment |
| `accepted`, `not_applicable` | Cannot be edited: ERR-S5-10 |

Each TSK added, edited or removed is recorded in `changedTasks`; these TSKs cannot be assigned until the revision is approved or cancelled (ERR-S5-09). Other TSKs are assigned, accepted and returned as usual.

Approving a revision is `approveWorkPlan` run on the content after applying the draft file, with exactly the two groups of checks of section 5.1. On success, in one commit, the system applies the draft file to the plan file and the TSK files, assigns codes to new TSKs and moves them to `ready`, moves removed TSKs to `not_applicable`, increments `version` by 1, adds a `PlanRevision` whose `number` equals the new `version`, clears `needsReview` on the TSKs in `changedTasks`, deletes the draft file, regenerates the reading copy and moves the plan back to `approved`. `cancelPlanRevision` deletes the draft file and moves the plan back to `approved`; `version` is unchanged.

The re-review marker is set at two points in time:

1. When a CR moves to Approved, CMP-10 emits the event `cr.approved` with the impact list. CMP-25 examines every TSK not in `accepted` or `not_applicable` of every plan: a TSK whose `frCodes`, `defCodes`, the BR codes that those FRs link down to, or the SCR and API codes in `designRefs` match a code in the impact list gets `needsReview = true`, and a row of the form `<mã CR>: <mã bị đổi>` is added to `reviewCauses`.
2. `checkDesignDrift(plan)`, run in `assignTask` and when SCR-53 is opened: for each TSK as above, compare the content hash of the document section declaring each code in `frCodes` and each element of `designRefs` at the current commit of the main branch with the same section at `baselineCommit` (section hashes of CMP-03; entities and endpoints are compared by their blocks in `entities.yaml` and `openapi.yaml`). If they differ, set the marker with the cause `<mã hoặc mục>: đổi sau commit cơ sở`. Then set `baselineCommit` to the commit just reconciled. This approach also catches changes that do not go through a CR.

`confirmTaskReview(tsk)` sets `needsReview = false` and clears `reviewCauses`; the caller and the time are recorded in the `Sdlc-Task` line of the commit and in the audit trail (NFR-15). If the content of a TSK needs to change, it is changed through a revision.

### 5.9. Progress against the plan (FR-S5-23)

`planProgress(plan)`, returned in `getWorkPlan`: one row per layer in `buildOrder` sequence and one row per milestone; each row has the number of TSKs in each `status`, the number of `ready` TSKs that still have at least one TSK in `dependsOn` not yet `accepted`, and the number of TSKs with `needsReview`. The figures are computed from the TSK files at the current commit; they are not stored separately.

## 6. Endpoints

<!-- GEN:ENDPOINTS:BEGIN -->
| Method and path | Operation | Description | SCR | FR | CMP | Input | Output | Error codes |
|---|---|---|---|---|---|---|---|---|
| **Stage 5** | | | | | | | | |
| `GET /projects/{projectId}/s5/plans` | `listWorkPlans` | Work plans by iteration | SCR-53 | FR-S5-01 | CMP-25 |  | `WorkPlan[]` |  |
| `GET /projects/{projectId}/s5/plans/{planId}` | `getWorkPlan` | Detailed implementation plan of the iteration with the design coverage table and progress | SCR-53 | FR-S5-18, FR-S5-20, FR-S5-23 | CMP-25 |  | `{plan:WorkPlan!, tasks:list:Task!, coverage:list:object!, coveragePercent:decimal!, progress:list:object!, warnings:list:object!, revision:object}` |  |
| `PUT /projects/{projectId}/s5/plans/{planId}` | `saveWorkPlan` | Edit the overview and the deferred design items of the plan | SCR-53 | FR-S5-18, FR-S5-20, FR-S5-21 | CMP-25 | `{approach:text!, buildOrder:list:string!, milestones:list:string, risks:text, deferred:list:DeferredItem}` | `WorkPlan` | ERR-S5-08, ERR-S5-10 |
| `POST /projects/{projectId}/s5/plans/{planId}/approve` | `approveWorkPlan` | Approve the work plan or the open revision | SCR-53 | FR-S5-17, FR-S5-20, FR-S5-21 | CMP-25 |  | `WorkPlan` | ERR-S5-07, ERR-S5-08, ERR-PRJ-05 |
| `POST /projects/{projectId}/s5/plans/{planId}/revisions` | `openPlanRevision` | Open a revision of an approved plan | SCR-53 | FR-S5-21 | CMP-25 | `{reason:text!}` | `WorkPlan` | ERR-S5-10 |
| `DELETE /projects/{projectId}/s5/plans/{planId}/revisions/current` | `cancelPlanRevision` | Cancel the unapproved revision | SCR-53 | FR-S5-21 | CMP-25 |  | `WorkPlan` | ERR-S5-10 |
| `GET /projects/{projectId}/s5/tasks` | `listTasks` | TSK table | SCR-53 | FR-S5-01, FR-S5-15 | CMP-25 | `{planId:string, status:string}` | `Task[]` |  |
| `PUT /projects/{projectId}/s5/tasks` | `saveTasks` | Edit, merge, split, reorder TSKs and implementation steps, before approval or in a revision | SCR-53 | FR-S5-02, FR-S5-19, FR-S5-21 | CMP-25 | `{planId:string!, tasks:list:object!}` | `{tasks:list:Task!, created:list:string!}` | ERR-S5-07, ERR-S5-10 |
| `GET /projects/{projectId}/s5/tasks/{tsk}` | `getTask` | TSK detail, implementation steps, context pack, check results | SCR-54 | FR-S5-03, FR-S5-11, FR-S5-14, FR-S5-19 | CMP-25 |  | `{task:Task!, context:ContextPack!, checks:list:TaskCheckResult!, review:TaskReview, changes:list:object!}` |  |
| `PUT /projects/{projectId}/s5/tasks/{tsk}/context` | `editContextPack` | Add or remove context pack items before assignment | SCR-54 | FR-S5-03, FR-S5-14 | CMP-25 | `{add:list:object, remove:list:object}` | `ContextPack` |  |
| `POST /projects/{projectId}/s5/tasks/{tsk}/assign` | `assignTask` | Assign the TSK to the code agent through API-08 | SCR-54 | FR-S5-04, FR-S5-05, FR-S5-07, FR-S5-16, FR-S5-19, FR-S5-22 | CMP-25 |  | `AgentRun` | ERR-S5-01, ERR-S5-02, ERR-S5-09, ERR-AIC-01, ERR-AIC-04, ERR-AIC-06 |
| `POST /projects/{projectId}/s5/tasks/{tsk}/checks` | `runTaskChecks` | Run the TSK checks through API-09 | SCR-54 | FR-S5-08, FR-S5-09, FR-S5-10 | CMP-25 |  | `{results:list:TaskCheckResult!}` | ERR-S5-05, ERR-AIC-06 |
| `POST /projects/{projectId}/s5/tasks/{tsk}/accept` | `acceptTask` | Accept the TSK: merge the branch into the main branch | SCR-54 | FR-S5-05, FR-S5-06, FR-S5-15 | CMP-25 |  | `Task` | ERR-S5-04, ERR-S5-06, ERR-AIC-06 |
| `POST /projects/{projectId}/s5/tasks/{tsk}/return` | `returnTask` | Return the TSK with a reason | SCR-54 | FR-S5-15 | CMP-25 | `{reason:text!}` | `Task` | ERR-S5-03 |
| `POST /projects/{projectId}/s5/tasks/{tsk}/confirm-review` | `confirmTaskReview` | Confirm that a TSK carrying the re-review marker has been re-reviewed | SCR-54 | FR-S5-22 | CMP-25 |  | `Task` |  |
| `GET /projects/{projectId}/s5/trace` | `getCodeTrace` | For each FR: the TSKs, source files, unit tests | SCR-55 | FR-S5-12 | CMP-25 | `{phase:integer}` | `{rows:list:object!}` |  |
| `GET /projects/{projectId}/s5/tools` | `getToolConfig` | Check tool configuration | SCR-56 | FR-S5-10 | CMP-25 |  | `{tools:list:ToolConfig!, isDefault:boolean!, missingBlocking:list:string!}` |  |
| `PUT /projects/{projectId}/s5/tools` | `saveToolConfig` | Save the check tool configuration | SCR-56 | FR-S5-10 | CMP-25 | `{tools:list:ToolConfig!}` | `{tools:list:ToolConfig!, missingBlocking:list:string!}` |  |
| `POST /projects/{projectId}/s5/tools/test` | `testToolConfig` | Try one check tool configuration | SCR-56 | FR-S5-10 | CMP-25 | `{tool:ToolConfig!}` | `{tool:string!, outcome:enum[pass, fail, not_run]!, exitCode:integer, findings:list:ToolFinding!, durationMs:integer!, reason:string, output:text!, via:enum[direct, node, cmd]}` | ERR-AIC-06 |
<!-- GEN:ENDPOINTS:END -->

## 7. Sequence diagrams

<!-- sdlc:diagram type=sequence ref=UC-15.1 -->
```mermaid
sequenceDiagram
    actor ND as Author
    actor TN as Technical lead
    ND->>Web: Select the FRs of the iteration, click create plan on SCR-53
    Web->>API: startRun(stage 5, plan)
    API->>CMP06: startRun
    CMP06->>CMP07: runSession
    CMP06->>CMP25: plan.json with the overview, TSKs and implementation steps
    CMP25->>CMP03: check that codes and design items exist
    CMP25->>CMP02: commit the plan and the TSK files
    ND->>Web: View the design coverage table and progress
    Web->>API: getWorkPlan
    API->>CMP25: planCoverage, planProgress
    ND->>Web: Edit the overview, record deferred items
    Web->>API: saveWorkPlan
    ND->>Web: Edit, merge, split, reorder TSKs, edit implementation steps
    Web->>API: saveTasks
    TN->>Web: Click approve
    Web->>API: approveWorkPlan
    API->>CMP25: check FRs have TSKs, dependencies form no cycle, TSKs have a layer and steps, design coverage 100.0 %
    alt FR without a TSK or dependencies form a cycle
        CMP25-->>API: ERR-S5-07
    else uncovered items remain, TSK missing a layer or steps
        CMP25-->>API: ERR-S5-08
    else
        CMP25->>CMP02: commit plan Approved, TSKs to Ready, Markdown reading copy
    end
```

<!-- sdlc:diagram type=sequence ref=UC-15.2 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Open the TSK on SCR-54, view the context pack, click assign
    Web->>API: assignTask(tsk)
    API->>CMP25: assignTask
    alt plan not approved or prerequisite TSK not Accepted
        CMP25-->>API: ERR-S5-01 or ERR-S5-02
    else TSK missing steps, needs re-review or is in an unapproved revision
        CMP25-->>API: ERR-S5-09
    else
        CMP25->>CMP02: create the tsk branch and the secondary working tree
        CMP25->>CMP06: startRun(code) with the implementation steps and the context pack
        CMP06->>CMP07: runSession in the working tree of the TSK branch
        CMP07-->>CMP06: agent commits on the TSK branch
        CMP06->>CMP25: session ended
        CMP25->>CMP18: tools.run for each check type
        CMP25->>CMP06: startRun(review) on the branch diff
        CMP25->>CMP02: commit check results, TSK to Awaiting acceptance
    end
    CMP06-->>Web: progress via SSE
```

<!-- sdlc:diagram type=sequence ref=UC-15.3 -->
```mermaid
sequenceDiagram
    actor LT as Developer
    LT->>Web: View the diff, check results, review points on SCR-54
    Web->>API: getTask
    alt accept
        LT->>Web: Click Accept
        Web->>API: acceptTask
        API->>CMP25: check every Blocking check passed on the branch head commit
        alt a Blocking check has not passed
            CMP25-->>API: ERR-S5-06
        else
            CMP25->>CMP02: mergeTask into the main branch
            alt conflict
                CMP02-->>CMP25: ERR-S5-04, merge aborted
            else
                CMP25->>CMP02: commit TSK Accepted, remove the branch
            end
        end
    else return
        LT->>Web: Enter a reason, click Return
        Web->>API: returnTask
        API->>CMP25: check the reason (ERR-S5-03)
        CMP25->>CMP02: commit TSK back to In progress, increment the return count
    end
```

<!-- sdlc:diagram type=sequence ref=UC-15.4 -->
```mermaid
sequenceDiagram
    actor ND as User
    ND->>Web: Open SCR-55
    Web->>API: getCodeTrace(phase)
    API->>CMP25: getCodeTrace
    CMP25->>CMP02: main branch log by the Sdlc-Task and Refs lines
    CMP25->>CMP03: FRs of the phase and BRs linked to the FRs
    CMP25-->>API: each FR with TSKs, source files, unit tests
    opt design not feasible
        ND->>Web: From SCR-54, click create CR on the DDD or SRS
        Web->>API: previewImpact, createCr
        API->>CMP10: createCr with the FR or CMP code of the TSK
        Note over CMP25: TSK keeps its state; gate 5 cannot be submitted while gate 2 or 3 is Reopened
    end
```

<!-- sdlc:diagram type=sequence ref=UC-15.5 -->
```mermaid
sequenceDiagram
    actor TN as Technical lead
    actor LT as Developer
    opt a CR is approved
        CMP10->>CMP25: cr.approved with the impact list
        CMP25->>CMP02: commit the re-review marker on the affected TSKs
    end
    alt TSK needs no change
        LT->>Web: View the cause on SCR-54, click confirm reviewed
        Web->>API: confirmTaskReview
        API->>CMP25: clear the re-review marker
    else plan needs to change
        TN->>Web: Click open revision on SCR-53, enter a reason
        Web->>API: openPlanRevision(reason)
        alt reason missing or an unapproved revision already exists
            CMP25-->>API: ERR-S5-10
        else
            CMP25->>CMP02: commit plan Under revision and the draft file
            TN->>Web: Add, edit, remove TSKs and implementation steps
            Web->>API: saveTasks, saveWorkPlan
            API->>CMP25: write the draft file, reject edits to Accepted TSKs (ERR-S5-10)
            alt approve
                TN->>Web: Click approve
                Web->>API: approveWorkPlan
                API->>CMP25: check as in the first approval (ERR-S5-07, ERR-S5-08)
                CMP25->>CMP02: commit applying the revision, version number increases by 1, new TSKs to Ready
            else cancel
                TN->>Web: Click cancel revision
                Web->>API: cancelPlanRevision
                CMP25->>CMP02: commit deleting the draft file, plan back to Approved
            end
        end
    end
```

## 8. Implementation of the CHK-S5 checks

CHKs 03 to 08 need `task-checks` data: the collection step reruns the 8 check types on the head commit of the main branch and writes to `.sdlc/stages/S5/checks/main/<commit>.yaml`.

| Code | Type | Implementation |
|---|---|---|
| CHK-S5-01 | Blocking | Walk the commits on the main branch since the commit of the most recent gate 5 signing (or since the `project.create` commit). Skip commits that only change files in `docs/` and `.sdlc/` (BR-S5-21). Each remaining commit must have an existing TSK code in the first line or in the `Sdlc-Task` line, and a `Refs` line with at least one existing FR or DEF |
| CHK-S5-02 | Blocking | Each FR in the `frCodes` of the iteration's plan has at least one `accepted` TSK |
| CHK-S5-03 | Blocking | The `build` result of the current commit is `pass` |
| CHK-S5-04 | Blocking | The `unit_test` and `lint` results are `pass` |
| CHK-S5-05 | Blocking | The `api_contract` result is `pass` (number of differences equals 0) |
| CHK-S5-06 | Blocking | The `migration` result is `pass` |
| CHK-S5-07 | Blocking | The `sast` and `dependencies` results have no findings at the `highLevel` or above |
| CHK-S5-08 | Blocking | The `secrets` result has 0 findings |
| CHK-S5-09 | Blocking | For each BR that the FRs of the iteration link down to: at least one test file at the current commit contains the BR code. Test folders are taken from `tools.yaml` (key `testGlobs`) |
| CHK-S5-10 | Flag | In the diff of the iteration: deleted test files; added lines containing `.skip(`, `.only(`, `xit(`, `xdescribe(`, `@Disabled`, `@Ignore` or a pattern declared by the project |
| CHK-S5-11 | Flag | Flagged points of the `review` agent on each TSK, aggregated by iteration |
| CHK-S5-12 | Statistics | Number of TSKs by state; number of returns; number of commits; number of tests; number of findings by level; `WorkPlan.version` minus 1 as the number of revisions; number of rows in `WorkPlan.deferred` |
| CHK-S5-13 | Blocking | The plan of the iteration is in `approved` (not in `revising`). Run `planCoverage` with a stricter condition in step 2: `tasks` counts only `accepted` TSKs. Each uncovered design item is one violation, recording the item and the item type |
| CHK-S5-14 | Flag | For each `accepted` TSK of the iteration that has at least one path in `steps[].files`: the files changed in `mergeCommit` that are not in the union of `steps[].files`. Paths are compared after normalising separators; each file is one flagged point |

The layer that gate 5 is responsible for under CHK-COR-04: TSKs linking up to FRs (or DEFs) and CMPs.

## 9. Integrations

API-08: the `codeAgent.runTask` contract in [integrations.yaml](api/integrations.yaml). From version 0.2, the input also has `steps`, the implementation steps of the TSK (FR-S5-19). Environment variables of the agent process follow the allow list in section 5.7 of DDD-00; `Environment.secretRef` and all environment secrets are never placed in the context pack. Timeout, retry and error codes as for API-01.

API-09: the `tools.run` contract. Commands in `tools.yaml` are argument lists; the tokens `{ref}` and `{report}` in arguments are replaced with the commit and the report file path. Commands run with a working folder inside the repo; a `cwd` path escaping the repo is rejected when the configuration is saved.
