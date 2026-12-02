---
sdlc: 1
id: DDD-00
type: DDD
stage: 3
title: DDD-00. Core and web platform
language: en
version: "0.10"
translationOf: DDD-00
sourceHashes:
  "1": 6675028b13dd0e66ed84dfd231312c91fede52240a2446bef9f61e62332606c6
  "2": d6da9512a9eadb1c45f5d2e9281085141a602226b2c031c9e13ae3a9a6bda2b4
  "3": 3c19c5b42f52efc1a240271b774a4aaefeab92fda136f1ffb49520ac75c40d32
  "4": c6666be9c25319a931ffe6694b0e64c0f4a09e60f7a897fb1dc54db490241d5e
  "5": c3cad839a4a28fd8b324d8c628a2d8e1a9caca83482173109f8af78cb69020c6
  "6": 28645f832e705e4633d7247e4c33b3e884c36dfa38de6a10587e86db9c5eb8f9
  "7": 30ee7d06a9873fce02f38b3602fdd86caf65eb585986e292591c84fb3e57ef17
  "8": dfcfe80520c229fdf2edbb00204e50d8cea4fcda75d1a973cfab5d3919ba5c45
  "9": 5440130187830e152ccce8a46a95792f03a5eb3450f1653e514dabdc7e9809be
  bang-ghi-nhan-thay-doi: 55b782295f7cf4df9a7116003affb6de8c123b77a8adcc54d7a6589612366b9e
---
# DDD-00. Core and web platform

| Attribute | Value |
|---|---|
| Document code | DDD-00 |
| Version | 0.10 |
| Status | Signed: signed off by the product owner on 29/11/2026; version 0.2 per change request no. 4 (the five proposals of stage 4), approved by the product owner on 29/11/2026; version 0.3 per change request no. 6 (results of the Phase 0 risk tests), approved by the product owner on 29/11/2026; version 0.4 per change request no. 7 (results of the trial run at milestone M0.2), approved by the product owner on 29/11/2026; version 0.5 per change request no. 9 (results of TSK-013, TSK-014), approved by the product owner on 29/11/2026; version 0.6 per change request no. 10 (results of TSK-015 to TSK-018), approved by the product owner on 29/11/2026; version 0.7 per change request no. 11 (results of TSK-019 to TSK-021), approved by the product owner on 29/11/2026; version 0.8 per change request no. 12 (results of Phase 0), approved by the product owner on 30/11/2026; version 0.9 per change request no. 13 (results of Phase 1), approved by the product owner on 01/12/2026 |
| Date created | 29/11/2026 |
| Parent document | [DDD overview](DDD-SDLC-Studio-tong-quan.vi.md) version 0.7 |
| Source SRS | [SRS-00](../SRS/SRS-00-loi-va-nen-tang-web.vi.md), signed 28/11/2026 |
| Components | CMP-01 to CMP-20 |

## Change log

<!-- sdlc:changelog -->
| Old version | Date of change | Location of change | Description of change | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 29/11/2026 | Whole document | First draft prepared | The product owner signed the SRS set and requested the TSD and DDD | 0.1 |
| 0.1 | 29/11/2026 | Web UI section (CMP-16) | The Mantine UI component library has been confirmed by the product owner (Open item 54 closed); the web UI handles data loading errors with ERR-PRJ-06 | Change request no. 4: the five proposals of stage 4 that the product owner approved when signing stage 4 on 29/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | Section 5.2; section 5.6 (ending part); section 5.7 | git commands run with `core.longpaths=true`; on Windows an agent is stopped by stopping the whole process tree; the Claude connector normalizes paths to long form, treats a command whose permission Claude Code denied as an error, reads `rate_limit_event`; state why `testConnection` runs a real session | Change request no. 6: results of tests TSK-003, TSK-004 on the product owner's machine | 0.3 |
| 0.3 | 29/11/2026 | Section 5.1 (`allocateCode`); section 5.3 (TSK code loader, index build, orphan codes, coverage) | `allocateCode` writes `counters.yaml` in its own commit as soon as a code is allocated; the TSK code loader exists from Phase 0; a code range expands only to declared codes; orphan codes and coverage count links declared at either end | Change request no. 7: results of the TSK-012 trial run and the design deviations of TSK-007, TSK-008, TSK-010 | 0.4 |
| 0.4 | 29/11/2026 | Section 3.2 (`AuditRecord`); section 5.13; section 5.14; section 5.17 | `AuditRecord` adds `result` and `baseCommit`; the `sdlc doctor` checklist states mandatory items, required versions and exit codes; read and write errors of `config.yaml` use SYS-01; audit lines enter the commit through the append part of `commit`; only the 7 operations of NFR-15 have audit lines | Change request no. 9: results of TSK-013, TSK-014 | 0.5 |
| 0.5 | 29/11/2026 | Section 3.2 (`User`); section 5.5; section 5.15; section 6 (`completeSetup`, `exchangeToken`, error codes of `updateProject`, `saveGateConfig`, `addUser`, `assignRoles`); UC-1.1 diagram in section 7.1 | `User` adds optional `email`, `completeSetup` no longer requires `email`; `exchangeToken` needs no session; creating a project writes no audit line, a code with the wrong pattern returns SYS-02, a detached HEAD returns ERR-PRJ-04; state the layout of `users.yaml`, schema errors of `project.yaml`, `users.yaml`, write `denied` lines only for operations in NFR-15; add ERR-DOC-02 (409) for the 4 configuration-editing endpoints; `openapi.yaml` places each error code in the correct HTTP response | Change request no. 10: results of TSK-015 to TSK-018 | 0.6 |
| 0.6 | 29/11/2026 | Section 3.2 (add `DoctorCheck`); section 5.16; section 6 (`runDoctor`) | Add the `DoctorCheck` entity as the output of `runDoctor`; the web UI loads Mantine CSS variables and global classes from a CSS file pre-generated from `docs/UIUX/tokens.json`, `MantineProvider` runs with `withCssVariables` and `withGlobalClasses` set to false, responsive style props are not used | Change request no. 11: results of TSK-019 to TSK-021; the CSP header `default-src 'self'` blocks the `<style>` tags that Mantine injects | 0.7 |
| 0.7 | 29/11/2026 | Section 3.2 (`DocumentView`, `EvalRun`, `Section`); section 5.1; section 5.7; section 5.9; section 5.12; section 5.16; section 5.17; section 6 (`saveConnection`, `testConnection`); UC-7.1 diagram in section 7.7 | `DocumentView` adds `source`, the UI renders Markdown; Claude connector: add the passed environment variables, test the connection before writing to the secret store, error codes and results of the two connection endpoints, subscription login instructions instead of a button; `EvalRun` adds `appVersion`, evaluation suite schema; domain pack templates have a language suffix; diagrams are drawn in a separate frame; `sdlc eval` without a suite uses the bundled suite | Change request no. 12: results of TSK-022 to TSK-033 (Phase 0) | 0.8 |
| 0.8 | 01/12/2026 | Section 4.2 (step 2); section 4.3 (step 2); section 4.4; section 4.7; end of sections 5.1, 5.2, 5.4, 5.6, 5.8, 5.9, 5.10, 5.12, 5.16; section 8 | Status wording follows the diagram (Awaiting signature requires a submission not yet fully signed; a gate without sign roles is not "fully signed"); a Reopened gate counts as signed when opening later stages; document versions and `draft`; CMP-02 cache; version bump on submission, sign-off record validity; new `AgentDefinition` fields, SSE, review; publishing; translation comparison; CR and evaluation suite; Phase 1 screen paths; `CheckContext` and CHK-COR | Change request no. 13: results of TSK-034 to TSK-089 (Phase 1), approved by the product owner on 01/12/2026 | 0.9 |
| 0.9 | 01/12/2026 | Section 3.2 (`DomainPackInfo`, `EvalStageResult`, `RunUnit`, `SignoffView`); section 6 (`saveSection`, `listSignoffs`, `getEvalRun`) | `DomainPackInfo` adds display name, languages, directory, templates and vague words; `EvalStageResult` adds `note`; the `SignoffView` entity (sign-off record with validity) is the output of `listSignoffs`; `saveSection` accepts `confirmUnsigned`; `getEvalRun` accepts `suitePath`; `RunUnit` adds `rejectDetail` (file and reason when a unit is rejected). Generated data lives in `docs/DDD/_data`, `openapi.yaml` is regenerated from it | Change request no. 14: results of TSK-090 to TSK-111 (Phase 2) | 0.10 |

## 1. Scope

This document designs the 20 components of the core and web platform, implementing the 85 FRs of SRS-00 (groups PRJ, DOC, TRC, GAT, PUB, CHG, AIC, EVL), the 11 CHK-COR checks and the 26 UCs from UC-1.1 to UC-8.1. Shared conventions (file format, repo layout, CHK framework, HTTP conventions) are in the DDD overview and are not repeated here.

## 2. Components and dependencies

Arrows show the call direction. Infrastructure components do not call business components.

<!-- sdlc:diagram type=component ref=DDD-00 -->
```mermaid
flowchart TD
    subgraph Vo[Shell layer]
        C16[CMP-16 Web UI] --> C15[CMP-15 Web server]
        C17[CMP-17 Command line]
    end
    subgraph NV[Core business]
        C04[CMP-04 Gate engine]
        C10[CMP-10 Change management]
        C06[CMP-06 Agent orchestration]
        C01[CMP-01 Document store]
        C03[CMP-03 Index and traceability]
        C05[CMP-05 Projects and permissions]
        C08[CMP-08 Publishing]
        C09[CMP-09 Bilingual and domain packs]
        C11[CMP-11 Reports]
        C12[CMP-12 Evaluation suite]
    end
    subgraph HT[Shared infrastructure]
        C02[CMP-02 Git gateway]
        C07[CMP-07 Claude connector]
        C13[CMP-13 Secrets and configuration]
        C14[CMP-14 Audit]
        C18[CMP-18 External tools]
        C19[CMP-19 Browser]
        C20[CMP-20 Outbound HTTP]
    end
    C15 --> NV
    C17 --> NV
    C04 --> C03
    C04 --> C06
    C04 --> C01
    C10 --> C03
    C10 --> C04
    C06 --> C07
    C06 --> C02
    C01 --> C02
    C03 --> C01
    C08 --> C01
    C08 --> C19
    C09 --> C06
    C11 --> C04
    C12 --> C04
    C12 --> C10
    C05 --> C13
    C07 --> C13
    NV --> C14
    NV --> C05
```

Build order by phase: Phase 0 covers CMP-01, 02, 03, 05, 13, 14, 15, 16, 17 and the connection test part of CMP-07; Phase 1 adds CMP-04, 06, 08, 09, 10, 11, 12; Phase 2 adds CMP-18, 19, 20.

## 3. Data model

The tables below are generated from `tools/tsd-ddd/spec/entities.txt`; the machine-readable schema is in `components.schemas` of [openapi.yaml](api/openapi.yaml). The "Stored in" column says "Computed value" for entities that are not stored but computed from other data.

### 3.1. Relationship diagram

<!-- sdlc:diagram type=er ref=DDD-00 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    InstallConfig }o--|| User : localUser
    InstallConfig }o--o{ ProjectRef : projects
    InstallConfig }o--|| ClaudeConnection : connection
    ClaudeConnection }o--o{ ModelPrice : prices
    ClaudeConnection }o--|| ConnectionTestResult : lastTest
    Project }o--o{ GateConfig : gates
    Project }o--o{ AgentModelConfig : agentModels
    Project }o--|| ProjectParams : params
    ProjectParams }o--o{ Viewport : viewports
    RoleAssignment }o--|| User : userId
    TraceReport }o--o{ Violation : violations
    TraceReport }o--o{ CoverageRow : coverage
    Submission }o--|| User : submittedBy
    Submission }o--o{ SubmittedDoc : documents
    Submission }o--o{ CheckResult : checks
    CheckResult }o--o{ Violation : violations
    Review }o--|| AgentRun : runId
    Review }o--o{ Flag : flags
    Flag }o--|| User : resolvedBy
    Signoff }o--|| User : signer
    Signoff }o--o{ SubmittedDoc : documents
    Signoff }o--o{ CheckResult : checks
    Signoff }o--o{ Flag : flags
    ReturnRecord }o--|| User : by
    Cr }o--|| User : createdBy
    Cr }o--o{ ImpactLine : impact
    Cr }o--o{ ImpactLine : systemImpact
    Cr }o--|| CrDecision : decision
    CrDecision }o--|| User : by
    AgentRun }o--|| User : startedBy
    AgentRun }o--o{ RunUnit : units
    EvalRun }o--o{ EvalStageResult : stages
    ProjectOverview }o--|| Project : project
    ProjectOverview }o--o{ GateState : gates
    ProjectOverview }o--o{ CoverageRow : coverage
    StageWorkspace }o--|| GateState : gate
    StageWorkspace }o--o{ Document : inputs
    StageWorkspace }o--o{ Document : documents
    StageWorkspace }o--|| AgentRun : activeRun
    DocumentView }o--|| Document : document
    DocumentView }o--o{ Section : sections
    CodeNeighbors }o--|| CodeEntry : entry
    CodeNeighbors }o--o{ CodeEntry : upper
    CodeNeighbors }o--o{ CodeEntry : lower
    DoctorCheck
    ModelCallLog
    Link
    SignoffView
    RunEvent
    AuditRecord
    ExportFile
    DomainPackInfo
    GlossaryTerm
    ProjectSummary
```
<!-- GEN:ER:END -->

### 3.2. Entities

<!-- GEN:ENTITIES:BEGIN -->
#### Installation configuration (`InstallConfig`)

Stored in: `<data directory>/config.yaml`. Managing component: CMP-13. Outside the repo.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `schemaVersion` | integer | M | Equals 1 in version 0.1 | Schema version |
| `localUser` | User | O | Empty before passing SCR-01 | Local user |
| `projects` | list:ProjectRef | M | Project code and repo path are both unique | Project registry |
| `serverHost` | string | M | Default 127.0.0.1 | Listening address of the web server |
| `serverPort` | integer | M | 1024..65535, default 4680 | Port of the web server |
| `connection` | ClaudeConnection | O |  | Claude connection |
| `claudePath` | string | O | Absolute path to the executable | Location of Claude Code when it is not on PATH |

#### Project registration (`ProjectRef`)

Stored in: Inside `config.yaml`. Managing component: CMP-13.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `code` | string | M | As Project.code | Project code |
| `repoPath` | path | M | Absolute, normalized path; compared case-insensitively on Windows | Repo path |
| `addedAt` | datetime | M |  | Time the repo was attached to the installation |

#### Claude connection (`ClaudeConnection`)

Stored in: Inside `config.yaml`; the API key is in the secret store. Managing component: CMP-07. Outside the repo (FR-AIC-03).

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `mode` | enum[subscription, api_key] | M |  | Connection method |
| `secretRef` | string | O | Required when mode is api_key | Entry name in the secret store |
| `last4` | string | O | Exactly 4 characters | Last 4 characters of the API key |
| `models` | list:string | M | At least 1 model | List of models in use |
| `prices` | list:ModelPrice | O | Used only when mode is api_key | Price table per model |
| `currency` | string | M | 3 characters, default USD | Currency |
| `claudeCodeVersion` | string | O |  | Claude Code version read at the latest test |
| `lastTest` | ConnectionTestResult | O |  | Latest test result |

#### Model unit price (`ModelPrice`)

Stored in: Inside `config.yaml`. Managing component: CMP-07.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `model` | string | M | Belongs to ClaudeConnection.models | Model |
| `inputPerMTok` | decimal | M | Greater than or equal to 0; at most 4 decimal places | Unit price per 1,000,000 input tokens |
| `outputPerMTok` | decimal | M | Greater than or equal to 0; at most 4 decimal places | Unit price per 1,000,000 output tokens |

#### Connection test result (`ConnectionTestResult`)

Stored in: Inside `config.yaml`. Managing component: CMP-07.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `at` | datetime | M |  | Test time |
| `outcome` | enum[ok, auth_failed, quota_exceeded, unreachable, claude_code_missing] | M |  | Result per FR-AIC-02; the last value is technical (ADR-006) |

#### Tool check item (`DoctorCheck`)

Stored in: Computed value, not stored. Managing component: CMP-13. Output of `runDoctor` (change request no. 11).

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `name` | string | M |  | Check item name (`node`, `git`, `claude_code`, `chromium`, `data_dir`, `secret_store`) |
| `found` | string | O |  | Version or value found; absent when not found |
| `required` | string | O |  | Required version |
| `mandatory` | boolean | M |  | Mandatory item: if it fails, the installation cannot run |
| `ok` | boolean | M |  | Passed or not |
| `detail` | string | O |  | Reason when failed, or a note |

#### Model call log line (`ModelCallLog`)

Stored in: `<data directory>/logs/model-calls.jsonl`. Managing component: CMP-14. Append only; contains no document content.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `at` | datetime | M |  | Call time |
| `model` | string | M |  | Model |
| `projectCode` | string | M |  | Project |
| `stage` | integer | M | 0..8; 0 is the connection test | Stage |
| `runId` | string | O |  | Run |
| `mode` | enum[subscription, api_key] | M |  | Connection method |

#### Project (`Project`)

Stored in: `.sdlc/project/project.yaml`. Managing component: CMP-05. The repo path is not in this file.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `schemaVersion` | integer | M | Equals 1 | Schema version of `.sdlc` |
| `code` | string | M | 3..20 characters; `^[A-Z0-9-]+$`; unique in the installation | Project code |
| `name` | string | M | 1..100 characters | Name |
| `description` | text | O | At most 1,000 characters | Description |
| `riskLevel` | enum[low, medium, high] | M | Default medium | Risk level |
| `domainPack` | string | M | Not editable after creation | Domain pack name |
| `domainPackVersion` | string | M |  | Domain pack version |
| `sourceLanguage` | enum[vi, en] | M | Default vi | Source language |
| `mainBranch` | string | M | The repo's checked-out branch at project creation | Main branch the system commits to |
| `currentPhase` | integer | M | 0..4 | Current phase, used for BR-S3-24 |
| `createdAt` | datetime | M |  | Creation date |
| `gates` | list:GateConfig | M | Exactly 8 elements | Sign role configuration of each gate |
| `agentModels` | list:AgentModelConfig | O |  | Model for each agent type |
| `params` | ProjectParams | M |  | Parameters in section 11.2 of the SRS overview |
| `retiredDocs` | list:string | O |  | Codes of Retired documents: superseded or project closed (FR-DOC-04) |

#### Gate configuration (`GateConfig`)

Stored in: Inside `project.yaml`. Managing component: CMP-05.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `gate` | integer | M | 1..8 | Gate number |
| `required` | boolean | M | Always true before Phase 4 | Whether the gate is required by risk level |
| `signRoles` | list:string | M | At least 1 when required is true | Sign roles the gate requires |

#### Agent model (`AgentModelConfig`)

Stored in: Inside `project.yaml`. Managing component: CMP-05.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `stage` | integer | M | 1..8 | Stage |
| `agentType` | string | M | Agent type registered by the stage pack | Agent type |
| `model` | string | M | Belongs to ClaudeConnection.models, otherwise ERR-AIC-04 at run time | Model |

#### Project parameters (`ProjectParams`)

Stored in: Inside `project.yaml`. Managing component: CMP-05.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `maxDataAgeDays` | integer | M | 1..3650, default 90 | Maximum data age in days (BR-S1-05) |
| `viewports` | list:Viewport | M | At least 1 | Screen sizes for screenshots |

#### User (`User`)

Stored in: `.sdlc/project/users.yaml`. Managing component: CMP-05.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `id` | string | M | `^[a-z0-9-]{3,40}$`; unique | Identifier |
| `displayName` | string | M | 1..100 characters | Display name |
| `email` | string | O | 3..254 characters, form `name@domain` | Email address used as commit author; when absent, `<id>@localhost` is used (CR no. 10) |
| `uiLanguage` | enum[vi, en] | M | Default vi | UI language |

#### Role assignment (`RoleAssignment`)

Stored in: `.sdlc/project/users.yaml`. Managing component: CMP-05.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `userId` | ref:User | M |  | User |
| `permissions` | list:enum[admin, author, signer, viewer] | M | At least 1 | System permissions |
| `signRoles` | list:string | O | Each value belongs to the project's sign role list | Sign roles |

#### Document (`Document`)

Stored in: YAML front matter of `docs/<TYPE>/<name>.<language>.md`; `status` and `contentCommit` are computed values. Managing component: CMP-01.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `docId` | string | M | `^[A-Z]{2,5}(-[A-Z0-9]+)*$`; unique in the project | Document code, shared by both language versions |
| `type` | enum[BRD, SRS, TSD, DDD, UIUX, TEST, RELEASE, OPS, UG] | M |  | Type |
| `stage` | integer | M | 1..8 | Stage |
| `language` | enum[vi, en] | M |  | Language |
| `translationOf` | string | O | Only in translations | docId of the source version |
| `sourceHashes` | object | O | Only in translations; keys are section identifiers | Source section hashes at the latest translation (ADR-019) |
| `version` | string | M | `^[0-9]+\.[0-9]+$` | Version M.n |
| `title` | string | M | 1..200 characters | Title |
| `parent` | string | O |  | docId of the parent document |
| `status` | enum[draft, awaiting_sign, signed, needs_update, retired] | M | Computed per section 4.2 of DDD-00 | Status |
| `contentCommit` | commit | M | Computed value | Latest commit touching the document's source files |

#### Document section (`Section`)

Stored in: Computed value from the source file. Managing component: CMP-01.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `id` | string | M | Normalized heading path (for example `3/uc-1.1.-tao-du-an`), including for sections with an `sdlc:item` directive; the section's code is in `Declaration` (change request no. 12) | Section identifier |
| `title` | string | M |  | Title |
| `level` | integer | M | 1..6 | Heading level |
| `lineStart` | integer | M |  | First line in the source file |
| `lineEnd` | integer | M |  | Last line |
| `hash` | hash | M | SHA-256 of the section content with whitespace normalized | Content hash |
| `translationStale` | boolean | O | Only in translations | Section "not updated" (FR-PUB-07) |

#### Identifier code (`CodeEntry`)

Stored in: Computed value (index). Managing component: CMP-03.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `code` | code | M | Unique in the project per language | Code |
| `type` | string | M | Code type prefix: BO, BRQ, FR, BR, NFR, UC, SCR, API, EVT, ERR, CHK, CMP, ADR, TSK, TC, DEF, REL, OPS, UG, CR | Code type |
| `docId` | string | M |  | Declaring document |
| `language` | enum[vi, en] | M |  | Language of the declaration |
| `sectionId` | string | M |  | Declaring section |
| `line` | integer | M |  | Declaring line |
| `status` | enum[active, not_applicable] | M |  | Validity |
| `reason` | string | O | Required when status is not_applicable | Reason for not applicable |
| `phase` | integer | O | 0..4; read from the "Phase" column of the declaring line | Phase |

#### Link (`Link`)

Stored in: Computed value (index). Managing component: CMP-03.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `from` | code | M |  | Code on the declaring line or block |
| `to` | code | M |  | Referenced code |
| `docId` | string | M |  | Document declaring the link |
| `line` | integer | M |  | Line |

#### Violation (`Violation`)

Stored in: Inside TraceReport and CheckResult. Managing component: CMP-03. Sort order: check, docId, line, code.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `kind` | enum[bad_format, duplicate, dangling, orphan, rule] | M | The first 4 values follow FR-TRC-02; rule is used for CHKs | Violation type |
| `check` | string | O | CHK code when produced by a CHK | Check code |
| `code` | string | O |  | Related code |
| `docId` | string | O |  | Document |
| `sectionId` | string | O |  | Section |
| `line` | integer | O |  | Line in the source file |
| `message` | string | M |  | Description per the CHK's "Content of one violation" column |

#### Coverage of a layer pair (`CoverageRow`)

Stored in: Inside TraceReport. Managing component: CMP-03.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `upper` | string | M |  | Upper layer |
| `lower` | string | M |  | Lower layer |
| `total` | integer | M | Number of valid codes in the upper layer (B) | B of BR-COR-21 |
| `covered` | integer | M | Less than or equal to total (A) | A of BR-COR-21 |
| `percent` | decimal | O | Truncated to 1 decimal place; empty when total is 0 | Coverage |

#### Traceability check result (`TraceReport`)

Stored in: Computed value; output of API-03. Managing component: CMP-03.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `commit` | commit | M |  | Checked commit |
| `violations` | list:Violation | M |  | List of violations |
| `coverage` | list:CoverageRow | M |  | Coverage of each layer pair |

#### Submission (`Submission`)

Stored in: `.sdlc/gates/G<n>/submissions/<seq>.yaml`. Managing component: CMP-04. Not edited after writing.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `gate` | integer | M | 1..8 | Gate |
| `seq` | integer | M | Increasing per gate, starting from 1 | Sequence number |
| `commit` | commit | M |  | Checked commit |
| `submittedBy` | ref:User | M |  | Submitter |
| `submittedAt` | datetime | M |  | Time |
| `documents` | list:SubmittedDoc | M | At least 1, except gate 5 (a stage without documents) | Submitted documents |
| `result` | enum[pass, fail] | M | fail when a Blocking CHK fails | Overall result |
| `checks` | list:CheckResult | M |  | Result of each CHK |
| `crCodes` | list:string | O |  | Approved CRs that this submission implements |

#### Document in a submission (`SubmittedDoc`)

Stored in: Inside Submission and Signoff. Managing component: CMP-04.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `docId` | string | M |  | Document |
| `version` | string | M |  | Submitted version |
| `previousVersion` | string | O |  | Previous Signed version |

#### CHK result (`CheckResult`)

Stored in: Inside Submission. Managing component: CMP-04.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `check` | string | M | `^CHK-[A-Z0-9]+-[0-9]{2}$` or a domain pack CHK code | CHK code |
| `kind` | enum[block, flag, stat] | M |  | Type |
| `outcome` | enum[pass, fail, stat] | M |  | Result |
| `value` | string | O | Only for type stat | Statistic value |
| `violations` | list:Violation | M | Empty when pass | List of violations |

#### Submission review result (`Review`)

Stored in: `.sdlc/gates/G<n>/submissions/<seq>.review.yaml`. Managing component: CMP-04. A separate file so that review can be rerun without changing the submission file.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `runId` | ref:AgentRun | M |  | Run of the review agent |
| `flags` | list:Flag | M | May be empty | Flags |

#### Flag (`Flag`)

Stored in: Inside Review; resolutions are written to `<seq>.resolutions.yaml`. Managing component: CMP-04.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `id` | integer | M | Increasing within the submission | Sequence number |
| `check` | string | M | Code of a Flag-type CHK | Related CHK |
| `docId` | string | M |  | Document |
| `sectionId` | string | O |  | Section |
| `line` | integer | O |  | Line |
| `content` | text | M | 1..2,000 characters | Content |
| `resolution` | enum[fixed, accepted, not_applicable] | O | Required before approval | Resolution |
| `resolvedBy` | ref:User | O |  | Resolver |

#### Sign-off record (`Signoff`)

Stored in: `.sdlc/signoffs/G<n>/<seq>-<sign role>.yaml`. Managing component: CMP-04. Never edited, never deleted. Validity is a computed value.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `gate` | integer | M | 1..8 | Gate |
| `submissionSeq` | integer | M |  | Submission |
| `signer` | ref:User | M |  | Signer |
| `signRole` | string | M | Exactly one sign role (BR-COR-26) | Sign role |
| `signedAt` | datetime | M |  | Time |
| `commit` | commit | M | Equals Submission.commit | Commit of the documents |
| `documents` | list:SubmittedDoc | M |  | Documents and versions |
| `checks` | list:CheckResult | M |  | Result of each CHK at the submission |
| `flags` | list:Flag | M | Every element has a resolution | Flags and their resolutions |
| `authorIsSigner` | boolean | M |  | Flag "author and signer are the same person" (FR-GAT-12) |
| `note` | text | O | At most 2,000 characters | Signer's note |

#### Sign-off record with validity (`SignoffView`)

Stored in: Computed value. Managing component: CMP-04. All attributes of Signoff, plus validity (allOf in openapi.yaml)

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `validity` | enum[valid, invalid, superseded] | M |  | Validity computed at the branch head (section 4.4 of DDD-00; FR-GAT-14, FR-GAT-16) |

#### Return record (`ReturnRecord`)

Stored in: `.sdlc/gates/G<n>/returns/<seq>.yaml`. Managing component: CMP-04.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `gate` | integer | M |  | Gate |
| `submissionSeq` | integer | M |  | Submission |
| `by` | ref:User | M |  | Person who returned it |
| `signRole` | string | M |  | Sign role |
| `at` | datetime | M |  | Time |
| `reason` | text | M | 10..2,000 characters | Reason |

#### Gate state (`GateState`)

Stored in: Computed value. Managing component: CMP-04.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `gate` | integer | M | 1..8 | Gate |
| `status` | enum[not_open, drafting, check_failed, awaiting_sign, signed, reopened] | M | Computed per section 4.3 of DDD-00 | Status |
| `lastSubmission` | integer | O |  | Latest submission |
| `missingSignRoles` | list:string | O |  | Sign roles still missing |
| `reopenedBy` | list:string | O |  | Codes of the CRs that reopened the gate |
| `part` | enum[whole, design, execution] | M | Gate 6 has two parts opened separately (BR-COR-25) | Part of the stage that is open |

#### Change request (`Cr`)

Stored in: `.sdlc/cr/CR-<nn>.yaml`. Managing component: CMP-10. Status is a computed value.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `code` | string | M | `^CR-[0-9]{2,}$` | CR code |
| `title` | string | M | 1..150 characters | Title |
| `description` | text | M | 10..5,000 characters | Description of the change |
| `changedCodes` | list:code | M | At least 1; codes exist and are valid | Changed codes |
| `createdBy` | ref:User | M |  | Creator |
| `createdAt` | datetime | M |  | Creation time |
| `impact` | list:ImpactLine | M |  | Impact list |
| `systemImpact` | list:ImpactLine | M | Not editable after creation | List produced by the system before manual edits by the user (BR-COR-24) |
| `decision` | CrDecision | O |  | Decision |
| `status` | enum[new, approved, in_progress, closed, rejected] | M | Computed value | Status |

#### Impact line (`ImpactLine`)

Stored in: Inside Cr. Managing component: CMP-10.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `stage` | integer | M | 1..8 | Stage |
| `docId` | string | M |  | Document |
| `sectionId` | string | O |  | Section |
| `code` | string | O |  | Code |
| `gate` | integer | M | 1..8 | Gate |
| `source` | enum[system, manual_add, manual_remove] | M |  | Source |
| `reason` | string | O | 5..500 characters; required when source is not system | Reason for the manual edit |

#### CR decision (`CrDecision`)

Stored in: Inside Cr. Managing component: CMP-10.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `by` | ref:User | M |  | Approver |
| `at` | datetime | M |  | Time |
| `approved` | boolean | M |  | Approved or rejected |
| `reason` | text | O | 10..2,000 characters; required on rejection | Reason for rejection |
| `reopenedGates` | list:integer | O |  | Gates moved to Reopened |

#### Agent run (`AgentRun`)

Stored in: `.sdlc/runs/<year>/<runId>.yaml`. Managing component: CMP-06. Conversation content is not stored.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `runId` | string | M | `^R[0-9]{8}-[0-9]{6}-[a-z0-9]{4}$` | Run code |
| `stage` | integer | M | 1..8 | Stage |
| `agentType` | string | M | compose, review, translate or a stage pack's own type | Agent type |
| `model` | string | M |  | Model |
| `connectionMode` | enum[subscription, api_key] | M |  | Connection method |
| `startedBy` | ref:User | M |  | Person who started the run |
| `startedAt` | datetime | M |  | Start |
| `endedAt` | datetime | O |  | End |
| `inputTokens` | integer | O |  | Input tokens |
| `outputTokens` | integer | O |  | Output tokens |
| `cost` | decimal | O | Only with api_key and a model that has a unit price (BR-COR-22) | Cost |
| `costNote` | enum[priced, no_price, subscription] | O |  | Cost note |
| `outcome` | enum[running, completed, stopped, error] | M |  | Result |
| `errorCode` | string | O |  | ERR code on error |
| `target` | string | O |  | Document, section, CMP or TSK the run targets |
| `units` | list:RunUnit | M |  | Units processed |

#### Run unit (`RunUnit`)

Stored in: Inside AgentRun. Managing component: CMP-06.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `name` | string | M |  | Unit name: section, CMP, document |
| `status` | enum[committed, rejected] | M |  | Committed or rejected |
| `commit` | commit | O | Present when committed | Commit on the main branch |
| `files` | list:path | M |  | Files written |
| `rejectReason` | string | O |  | ERR code when rejected |
| `rejectDetail` | string | O |  | Detail when rejected (file, reason), so the user knows where to fix |

#### Progress event (`RunEvent`)

Stored in: Not stored; pushed over SSE. Managing component: CMP-06.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `runId` | string | M |  | Run |
| `seq` | integer | M | Increasing | Sequence number |
| `at` | datetime | M |  | Time |
| `kind` | enum[step, file_written, unit_committed, unit_rejected, usage, stalled, ended] | M | stalled after 10 minutes without activity | Type |
| `message` | string | O |  | Description of the current step |

#### Audit record (`AuditRecord`)

Stored in: `.sdlc/audit/<year>-<month>.jsonl`; for the Claude connection: `<data directory>/logs/audit.jsonl`. Managing component: CMP-14. Append only.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `at` | datetime | M |  | Time |
| `userId` | string | M |  | Acting user |
| `action` | enum[sign, return, cr_approve, cr_reject, project_config, roles, connection, task_review] | M | List of NFR-15; task_review per section 5.8 of DDD-05 | Operation |
| `target` | string | M |  | Target: gate, CR, configuration field |
| `result` | enum[ok, denied] | M |  | Result: completed or permission denied |
| `baseCommit` | commit | O |  | Branch head commit before the operation |
| `oldValue` | string | O | Secrets replaced by the last 4 characters | Old value |
| `newValue` | string | O | Secrets replaced by the last 4 characters | New value |

#### Export (`ExportFile`)

Stored in: `<data directory>/exports/`; not in the repo. Managing component: CMP-08.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `id` | string | M |  | Export code |
| `docId` | string | O | Empty for the traceability matrix | Document |
| `language` | enum[vi, en] | M |  | Language |
| `format` | enum[docx, xlsx, html, zip] | M |  | Format |
| `commit` | commit | M |  | Source commit |
| `version` | string | O |  | Document version |
| `draft` | boolean | M | true when the document is not Signed | Carries the "Draft" label |
| `fileName` | string | M |  | File name |

#### Domain pack (`DomainPackInfo`)

Stored in: `packs/<name>/pack.yaml` in the installation. Managing component: CMP-09.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `name` | string | M |  | Pack name |
| `version` | string | M |  | Version |
| `documentTypes` | list:string | M |  | Document types with a template |
| `formats` | list:string | M |  | Export formats with a template |
| `glossaryCount` | integer | M |  | Number of terms |
| `vagueWordCount` | integer | M |  | Number of vague words |
| `extraChecks` | list:string | M |  | Additional CHK codes |
| `title` | object | O |  | Display name per language (change request no. 13, SCR-21) |
| `languages` | list:enum[vi, en] | O |  | Template languages (change request no. 13, SCR-21) |
| `source` | string | O |  | Pack directory, relative to the installation, for example packs/default (change request no. 13, SCR-21) |
| `templates` | list:object | O |  | The pack's document templates (change request no. 13, SCR-21) |
| `vagueWords` | list:object | O |  | Vague word list with rewrite suggestions (change request no. 13, SCR-21) |

#### Term (`GlossaryTerm`)

Stored in: `packs/<name>/glossary.yaml`. Managing component: CMP-09.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `vi` | string | M |  | Vietnamese term |
| `en` | string | M |  | English term |
| `avoid` | list:string | O |  | Synonyms not to use (CHK-COR-10) |

#### Evaluation suite run (`EvalRun`)

Stored in: `<suite path>/results/<runId>.yaml`. Managing component: CMP-12.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `runId` | string | M |  | Run code |
| `at` | datetime | M |  | Time |
| `suiteVersion` | string | M |  | Suite version |
| `appVersion` | string | M |  | SDLC Studio version that ran the suite (FR-EVL-03; change request no. 12) |
| `skillVersions` | object | M | Keys are skill names | Skill versions |
| `model` | string | O | Empty when only the deterministic part runs | Model |
| `stages` | list:EvalStageResult | M |  | Results per stage |

#### Evaluation suite result of one stage (`EvalStageResult`)

Stored in: Inside EvalRun. Managing component: CMP-12.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `stage` | integer | M | 0..8; 0 is the core | Stage |
| `seededTotal` | integer | M |  | Number of seeded defects |
| `seededFound` | integer | M |  | Number of defects detected |
| `detectionPercent` | decimal | O | Truncated to 1 decimal place | Detection rate |
| `impactExpected` | integer | O | F of BR-COR-24 | Number of impact lines in the answer key |
| `impactMatched` | integer | O | E of BR-COR-24 | Number of lines matching the answer key |
| `impactPercent` | decimal | O |  | Rate per BR-COR-24 |
| `extraLines` | integer | O |  | Number of extra lines |
| `note` | string | O |  | Note, for example a stage not yet scorable by gate or an impacted gate that differs from the answer key |

#### Screen size (`Viewport`)

Stored in: Inside `project.yaml`. Managing component: CMP-05.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `name` | string | M | Unique | Name |
| `width` | integer | M | 320..3840 | Width, pixels |
| `height` | integer | M | 320..3840 | Height, pixels |

#### Project list row (`ProjectSummary`)

Stored in: Computed value. Managing component: CMP-05.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `code` | string | M |  | Code |
| `name` | string | M |  | Name |
| `activeStage` | integer | M | The lowest-numbered stage whose gate is not Signed | Active stage |
| `gateStatus` | string | M | As GateState.status | Gate status of that stage |

#### Project overview (`ProjectOverview`)

Stored in: Computed value. Managing component: CMP-11.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `project` | Project | M |  | Project |
| `gates` | list:GateState | M | 8 elements | Status of the 8 gates |
| `coverage` | list:CoverageRow | M |  | Traceability rate of each layer pair |
| `crNew` | integer | M |  | Number of CRs in New |
| `crApproved` | integer | M |  | Number of CRs in Approved |
| `crInProgress` | integer | M |  | Number of CRs in In progress |

#### Stage workspace (`StageWorkspace`)

Stored in: Computed value. Managing component: CMP-04.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `stage` | integer | M |  | Stage |
| `gate` | GateState | M |  | Gate state |
| `inputs` | list:Document | M |  | Signed documents used as input |
| `documents` | list:Document | M |  | Documents of the stage |
| `agentTypes` | list:string | M |  | Agent types that can run |
| `activeRun` | AgentRun | O |  | Run in progress |

#### Document for display (`DocumentView`)

Stored in: Computed value. Managing component: CMP-01.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `document` | Document | M |  | Metadata |
| `sections` | list:Section | M |  | Table of contents |
| `blob` | hash | M | Hash of the file at read time; sent back on save | Version marker to detect ERR-DOC-02 |
| `violationCounts` | object | M | Keys are Violation.kind | Number of traceability violations by type |
| `openItems` | list:integer | M |  | Numbers of the open items in the document |
| `source` | string | M | Verbatim source file at read time, including the YAML front matter; lines counted from 1 as Section.lineStart | Markdown content for the UI to render and edit sections (change request no. 12) |

#### Code and its connected codes (`CodeNeighbors`)

Stored in: Computed value. Managing component: CMP-03.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `entry` | CodeEntry | M |  | Code being looked up |
| `upper` | list:CodeEntry | M |  | Codes in the upper layer |
| `lower` | list:CodeEntry | M |  | Codes in the lower layer |
<!-- GEN:ENTITIES:END -->

### 3.3. Entities and where they are used

Each entity is used by at least one endpoint or one component (CHK-S3-09). The "Managing component" column of each table is where it is written; it is read by the endpoints in section 6 whose input or output refers to the entity.

## 4. States and computation rules

### 4.1. Inputs of the computation functions

Every function in this section is a pure function over a `Snapshot` (section 6.1 of the DDD overview). Shared notation for a gate `g`:

- `docs(g)`: the documents of stage `g` registered by the stage pack, in both languages, with their `_data` files.
- `contentCommit(g)`: the latest commit touching at least one file of `docs(g)` (operation `git.lastCommitTouching`).
- `sub(g)`: the submission with the largest `seq` of gate `g`; `null` when there is none.
- `signoffs(g, s)`: the sign-off records of gate `g` on submission `s`.
- `returned(g, s)`: a return record exists for submission `s`.
- `required(g)`: `GateConfig.required` of gate `g`. A non-required gate is treated as Signed in every computation below (BR-COR-25).
- `openCrs(g)`: the CRs in Approved or In progress whose `decision.reopenedGates` contains `g` and where gate `g` has not been re-signed since the CR approval time.

### 4.2. Document status

<!-- sdlc:diagram type=state ref=Tài liệu -->
```mermaid
stateDiagram-v2
    [*] --> Nhap: source file created
    Nhap --> ChoKy: submission passes Blocking CHKs and has a review result
    ChoKy --> Nhap: signer returns it, or source file changes after the submission
    ChoKy --> DaKy: fully signed
    DaKy --> CanCapNhat: an Approved CR has the document in its impact list
    DaKy --> Nhap: source file changes without an Approved CR
    CanCapNhat --> ChoKy: submission passes Blocking CHKs and has a review result
    DaKy --> HetHieuLuc: project closed or document superseded
    HetHieuLuc --> [*]
```

State names in the diagram are written without diacritics because of syntax limits: Nhap is Draft, ChoKy is Awaiting signature, DaKy is Signed, CanCapNhat is Needs update, HetHieuLuc is Retired.

`documentStatus(doc)`, with `g` the document's gate, evaluated in order, taking the first result that holds:

1. `doc` is in `Project.retiredDocs` (document superseded or project closed): `Retired`.
2. A CR in `openCrs(g)` has `doc` in its impact list, and `doc` is not yet in a fully signed submission after that CR's approval time: if `sub(g)` contains `doc`, passed, has a review, has not been returned, is not fully signed and `sub(g).commit = contentCommit(g)`, then `Awaiting signature`; otherwise `Needs update`.
3. `sub(g)` is `null` or does not contain `doc`: `Draft`.
4. `sub(g).commit ≠ contentCommit(g)` (source file changed after the submission): `Draft`.
5. `sub(g).result = fail` or `returned(g, sub(g))`: `Draft`.
6. `fullySigned(g, sub(g))` (section 4.4): `Signed`.
7. A review file of `sub(g)` exists: `Awaiting signature`.
8. Otherwise (review running): `Draft`.

An operation that requires a status transition not in the table in section 2.3 of SRS-00 is rejected with ERR-DOC-01. Because status is a computed value, this check lives in each operation's precondition: `submitToGate` accepts only documents in Draft or Needs update; `approveSubmission` and `returnSubmission` accept only submissions whose documents are all in Awaiting signature.

### 4.3. Gate status

<!-- sdlc:diagram type=state ref=Cổng -->
```mermaid
stateDiagram-v2
    [*] --> ChuaMo
    ChuaMo --> DangSoan: BR-COR-01 and BR-COR-25 satisfied
    DangSoan --> MayKiemKhongDat: submission has a failing Blocking CHK
    MayKiemKhongDat --> MayKiemKhongDat: resubmission still fails
    DangSoan --> ChoKy: submission passes and has a review result
    MayKiemKhongDat --> ChoKy: submission passes and has a review result
    MoLai --> ChoKy: submission passes and has a review result
    ChoKy --> DangSoan: signer returns it, or source file changes after the submission
    ChoKy --> DaKy: fully signed
    DaKy --> MoLai: an Approved CR impacts a document of the gate
    DaKy --> DangSoan: source file of a Signed document changes without a CR
```

`gateStatus(g)`, evaluated in order:

1. `stageOpen(g)` is false (section 4.7): `not_open` (Not open).
2. `s = sub(g)`. If `s` is not `null`, `s.commit = contentCommit(g)`, `s.result = pass`, not returned:
   - `fullySigned(g, s)` and `openCrs(g)` empty: `signed` (Signed).
   - a review file of `s` exists and `fullySigned(g, s)` is false: `awaiting_sign` (Awaiting signature). An old, fully signed submission of a gate that a CR has just reopened does not put the gate in Awaiting signature; the gate continues to step 3 (Reopened), as in the state diagram.
3. `openCrs(g)` not empty: `reopened` (Reopened).
4. `s` is not `null`, `s.commit = contentCommit(g)` and `s.result = fail`: `check_failed` (Check failed).
5. Otherwise: `drafting` (Drafting).

Step 2 comes before step 3 so that a Reopened gate moves to Awaiting signature when a submission passes, as in the transition table. After the gate is re-signed, `openCrs(g)` is empty by the definition in section 4.1.

### 4.4. Sign-off record validity and fully signed

<!-- sdlc:diagram type=state ref=Hồ sơ ký -->
```mermaid
stateDiagram-v2
    [*] --> CoHieuLuc: signer approves
    CoHieuLuc --> HetHieuLuc: source file of a gate document changes after the record's commit
    CoHieuLuc --> BiThayThe: a newer fully signed submission exists
    HetHieuLuc --> [*]
    BiThayThe --> [*]
```

`signoffValidity(x)` for sign-off record `x` of gate `g`:

- `superseded` when there is a submission `s' > x.submissionSeq` with `fullySigned(g, s')` at its signing time.
- `valid` when `x.commit = contentCommit(g)`.
- `invalid` otherwise (BR-COR-04, FR-GAT-16).

A record is never edited or deleted; validity is a computed value, so the "mark as invalid" of acceptance criteria 4 happens as soon as a commit changes `contentCommit(g)`.

`fullySigned(g, s)`: for each sign role `r` in `GateConfig.signRoles` of gate `g`, there is a record in `signoffs(g, s)` with `signRole = r` and `commit = s.commit` (BR-COR-26). A person holding two sign roles creates two records. A gate with no sign roles (`signRoles` empty) has `fullySigned` false, so that there is no empty "fully signed".

`contentCommit` ignores commits that touch only `.sdlc/`. The version bump commit at submission (section 3.7 of the DDD overview) touches source files, so it is created before `Submission.commit` is taken; the submission and the sign-off records both record the commit after the version bump.

### 4.5. CR status

<!-- sdlc:diagram type=state ref=CR -->
```mermaid
stateDiagram-v2
    [*] --> Moi: author creates the CR
    Moi --> DaDuyet: signer of the source document approves
    Moi --> TuChoi: signer rejects with a reason
    DaDuyet --> DangThucHien: first document in the impact list is edited
    DangThucHien --> DaDong: every reopened gate is back to Signed
    DaDuyet --> DaDong: the CR reopens no gate
    TuChoi --> [*]
    DaDong --> [*]
```

`crStatus(cr)`:

1. `cr.decision` empty: `new`.
2. `cr.decision.approved` false: `rejected`.
3. Every gate in `cr.decision.reopenedGates` has a fully signed submission with `submittedAt` after `cr.decision.at` and `crCodes` containing `cr.code`; or the gate list is empty: `closed` (FR-CHG-08).
4. At least one commit touches a file of a document in `cr.impact` after `cr.decision.at`: `in_progress`.
5. Otherwise: `approved`.

The transition "Approved to Closed" when the gate list is empty happens for a CR that impacts only documents never signed; this case is not in the SRS-00 table and is recorded here as a clarification, with no CR needed because behavior for signed documents does not change.

### 4.6. Agent run status

<!-- sdlc:diagram type=state ref=Lần chạy tác tử -->
```mermaid
stateDiagram-v2
    [*] --> DangChay: startRun passes all preconditions
    DangChay --> DangChay: a unit is committed or rejected
    DangChay --> HoanThanh: Claude Code ends with exit code 0
    DangChay --> BiDung: author presses stop
    DangChay --> Loi: ERR-AIC-02, 03, 05 or the process exits non-zero
    HoanThanh --> [*]
    BiDung --> [*]
    Loi --> [*]
```

Unlike the objects above, `AgentRun.outcome` is stored because it records an event that has happened. The record is written twice: at start (`running`) and at end. When the server starts and finds a `running` record with no matching process, the record is closed with `error` and `errorCode = SYS-01`, and the run's worktree is removed. "Not responding" after 10 minutes is a `stalled` event on the progress stream, not a status.

### 4.7. Opening a stage

`stageOpen(g, part)` with `signedOrOptional(x) = gateStatus(x) = signed or not required(x)`:

| Stage | Opening condition |
|---|---|
| 1 | Always open |
| 2 | `signedOrOptional(1)` |
| 3 | `signedOrOptional(2)` |
| 4 | `signedOrOptional(2)` |
| 5 | `signedOrOptional(3)` and `signedOrOptional(4)` |
| 6, part `design` | `signedOrOptional(2)` |
| 6, part `execution` | `signedOrOptional(5)` |
| 7 | `signedOrOptional(6)` |
| 8 | `signedOrOptional(6)` |

Additional condition on submission: submitting to gate 7 requires `signedOrOptional(8)`, otherwise ERR-S7-10 (BR-COR-25). Submitting to gate `g` is rejected with ERR-GAT-06 when a gate `x < g` in the upstream chain of `g` is `reopened` (FR-CHG-06). The upstream chain of `g` is the closure of the "immediately precedes" relation in the table above.

A gate already Signed does not return to Not open when an upstream gate is Reopened; it keeps its status and is only blocked from submission. Therefore, when evaluating whether a later stage opens, `signedOrOptional(x)` treats gate `x` in `reopened` as signed; otherwise ERR-GAT-01 would always come first and ERR-GAT-06 would never occur.

## 5. Design of each component

### 5.1. CMP-01 Document store

Public interface:

| Function | Description | Requirement |
|---|---|---|
| `listDocuments(snap, filter)` | Documents by stage and language, with computed status | FR-DOC-01, FR-DOC-04 |
| `getDocumentView(snap, docId, language)` | Table of contents, each section's content rendered as safe HTML, declared codes, the three information states, the "not updated" marker | FR-DOC-02, FR-DOC-09 |
| `saveSection(actor, docId, sectionId, content, baseHash)` | Replace the content of one section and commit | FR-DOC-03 |
| `allocateCode(actor, docId, prefix)` | Allocate the next code | FR-DOC-05 |
| `retireItem(actor, docId, code, reason)` | Mark as "Not applicable" | FR-DOC-06 |
| `bumpVersion(actor, docIds, kind, summary)` | Bump the version and add a change log row; called only by the gate engine | FR-DOC-07 |
| `diffVersions(docId, from, to)` | Section-level differences between two versions | FR-DOC-08 |

`saveSection`:

1. Check permission `document.edit`.
2. Read the file at the branch head commit, find the section by `sectionId`; if the section's hash differs from `baseHash`, return ERR-DOC-02.
3. If `documentStatus` is Signed and no Approved or In progress CR has the document in its impact list: return ERR-DOC-03 with `details.confirmable = true`. The UI asks for confirmation; a repeated call with `confirmUnsigned = true` continues, and the consequences per BR-COR-04 follow automatically through section 4.
4. Replace the section's lines with `content`; reparse the whole file; on a structural error return ERR-TRC-01 and do not write.
5. Check codes: new codes declared in `content` must have been allocated through `allocateCode` (present in `counters.yaml`); existing declared codes must not disappear unless an `status=na` directive remains. Violations return ERR-DOC-04.
6. `commit` (section 4.5 of the DDD overview) with `Sdlc-Action: document.save`; if the document is in the impact list of exactly one open CR, add `Sdlc-Cr`.
7. Call `checkTrace` on the new commit and return the document's violation list (FR-TRC-05).

`allocateCode`: read `.sdlc/counters.yaml` (keys are full prefixes, for example `FR-PRJ`); the next number is the larger of the value in the file and the largest number in the index, plus 1; write `counters.yaml` back immediately in a separate commit through `commit` (section 4.5 of the DDD overview) with `Sdlc-Action: code.allocate`, under the same write lock; on ERR-DOC-02 because another call has just written, reread and retry. The separate commit makes an allocated number durable even when the user discards the section, and two consecutive calls never receive the same number. Because allocated numbers never decrease, an abandoned code is never reallocated.

`diffVersions`: find the commit of each version by walking the file's history and reading `version` in the YAML front matter; the commit of version `v` is the last commit in which the file carries `version = v`. Parse both versions into sections, match by `sectionId`, return each section with status `added`, `removed`, `changed`, `same` and line-level differences (library `diff`).

HTML rendering: `getDocumentView` returns the verbatim source file (`DocumentView.source`) together with the section list; the UI renders Markdown with `react-markdown` and `remark-gfm`, the same parser as the core, and does not display raw HTML in Markdown (directive comments are dropped on display). `mermaid` blocks are returned verbatim for the UI to draw (section 5.16; change request no. 12).

Addition per change request no. 13 (Phase 1): document versions. `bumpVersion` takes `{docIds, kind, entry}`; listing and comparing versions are grouped in `versions.ts` (`listVersions`, `diffVersions`, `diffSources`). The version field also accepts the value `draft` for a version being drafted. The commit of version v is the `gate.bump` commit that sets v; for a file that has not passed a gate, it is the last commit carrying v.


### 5.2. CMP-02 Git gateway

Implements contract API-02 in [integrations.yaml](api/integrations.yaml). Each operation calls `git` with `child_process.execFile` and an argument list, not through a shell, with environment variables `GIT_TERMINAL_PROMPT=0`, `LC_ALL=C` and `-c core.quotepath=false -c core.autocrlf=false -c core.longpaths=true`. `checkRepo` at project creation and `worktree.add` also write `core.longpaths=true` into the repo's local configuration so that git commands the code agent calls itself also work with long paths (ADR-005, ADR-018). Timeout per command is 30 seconds.

| Operation | git command |
|---|---|
| `checkRepo` | `rev-parse --is-inside-work-tree`, `rev-parse --show-toplevel`, `symbolic-ref --short HEAD`; try to create and delete a file in `.git` to learn write permission |
| `readFile` | `cat-file -p <commit>:<path>`; blob hash with `rev-parse <commit>:<path>` |
| `listFiles` | `ls-tree -r --format='%(objectname) %(path)' <commit> -- docs .sdlc` |
| `commitFiles` | Sequence in section 4.5 of the DDD overview |
| `lastCommitTouching` | `log -1 --format=%H%x00%an%x00%aI <ref> -- <paths>` |
| `diff` | `diff --no-color --unified=3 <from> <to> -- <paths>` |
| `log` | `log --format=... --follow -- <path>` |
| `worktree.add` | `worktree add -b <branch> <directory> <commit>` |
| `worktree.remove` | `worktree remove --force <directory>`, `branch -D <branch>` |
| `changedFiles` | `status --porcelain=v1 -z` in the auxiliary worktree |
| `mergeTask` | `merge --no-ff --no-edit <branch>` on the main branch; on conflict `merge --abort` and return ERR-S5-04 |

Error mapping: a non-existent directory or a failing `rev-parse` is ERR-PRJ-02; a write permission error or a full disk is ERR-PRJ-04; uncommitted changes in the main worktree to a file about to be written is ERR-DOC-02. Minimum git version 2.40; lower gives SYS-07 at startup.

Addition per change request no. 13 (Phase 1): cache for NFR-09. HEAD is read directly from the ref file (`packages/core/git/refs.ts`), without calling a git command; the file list of a commit is kept in an LRU cache; blob content is cached by hash, only for blobs up to 64 MB; `openRepoCached` reuses the repository object by path. With a warm cache, opening a page runs no git command.


### 5.3. CMP-03 Index and traceability check

Code type register. Layer order determines link direction; types with the same layer number are in the same layer.

| Type | Format | Layer | Mandatory upward link to |
|---|---|---|---|
| BO | `BO-\d{2}` | 1 | (none) |
| BRQ | `BRQ(-[A-Z0-9]{2,4})?-\d{2}` | 2 | BO or parent BRQ |
| FR | `FR-[A-Z0-9]{2,4}-\d{2}` | 3 | BRQ |
| NFR | `NFR-\d{2}` | 3 | BRQ or BO |
| BR | `BR-[A-Z0-9]{2,4}-\d{2}` | 4 | FR |
| UC | `UC-\d{1,2}\.\d{1,2}` | 4 | FR |
| SCR | `SCR-\d{2,3}` | 4 | FR |
| API | `API-\d{2}` | 4 | FR |
| ERR | `ERR-[A-Z0-9]{2,4}-\d{2}` | 4 | (none) |
| ADR | `ADR-\d{3}` | 5 | NFR or FR |
| CMP | `CMP-\d{2}` | 5 | FR or NFR |
| TSK | `TSK-\d{3,}` | 6 | FR and CMP |
| TC | `TC-[A-Z0-9]{2,4}-\d{3}` | 7 | FR, BR, SCR or API |
| DEF | `DEF-\d{3,}` | 8 | TC or FR |
| REL | `REL-\d+\.\d+\.\d+` | 9 | FR |
| OPS | `OPS-\d{2,3}` | 10 | CMP or NFR |
| UG | `UG-\d{2,3}` | 10 | UC or SCR |
| CHK | `CHK-[A-Z0-9]{2,4}-\d{2}` | (outside the chain) | (none) |
| CR | `CR-\d{2,}` | (outside the chain) | (none) |

TSK, DEF, REL and CR codes are declared in YAML files in `.sdlc`, not in Markdown; the index loads them through the stage pack's loader (`codeKinds[].loader`). A loader takes a commit snapshot and returns two lists: declared codes (location is the YAML file path and the key's line) and references from those codes to other codes; the index builds links from these references as it does for references in declaration areas. Codes loaded from `.sdlc` have no translation, so they are recorded for every language in the project. The TSK code loader exists from Phase 0 (stage 5 pack, `packages/stages/s5/src/task-codes.ts`): each file `.sdlc/stages/S5/tasks/*.yaml` declares a code in field `code` and references codes in `frCodes` and `cmp`; the `sdlc check` command and the server use the same loader list. The loaders for DEF, REL, CR come with the corresponding stage pack and CMP-10; until then, references to these codes are reported by CHK-COR-03. The last column is the default; a stage pack declares exactly which layers its gate is responsible for through `layers` (CHK-COR-04).

Building the index `buildIndex(snap) -> Index`:

1. For each file in `docs/` ending in `.vi.md` or `.en.md`: take the `parseDocument` result from the cache by blob hash, otherwise parse. One faulty file stops the whole build with ERR-TRC-01 with the file name and line.
2. Load codes and references from `.sdlc` through the stage packs' loaders.
3. Build three tables: `codes` (key: code and language), `refs` (source code or empty, target code, location), `links` (source code, target code, direction). A reference produced by expanding a code range, whose target code lies between the two ends of the range and is not in `codes`, is dropped (section 3.5 of the DDD overview).
4. Links are built on the project's source-language version. Translations are used only for CHK-COR-06.

The four violation types of `checkTrace` (FR-TRC-02), each violation with all fields of `Violation` (FR-TRC-03):

| Type | `check` | Condition |
|---|---|---|
| Badly formatted code | CHK-COR-01 | A declared code does not match the format of the type stated in the directive |
| Duplicate code | CHK-COR-02 | A code has two declaration locations in the same language |
| Reference to a non-existent code | CHK-COR-03 | The target code of a reference is not in `codes` |
| Orphan code | CHK-COR-04 | A valid code of a layer with a mandatory upward link has no link to a code of an allowed type. A link counts whichever end declares it: on the lower-layer code's line citing the upper-layer code, or on the upper-layer code's line citing the lower-layer code |

Coverage `coverage(upper, lower, scope)` per BR-COR-21: `B` is the number of valid upper-layer codes in scope; `A` is the number of codes in `B` with at least one link to a lower-layer code, declared at either end. `B = 0` returns `null` and the UI shows "Not applicable". The value is `floor(A × 1000 ÷ B) ÷ 10`, computed with integers to avoid floating-point error. SRS example: `floor(39 × 1000 ÷ 41) ÷ 10 = floor(951,2) ÷ 10 = 95,1`. This function `truncate1(a, b)` is shared by BR-COR-23 and BR-COR-24.

Traceability matrix (FR-TRC-06): each row starts from a code of the first selected layer; the following columns are the sets of codes of each layer reachable through downward links. Filter `onlyGaps` keeps rows with at least one empty column. Filter `phase` keeps FRs and NFRs with a phase less than or equal to the filter value.

Chain traversal `neighbors(code)` (FR-TRC-07) returns the codes in the directly upper and lower layers. `closure(codes)` (FR-CHG-02) traverses breadth-first in both directions: downward to every dependent code, upward one step to the direct parent code so that the reviewer knows the origin; it does not go down from the parent, so the list does not spread to other branches.

### 5.4. CMP-04 Gate engine

`submitToGate(actor, gate, docIds, part)`:

1. Check permission `gate.submit`. Check `stageOpen(gate, part)`; check that the upstream chain has no Reopened gate (ERR-GAT-06); gate 7 checks gate 8 (ERR-S7-10). Each document must be in Draft or Needs update (ERR-DOC-01).
2. For each document whose content differs from the latest signed version, or that has not been submitted at the current version since being returned: call `bumpVersion`, creating a `gate.bump` commit.
3. Run the collection step of the CHKs that have `needs` (section 6.2 of the DDD overview); results are committed to `.sdlc/stages`.
4. Take `commit = contentCommit(gate)`; build the `Snapshot`; `runGate(snap, gate)`.
5. Write `submissions/<seq>.yaml` with `result = fail` when a Blocking CHK fails; commit `gate.submit`. `seq` is the largest file number plus 1.
6. `result = pass`: call `startRun` with the stage's `review` agent (FR-GAT-06). The review session is a new process whose input consists only of the files of `docs(gate)` at `commit`, the review skill and the list of Flag-type CHKs; it has no history of the drafting session. When the run ends, the orchestrator calls back `recordReview`.
7. `recordReview(gate, seq, runId, flags)`: merge the agent's flags with the violations of the deterministic Flag-type CHKs, number `id` from 1, write `<seq>.review.yaml`, commit `gate.review`. If the review run fails, there is no review file; the gate stays in Drafting and the author presses `runReview` to rerun.

The review agent writes its result to a single file `review.json` in its worktree following the `Flag[]` schema; that is the only file it may write. The orchestrator reads the file, checks the schema, then discards the worktree. The review agent cannot edit documents.

`resolveFlag`: writes to `<seq>.resolutions.yaml` (a separate file so the review file is not edited); only a holder of a sign role of the gate may call it (ERR-GAT-05).

`approveSubmission(actor, gate, seq, signRole, note)`, checked in order:

1. `actor.signRoles` contains `signRole` and `signRole` belongs to `GateConfig.signRoles`: otherwise ERR-GAT-05.
2. `seq = sub(gate).seq` and `sub.commit = contentCommit(gate)`: otherwise ERR-GAT-07.
3. `sub.result = pass` and a review file exists: otherwise ERR-GAT-02.
4. Every flag has a `resolution`: otherwise ERR-GAT-04.
5. No record for `signRole` exists on this submission yet; if one exists, return the old record and write nothing.
6. Compute `authorIsSigner`: compare `actor.email` with the author email of commit `sub.commit` and of every commit touching `docs(gate)` since the latest full signing (FR-GAT-12).
7. Write `signoffs/G<n>/<seq>-<signRole>.yaml` containing a copy of the documents, the CHK results and the flags with their resolutions (FR-GAT-10); commit `gate.sign`.

The component's public interface has no function to delete or edit a sign-off record (FR-GAT-11). `returnSubmission` checks steps 1 and 2, requires a `reason` of 10 to 2,000 characters (ERR-GAT-03), and writes `returns/<seq>.yaml`.

First-pass rate `firstPassRate(scope)` per BR-COR-23: `D` is the set of `docId` appearing in at least one submission in scope; for each document take the submission with the smallest `seq` containing it; the document belongs to `C` when that submission has `result = pass` and no return record. Result `truncate1(|C|, |D|)`; for example `truncate1(6, 8) = 75,0`.

The command `sdlc gate <n>` calls step 4 on the branch head commit, prints the results of Blocking and Statistic CHKs, writes nothing to the repo and does not run review (FR-GAT-15).

Addition per change request no. 13 (Phase 1): version bump rule on submission (step 2). The version is bumped when the current version equals the version of the latest fully signed submission containing the document, or of a returned submission; a first submission and a resubmission after a CHK failure keep the version. `listSignoffs` returns each record with `validity` (valid, invalid, superseded). Conditions and error codes of approval and return follow `packages/core/gate/sign.ts`; a submission that fails a Blocking CHK cannot be approved (ERR-GAT-02).


### 5.5. CMP-05 Projects and permissions

`createProject`: a code not matching the pattern `^[A-Z0-9-]{3,20}$`, a name or description with the wrong length, or a missing domain pack returns SYS-02 with the field name; a code already in the registry gives ERR-PRJ-01; `checkRepo` (ERR-PRJ-02, ERR-PRJ-04; a repo whose HEAD points to no branch also returns ERR-PRJ-04 with reason `detached HEAD`, because `mainBranch` is the branch checked out at creation); a repo that already has `.sdlc/project/project.yaml` with a different code, or a path already in the registry (ERR-PRJ-03); create the directory tree in section 2.2 of the DDD overview with `.gitkeep` files, `project.yaml`, `users.yaml` (the creator holds every permission and every sign role), an empty `counters.yaml`; one `project.create` commit (author is the creator, with the line `Sdlc-Action: project.create`; no audit line, because project creation is not one of the 7 operations of NFR-15); add a `ProjectRef` to `config.yaml`. A repo that already has `.sdlc` with the same code is only re-registered, without writing (used when moving machines).

`users.yaml` has two lists: `users` (`User`) and `roles` (`RoleAssignment`), in the same shape as the output of `listUsers`. A newly added user without a role assignment has no permissions. A `project.yaml` or `users.yaml` with a schema error returns SYS-01 with the file name, the path to the faulty field and the reason, as for `config.yaml` in section 5.13; a `schemaVersion` newer than the installation returns SYS-08 at read time. `updateProject`, `saveGateConfig`, `addUser`, `assignRoles` write with the blob hash taken at read time; if the file has changed since the read, they return ERR-DOC-02 (409) and do not write.

Permission table. System permissions: Project administrator (`admin`), Author (`author`), Signer (`signer`), Viewer (`viewer`). Sign roles are a separate list per gate and only have meaning for people with the `signer` permission.

| Operation (`action`) | admin | author | signer | viewer |
|---|---|---|---|---|
| `project.read`, every read operation, `export.create`, `trace.check` | Yes | Yes | Yes | Yes |
| `project.update`, `project.users`, `project.gateConfig`, `connection.update` | Yes | | | |
| `document.edit`, `code.allocate`, `item.retire` | | Yes | | |
| `agent.start`, `agent.stop`, `translate.start` | | Yes | | |
| `gate.submit`, `review.rerun` | | Yes | | |
| `gate.resolveFlag`, `gate.approve`, `gate.return` | | | Yes, and holds a sign role of the gate | |
| `cr.create`, `cr.editImpact` | | Yes | Yes | |
| `cr.approve`, `cr.reject` | | | Yes, and holds a sign role of the gate containing the document of a changed code | |
| `eval.run` | Yes | Yes | | |
| Stage-specific operations | Per the permission table in section 5 of each detailed DDD | | | |

One person may hold several permissions. In Phase 0 to Phase 2 there is only one local user, created at SCR-01 and holding all four permissions (FR-PRJ-08); the permission table is still checked on every call so that Phase 3 can add users without changing the core. Permission denial returns ERR-PRJ-05. A `denied` audit line is written only when the operation is one of the 7 operations of NFR-15: editing project configuration and gate configuration, role assignment, changing the Claude connection, signing, returning, approving and rejecting a CR.

Risk level (FR-PRJ-10): before Phase 4, `GateConfig.required` is always `true` and the UI locks this field. From Phase 4, changing the risk level resets `required` according to the domain pack's table (`pack.yaml`, key `riskMatrix`), which the administrator can then edit.

### 5.6. CMP-06 Agent orchestrator

`startRun(actor, {stage, agentType, target, instruction})`:

1. Check permission `agent.start`. Connection not configured: ERR-AIC-01. The model for the pair (stage, agent type) is taken from `Project.agentModels`, otherwise the first model of `ClaudeConnection.models`; not in the list: ERR-AIC-04.
2. Compose-type agent: `stageOpen(stage)` false gives ERR-GAT-01; a compose-type run already `running` on the stage gives ERR-AIC-06 (BR-COR-27). The lock is the file `<data directory>/worktrees/<projectId>/S<n>.compose.lock`. Review agents, translation agents and TSK code agents do not use this lock.
3. Stage pack-specific conditions (`AgentDefinition.precondition`), for example ERR-S2-01, ERR-S4-01.
4. Generate `runId`; `worktree.add` branch `sdlc/run/<runId>` from the main branch head commit into `<data directory>/worktrees/<projectId>/<runId>`.
5. Write the `AgentRun` record with `outcome = running`, commit `agent.start`.
6. Build the session input from `AgentDefinition`: skill content; input file list; writable directories; allowed tools; the user's instruction if any. The domain pack glossary is always among the input files of the translation agent (FR-PUB-10).
7. Call `claude.runSession` with `cwd` set to the auxiliary worktree. Return `AgentRun` immediately; the rest runs in the background.

Handling the event stream during the run:

- Each connector event is given a `seq`, pushed into the run's buffer and broadcast over SSE (FR-AIC-06).
- Unit boundary: the skill requires the agent to write a line `<<unit-done: <unit name>>>` to its output after finishing a unit (a section, a CMP, a document). When this line is seen, and once more when the session ends, the orchestrator runs `commitUnit`.
- 10 minutes without events: broadcast `stalled`. The author chooses to stop or wait; the system does not stop on its own.

`commitUnit(run, unitName)`:

1. `changedFiles` in the auxiliary worktree.
2. Check write scope: every file must be inside a writable directory of `AgentDefinition`, not under `.sdlc/`, not under `.git/`, not a symbolic link, at most 2 MB. For the agents "rewrite one section" and "edit one screen", the allowed file set and section set are narrower, provided by the stage pack (ERR-S2-03, ERR-S4-05).
3. Check structure: each `.md` file through `parseDocument`; each `_data/*.yaml` file through its schema.
4. Check codes: new declared codes must be within the range the orchestrator allocated beforehand for the run (each run is pre-allocated a range of 50 numbers for each prefix it may declare, written in the session input; unused numbers are returned to `counters.yaml` at the end by not recording them, because allocated numbers only grow with codes that actually exist).
5. Pass: copy the files into the main worktree and `commit` one commit with `Sdlc-Action: agent.unit`, `Sdlc-Run`; the author is the person who started the run, and the committer name also records the agent type. Add a `RunUnit` with `status = committed`.
6. Fail: `git checkout -- .` and `git clean -fd` in the auxiliary worktree to discard the unit's changes; add a `RunUnit` with `status = rejected` and `rejectReason`; broadcast a `unit_rejected` event naming the violating files. The run continues with the next unit.

Ending: compute usage and cost; write the `AgentRun` record a final time, commit `agent.end`; `worktree.remove`; release the lock. `stopRun` sends a termination signal to the Claude Code process, waits 5 seconds, then forces it to stop. On Windows, `claude` installed with npm is a `claude.cmd` shell wrapping the `claude.exe` process, and a signal sent to the direct child process does not reach `claude.exe` (test TSK-003: the session kept running 36.8 seconds after the signal); therefore on Windows `stopRun` stops the whole process tree with `taskkill /PID <pid> /T /F` (test: exit after 1.5 seconds); changes not yet forming a unit are discarded with the auxiliary worktree, so the repo has no half-written files (acceptance criteria 8). Committed units are kept.

Cost per BR-COR-22, computed with integers in units of 10⁻⁶ of the currency: `cost = (inputTokens × priceIn + outputTokens × priceOut) ÷ 1.000.000`, with unit prices read from `ClaudeConnection.prices` at the end; rounded half up to 4 decimal places. Example from the SRS: `(120.000 × 3,00 + 30.000 × 15,00) ÷ 1.000.000 = 0,81`. Subscription connection: `cost` empty, `costNote = subscription`. Model without a unit price: `cost` empty, `costNote = no_price`.

Addition per change request no. 13 (Phase 1): `AgentDefinition` adds `writeFiles` (unit files that may be written), `keepOut` (files that must not be touched), `finish` (ending step after all units) and `beforeUnit` (check before writing a unit). Progress events add `unitDone`. When the server starts, run records still `running` with no process are closed with an error result. SSE sends a keep-alive packet every 15 seconds and replays by Last-Event-ID. The review agent is in `core/gate/review.ts`: `review.json` is an array of Flag; the fields `id`, `resolution`, `resolvedBy` are assigned by SDLC Studio and are ignored if the agent copies them in; a passing submission runs review automatically.


### 5.7. CMP-07 Claude connector

Implements API-01 per ADR-006. The connector runs the `claude` executable that the user installs themselves, found through `PATH` or `InstallConfig.claudePath`, and does not modify or repackage it.

Command of one session:

```text
claude -p --output-format stream-json --verbose
       --model <model>
       --allowedTools <danh sách công cụ>
       --add-dir <từng thư mục đầu vào ngoài cwd>
       --permission-mode acceptEdits
       --append-system-prompt-file <tệp skill đã ghép>
```

The run's instruction is passed through standard input. Every path passed to `claude` (`cwd`, `--add-dir`, skill file) is normalized to long form with `fs.realpathSync.native` before the process is created: Claude Code denies write tools on paths containing Windows 8.3 short names (for example `ADMINI~1` in `%TEMP%`), even with `--permission-mode acceptEdits` (test TSK-003). The argument names above follow the Claude Code documentation at the time of writing; the connector reads `claude --version` at startup and keeps a version-based argument mapping table in a separate file (`packages/core/claude/cli-flags.ts`), so that when Claude Code changes arguments only one place needs editing (risk 1 of the TSD).

Two authentication methods:

| Method | What the connector does | What SDLC Studio stores |
|---|---|---|
| Subscription (`subscription`) | Runs `claude` with an environment that has no `ANTHROPIC_API_KEY`. Claude Code uses the login session the user created with Claude Code itself. SCR-20 instructs the user to open a terminal, run `claude` and type `/login` (a button that opens the terminal is deferred until after Phase 0, change request no. 12); SDLC Studio does not read, receive or forward login information | Only `mode` |
| API key (`api_key`) | Reads the key from the operating system's secret store just before creating the process and passes it through the `ANTHROPIC_API_KEY` environment variable of the child process only | Key in the secret store; `config.yaml` has only the last 4 characters |

This is deviation no. 1 from the SRS (section 11 of the TSD): FR-AIC-03 says the system stores login information outside the repo; with a subscription, the system stores nothing at all.

The child process's environment variables come from an allow list: `PATH`, `HOME` or `USERPROFILE`, `APPDATA`, `LANG`, `TMP`, `TEMP`, proxy variables (`HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY`, lowercase accepted too) together with proxy certificates (`NODE_EXTRA_CA_CERTS`, `SSL_CERT_FILE`), `CLAUDE_CONFIG_DIR` (the directory where Claude Code keeps the subscription login session), and `ANTHROPIC_API_KEY` when using an API key. No other server variable is passed (change request no. 12).

Stream normalization: each JSON line from Claude Code is mapped to a `StepEvent` (`step` for model turns and tool calls, `file_written` for file-writing tools, `usage` for token counts, `ended` for the final result line). The `rate_limit_event` line reports usage of the quota window (`utilization`, `resetsAt`, `status`); the connector turns this line into a `usage` event on the stream, with the usage level, so that the UI can warn before the quota runs out; the value is not stored in records, so the data model does not change. The lines `system/thinking_tokens` and `system/commands_changed` are ignored. Replay data for these cases is in `packages/core/claude/__fixtures__/`. Conversation content is not stored; only tool names and file paths go into `message`.

Error mapping and retries:

| Sign | Code | Retry |
|---|---|---|
| `claude` not found or no `mode` yet | ERR-AIC-01 | No |
| Response 401, 403, or Claude Code reports not logged in | ERR-AIC-02 | No |
| Response 429 with a quota-exhausted message, or Claude Code reports the plan quota is exhausted | ERR-AIC-03 | No |
| `model` outside `ClaudeConnection.models` (checked before creating the process) | ERR-AIC-04 | No |
| Network error, 5xx response, 529 overloaded | ERR-AIC-05 after the third retry | 3 times, at 5, 15, 45 seconds |
| A `system/permission_denied` line, or a non-empty `permission_denials` in the result line: Claude Code denied a tool call with nobody to approve it | ERR-PRJ-04 (cannot write to the repo), with the tool name and denied path; the run ends as an error even if the result line has `is_error: false` | No |

Retries apply only when the session has not written any file; a session that has written files and loses the connection ends with ERR-AIC-05 and committed units are kept. `testConnection` runs a one-turn session with a fixed prompt, no tools, a 30-second timeout, and writes `ConnectionTestResult`. `claude auth status` is not used in place of a real session: test TSK-003 found a case where this command reported logged in while a real session got 401. Measured signatures: not logged in gives an `assistant` line with `error: authentication_failed` and exit code 1; a wrong model gives `error: model_not_found`, `api_error_status: 404`.

Testing and saving the connection (change request no. 12):

- `testConnection` uses the first model of `ClaudeConnection.models`, without retries; the `ModelCallLog` line of the test has `projectCode` `-` and `stage` 0. The endpoint returns `ConnectionTestResult` with status 200 for every outcome (`ok`, `auth_failed`, `quota_exceeded`, `unreachable`, `claude_code_missing`); only two cases are errors: not configured (ERR-AIC-01) and Claude Code reporting that the first model does not exist (ERR-AIC-04). An API key no longer in the secret store gives the outcome `auth_failed`.
- `saveConnection` validates the data (SYS-02 with the field name), then tests the intended connection with the new key passed through the child process's environment, before writing anything. Fail: return ERR-AIC-01 to ERR-AIC-05 accordingly; the secret store, `config.yaml` and the audit log are unchanged. Pass: write the key to the secret store, write `config.yaml` with `lastTest`, then write the audit line. Switching from API key to subscription deletes the key from the secret store; leaving the key field empty while using an API key keeps the old key. A key is 20 to 512 characters long, with no whitespace.
- `file_written` is broadcast when a write tool (Write, Edit, MultiEdit, NotebookEdit) returns success, not when the tool is called; a denied write does not become `file_written`.

Each time a process is created, the connector writes one `ModelCallLog` line (NFR-01). An integration test confirms that no code path creates a `claude` process without going through the model list check function.

### 5.8. CMP-08 Publisher

Intermediate model: `parseDocument` for the Markdown tree; the publisher converts the tree into a `PubDoc` made of blocks `heading`, `paragraph`, `table`, `list`, `code`, `image`, `diagram`. From `PubDoc` there are three generators:

| Format | Library | Note |
|---|---|---|
| HTML | `rehype-stringify` and the domain pack template (Handlebars) | One file, embedded CSS, diagrams embedded as SVG |
| DOCX | `docx` | Paragraph and table styles taken from the domain pack's `template.docx.json` file; diagrams embedded as PNG |
| XLSX | `exceljs` | Specification tables and traceability matrix; one worksheet per table; frozen first row |

Mermaid diagrams are drawn to SVG and PNG through CMP-19 (opening a local page with the `mermaid` library). A diagram syntax error stops the export with ERR-PUB-02 and states the location.

The header and footer of every export record: document code, version number, computed status, language, 12-character commit code, export time (FR-PUB-03). A document not in Signed: every page carries the label "Bản nháp" (in English: "Draft") in the header, and the file name has the suffix `-draft` (FR-PUB-04). The domain pack lacks a template for the document type and format: ERR-PUB-01. Files are written to a temporary file and then renamed, so there is no half-written file on error. No endpoint accepts a DOCX or XLSX file for import into the source (FR-PUB-05).

Addition per change request no. 13 (Phase 1): the command `sdlc diagram` draws diagrams from the command line. The HTML frame uses a subset of Handlebars syntax. The DOCX format is declared with `template.docx.json`. The XLSX writer is built in-house on `fflate` instead of `exceljs`, because `exceljs`'s dependencies have licenses outside ADR-022. Exports are stored in the directory `<time>-<6 hex>/`, with file name `<code>-<version>.<language>[-draft].<extension>`.


### 5.9. CMP-09 Bilingual and domain packs

`translationStatus(docId, language)`: for each level-2 section of the source version, compare the current hash with the translation's `sourceHashes[sectionId]`; return `in_sync`, `stale` or `missing`. `translateDocument` calls `startRun` with the `translate` agent for the `stale` and `missing` sections; the commit unit is a section. After committing a translated section, the orchestrator updates that section's `sourceHashes` in the same commit. The translation agent receives the glossary as a mandatory input file, and the skill requires codes, directives and diagram blocks to be kept unchanged.

A domain pack is a directory in the installation:

```text
packs/<tên>/
  pack.yaml            tên, phiên bản, ngôn ngữ hỗ trợ, bảng mức rủi ro, CHK bổ sung dạng dữ liệu
  templates/<loại>/<tên>@<n>.<ngôn ngữ>.md   khung mục bắt buộc và chữ mẫu, ở định dạng tệp nguồn
  templates/<loại>/template.docx.json    kiểu trình bày DOCX
  templates/<loại>/template.html.hbs     khung HTML
  glossary.yaml        thuật ngữ vi, en, từ không dùng
  vague-words.yaml     danh mục từ mơ hồ theo ngôn ngữ
```

A domain pack contains only data; the core does not load code from domain packs. `pack.yaml` is validated against the schema at startup; a pack with a schema error does not appear in the list.

Addition per change request no. 13 (Phase 1): the two language versions are compared by level-2 section, each section in one of two out-of-sync states `missing` (not yet present) or `stale` (source changed after the translation). Domain packs are schema-checked when loaded; an error returns ERR-TRC-01. The target of a translation run is written `<code>@<language>[#section]`.


### 5.10. CMP-10 Change management

`previewImpact(changedCodes)`: each code must exist and be valid (ERR-CHG-01). Take `closure(changedCodes)` from CMP-03. Each code in the closure gives an `ImpactLine` with the stage and gate of the document declaring the code, the document, section, code, and `source = system`. Codes declared in `.sdlc` (TSK, DEF, REL) give a line whose `docId` is the record type. The result is sorted by stage, document, code; duplicates of (document, section, code) are merged.

`createCr`: takes the impact list after the user's edits; compares it with `previewImpact` to identify `manual_add` and `manual_remove` lines; each manually edited line needs a `reason` of 5 to 500 characters (ERR-CHG-02). `manual_remove` lines are kept in the file for audit but do not take part in reopening gates. The CR code is allocated through `counters.yaml`. The list produced by the system is stored separately in the `systemImpact` field so that the evaluation suite can compute BR-COR-24.

`approveCr`: the approver must hold a sign role of the gate containing the document that declares at least one changed code (ERR-GAT-05). `reopenedGates` is the set of gates of the remaining valid impact lines whose gate is in Signed. Write `decision`, commit `cr.approve`. Documents moving to Needs update and gates moving to Reopened are consequences of section 4, with no separate write step (FR-CHG-05). `rejectCr` requires a reason of 10 to 2,000 characters (ERR-CHG-03).

FR-CHG-07: when a submission re-signs a document in the impact list, `Submission.crCodes` records the CR code, and the change log row added by `bumpVersion` has the CR code in the reason column.

Addition per change request no. 13 (Phase 1): CR status is a computed value; codes in a CR are references, not declarations. Step 4 of `crStatus` compares against git history since the `cr.approve` commit. `submitToGate` automatically records in the submission the CRs that are reopening the gate.


### 5.11. CMP-11 Reports

Three read functions, no writes: `projectOverview` (8 stages with `gateStatus`, coverage of each layer pair, number of open CRs, latest run); `gateReport` (per gate: number of submissions, number of returns, `firstPassRate`, time from the passing submission to fully signed); `usageReport` (per stage and agent type: number of runs, total time, input tokens, output tokens, total cost of `priced` runs, with the numbers of `no_price` and `subscription` runs reported separately and not added to the total).

### 5.12. CMP-12 Evaluation suite

An evaluation suite is a directory:

```text
<bộ đề>/
  suite.yaml                      tên, phiên bản, danh sách dự án mẫu
  <dự án mẫu>/repo/               repo git mẫu (chỉ dữ liệu mẫu, FR-EVL-04)
  <dự án mẫu>/expected.yaml       lỗi cài sẵn theo giai đoạn: mã CHK và vị trí mong đợi; CR mẫu và đáp án tác động
  results/<runId>.yaml            kết quả từng lần chạy
```

`runEval(suitePath, stages)`: for each sample project, copy `repo/` to a temporary directory; for each stage run `runGate`; a seeded defect counts as detected when there is a violation with the same `check` and `docId` and a line offset of at most 2. For each sample CR: run `previewImpact` and compute per BR-COR-24: `E` is the number of answer-key lines present in the system list, `F` is the number of answer-key lines, the rate is `truncate1(E, F)`, and the number of extra lines is the number of system lines not in the answer key. Example `truncate1(11, 12) = 91,6` and 2 extra lines. The part that needs an agent (skill quality evaluation) runs only when there is a Claude connection; otherwise that stage records "agent part skipped" and the command still ends with exit code 0. `EvalRun` records the installation version (`appVersion`) and the hash of the skill directory (FR-EVL-03). `suite.yaml` has `schemaVersion`, `name`, `version`, `projects`; `expected.yaml` has `schemaVersion`, `project`, `description` and a `seeded` list (stage, violation type or CHK code, document, line, code, note). In Phase 0, stage 0 (core) scores traceability defects; seeded defects of stages 1 to 8 are only counted and noted (change request no. 12).

Addition per change request no. 13 (Phase 1): the suite's `expected.yaml` has a `crs` list for scoring CR impact. `startEvalRun` runs synchronously and does not require a Claude connection when the suite has no agent-scored part. The bundled suite is in `evals/library/`.


### 5.13. CMP-13 Secret store and installation configuration

`config.yaml` is read and written through a single function with a file lock; file permissions are set to 600 on macOS and Linux. Secrets go through the `SecretStore` interface with three functions `get`, `set`, `delete`, keys of the form `sdlc-studio/<type>/<name>`; the implementation uses `@napi-rs/keyring` (Windows Credential Manager, macOS Keychain, Secret Service on Linux). A Linux machine without Secret Service: `set` returns SYS-07 with instructions, and the system does not fall back to plain file storage. No endpoint returns a secret value; `getConnection` returns only `last4`.

`runDoctor` checks: Node.js version, git, Claude Code, Playwright's Chromium, write permission on the data directory, a usable secret store; each item returns name, version found, version required, whether mandatory, pass or not. Mandatory items: Node.js 24 or later, git 2.40 or later, Claude Code 2.1 or later (the version line tested in TSK-003), write permission on the data directory. Non-mandatory items: Playwright's Chromium (needed from stage 4), the secret store (needed only when connecting with an API key), and, for each registered project, an audit history with no edited or deleted lines (section 9 of the DDD overview). An error reading or writing `config.yaml` (corrupt file, schema error, cannot write) returns SYS-01 with the file name; a schema newer than the installation returns SYS-08 (change request no. 9).

### 5.14. CMP-14 Audit and logs

`audit(actor, action, target, result, extra)` is called at the end of every business function with a write effect that is in the NFR-15 operation list (attribute `action` of `AuditRecord`), including on permission denial. Document operations (saving a section, allocating a code, retiring an item, `sdlc migrate`) have no separate audit line: their commits already record the author and the `Sdlc-Action` line. For operations that create a commit, the audit line is added to `.sdlc/audit/<year>-<month>.jsonl` in that same commit through the append part (`appends`) of the `commit` function (section 4.5 of the DDD overview), so the audit and the change are not separated; an operation that changes nothing has no commit and no audit line (change request no. 9). For denied operations, audit lines are collected and written with the project's next commit, or after 60 seconds in an `audit.flush` commit. Secret masking rules are in section 9 of the DDD overview.

### 5.15. CMP-15 Web server

Fastify with three plugins: schema validation from `openapi.yaml` (`fastify-openapi-glue`), session cookie, static file serving. Each `operationId` maps to exactly one function of the core or of a stage pack; the server contains no business rules. Processing sequence of a request: check `Host` and `Origin`; check the session; validate the schema; load the `Actor` from the project's `users.yaml`; call the function; for an error `Result`, map the code to HTTP per section 7 of the DDD overview and fill in the message; record the processing time in the operations log. Sessions are held in memory; after a server restart the user reopens the address with the new startup token. Only `exchangeToken` needs no session (`security: []` in `openapi.yaml`), because it is the step that exchanges the startup token for a session; a wrong, used or expired token returns 403 ERR-PRJ-05.

### 5.16. CMP-16 Web UI

React with Vite; routing with React Router; server data through TanStack Query; data types and call functions generated from `openapi.yaml` with `openapi-typescript`; Mantine UI components (confirmed by the product owner on 29/11/2026, Open item 54 closed). Each screen has four data states per the stage 4 design: loading, empty, error, with data; the error state on data loading shows ERR-PRJ-06 per section 7 of the DDD overview, unless the server returns a specific ERR code. Paths: `/setup` (SCR-01), `/projects` (SCR-02, SCR-03), `/p/:projectId` (SCR-04), `/p/:projectId/settings/*` (SCR-05, SCR-19, SCR-20, SCR-21), `/p/:projectId/stage/:n` (SCR-06 and stage pack screens), `/p/:projectId/doc/:docId` (SCR-07, SCR-08, SCR-09), `/p/:projectId/gate/:n/*` (SCR-10, SCR-11, SCR-12), `/p/:projectId/trace/*` (SCR-13, SCR-14), `/p/:projectId/cr/*` (SCR-15, SCR-16), `/p/:projectId/reports/*` (SCR-17, SCR-18), `/p/:projectId/runs/*` (SCR-22), `/evals` (SCR-23).

Section editing on SCR-07 uses a Markdown text box with preview; no visual editor is used in Phase 0 to Phase 2 so that content is saved exactly as the user types it. Diagrams are drawn with `mermaid` in the browser with `securityLevel: 'strict'`. Each screen sets `data-scr="<SCR code>"` on its root element so that UI tests and stage 8 screenshots can find it. The detailed design of each screen belongs to stage 4.

The header `Content-Security-Policy: default-src 'self'` (section 7 of the DDD overview) blocks the `<style>` tags that `MantineProvider` injects into the page by default. Therefore the theme's CSS variables and Mantine's global classes are pre-generated into a CSS file from `docs/UIUX/tokens.json` with `tools/dev/tokens-to-theme.mjs` and loaded as a static file; `MantineProvider` runs with `withCssVariables` and `withGlobalClasses` set to false; the UI does not use Mantine's responsive style props, because they also generate `<style>` tags. The CSP stays unchanged (change request no. 11).

`mermaid` diagrams are drawn in a hidden same-origin frame `/mermaid-frame.html`, because `mermaid` injects `<style>` tags and `style` attributes when measuring text. Only this frame page receives the headers `Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN`; the main page keeps the CSP of section 7 of the DDD overview. The frame separates `<style>` tags and `style` attributes from the SVG before sending (CSS is sent separately, `style` attributes become `data-sdlc-style`), because recent browsers apply the main page's CSP even to documents built with `DOMParser`. The SVG returned to the main page is sanitized (removing `script`, `foreignObject`, `on*` attributes, external links), the diagram CSS is loaded through the CSSOM and inline styles are reassigned through `style.cssText`. The per-stage document list at `/p/:projectId/stage/:n` is the document part of SCR-06; the stage tiles on SCR-04 lead there. Mantine's `Modal` runs with `lockScroll` set to false because the scroll lock also injects `<style>` tags (change request no. 12).

Addition per change request no. 13 (Phase 1): paths of the screens built in Phase 1: SCR-08 to SCR-16, SCR-18, SCR-21 to SCR-23 under `/p/:projectId/`; SCR-25 to SCR-29 at `/p/:projectId/stage/1/{idea,clarify,market,objectives,open-items}`; SCR-31 to SCR-37 at `/p/:projectId/stage/2/{brd-review,functions,spec,screens,api,diagrams,quality}`. The navigation bar adds two groups "Agents and reports" and "Stages".


### 5.17. CMP-17 Command-line interface

| Command | Calls | Needs server | Needs network |
|---|---|---|---|
| `sdlc serve [--port n] [--no-open]` | Starts CMP-15, prints the address with the startup token, opens the browser | (is the server) | No |
| `sdlc check [repo] [--format table\|json] [--commit c]` | `checkTrace` (API-03) | No | No |
| `sdlc gate <n> [repo] [--format ...]` | `runGate` (API-04) | No | No |
| `sdlc collect <n> [repo]` | Collection step of gate n | No | Yes, depending on the CHK |
| `sdlc eval [bộ đề] [--stage n] [--format table\|json]` | `runEval` (API-05); without a suite, uses the suite bundled with the installation (change request no. 12) | No | Only the agent part |
| `sdlc migrate [repo]` | Migrates the file format and the `.sdlc` schema | No | No |
| `sdlc doctor [--format table\|json]` | `runDoctor`; exit code 0 when every mandatory item passes, 1 when a mandatory item fails, 2 when it cannot run | No | No |

`check`, `gate`, `eval` do not read the installation's `config.yaml` and do not need the project to be registered: they need only the repo directory, so they can run in CI (NFR-19, UC-4.4). Exit codes follow [integrations.yaml](api/integrations.yaml). The `json` output is exactly the object the corresponding endpoint returns, with keys sorted in a fixed order; a test compares byte by byte the output of `sdlc check --format json` with the response of `checkTrace` on the same commit (acceptance criteria 2).

### 5.18. CMP-18, CMP-19, CMP-20 The three outbound connectors

Contracts in [integrations.yaml](api/integrations.yaml): CMP-18 implements API-09, API-11, API-12; CMP-19 implements API-07; CMP-20 implements API-06, API-10. Shared design points:

- Each connector receives an allow list of targets from the caller and refuses before doing anything if the target is outside the list: CMP-19 and CMP-20 compare the address's origin with the project's `Environment.baseUrl` and with the installation's `127.0.0.1`; CMP-18 runs only commands listed in `tools.yaml`.
- External commands run with an argument list, not through a shell, with a timeout, and the whole process tree is stopped on timeout.
- CMP-18 reads SARIF 2.1.0 and normalizes levels: `error` to `high`, `warning` to `medium`, `note` to `low`; a `security-severity` attribute of 9.0 or above becomes `critical`. The "high or above" threshold of BR-S5-24 is `high` and `critical`.
- CMP-19 keeps one Chromium process per job and closes it when done; browser profiles are not reused between jobs.
- CMP-20 does not follow redirects automatically; it counts at most 5 redirects itself and rechecks the deny list after each domain name resolution.

## 6. Endpoints

The table below is generated from `tools/tsd-ddd/spec/endpoints.txt`; the full specification is in [openapi.yaml](api/openapi.yaml). Paths are relative to `/api/v1`.

<!-- GEN:ENDPOINTS:BEGIN -->
| Method and path | Operation | Description | SCR | FR | CMP | Input | Output | Error codes |
|---|---|---|---|---|---|---|---|---|
| **Session and installation** | | | | | | | | |
| `GET /session` | `getSession` | Current session and setup status | SCR-01, SCR-02 | FR-PRJ-08 | CMP-15 |  | `{user:User, uiLanguage:enum[vi, en]!, setupDone:boolean!, version:string!}` |  |
| `POST /session/exchange` | `exchangeToken` | Exchange the one-time startup token for a session cookie |  | FR-PRJ-08 | CMP-15 | `{token:string!}` |  | ERR-PRJ-05 |
| `POST /setup` | `completeSetup` | Create the local user on first run | SCR-01 | FR-PRJ-08 | CMP-13 | `{displayName:string!, email:string, uiLanguage:enum[vi, en]!}` | `User` |  |
| `GET /doctor` | `runDoctor` | Check the required external tools and their versions | SCR-01 |  | CMP-13 |  | `{checks:list:DoctorCheck!}` |  |
| `PUT /settings/ui-language` | `setUiLanguage` | Change the UI language | SCR-21 | FR-PUB-09 | CMP-13 | `{uiLanguage:enum[vi, en]!}` |  |  |
| `GET /domain-packs` | `listDomainPacks` | Domain packs of the installation | SCR-21, SCR-03 | FR-PUB-08 | CMP-09 |  | `DomainPackInfo[]` |  |
| `GET /domain-packs/{pack}/glossary` | `getGlossary` | Glossary of the domain pack | SCR-21 | FR-PUB-08, FR-PUB-10 | CMP-09 |  | `GlossaryTerm[]` |  |
| **Claude connection** | | | | | | | | |
| `GET /connection` | `getConnection` | Claude connection configuration, without returning the key | SCR-20 | FR-AIC-01, FR-AIC-03 | CMP-07 |  | `ClaudeConnection` |  |
| `PUT /connection` | `saveConnection` | Save the connection method, model list, price table; test the connection on save | SCR-20 | FR-AIC-01, FR-AIC-02, FR-AIC-03, FR-AIC-10 | CMP-07 | `{mode:enum[subscription, api_key]!, apiKey:string, models:list:string!, prices:list:ModelPrice, currency:string}` | `ClaudeConnection` | ERR-AIC-01, ERR-AIC-02, ERR-AIC-03, ERR-AIC-04, ERR-AIC-05 |
| `POST /connection/test` | `testConnection` | Test the connection with a minimal call | SCR-20 | FR-AIC-02 | CMP-07 |  | `ConnectionTestResult` | ERR-AIC-01, ERR-AIC-04 |
| **Projects** | | | | | | | | |
| `GET /projects` | `listProjects` | Projects the user has permission for | SCR-02 | FR-PRJ-04 | CMP-05 |  | `ProjectSummary[]` |  |
| `POST /projects` | `createProject` | Create the project and the directory structure in the repo | SCR-03 | FR-PRJ-01, FR-PRJ-02, FR-PRJ-03, FR-PRJ-10 | CMP-05 | `{code:string!, name:string!, description:text, repoPath:path!, riskLevel:enum[low, medium, high]!, domainPack:string!, sourceLanguage:enum[vi, en]!}` | `Project` | ERR-PRJ-01..04 |
| `GET /projects/{projectId}` | `getProject` | Project configuration | SCR-05 | FR-PRJ-09 | CMP-05 |  | `Project` |  |
| `PATCH /projects/{projectId}` | `updateProject` | Edit name, description, risk level, current phase, parameters | SCR-05 | FR-PRJ-09, FR-PRJ-10 | CMP-05 | `{name:string, description:text, riskLevel:enum[low, medium, high], currentPhase:integer, params:ProjectParams}` | `Project` | ERR-PRJ-04, ERR-DOC-02 |
| `GET /projects/{projectId}/overview` | `getProjectOverview` | 8 stages, gate status, open CRs, latest run | SCR-04 | FR-PRJ-05 | CMP-11 |  | `ProjectOverview` |  |
| `PUT /projects/{projectId}/gate-config` | `saveGateConfig` | Edit the sign roles of each gate | SCR-05 | FR-PRJ-09, FR-PRJ-10 | CMP-05 | `{gates:list:GateConfig!}` | `Project` | ERR-PRJ-04, ERR-DOC-02 |
| `PUT /projects/{projectId}/agent-models` | `saveAgentModels` | Choose the model for each agent type | SCR-05, SCR-20 | FR-AIC-04 | CMP-05 | `{agentModels:list:AgentModelConfig!}` | `Project` | ERR-AIC-04 |
| `GET /projects/{projectId}/users` | `listUsers` | Users and roles in the project | SCR-19 | FR-PRJ-06 | CMP-05 |  | `{users:list:User!, roles:list:RoleAssignment!}` |  |
| `POST /projects/{projectId}/users` | `addUser` | Add a user to the project (from Phase 3) | SCR-19 | FR-PRJ-06 | CMP-05 | `{displayName:string!, email:string!}` | `User` | ERR-PRJ-04, ERR-DOC-02 |
| `PUT /projects/{projectId}/users/{userId}/roles` | `assignRoles` | Assign roles and sign roles | SCR-19 | FR-PRJ-06, FR-PRJ-07 | CMP-05 | `{roles:list:string!, signRoles:list:string!}` | `RoleAssignment` | ERR-PRJ-04, ERR-DOC-02 |
| `GET /projects/{projectId}/audit` | `listAudit` | Look up audit records by time range | SCR-05 |  | CMP-14 | `{from:date, to:date, action:string}` | `AuditRecord[]` |  |
| **Documents** | | | | | | | | |
| `GET /projects/{projectId}/stages/{stage}` | `getStageWorkspace` | Documents, gate status, runs and operations of a stage | SCR-06 | FR-GAT-02, FR-DOC-04 | CMP-04 |  | `StageWorkspace` |  |
| `GET /projects/{projectId}/documents` | `listDocuments` | Document list, filtered by stage | SCR-06 | FR-DOC-01, FR-DOC-04 | CMP-01 | `{stage:integer, language:enum[vi, en]}` | `Document[]` |  |
| `GET /projects/{projectId}/documents/{docId}` | `getDocument` | Document by section, table of contents, codes, the three information states | SCR-07 | FR-DOC-02, FR-DOC-09 | CMP-01 | `{language:enum[vi, en], commit:commit}` | `DocumentView` | ERR-TRC-01 |
| `PUT /projects/{projectId}/documents/{docId}/sections/{sectionId}` | `saveSection` | Save a section: write the file, commit, rerun the traceability check | SCR-07 | FR-DOC-03, FR-TRC-05, FR-CHG-07 | CMP-01 | `{content:text!, baseHash:hash!, language:enum[vi, en]!, confirmUnsigned:boolean}` | `{commit:commit!, violations:list:Violation!}` | ERR-DOC-02, ERR-DOC-03, ERR-PRJ-04 |
| `POST /projects/{projectId}/documents/{docId}/codes` | `allocateCode` | Allocate the next code for a new item | SCR-07 | FR-DOC-05 | CMP-01 | `{prefix:string!}` | `{code:code!}` | ERR-DOC-03 |
| `POST /projects/{projectId}/documents/{docId}/items/{code}/retire` | `retireItem` | Retire a coded item, keeping the code with a note | SCR-07 | FR-DOC-06 | CMP-01 | `{reason:string!}` | `{commit:commit!}` | ERR-DOC-04, ERR-DOC-03 |
| `GET /projects/{projectId}/documents/{docId}/versions` | `listVersions` | Versions and the change log | SCR-08 | FR-DOC-07 | CMP-01 |  | `{versions:list:object!}` |  |
| `GET /projects/{projectId}/documents/{docId}/diff` | `compareVersions` | Section-level differences between two versions | SCR-08 | FR-DOC-08 | CMP-01 | `{from:string!, to:string!}` | `{sections:list:object!}` |  |
| `GET /projects/{projectId}/open-items` | `listOpenItems` | Open items and content awaiting confirmation across the project | SCR-06, SCR-29 | FR-DOC-09 | CMP-01 | `{status:string}` | `OpenItem[]` |  |
| **Traceability** | | | | | | | | |
| `POST /projects/{projectId}/trace/check` | `checkTrace` | Run the traceability check on the current commit | SCR-10, SCR-13 | FR-TRC-01, FR-TRC-02, FR-TRC-03, FR-TRC-04 | CMP-03 | `{commit:commit}` | `TraceReport` | ERR-TRC-01 |
| `GET /projects/{projectId}/trace/matrix` | `getTraceMatrix` | Traceability matrix by layer, filtered by phase and by gaps | SCR-13 | FR-TRC-06 | CMP-03 | `{layers:string, phase:integer, onlyGaps:boolean}` | `{rows:list:object!, coverage:list:CoverageRow!}` | ERR-TRC-01 |
| `GET /projects/{projectId}/trace/codes/{code}` | `getCodeNeighbors` | A code and every code connected to it in the previous and next layers | SCR-14 | FR-TRC-07 | CMP-03 |  | `CodeNeighbors` |  |
| `GET /projects/{projectId}/trace/codes` | `searchCodes` | Search codes by prefix or by words in the statement | SCR-14 | FR-TRC-07 | CMP-03 | `{q:string!}` | `CodeEntry[]` |  |
| **Gates** | | | | | | | | |
| `GET /projects/{projectId}/gates` | `listGates` | Status of the 8 gates | SCR-04, SCR-18 | FR-GAT-01, FR-GAT-02 | CMP-04 |  | `GateState[]` |  |
| `POST /projects/{projectId}/gates/{gate}/submissions` | `submitToGate` | Submit to the gate: bump versions, run CHKs, run review on pass | SCR-06, SCR-10 | FR-GAT-04, FR-GAT-05, FR-GAT-06, FR-GAT-16, FR-DOC-07, FR-CHG-06 | CMP-04 | `{documents:list:string!, part:enum[whole, design, execution]}` | `Submission` | ERR-GAT-06, ERR-DOC-01, ERR-TRC-01, ERR-PRJ-04, ERR-S7-10, ERR-AIC-06 |
| `GET /projects/{projectId}/gates/{gate}/submissions` | `listSubmissions` | Submissions of a gate | SCR-10, SCR-18 | FR-GAT-17 | CMP-04 |  | `Submission[]` |  |
| `GET /projects/{projectId}/gates/{gate}/submissions/{seq}` | `getSubmission` | Result of each CHK and each violation | SCR-10 | FR-GAT-03, FR-GAT-05 | CMP-04 |  | `Submission` |  |
| `POST /projects/{projectId}/gates/{gate}/submissions/{seq}/review` | `runReview` | Rerun the review agent for the submission | SCR-10, SCR-11 | FR-GAT-06 | CMP-04 |  | `AgentRun` | ERR-GAT-02, ERR-AIC-01, ERR-AIC-04 |
| `GET /projects/{projectId}/gates/{gate}/submissions/{seq}/review` | `getReview` | Flags and their resolutions | SCR-11 | FR-GAT-07 | CMP-04 |  | `Review` |  |
| `PUT /projects/{projectId}/gates/{gate}/submissions/{seq}/flags/{flagId}` | `resolveFlag` | Choose the resolution for a flag | SCR-11 | FR-GAT-09 | CMP-04 | `{resolution:enum[fixed, accepted, not_applicable]!}` | `Flag` | ERR-GAT-05 |
| `POST /projects/{projectId}/gates/{gate}/submissions/{seq}/approve` | `approveSubmission` | Approve: write the sign-off record for one sign role | SCR-11 | FR-GAT-08, FR-GAT-10, FR-GAT-11, FR-GAT-12, FR-GAT-13 | CMP-04 | `{signRole:string!, note:text}` | `Signoff` | ERR-GAT-02, ERR-GAT-04, ERR-GAT-05, ERR-GAT-07, ERR-PRJ-04 |
| `POST /projects/{projectId}/gates/{gate}/submissions/{seq}/return` | `returnSubmission` | Return with a reason | SCR-11 | FR-GAT-08 | CMP-04 | `{signRole:string!, reason:text!}` | `ReturnRecord` | ERR-GAT-03, ERR-GAT-05 |
| `GET /projects/{projectId}/gates/{gate}/signoffs` | `listSignoffs` | Sign-off record history and the validity of each record | SCR-12 | FR-GAT-14 | CMP-04 |  | `SignoffView[]` |  |
| **Publishing and bilingual** | | | | | | | | |
| `POST /projects/{projectId}/exports` | `createExport` | Export a document, a specification table or the traceability matrix | SCR-09, SCR-13 | FR-PUB-01, FR-PUB-02, FR-PUB-03, FR-PUB-04, FR-TRC-08 | CMP-08 | `{kind:enum[document, spec_table, trace_matrix]!, docId:string, table:string, format:enum[docx, html, xlsx]!, language:enum[vi, en]!}` | `ExportFile` | ERR-PUB-01, ERR-PUB-02 |
| `GET /projects/{projectId}/exports` | `listExports` | Exports created | SCR-09 | FR-PUB-03 | CMP-08 |  | `ExportFile[]` |  |
| `GET /projects/{projectId}/exports/{exportId}/file` | `downloadExport` | Download the export file | SCR-09 | FR-PUB-01 | CMP-08 |  | `file` |  |
| `GET /projects/{projectId}/documents/{docId}/translation` | `getTranslationStatus` | Translation sections out of sync with the source | SCR-07 | FR-PUB-06, FR-PUB-07 | CMP-09 | `{language:enum[vi, en]!}` | `{sections:list:object!}` |  |
| `POST /projects/{projectId}/documents/{docId}/translation` | `translateDocument` | Run the translation agent for out-of-sync sections | SCR-07 | FR-PUB-06, FR-PUB-10 | CMP-09 | `{language:enum[vi, en]!, sections:list:string}` | `AgentRun` | ERR-AIC-01, ERR-AIC-04, ERR-AIC-06 |
| **Changes** | | | | | | | | |
| `GET /projects/{projectId}/crs` | `listCrs` | CR list, filtered by status | SCR-15 | FR-CHG-09 | CMP-10 | `{status:string}` | `Cr[]` |  |
| `POST /projects/{projectId}/crs/impact-preview` | `previewImpact` | Compute the impact list from the changed codes, unsaved | SCR-16 | FR-CHG-02, FR-CHG-03 | CMP-10 | `{changedCodes:list:code!}` | `{impact:list:ImpactLine!}` | ERR-CHG-01 |
| `POST /projects/{projectId}/crs` | `createCr` | Create a CR | SCR-16, SCR-45, SCR-54 | FR-CHG-01, FR-CHG-02, FR-CHG-03, FR-S3-13, FR-S5-13, FR-S7-17 | CMP-10 | `{title:string!, description:text!, changedCodes:list:code!, impact:list:ImpactLine!}` | `Cr` | ERR-CHG-01, ERR-CHG-02 |
| `GET /projects/{projectId}/crs/{crCode}` | `getCr` | CR details, impact and re-signing progress | SCR-16 | FR-CHG-03, FR-CHG-08 | CMP-10 |  | `Cr` |  |
| `PUT /projects/{projectId}/crs/{crCode}/impact` | `editImpact` | Add or remove impact lines with a reason, while the CR is New | SCR-16 | FR-CHG-03 | CMP-10 | `{impact:list:ImpactLine!}` | `Cr` | ERR-CHG-02 |
| `POST /projects/{projectId}/crs/{crCode}/approve` | `approveCr` | Approve the CR: reopen the gates in the impact list | SCR-16 | FR-CHG-04, FR-CHG-05 | CMP-10 |  | `Cr` | ERR-GAT-05 |
| `POST /projects/{projectId}/crs/{crCode}/reject` | `rejectCr` | Reject the CR with a reason | SCR-16 | FR-CHG-04 | CMP-10 | `{reason:text!}` | `Cr` | ERR-CHG-03, ERR-GAT-05 |
| **Agents and reports** | | | | | | | | |
| `POST /projects/{projectId}/runs` | `startRun` | Run an agent of a stage | SCR-06, SCR-22 | FR-AIC-05, FR-AIC-10, FR-AIC-11 | CMP-06 | `{stage:integer!, agentType:string!, target:string, instruction:text}` | `AgentRun` | ERR-AIC-01, ERR-AIC-04, ERR-AIC-06, ERR-GAT-01 |
| `GET /projects/{projectId}/runs` | `listRuns` | Agent runs | SCR-22, SCR-17 | FR-AIC-07 | CMP-06 | `{stage:integer, outcome:string}` | `AgentRun[]` |  |
| `GET /projects/{projectId}/runs/{runId}` | `getRun` | One run and its processed units | SCR-22 | FR-AIC-06, FR-AIC-07 | CMP-06 |  | `AgentRun` |  |
| `GET /projects/{projectId}/runs/{runId}/events` | `streamRunEvents` | Progress event stream | SCR-22 | FR-AIC-06 | CMP-15 |  | `sse` |  |
| `POST /projects/{projectId}/runs/{runId}/stop` | `stopRun` | Stop the agent, keeping committed units | SCR-22 | FR-AIC-06 | CMP-06 |  | `AgentRun` |  |
| `GET /projects/{projectId}/reports/usage` | `getUsageReport` | Run time, usage, cost by stage | SCR-17 | FR-AIC-08, FR-AIC-09 | CMP-11 | `{from:date, to:date}` | `{rows:list:object!, totalCost:decimal, unpricedRuns:integer!}` |  |
| `GET /projects/{projectId}/reports/gates` | `getGateReport` | Number of submissions, first-pass rate, signing wait time | SCR-18 | FR-GAT-17 | CMP-11 |  | `{rows:list:object!}` |  |
| **Evaluation suite** | | | | | | | | |
| `GET /evals` | `listEvalRuns` | Evaluation suite runs and results by stage | SCR-23 | FR-EVL-01, FR-EVL-03 | CMP-12 | `{suitePath:path}` | `EvalRun[]` |  |
| `POST /evals` | `startEvalRun` | Run the evaluation suite (same core as API-05) | SCR-23 | FR-EVL-02, FR-EVL-03 | CMP-12 | `{suitePath:path!, stages:list:integer}` | `EvalRun` | ERR-AIC-01, ERR-PRJ-02 |
| `GET /evals/{evalRunId}` | `getEvalRun` | Result of one run, compared with the previous run | SCR-23 | FR-EVL-03 | CMP-12 | `{suitePath:string}` | `EvalRun` |  |
<!-- GEN:ENDPOINTS:END -->

## 7. Sequence diagrams of each UC

Notation: ND is the user; Web is CMP-16; API is CMP-15. Session checks, schema validation and permission checks happen on every request and are drawn only when they are a main point of the UC.

### 7.1. Projects and permissions

<!-- sdlc:diagram type=sequence ref=UC-1.1 -->
```mermaid
sequenceDiagram
    actor ND as Project administrator
    ND->>Web: Fill in the SCR-03 form
    Web->>API: createProject
    API->>CMP05: createProject(actor, data)
    CMP05->>CMP13: code already in the registry?
    alt code with wrong pattern, name with wrong length
        CMP05-->>API: SYS-02
    else duplicate code
        CMP05-->>API: ERR-PRJ-01
    else
        CMP05->>CMP02: checkRepo(repoPath)
        alt not a repo, already belongs to another project, not writable
            CMP02-->>CMP05: ERR-PRJ-02, ERR-PRJ-03 or ERR-PRJ-04
        else
            CMP05->>CMP02: commit directory tree, project.yaml, users.yaml
            CMP05->>CMP13: add ProjectRef
            CMP05-->>API: Project
        end
    end
    API-->>Web: 201, 400 or 422
    Web-->>ND: Open SCR-04 or show the error at the field
```

<!-- sdlc:diagram type=sequence ref=UC-1.2 -->
```mermaid
sequenceDiagram
    actor ND as User
    ND->>Web: Open SCR-02
    Web->>API: listProjects
    API->>CMP05: listProjects(actor)
    CMP05->>CMP13: read the registry
    CMP05-->>API: ProjectSummary[] of projects the user has permission for
    ND->>Web: Select a project
    Web->>API: getProjectOverview
    API->>CMP11: projectOverview(snap)
    CMP11->>CMP04: gateStatus for 8 gates
    CMP11->>CMP03: coverage of each layer pair
    CMP11->>CMP10: number of open CRs
    CMP11-->>API: ProjectOverview
    API-->>Web: 200
    Web-->>ND: SCR-04
```

<!-- sdlc:diagram type=sequence ref=UC-1.3 -->
```mermaid
sequenceDiagram
    actor ND as Project administrator
    ND->>Web: Open SCR-19, choose permissions and sign roles for a person
    Web->>API: assignRoles
    API->>CMP05: authorize(actor, project.users)
    alt not a Project administrator
        CMP05-->>API: ERR-PRJ-05
    else
        CMP05->>CMP02: commit users.yaml
        CMP05->>CMP14: audit project.users
        CMP05-->>API: RoleAssignment
    end
    API-->>Web: 200 or 403
```

<!-- sdlc:diagram type=sequence ref=UC-1.4 -->
```mermaid
sequenceDiagram
    actor ND as Project administrator
    ND->>Web: Edit name, risk level, gate sign roles, parameters on SCR-05
    Web->>API: updateProject or saveGateConfig
    API->>CMP05: check permission and values
    CMP05->>CMP02: commit project.yaml
    CMP05->>CMP14: audit project.update
    CMP05-->>API: Project
    API-->>Web: 200
    Note over CMP04: Gate status is recomputed at the next read with the new configuration
```

### 7.2. Documents

<!-- sdlc:diagram type=sequence ref=UC-2.1 -->
```mermaid
sequenceDiagram
    actor ND as User
    ND->>Web: Open a document on SCR-07
    Web->>API: getDocument(docId, language)
    API->>CMP01: getDocumentView
    CMP01->>CMP02: readFile at the branch head commit
    CMP01->>CMP01: parseDocument, render safe HTML
    CMP01->>CMP04: documentStatus
    CMP01->>CMP09: translationStatus
    CMP01->>CMP03: traceability violations of the document
    CMP01-->>API: DocumentView
    API-->>Web: 200
    Web-->>ND: Table of contents, content, codes, information states
```

<!-- sdlc:diagram type=sequence ref=UC-2.2 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Edit a section and press Save
    Web->>API: saveSection(content, baseHash)
    API->>CMP01: saveSection
    alt section changed since it was opened
        CMP01-->>API: ERR-DOC-02
    else document Signed, no Approved CR, not confirmed
        CMP01-->>API: ERR-DOC-03 (ask for confirmation)
    else
        CMP01->>CMP01: replace section, reparse, check codes
        CMP01->>CMP02: commit (1 commit)
        CMP01->>CMP14: audit document.save
        CMP01->>CMP03: checkTrace on the new commit
        CMP01-->>API: commit and violation list
    end
    API-->>Web: 200, 409 or 422
    Web-->>ND: Number of traceability violations or error message
```

<!-- sdlc:diagram type=sequence ref=UC-2.3 -->
```mermaid
sequenceDiagram
    actor ND as User
    ND->>Web: Open SCR-08
    Web->>API: listVersions(docId)
    API->>CMP01: versions from the change log and history
    CMP01->>CMP02: log of the file
    API-->>Web: version list
    ND->>Web: Select two versions
    Web->>API: compareVersions(from, to)
    API->>CMP01: diffVersions
    CMP01->>CMP02: readFile at both commits
    CMP01-->>API: section-level differences
    API-->>Web: 200
```

<!-- sdlc:diagram type=sequence ref=UC-2.4 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Choose to retire a coded item, enter a reason
    Web->>API: retireItem(code, reason)
    API->>CMP01: retireItem
    alt empty reason
        CMP01-->>API: ERR-DOC-04
    else
        CMP01->>CMP01: add "Not applicable: reason", keep the code
        CMP01->>CMP02: commit
        CMP01->>CMP03: checkTrace
        CMP01-->>API: commit
    end
    API-->>Web: 201 or 422
```

### 7.3. Traceability

<!-- sdlc:diagram type=sequence ref=UC-3.1 -->
```mermaid
sequenceDiagram
    actor ND as User
    alt from the web
        ND->>Web: Press run check
        Web->>API: checkTrace
        API->>CMP03: checkTrace(snap)
    else from the command line
        ND->>CMP17: sdlc check
        CMP17->>CMP03: checkTrace(snap)
    end
    CMP03->>CMP02: listFiles at the commit
    CMP03->>CMP01: parseDocument for files not in the cache
    alt a file has a structural error
        CMP03-->>ND: ERR-TRC-01 with file and line, exit code 2
    else
        CMP03->>CMP03: build index, find the 4 violation types, compute coverage
        CMP03-->>ND: TraceReport, exit code 0 or 1
    end
```

<!-- sdlc:diagram type=sequence ref=UC-3.2 -->
```mermaid
sequenceDiagram
    actor ND as User
    ND->>Web: Open SCR-13, choose layers and filters
    Web->>API: getTraceMatrix(layers, phase, onlyGaps)
    API->>CMP03: matrix(index, filters)
    CMP03-->>API: matrix rows and coverage
    API-->>Web: 200
    opt export file
        ND->>Web: Press export XLSX or HTML
        Web->>API: createExport(kind = trace_matrix)
        API->>CMP08: generate file from the matrix with the same filters
        CMP08-->>API: ExportFile
    end
```

<!-- sdlc:diagram type=sequence ref=UC-3.3 -->
```mermaid
sequenceDiagram
    actor ND as User
    ND->>Web: Enter a code on SCR-14
    Web->>API: getCodeNeighbors(code)
    API->>CMP03: neighbors(index, code)
    alt code does not exist
        CMP03-->>API: SYS-03
    else
        CMP03-->>API: CodeNeighbors
    end
    API-->>Web: 200 or 404
    opt create a CR from the code
        ND->>Web: Press create CR
        Web-->>ND: SCR-16 with the code filled in
    end
```

### 7.4. Gates

<!-- sdlc:diagram type=sequence ref=UC-4.1 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Press submit to gate on SCR-06
    Web->>API: submitToGate
    API->>CMP04: submitToGate
    alt an upstream gate is Reopened
        CMP04-->>API: ERR-GAT-06
    else
        CMP04->>CMP01: bumpVersion (commit)
        CMP04->>CMP04: collection step, runGate on Snapshot
        CMP04->>CMP02: commit submissions/seq.yaml
        alt a Blocking CHK fails
            CMP04-->>API: Submission(result = fail)
            Web-->>ND: SCR-10 with each violation
        else
            CMP04->>CMP06: startRun(review), new session
            CMP04-->>API: Submission(result = pass)
            CMP06->>CMP07: runSession
            CMP07-->>CMP06: review.json
            CMP06->>CMP04: recordReview
            CMP04->>CMP02: commit seq.review.yaml
            Note over CMP04: Gate and documents move to Awaiting signature
        end
    end
```

<!-- sdlc:diagram type=sequence ref=UC-4.2 -->
```mermaid
sequenceDiagram
    actor ND as Signer
    ND->>Web: Open SCR-11
    Web->>API: getSubmission, getReview
    loop each flag
        ND->>Web: Choose a resolution
        Web->>API: resolveFlag
        API->>CMP04: write seq.resolutions.yaml
    end
    alt approve
        ND->>Web: Choose a sign role, press Approve
        Web->>API: approveSubmission
        API->>CMP04: check ERR-GAT-05, 07, 02, 04
        CMP04->>CMP02: commit sign-off record
        CMP04->>CMP14: audit gate.sign
        CMP04-->>API: Signoff
        Note over CMP04: With all sign roles the gate moves to Signed and the next stage opens
    else return
        ND->>Web: Enter a reason, press Return
        Web->>API: returnSubmission
        API->>CMP04: check ERR-GAT-03, ERR-GAT-05
        CMP04->>CMP02: commit return record
        Note over CMP04: Gate back to Drafting, documents back to Draft
    end
```

<!-- sdlc:diagram type=sequence ref=UC-4.3 -->
```mermaid
sequenceDiagram
    actor ND as User
    ND->>Web: Open SCR-12, choose a gate
    Web->>API: listSignoffs(gate)
    API->>CMP04: read signoffs/G(n), compute signoffValidity of each record
    CMP04->>CMP02: contentCommit(gate)
    CMP04-->>API: Signoff[] with validity and the author-is-signer flag
    API-->>Web: 200
```

<!-- sdlc:diagram type=sequence ref=UC-4.4 -->
```mermaid
sequenceDiagram
    participant CI as CI system
    CI->>CMP17: sdlc gate n --format json
    CMP17->>CMP02: listFiles at HEAD
    CMP17->>CMP04: runGate(snap, n), only Blocking and Statistic CHKs
    CMP04->>CMP03: buildIndex
    alt cannot read the repo or source files
        CMP17-->>CI: exit code 2
    else a Blocking CHK fails
        CMP17-->>CI: result, exit code 1
    else
        CMP17-->>CI: result, exit code 0
    end
    Note over CMP17: No model calls, no writes to the repo, no web server needed
```

### 7.5. Publishing, bilingual, domain packs

<!-- sdlc:diagram type=sequence ref=UC-5.1 -->
```mermaid
sequenceDiagram
    actor ND as User
    ND->>Web: Choose document, language, format on SCR-09
    Web->>API: createExport
    API->>CMP08: export(docId, format, language)
    CMP08->>CMP09: domain pack template
    alt no template
        CMP08-->>API: ERR-PUB-01
    else
        CMP08->>CMP01: PubDoc from the source file at the branch head commit
        CMP08->>CMP19: draw diagrams as images
        CMP08->>CMP04: documentStatus to apply the Draft label
        CMP08->>CMP08: generate file, write a temporary file then rename
        CMP08-->>API: ExportFile or ERR-PUB-02
    end
    Web->>API: downloadExport
```

<!-- sdlc:diagram type=sequence ref=UC-5.2 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Switch to the translation on SCR-07
    Web->>API: getTranslationStatus
    API->>CMP09: compare each section hash with sourceHashes
    API-->>Web: sections not updated
    ND->>Web: Press translate the sections not updated
    Web->>API: translateDocument
    API->>CMP09: translateDocument
    CMP09->>CMP06: startRun(translate) with the glossary
    loop each section
        CMP06->>CMP07: runSession
        CMP06->>CMP06: check that codes and directives are unchanged
        CMP06->>CMP02: commit translated section and sourceHashes
    end
    CMP06-->>Web: progress events over SSE
```

<!-- sdlc:diagram type=sequence ref=UC-5.3 -->
```mermaid
sequenceDiagram
    actor ND as User
    ND->>Web: Open SCR-21
    Web->>API: listDomainPacks, getGlossary
    API->>CMP09: read the installation's packs
    API-->>Web: pack in use, templates, terms, vague words, additional CHKs
    ND->>Web: Change the UI language
    Web->>API: setUiLanguage
    API->>CMP13: write config.yaml
    Web-->>ND: UI displayed in the new language
    Note over CMP05: The project's domain pack is chosen at project creation and does not change
```

### 7.6. Change requests

<!-- sdlc:diagram type=sequence ref=UC-6.1 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Open SCR-16, choose the changed codes
    Web->>API: previewImpact(changedCodes)
    API->>CMP10: previewImpact
    CMP10->>CMP03: closure(changedCodes)
    alt code does not exist or is no longer valid
        CMP10-->>API: ERR-CHG-01
    else
        CMP10-->>API: impact list by stage
    end
    ND->>Web: Add, remove lines with a reason, press Create
    Web->>API: createCr
    API->>CMP10: createCr
    alt a manually edited line lacks a reason
        CMP10-->>API: ERR-CHG-02
    else
        CMP10->>CMP02: commit cr/CR-nn.yaml
        CMP10-->>API: Cr (New)
    end
```

<!-- sdlc:diagram type=sequence ref=UC-6.2 -->
```mermaid
sequenceDiagram
    actor ND as Signer of the source document
    ND->>Web: Open the CR on SCR-16
    Web->>API: getCr
    alt approve
        ND->>Web: Press Approve
        Web->>API: approveCr
        API->>CMP10: check sign role (ERR-GAT-05)
        CMP10->>CMP04: gates in Signed in the impact list
        CMP10->>CMP02: commit decision with reopenedGates
        Note over CMP04: Documents move to Needs update, gates to Reopened (computed value)
    else reject
        ND->>Web: Enter a reason, press Reject
        Web->>API: rejectCr
        API->>CMP10: check reason (ERR-CHG-03)
        CMP10->>CMP02: commit decision
    end
    API-->>Web: Cr
```

<!-- sdlc:diagram type=sequence ref=UC-6.3 -->
```mermaid
sequenceDiagram
    actor ND as User
    ND->>Web: Open SCR-15, filter by status
    Web->>API: listCrs(status)
    API->>CMP10: read cr/, compute crStatus of each CR
    CMP10->>CMP04: fully signed submissions after the approval time, per reopened gate
    CMP10-->>API: Cr[]
    ND->>Web: Open a CR
    Web->>API: getCr
    API-->>Web: each impact line with document and gate status
    Note over CMP10: When every reopened gate is re-signed the CR is Closed, no close action needed
```

### 7.7. Claude connection and agents

<!-- sdlc:diagram type=sequence ref=UC-7.1 -->
```mermaid
sequenceDiagram
    actor ND as Project administrator
    ND->>Web: Choose the connection method on SCR-20
    alt API key
        ND->>Web: Enter the key, model list, unit prices
    else subscription
        Web-->>ND: Instructions to run claude and /login in a terminal
        ND->>Web: Enter the model list
    end
    ND->>Web: Press Save connection
    Web->>API: saveConnection
    API->>CMP07: saveConnection
    CMP07->>CMP07: test the intended connection, new key via environment, at most 30 seconds
    alt fail
        CMP07-->>API: ERR-AIC-01 to ERR-AIC-05, nothing written
    else pass
        CMP07->>CMP13: SecretStore.set(key) when using an API key
        CMP07->>CMP13: write config.yaml with lastTest (no key)
        CMP07->>CMP14: audit connection
        CMP07-->>API: ClaudeConnection with last4
    end
```

<!-- sdlc:diagram type=sequence ref=UC-7.2 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Press run agent on SCR-06
    Web->>API: startRun(stage, agentType)
    API->>CMP06: startRun
    alt not configured, model not allowed, stage not open, compose agent already running
        CMP06-->>API: ERR-AIC-01, ERR-AIC-04, ERR-GAT-01 or ERR-AIC-06
    else
        CMP06->>CMP02: worktree.add
        CMP06->>CMP02: commit AgentRun (running)
        CMP06-->>API: AgentRun
        CMP06->>CMP07: runSession(skill, input files, writable directories)
        loop each unit
            CMP07-->>CMP06: events, unit-done marker
            CMP06->>CMP06: check write scope, structure, codes
            alt pass
                CMP06->>CMP02: commit the unit to the main branch
            else
                CMP06->>CMP06: discard the unit's changes, record the reason
            end
        end
        CMP06->>CMP02: commit AgentRun (result, usage, cost)
        CMP06->>CMP02: worktree.remove
    end
```

<!-- sdlc:diagram type=sequence ref=UC-7.3 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Open SCR-22
    Web->>API: getRun
    Web->>API: streamRunEvents (SSE)
    loop while running
        CMP06-->>API: RunEvent
        API-->>Web: event
    end
    opt 10 minutes without activity
        CMP06-->>Web: stalled event
        Web-->>ND: Report "not responding", ask stop or wait
    end
    opt stop
        ND->>Web: Press Stop
        Web->>API: stopRun
        API->>CMP06: stopRun
        CMP06->>CMP07: end the process
        CMP06->>CMP02: discard the auxiliary worktree, commit AgentRun (stopped)
        CMP06-->>API: AgentRun
    end
```

<!-- sdlc:diagram type=sequence ref=UC-7.4 -->
```mermaid
sequenceDiagram
    actor ND as User
    ND->>Web: Open SCR-17, choose a time range
    Web->>API: getUsageReport(from, to)
    API->>CMP11: usageReport
    CMP11->>CMP06: read runs/ in the range
    CMP11->>CMP11: group by stage and agent type, separate runs without a unit price
    CMP11-->>API: report rows, total cost, number of runs without a unit price
    API-->>Web: 200
```

### 7.8. Evaluation suite

<!-- sdlc:diagram type=sequence ref=UC-8.1 -->
```mermaid
sequenceDiagram
    actor ND as User
    alt from the command line
        ND->>CMP17: sdlc eval <suite>
        CMP17->>CMP12: runEval
    else from the web
        ND->>Web: Press run on SCR-23
        Web->>API: startEvalRun
        API->>CMP12: runEval
    end
    loop each sample project, each stage
        CMP12->>CMP04: runGate on the copy of the sample repo
        CMP12->>CMP10: previewImpact for each sample CR
        CMP12->>CMP12: compare with expected.yaml, compute 3 metrics
    end
    CMP12->>CMP12: write results/runId.yaml with skill versions
    CMP12-->>ND: results by stage, compared with the previous run, exit code 0 or 2
```

## 8. Implementation of the CHK-COR checks

Each row is a `CheckDefinition` in `packages/core/gate/checks/`. All inputs come from the `Snapshot`.

| Code | Type | Implementation | Component |
|---|---|---|---|
| CHK-COR-01 | Blocking | For each declaration in `docs(g)`: match the code against the type's expression in the code type register (section 5.3) | CMP-03 |
| CHK-COR-02 | Blocking | Group the `codes` table by (code, language) across the whole project; a group with 2 or more locations is a violation | CMP-03 |
| CHK-COR-03 | Blocking | For each reference in `docs(g)`: a target code not in `codes` is a violation | CMP-03 |
| CHK-COR-04 | Blocking | For each layer in `layers` of the stage pack of `g`: a valid code without an upward link of an allowed type is a violation | CMP-03 |
| CHK-COR-05 | Blocking | Compare the document's section list with the template named in `template`; a missing mandatory section, a section with only whitespace, or a remaining `{{...}}` string or template sample text is a violation | CMP-04, CMP-09 |
| CHK-COR-06 | Blocking | For each `id`: the sets of declared codes of the vi and en versions must be equal, and `version` must be equal; a completely missing version is a violation | CMP-09 |
| CHK-COR-07 | Blocking | For each string "(chờ xác nhận, Open item n)": `n` must be in the `open-items.yaml` of the document type or of the overview document | CMP-04 |
| CHK-COR-08 | Blocking | The last row of the table after `sdlc:changelog` has a "new version" column equal to `version` | CMP-01 |
| CHK-COR-09 | Blocking at gate 2, Flag at other gates | Split words in the declaration areas of FRs, BRs, NFRs; compare with `vague-words.yaml` by language, case-insensitively, on word boundaries | CMP-09 |
| CHK-COR-10 | Flag | Compare the content with the "words not to use" column of `glossary.yaml` | CMP-09 |
| CHK-COR-11 | Statistic | Count the entries of `open-items.yaml` without a decision | CMP-04 |

Addition per change request no. 13 (Phase 1): `CheckContext` adds `languages` (default vi, en; used by CHK-COR-06) and `layers` (code types of the stage; used by CHK-COR-04). CHK-COR-05 takes the template's level-2 sections as mandatory sections. CHK-COR-07 accepts the English awaiting-confirmation string. `glossary.yaml` adds `avoidEn` for words to avoid in the English version. Codes declared in documents not yet translated are looked up in the source-language version when CHK-COR-03 checks the English version.

## 9. Mapping to the acceptance criteria of SRS-00

| Criterion | Design that satisfies it | Test |
|---|---|---|
| 1. Create a project in at most 5 input steps | SCR-03 has 4 mandatory fields without defaults and 1 button; section 5.5 | UI |
| 2. Three seeded violations; web and command line give the same result | Section 5.3; section 5.17 | Integration, evaluation suite |
| 3. A failing Blocking CHK cannot be submitted for signing | `approveSubmission` step 3; no other endpoint writes sign-off records | Integration |
| 4. Editing a file of a Signed document | Section 4.2 step 4, section 4.3, section 4.4 | Integration |
| 5. CR on a BO | Section 5.10, section 5.12 | Evaluation suite |
| 6. Export DOCX, HTML in two languages | Section 5.8 | Integration |
| 7. Two connection methods; 0 secrets in the repo | Section 5.7, section 5.13; Gitleaks in CI | Contract with Claude Code |
| 8. Stopping an agent leaves no half-written files | Section 5.6, ending part | Integration |
| 9. Two language versions differ by one code | CHK-COR-06 in section 8 | Unit |
| 10. Numeric examples of BR-COR-21 to 24 | `truncate1` in section 5.3; cost in section 5.6 | Unit |
