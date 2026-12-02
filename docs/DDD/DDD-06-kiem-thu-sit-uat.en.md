---
sdlc: 1
id: DDD-06
type: DDD
stage: 3
title: "DDD-06. Stage 6 pack: SIT and UAT testing"
language: en
version: "0.1"
translationOf: DDD-06
sourceHashes:
  "1": b27c2347e11c22a7e877ee147af3b974c59221645709b58c7040d1dd473cfd55
  "2": 88d525888079a5b34a4598d2f98a3ee8a76b4ea9d83e1ea6161912b8437aad72
  "3": 71108cea5c086d1c5c196c31f233b217e326f846cfb0e9e2854505dba25bafd4
  "4": 2bbe03c78a346999c4529cd057672aa71c1ef04079d03067bccbe69a11ed9442
  "5": 1b11da3efe57a8838efc051fc516abd5f24306f54888e1a55005c95143e34208
  "6": 3aeea1fa38868931ffd9a8ba386f4dc1d08b9d16e8a89c671ef6870e10226401
  "7": 49095d4199bbc17c0fe35c98028ce029f705761a4a571874bd594ec0b6bf5849
  "8": 252e461a70865ce9bf177283c067b9551532f3a6ae4bc7706ce7abc7f56c8646
  "9": 183bb85bf4378d99e2881c721fb6021412edec42a88b101e351a758b580fccef
  bang-ghi-nhan-thay-doi: 094219ce034bb32130ebf7e19efb3dc9b0e750224f75fead0eedb7953221f492
---
# DDD-06. Stage 6 pack: SIT and UAT testing

| Attribute | Value |
|---|---|
| Document code | DDD-06 |
| Version | 0.1 |
| Status | Signed: the product owner signed it off on 29/11/2026 |
| Date created | 29/11/2026 |
| Parent document | [DDD overview](DDD-SDLC-Studio-tong-quan.vi.md) version 0.1 |
| Source SRS | [SRS-06](../SRS/SRS-06-kiem-thu-sit-uat.vi.md), signed on 28/11/2026 |
| Component | CMP-26 (`packages/stages/s6`) |

## Change log

<!-- sdlc:changelog -->
| Old version | Date of change | Location of change | Description of change | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 29/11/2026 | Whole document | First draft prepared | The product owner signed the SRS set and requested the TSD and DDD | 0.1 |

## 1. Scope

This document designs CMP-26, implementing the 21 FRs of group S6, the 11 CHK-S6 checks, the 6 UCs from UC-16.1 to UC-16.6, the API-10 integration and the stage 6 part of API-07. Stage 6 has two parts that open separately (BR-COR-25): the test design part (`design`) opens when gate 2 is Signed; the SIT and UAT part (`execution`) opens when gate 5 is Signed. Gate 6 has a single sign-off covering both parts.

## 2. Registration with the core

### 2.1. Document types

| Type | Part | File in `docs/TEST/` | Template | Declared code |
|---|---|---|---|---|
| Test plan | design | `ke-hoach-kiem-thu.<ngôn ngữ>.md` | `test-plan@1` | (none) |
| Test case set | design | `test-case-<nhóm>.<ngôn ngữ>.md` | `test-cases@1` | TC |
| UAT scenarios | design | `kich-ban-uat.<ngôn ngữ>.md` | `uat@1` | (none; each scenario records a UC code) |
| Acceptance record | execution | `bien-ban-nghiem-thu.<ngôn ngữ>.md` | `acceptance@1`, 5 sections | (none) |

Other files in `docs/TEST/`: `_data/test-data/<tên bộ>.yaml` (test data, each file has `sample: true`); `scripts/ui/<mã TC>.spec.ts` (UI scripts run with Playwright); `scripts/api/<mã TC>.yaml` (API scripts). The records are in `.sdlc/stages/S6/`: `tc-approval.yaml`, `runs/`, `defects/`, `uat/`, `evidence/`.

A DEF code is declared by a file `defects/DEF-<nnn>.yaml`; the pack registers a loader so that the index sees DEFs as a layer, with links up to `tc` and `requirement`.

### 2.2. Agents

| Type | Part | Skill | Input | May write | Commit unit |
|---|---|---|---|---|---|
| `test-design` | design | `skills/srs-test-support` | SRS (FR, BR, numeric examples, SCR, API, ERR, UC) | Plan, test case set, UAT scenarios, `test-data/` | Section |
| `test-script` | execution | `skills/test-script` | Test case set, DDD (`openapi.yaml`), `data-scr` of the UI | `scripts/ui/`, `scripts/api/` | TC |
| `review` | both | `skills/review-s6` | Test case set at the commit of the submission; CHK-S6-10 | `review.json` | (no commit) |

## 3. Data model

### 3.1. Relationship diagram

<!-- sdlc:diagram type=er ref=DDD-06 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    TestRun }o--|| User : runBy
    TestRun }o--o{ TcResult : results
    TcResult }o--o{ StepResult : steps
    Defect }o--|| User : decidedBy
    Defect }o--o{ StatusChange : history
    StatusChange }o--|| User : by
    UatResult }o--o{ StepResult : steps
    UatResult }o--|| User : recordedBy
    TestCaseApproval }o--|| User : approvedBy
    TestCaseApproval }o--o{ ExpectedEdit : expectedEdits
```
<!-- GEN:ER:END -->

### 3.2. Entities

<!-- GEN:ENTITIES:BEGIN -->
#### SIT run (`TestRun`)

Stored in: `.sdlc/stages/S6/runs/SIT-<nnn>.yaml`. Managing component: CMP-26.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `seq` | integer | M | Increasing | Sequence number |
| `build` | string | M |  | Build |
| `environment` | string | M | Environment exists | Environment |
| `runBy` | ref:User | M |  | Run by |
| `startedAt` | datetime | M |  | Start |
| `endedAt` | datetime | O |  | End |
| `results` | list:TcResult | M |  | Result of each TC |

#### TC result (`TcResult`)

Stored in: Within TestRun. Managing component: CMP-26.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `tc` | code | M |  | TC code |
| `build` | string | M |  | Build |
| `outcome` | enum[pass, fail, not_run] | M |  | Outcome |
| `steps` | list:StepResult | M |  | Result of each step |
| `evidence` | list:path | O | In `.sdlc/stages/S6/evidence/`; contains no credentials | Evidence |
| `def` | code | O |  | Related DEF |
| `manual` | boolean | M |  | Entered manually |

#### Step result (`StepResult`)

Stored in: Within TcResult and UatResult. Managing component: CMP-26.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `step` | integer | M |  | Step number |
| `outcome` | enum[pass, fail] | M |  | Outcome |
| `message` | string | O |  | Error message or comment |

#### DEF (`Defect`)

Stored in: `.sdlc/stages/S6/defects/DEF-<nnn>.yaml`. Managing component: CMP-26. The DEF layer of the traceability chain.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `code` | string | M | `^DEF-[0-9]{3,}$` | Code |
| `tc` | code | O | Detecting TC | TC |
| `uatStep` | string | O | UAT scenario and step | Detecting UAT step |
| `requirement` | code | O | Required unless outOfScope | Requirement code |
| `outOfScope` | boolean | M | If true, crCode is required (ERR-S6-05) | Outside requirements |
| `crCode` | string | O |  | CR code |
| `build` | string | M |  | Build |
| `severity` | enum[critical, high, medium, low] | M |  | Severity |
| `reproSteps` | text | M |  | Steps to reproduce |
| `evidence` | list:path | O |  | Evidence |
| `status` | enum[new, fixing, awaiting_retest, closed, not_a_defect, deferred] | M |  | Status |
| `source` | enum[sit, uat, performance, security] | M |  | Source |
| `decisionReason` | text | O | Required for not_a_defect, deferred (ERR-S6-03) | Reason |
| `decidedBy` | ref:User | O | Required for not_a_defect, deferred | Decided by |
| `fixBuild` | string | O |  | Build containing the fix |
| `history` | list:StatusChange | M |  | Status history |

#### Status change (`StatusChange`)

Stored in: Within Defect, SecurityFinding. Managing component: CMP-26.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `at` | datetime | M |  | Time |
| `by` | ref:User | M |  | Changed by |
| `from` | string | M |  | Old status |
| `to` | string | M |  | New status |

#### UAT result (`UatResult`)

Stored in: `.sdlc/stages/S6/uat/<mã UC>-<bản build>.yaml`. Managing component: CMP-26.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `uc` | code | M |  | Scenario by UC |
| `build` | string | M |  | Build |
| `steps` | list:StepResult | M | A failed step must have a message (ERR-S6-06) | Result of each step |
| `evidence` | list:path | O | In `.sdlc/stages/S6/evidence/`; contains no credentials | Evidence |
| `recordedBy` | ref:User | M |  | Recorded by |
| `recordedAt` | datetime | M |  | Time |

#### Test case set approval (`TestCaseApproval`)

Stored in: `.sdlc/stages/S6/tc-approval.yaml`. Managing component: CMP-26.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `approvedBy` | ref:User | M |  | Approved by |
| `approvedAt` | datetime | M |  | Time |
| `commit` | commit | M |  | Commit of the TC set at approval |
| `expectedEdits` | list:ExpectedEdit | M |  | History of expected result edits after approval |

#### Expected result edit (`ExpectedEdit`)

Stored in: Within TestCaseApproval. Managing component: CMP-26.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `tc` | code | M |  | TC |
| `commit` | commit | M |  | Edit commit |
| `oldValue` | text | M |  | Old value |
| `newValue` | text | M |  | New value |
| `reason` | text | O | Required when editing after approval (DDD-06 section 5.2) | Reason for the edit |
| `editedBy` | string | O |  | Edited by |
| `editedAt` | datetime | O |  | Time of the edit |
<!-- GEN:ENTITIES:END -->

### 3.3. Data held in the text

The TC table is placed after `<!-- sdlc:table declares=TC -->` with the columns: Code; Source requirement; Precondition; Data; Steps; Expected result; Type (positive, boundary, exception, numeric example, API, UI); Execution (automated, manual); Priority (Must have, Should have, Could have). A TC code has the form `TC-<nhóm của FR>-<nnn>`. The UAT scenarios are one `sdlc:item` per UC with a step table: sequence number; description; expected result; FR. UAT scenarios are written in business language, with no UI element identifiers (FR-S6-13).

An API script (`scripts/api/<TC>.yaml`) is a list of steps, each consisting of `method`, `path`, `headers`, `body` and `expect` (`status`, comparisons on the response body by JSON path). This is data, not code: the CMP-26 runner interprets it and calls `http.callSut`.

## 4. States

<!-- sdlc:diagram type=state ref=Bộ test case -->
```mermaid
stateDiagram-v2
    [*] --> ChuaDuyet: agent generates the test case set
    ChuaDuyet --> ChuaDuyet: author edits
    ChuaDuyet --> DaDuyet: test lead approves
    DaDuyet --> DaDuyet: expected result edited with a reason, recorded in the history
```

<!-- sdlc:diagram type=state ref=Kết quả TC -->
```mermaid
stateDiagram-v2
    [*] --> ChuaChay
    ChuaChay --> Dat: every step passes
    ChuaChay --> KhongDat: a step fails or times out
    Dat --> KhongOnDinh: another run on the same build gives a different result
    KhongDat --> KhongOnDinh: another run on the same build gives a different result
    KhongOnDinh --> Dat: 3 consecutive Pass runs on the same build
```

<!-- sdlc:diagram type=state ref=DEF -->
```mermaid
stateDiagram-v2
    [*] --> Moi
    Moi --> DangSua: developer takes the fix
    Moi --> KhongPhaiLoi: with a reason and a decision maker
    Moi --> Hoan: gate 6 signer decides, with a reason
    DangSua --> ChoKiemThuLai: fix included in a build
    DangSua --> Hoan: gate 6 signer decides, with a reason
    ChoKiemThuLai --> DaDong: detecting TC passes on the build containing the fix
    ChoKiemThuLai --> DangSua: detecting TC still fails
    Hoan --> DangSua: reopen
```

`Defect.status` is stored together with `history`. The TC result for a build and the "flaky" flag are values computed from the `TestRun` records (section 5.4).

## 5. Rules and algorithms

### 5.1. Test case generation (FR-S6-01 to FR-S6-05, BR-S6-21)

The `test-design` skill receives from CMP-26 a precomputed table for each BR: `G` is the number of thresholds in the WHEN condition (the number of comparisons against a number, counted by an expression over the phrases "greater than", "less than", "equal to", "from ... to", `>`, `<`, `≥`, `≤`), `N` is the number of EXCEPTIONS, and the minimum number of TCs is `1 + 2 × G + N`. This number is a floor for checking; the author corrects `G` and `N` of a BR in `docs/TEST/_data/br-thresholds.yaml` when the automatic count is wrong. For each `sdlc-example` block of the SRS, the agent creates a TC of type "numeric example" whose data column copies the variable values verbatim and whose expected result column copies the result verbatim (FR-S6-03). For each API: one TC for the correct flow, one TC for each missing required field, one TC for each error code (FR-S6-04).

Test data is fake data: `test-data` files have `sample: true`, and `commitUnit` runs the secret scanner and the personal data scanner on the file using the domain pack's patterns (identity numbers, card numbers, email addresses with real domains); any finding rejects the unit (FR-S6-05, NFR-02).

### 5.2. Test case set approval (FR-S6-19, BR-S6-05)

`approveTestCases` records the approver and the content commit of the test case set. After approval, `saveSection` on a test case file is still allowed; when the content of the "Expected result" column of an existing TC differs from before, the UI calls `editExpectedResult` instead of `saveSection`, requires a reason of 10 to 2,000 characters, edits the cell and adds an `ExpectedEdit`. CHK-S6-08 also compares this column itself between the approval commit and the current commit, so edits made through any other path are flagged as well.

### 5.3. Running a SIT run (FR-S6-07, FR-S6-08, FR-S6-21)

`startTestRun(build, environment, testCases?)`: missing `build`, or an environment not in `environments.yaml`: ERR-S6-01. A trial `GET <address>` is sent through `http.callSut`; no connection within 30 seconds: ERR-S6-07. The run is a background job; progress is pushed over the same SSE channel as an agent run.

- Automated API TC: interpret `scripts/api/<TC>.yaml`, one `http.callSut` call per step, no retries. The evidence is the request and response with authentication headers masked.
- Automated UI TC: run `scripts/ui/<TC>.spec.ts` with Playwright through CMP-19, with the environment address as the base URL. The evidence is a screenshot at the last step and at any failed step.
- Manual TC: recorded as `not_run`; the tester enters the result through `saveManualResult`.

Each `TcResult` records `build`. Evidence is stored in `.sdlc/stages/S6/evidence/SIT-<nnn>/<TC>/`. A build is a string set by the project; for the sample project it is the 12-character commit hash of the main branch.

Evidence files uploaded by users (`uploadEvidence`, for manual TC steps, DEFs and UAT steps): PNG, JPEG, PDF or TXT, at most 10 MB, with the type checked by the file signature (TXT is UTF-8 without a 0 byte); a wrong type or size: SYS-02. The file is stored at `.sdlc/stages/S6/evidence/files/<sha256>.<extension>` in one commit; uploading the same content again writes nothing. The original file name only supplies the extension and never becomes a path. `saveManualResult`, `createDefect` and `saveUatResult` accept `evidence` as a list of those paths (which must exist in the repo). `downloadEvidence` takes a path under `evidence/` (one URL-encoded segment), rejects `..`, and returns the file at the branch head.

`saveManualResult`: a `fail` step must have a `message` (ERR-S6-06); the TC result is `fail` when at least one step is `fail`.

### 5.4. Results per build, flaky TCs, pass rate (BR-S6-23, BR-S6-24, FR-S6-17)

`tcOutcome(tc, build)`: take every `TcResult` of the TC on the build in chronological order, excluding `not_run`. Empty: `not_run`. If there are two different results: the TC is "flaky", unless the 3 most recent results are all `pass`, in which case it is `pass`. A flaky TC is not counted as Pass. Otherwise: the most recent result.

Pass rate: `truncate1(number of TCs with tcOutcome = pass, number of TCs with tcOutcome other than not_run)`; for example `truncate1(188, 200) = 94,0`.

### 5.5. Defect management (FR-S6-10 to FR-S6-12, BR-S6-02, BR-S6-06)

`createDefect`: must have a `requirement` that is an existing code, or `outOfScope = true` with an existing `crCode` (ERR-S6-05). The default `severity` is suggested per BR-S6-25 from the FR priority; the tester can choose another value.

`changeDefectStatus` accepts only the transitions in the diagram (ERR-DOC-01):

- To `deferred`: the caller holds a signing role of gate 6 and provides `decisionReason` (ERR-S6-03).
- To `not_a_defect`: `decisionReason` is provided; `decidedBy` is the caller (ERR-S6-03).
- To `awaiting_retest`: `fixBuild` is provided. The system creates a SIT run containing only `Defect.tc` on `fixBuild` (FR-S6-12). When the run finishes: if the TC is `pass`, the DEF moves to `closed`; if `fail`, it returns to `fixing`.
- To `closed` manually: `tcOutcome(Defect.tc, fixBuild)` must be `pass` (ERR-S6-04). A DEF without a TC (created from UAT) needs a passing `UatResult` for that step on `fixBuild`.

Escaped defects per BR-S6-22: a DEF with `source = uat` whose `requirement` has at least one TC with `tcOutcome = pass` on the same `build` in a SIT run (FR-S6-16).

### 5.6. UAT and acceptance record (FR-S6-13 to FR-S6-15, FR-S6-20)

`startUat(uc, build)`: if any `critical` or `high` DEF has a status other than `closed` and `not_a_defect`: ERR-S6-02 (BR-S6-03). `saveUatResult`: a `fail` step must have a comment (ERR-S6-06); from a `fail` step, the UI opens the DEF form with `uatStep` and `source = uat` prefilled.

`composeAcceptanceReport(build)` generates the 5-section record file from the data, without an agent: scope (iteration, FRs); build; results by UC (from `UatResult`); open DEFs and decisions; conclusion (left blank for the signer to fill in). The SIT pass rate and the number of escaped defects are included. One commit; the DOCX export goes through the core's exporter.

### 5.7. Specific permissions

| Operation | Permission |
|---|---|
| Edit test cases, run a SIT run, enter manual results, create a DEF, move a DEF to Fixing and Awaiting retest | Author |
| Approve the test case set; decide Deferred | Signer holding the Test lead signing role of gate 6 |
| Record UAT results | Signer holding the Business user signing role of gate 6 |

## 6. Endpoints

<!-- GEN:ENDPOINTS:BEGIN -->
| Method and path | Operation | Description | SCR | FR | CMP | Input | Output | Error codes |
|---|---|---|---|---|---|---|---|---|
| **Stage 6** | | | | | | | | |
| `GET /projects/{projectId}/s6/test-cases/approval` | `getTestCaseApproval` | Approval status of the test case set and the expected result edits | SCR-58 | FR-S6-19 | CMP-26 |  | `TestCaseApproval` |  |
| `POST /projects/{projectId}/s6/test-cases/approval` | `approveTestCases` | Approve the test case set | SCR-58 | FR-S6-19 | CMP-26 |  | `TestCaseApproval` | ERR-PRJ-05 |
| `POST /projects/{projectId}/s6/test-cases/{tc}/expected` | `editExpectedResult` | Edit an expected result after approval, with a reason | SCR-58 | FR-S6-19 | CMP-26 | `{expected:text!, reason:text!}` | `ExpectedEdit` | ERR-PRJ-05 |
| `GET /projects/{projectId}/s6/coverage` | `getTestCoverage` | Coverage matrix of FRs, BRs, SCRs, APIs by TC | SCR-59 | FR-S6-06 | CMP-26 | `{phase:integer}` | `{rows:list:object!}` |  |
| `GET /projects/{projectId}/s6/runs` | `listTestRuns` | SIT runs | SCR-60 | FR-S6-08, FR-S6-17 | CMP-26 |  | `TestRun[]` |  |
| `POST /projects/{projectId}/s6/runs` | `startTestRun` | Run a SIT run on a build | SCR-60 | FR-S6-08, FR-S6-21 | CMP-26 | `{build:string!, environment:string!, testCases:list:string}` | `TestRun` | ERR-S6-01, ERR-S6-07 |
| `GET /projects/{projectId}/s6/runs/{sitRunId}` | `getTestRun` | Result of each TC in a run | SCR-60 | FR-S6-08 | CMP-26 |  | `TestRun` |  |
| `PUT /projects/{projectId}/s6/runs/{sitRunId}/results/{tc}` | `saveManualResult` | Enter a manual result step by step | SCR-61 | FR-S6-09 | CMP-26 | `{steps:list:StepResult!, evidence:list:path}` | `TcResult` | ERR-S6-06 |
| `GET /projects/{projectId}/s6/defects` | `listDefects` | Defect log | SCR-62 | FR-S6-10, FR-S6-16 | CMP-26 | `{status:string, severity:string}` | `Defect[]` |  |
| `POST /projects/{projectId}/s6/defects` | `createDefect` | Create a DEF | SCR-62 | FR-S6-10 | CMP-26 | `{tc:code, uatStep:string, requirement:code, outOfScope:boolean, crCode:string, build:string!, severity:enum[critical, high, medium, low], reproSteps:text!, source:enum[sit, uat, performance, security]!, evidence:list:path}` | `Defect` | ERR-S6-05 |
| `POST /projects/{projectId}/s6/defects/{def}/status` | `changeDefectStatus` | Change the status of a DEF | SCR-62 | FR-S6-11, FR-S6-12 | CMP-26 | `{to:enum[fixing, awaiting_retest, closed, not_a_defect, deferred]!, decisionReason:text, fixBuild:string}` | `Defect` | ERR-S6-03, ERR-S6-04 |
| `GET /projects/{projectId}/s6/uat` | `listUatResults` | UAT scenarios and results by UC | SCR-63 | FR-S6-13 | CMP-26 | `{build:string}` | `{scripts:list:object!, results:list:UatResult!}` |  |
| `POST /projects/{projectId}/s6/uat/{uc}/start` | `startUat` | Start the UAT session of a UC | SCR-63 | FR-S6-20 | CMP-26 | `{build:string!}` | `UatResult` | ERR-S6-02 |
| `PUT /projects/{projectId}/s6/uat/{uc}` | `saveUatResult` | Record the result of each UAT step | SCR-63 | FR-S6-14, FR-S6-21 | CMP-26 | `{build:string!, steps:list:StepResult!, evidence:list:path}` | `UatResult` | ERR-S6-06 |
| `POST /projects/{projectId}/s6/acceptance` | `composeAcceptanceReport` | Compose the acceptance record from the SIT and UAT results | SCR-64 | FR-S6-15, FR-S6-16 | CMP-26 | `{build:string!}` | `Document` | ERR-S6-02 |
| `POST /projects/{projectId}/s6/evidence` | `uploadEvidence` | Upload an evidence file (PNG, JPEG, PDF, TXT, at most 10 MB), stored by hash | SCR-61, SCR-62, SCR-63 | FR-S6-09, FR-S6-10, FR-S6-14 | CMP-26 | `file` | `{path:path!, sha256:string!}` |  |
| `GET /projects/{projectId}/s6/evidence/{evidenceId}` | `downloadEvidence` | Download an evidence file | SCR-60, SCR-61, SCR-62, SCR-63 | FR-S6-09, FR-S6-10, FR-S6-14 | CMP-26 |  | `file` |  |
<!-- GEN:ENDPOINTS:END -->

## 7. Sequence diagrams

<!-- sdlc:diagram type=sequence ref=UC-16.1 -->
```mermaid
sequenceDiagram
    actor ND as Author
    actor TN as Test lead
    ND->>Web: Click generate test cases on SCR-06 (test design part)
    Web->>API: startRun(stage 6, test-design)
    API->>CMP06: startRun
    CMP06->>CMP26: table of minimum TC counts per BR
    CMP06->>CMP07: runSession
    loop each section
        CMP06->>CMP06: check TC codes, scan test data
        CMP06->>CMP02: commit
    end
    ND->>Web: Review on SCR-58, view coverage on SCR-59
    Web->>API: getTestCoverage
    TN->>Web: Click approve
    Web->>API: approveTestCases
    API->>CMP26: check signing role
    CMP26->>CMP02: commit tc-approval.yaml
```

<!-- sdlc:diagram type=sequence ref=UC-16.2 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Click write automated scripts on SCR-06 (SIT and UAT part)
    Web->>API: startRun(stage 6, test-script)
    API->>CMP06: startRun
    CMP06->>CMP04: stageOpen(6, execution)
    alt gate 5 not yet Signed
        CMP04-->>API: ERR-GAT-01
    else
        CMP06->>CMP07: runSession
        loop each TC with automated execution
            CMP06->>CMP26: check the file records exactly one TC code, API script matches the schema
            CMP06->>CMP02: commit script
        end
    end
```

<!-- sdlc:diagram type=sequence ref=UC-16.3 -->
```mermaid
sequenceDiagram
    actor ND as Tester
    ND->>Web: Select build and environment on SCR-60, click run
    Web->>API: startTestRun
    API->>CMP26: startTestRun
    alt build or environment not declared
        CMP26-->>API: ERR-S6-01
    else environment unreachable
        CMP26->>CMP20: http.callSut connection test
        CMP26-->>API: ERR-S6-07
    else
        loop each automated TC
            alt API TC
                CMP26->>CMP20: http.callSut per step
            else UI TC
                CMP26->>CMP19: browser.run(script)
            end
            CMP26->>CMP26: record TcResult with build and evidence
        end
        CMP26->>CMP02: commit run
    end
    ND->>Web: Enter manual TC results on SCR-61
    Web->>API: saveManualResult
    API->>CMP26: check comments on Fail steps (ERR-S6-06)
    CMP26->>CMP02: commit
```

<!-- sdlc:diagram type=sequence ref=UC-16.4 -->
```mermaid
sequenceDiagram
    actor ND as Tester
    actor LT as Developer
    ND->>Web: From a Fail TC, create a DEF on SCR-62
    Web->>API: createDefect
    API->>CMP26: check requirement code or "outside requirements" with CR (ERR-S6-05)
    CMP26->>CMP02: commit DEF (New)
    LT->>Web: Take the fix
    Web->>API: changeDefectStatus(fixing)
    Note over CMP25: The fix goes through a TSK with defCodes
    LT->>Web: Declare the build containing the fix
    Web->>API: changeDefectStatus(awaiting_retest, fixBuild)
    API->>CMP26: create a SIT run for the detecting TC
    CMP26->>CMP19: rerun the TC (or CMP20 for an API TC)
    alt TC Pass
        CMP26->>CMP02: commit DEF Closed
    else
        CMP26->>CMP02: commit DEF back to Fixing
    end
```

<!-- sdlc:diagram type=sequence ref=UC-16.5 -->
```mermaid
sequenceDiagram
    actor NV as Business user
    NV->>Web: Select UC and build on SCR-63, click start
    Web->>API: startUat(uc, build)
    API->>CMP26: check Critical and High DEFs
    alt Critical or High DEF still open
        CMP26-->>API: ERR-S6-02
    else
        CMP26-->>API: UAT scenario of the UC
        loop each step
            NV->>Web: Select Pass or Fail, enter a comment
        end
        Web->>API: saveUatResult
        API->>CMP26: check comments on Fail steps (ERR-S6-06)
        CMP26->>CMP02: commit UAT result with build
        opt a step Failed
            NV->>Web: Create a DEF from the step
            Web->>API: createDefect(source = uat)
        end
    end
```

<!-- sdlc:diagram type=sequence ref=UC-16.6 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Select build on SCR-64, click compose record
    Web->>API: composeAcceptanceReport(build)
    API->>CMP26: gather UAT results by UC, open DEFs, pass rate, escaped defects
    alt Critical or High DEF still open
        CMP26-->>API: ERR-S6-02
    else
        CMP26->>CMP02: commit acceptance record
        CMP26-->>API: Document
    end
    ND->>Web: Export DOCX
    Web->>API: createExport
    API->>CMP08: generate file
    ND->>Web: Submit to gate 6
    Web->>API: submitToGate(6)
```

## 8. Implementation of the CHK-S6 checks

"The build submitted to the gate" is the `build` recorded in the YAML front matter of the acceptance record (a dedicated `build` field declared by the `acceptance@1` template).

| Code | Type | Implementation |
|---|---|---|
| CHK-S6-01 | Blocking | Each FR of the iteration and each BR linked to them has at least one TC linking up to it; each BR has no fewer TCs than `1 + 2 × G + N` |
| CHK-S6-02 | Blocking | Each `sdlc-example` block of the SRS has a TC of type "numeric example" linked to that BR, whose data column contains every variable and value pair, and whose expected result column contains `result` |
| CHK-S6-03 | Blocking | Each Must have TC has a `tcOutcome` of `pass` or `fail` on the build submitted to the gate; `not_run` and flaky are violations |
| CHK-S6-04 | Blocking | Each DEF has an existing `requirement`, or `outOfScope` with an existing `crCode` |
| CHK-S6-05 | Blocking | Each `critical` or `high` DEF is `closed` or `not_a_defect` |
| CHK-S6-06 | Blocking | Each `deferred` DEF has `decisionReason`, and `decidedBy` holds a signing role of gate 6 in `users.yaml` |
| CHK-S6-07 | Blocking | Each UC of the iteration has a `UatResult` on the build submitted to the gate with a result for every step of the scenario; the acceptance record has all 5 sections with content |
| CHK-S6-08 | Flag | `expectedEdits` is empty, and the expected result column of every TC equals its value at the approval commit |
| CHK-S6-09 | Flag | No flaky TC on the build submitted to the gate |
| CHK-S6-10 | Flag | The review agent receives each BR with its TCs and reports boundary cases that have no TC |
| CHK-S6-11 | Statistic | Number of TCs by type and execution; pass rate; number of DEFs by severity and status; number of escaped defects |

The layers gate 6 is responsible for in CHK-COR-04: TCs link up to an FR, BR, SCR or API; DEFs link up to a TC or a requirement.

## 9. Integration

API-10: the `http.callSut` contract. The base URL must equal the `Environment.address` of the selected environment; scripts cannot contain absolute addresses. The environment's credentials are taken from the secret store by `Environment.secretRef` at call time and never enter the evidence (NFR-13). Timeout 30 seconds, no retries. For an installation on a personal machine, the SIT environment of the sample project is a second `sdlc serve` session running on a different port with its own data directory and the sample repo.

API-07: UI scripts are Playwright files written by the agent, run in a CMP-19 child process with the `BASE_URL` variable; a file may import only `@playwright/test`, checked by scanning the `import` and `require` statements at commit time.
