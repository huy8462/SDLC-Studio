---
sdlc: 1
id: DDD-04
type: DDD
stage: 3
title: "DDD-04. Stage 4 pack: UI/UX design and prototype"
language: en
version: "0.3"
translationOf: DDD-04
sourceHashes:
  "1": 39e2e469a1b070126331685132f15aabf46e0ab9066be3d567e5a070a783eff5
  "2": c3ae16219e6c6c5978db615a61b62640b49a06b399546747174933c260f666d4
  "3": d9b62f2ece82f583f508745b253709d75ac2604ef1a0094b37ac1d835ccc8fe1
  "4": d5fae71e79a880da4ef88bec382121a62cf865c8c18b887a8c96a37031e75481
  "5": 2df034b3534ed4fa0a2c4f79b9927a4efc1b5d31b162857cd287d83c51de1325
  "6": e7c54f050124a821cacfc74b8d3bb97dda947cb6841e103bc23d988b904da553
  "7": 9c0dd342f9c8d6a90651bdc9d0388545dc00d893d0ac0053b60a21d4f2e8de3b
  "8": 21c3ba6981265dde088a0e1f53f5051b4b828346b582bcc0a288084d1bfcbc3c
  "9": cc68063ce4fcfecf29eba66ee19774f51272dc2d4b1eaf4d697b263d7939c6c9
  bang-ghi-nhan-thay-doi: b81ed344d743b5d9eb8e4c7d51a4ecd8fc1869cbfaeeda1056150e8a969ae82e
---
# DDD-04. Stage 4 pack: UI/UX design and prototype

| Attribute | Value |
|---|---|
| Document code | DDD-04 |
| Version | 0.3 |
| Status | Signed: signed off by the product owner on 29/11/2026; version 0.2 follows change request no. 4 (the five proposals of stage 4), approved by the product owner on 29/11/2026; version 0.3 records that the product owner settled Open item 33 on 29/11/2026 |
| Date created | 29/11/2026 |
| Parent document | [DDD overview](DDD-SDLC-Studio-tong-quan.vi.md) version 0.1 |
| Source SRS | [SRS-04](../SRS/SRS-04-thiet-ke-ui-ux-va-prototype.vi.md), version 0.2 |
| Component | CMP-24 (`packages/stages/s4`) |

## Change log

<!-- sdlc:changelog -->
| Old version | Date of change | Location of change | Description of change | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 29/11/2026 | Whole document | First draft prepared | The product owner signed the SRS set and requested the TSD and DDD | 0.1 |
| 0.1 | 29/11/2026 | Sections 2.1, 2.2, 3 (Screenshot), 5.3, 8 (CHK-S4-08, CHK-S4-09, CHK-S4-10) | The prototype may load two additional local files, `proto.js` and `strings.en.js`, to switch the language directly on the page; screenshots are regenerable evidence, and the repo stores only `index.yaml` and the screenshots of the default state; CHK-S4-10 compares after removing the trailing ", kèm …" part | Change request no. 4: the five proposals of stage 4 that the product owner approved when signing stage 4 on 29/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | Section 5.3 | Removed the pending-confirmation note on the severity level of accessibility violations | The product owner settled Open items 33, 34, 35 on 29/11/2026 | 0.3 |

## 1. Scope

This document designs CMP-24, implementing the 13 FRs of group S4, the 11 CHK-S4 checks, the 5 UCs from UC-14.1 to UC-14.5 and the stage 4 use of API-07.

## 2. Registration with the core

### 2.1. Stage files

Stage 4 has no long text document; the signed content of gate 4 is the set of files in `docs/UIUX/`:

| File | Content |
|---|---|
| `tokens.json` | The design token set in the Design Tokens format (groups `color`, `typography`, `spacing`) and the list of reusable components |
| `flows.yaml` | One screen flow per UC |
| `screens.yaml` | List of designs by (SCR, state) pair |
| `prototype/index.html` | Index page of the prototype |
| `prototype/<SCR>/<trạng thái>.html` | One file per (SCR, state) pair |
| `prototype/assets/tokens.css` | CSS variables generated from `tokens.json`; not edited by hand |
| `prototype/assets/proto.css` | Shared presentation styles of the prototype; uses only the variables of `tokens.css` |
| `prototype/assets/proto.js` | Shared local script: switches the display language directly on the page; makes no server calls |
| `prototype/assets/strings.en.js` | English strings of the prototype, generated from `strings.json`; not edited by hand |
| `uiux.<ngôn ngữ>.md` | Short explanatory document: design principles, SCR list, comment record; template `uiux@1` |

The prototype lives separately in `docs/UIUX/prototype` and is not copied as source code by stage 5 (FR-S4-13); the context pack of a TSK with a user interface points only to `tokens.json` and the screenshots.

### 2.2. Conventions for a screen file

Each file `prototype/<SCR>/<trạng thái>.html` is self-contained static HTML that loads only the four local files `../assets/tokens.css`, `../assets/proto.css`, `../assets/proto.js` and `../assets/strings.en.js`, loads no resources from the network and contains no code that calls a server. The two `.js` files only switch the display language directly on the page: they do not use `fetch`, `XMLHttpRequest` or `WebSocket` and do not read or write data outside the page; with JavaScript disabled the page still shows its full Vietnamese content. The `sandbox` frame serving the prototype (section 7 of the DDD overview) uses `allow-scripts` and does not have `allow-same-origin`. Mandatory conventions:

- Root element `<main data-scr="SCR-nn" data-state="<trạng thái>">` (FR-S4-06).
- Each field of the field table in the SRS is an element with `data-field="<tên trường của SRS>"` (FR-S4-04).
- Each element that navigates to another screen is an `<a data-action="<tên thao tác>" href="../<SCR đích>/<trạng thái>.html">` tag; the action name matches `FlowEdge.action`.
- Colours, font sizes and spacing use only the `var(--...)` variables of `tokens.css`; no literal values.
- Error messages in the `error` state are inside an element `data-err="<mã ERR>"`.

The SDLC Studio prototype viewer (SCR-50) embeds the file in an `iframe` with the `sandbox` attribute and shows the SCR code, the state and the viewport being viewed in the top bar (FR-S4-05, FR-S4-06).

### 2.3. Agents

| Type | Skill | Input | May write | Commit unit | Precondition |
|---|---|---|---|---|---|
| `tokens` | `skills/design-tokens` | SRS (UI NFRs), domain pack | `tokens.json`, `tokens.css` | Document | Gate 2 Signed |
| `compose` | `skills/screen-design` | SRS (UC, SCR, field tables, ERR), `tokens.json` | `flows.yaml`, `screens.yaml`, `prototype/`, `uiux.md` | SCR (all states of one SCR) | Design token set approved (ERR-S4-01) |
| `revise` | `skills/screen-revise` | Files of one SCR, instruction, related comments | Only `prototype/<SCR>/` and the row of that SCR in `screens.yaml` | Document | Same as `compose` |
| `review` | `skills/review-s4` | Screenshots at the submission commit, ERR table of the SRS; CHK-S4-09, CHK-S4-10 | `review.json` | (no commit) | Called by the gate engine |

## 3. Data model

### 3.1. Relationship diagram

<!-- sdlc:diagram type=er ref=DDD-04 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    TokensApproval }o--|| User : approvedBy
    ScreenFlow }o--o{ FlowEdge : edges
    DesignComment }o--|| User : author
    DesignTokens
    ScreenDesign
    Screenshot
    ScreenDesignView
    ScreenshotView
    A11yViolation
```
<!-- GEN:ER:END -->

### 3.2. Entities

<!-- GEN:ENTITIES:BEGIN -->
#### Design token set (`DesignTokens`)

Stored in: `docs/UIUX/tokens.json`, W3C Design Tokens format. Managing component: CMP-24.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `colors` | object | M | Unique names | Colours: name and value |
| `typography` | object | M | Unique names | Type styles: font, size, weight |
| `spacing` | object | M | Unique names | Spacing |
| `components` | list:string | M |  | Reusable components |

#### Design token approval (`TokensApproval`)

Stored in: `.sdlc/stages/S4/tokens-approval.yaml`. Managing component: CMP-24.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `approvedBy` | ref:User | M | Holds the Design lead signing role | Approver |
| `approvedAt` | datetime | M |  | Time |
| `tokensHash` | hash | M | If it differs from the current hash of `tokens.json`, the set returns to awaiting approval | Fingerprint of the approved content |

#### Screen flow (`ScreenFlow`)

Stored in: `docs/UIUX/flows.yaml`. Managing component: CMP-24.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `uc` | code | M | UC exists | UC code |
| `name` | string | O |  | UC name |
| `nodes` | list:code | M | Each node is an existing SCR | Nodes |
| `edges` | list:FlowEdge | M |  | Edges |

#### Screen flow edge (`FlowEdge`)

Stored in: Inside ScreenFlow. Managing component: CMP-24.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `from` | code | M | Belongs to nodes | Source node |
| `to` | code | M | Belongs to nodes | Target node |
| `action` | string | M |  | Screen navigation action |

#### Screen design (`ScreenDesign`)

Stored in: `docs/UIUX/screens.yaml`; HTML files in `docs/UIUX/prototype/`. Managing component: CMP-24.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `scr` | code | M |  | SCR code |
| `state` | string | M | default, loading, empty, error or role:<quyền>; at most 1 per (scr, state) pair | State |
| `file` | path | M | HTML file whose `data-scr` attribute equals the SCR code | Design file in the prototype |
| `fields` | list:string | M |  | Set of displayed fields |
| `noDataLoad` | boolean | M | Default false | "No data load" marker |
| `noDataLoadReason` | string | O | Required when noDataLoad is true | Reason |

#### Screenshot (`Screenshot`)

Stored in: `.sdlc/stages/S4/screenshots/index.yaml`; image files in the same folder. Managing component: CMP-24. Stage 8 uses the same schema in `.sdlc/stages/S8/screenshots/`.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `scr` | code | M |  | SCR code |
| `state` | string | O | Stage 4 | State |
| `viewport` | string | M |  | Viewport |
| `commit` | commit | O | Stage 4: commit of the prototype | Commit hash |
| `build` | string | O | Stage 8 | Build code |
| `uiLanguage` | enum[vi, en] | O | Stage 8 | UI language |
| `ug` | code | O | Stage 8 | UG section |
| `step` | integer | O | Stage 8 | Step of the UG section |
| `file` | path | M | PNG | Image file |
| `highlight` | object | O | x, y, width, height in pixels | Highlighted area |
| `takenAt` | datetime | M |  | Capture time |
| `environment` | string | O |  | Environment |

#### Screen design row (`ScreenDesignView`)

Stored in: Not stored; computed on read from `screens.yaml`, the prototype and the SRS. Managing component: CMP-24. One row of `listScreenDesigns`, made of `ScreenDesign` plus the parts computed at SCR level (change request no. 14, item 11).

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `scr` | code | M |  | SCR code |
| `state` | string | M |  | State |
| `file` | path | M |  | Design file in the prototype |
| `fields` | list:string | M |  | Set of displayed fields |
| `noDataLoad` | boolean | M |  | "No data load" marker |
| `noDataLoadReason` | string | O |  | Reason |
| `designed` | boolean | M |  | The row exists in `screens.yaml` |
| `fileExists` | boolean | M |  | The design file exists in the prototype |
| `name` | string | O | Absent for an SCR outside the SRS | Screen name per the SRS |
| `frCodes` | list:code | O |  | FRs of the screen per the SRS |
| `srsDocId` | string | O |  | SRS document that specifies the screen |
| `phase` | integer | O |  | Phase of the screen per the SRS |
| `designStatus` | enum[not_designed, missing_states, complete, field_mismatch] | M |  | Design status of the SCR |
| `requiredStates` | list:string | M | BR-S4-21; empty for an SCR outside the SRS | Required states |
| `missingStates` | list:string | M |  | Required states still missing |
| `missingFields` | list:string | M | BR-S4-03, for the default state | SRS fields not yet in the design |
| `extraFields` | list:string | M |  | Fields in the design that the SRS does not have |

#### Screenshot gallery row (`ScreenshotView`)

Stored in: Not stored; computed on read from the screenshot index and the cache folder. Managing component: CMP-24. One row of `listScreenshots`, made of a stage 4 `Screenshot` plus its source, whether it is current, and the file address (change request no. 14, item 11).

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `scr` | code | M |  | SCR code |
| `state` | string | O |  | State |
| `viewport` | string | M |  | Viewport |
| `commit` | commit | O |  | Prototype commit |
| `file` | path | M |  | Image file |
| `takenAt` | datetime | M |  | Time taken |
| `source` | enum[repo, cache] | M |  | Screenshot in the repo (default state) or in the cache folder |
| `current` | boolean | M | BR-S4-22 | The screenshot is still current |
| `url` | string | O | Relative path under /api/v1; absent when the index has no file | Image file address |

#### Accessibility violation (`A11yViolation`)

Stored in: `.sdlc/stages/S4/a11y/<mã commit ngắn>.yaml`. Managing component: CMP-24.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `scr` | code | M |  | SCR code |
| `state` | string | M |  | State |
| `rule` | string | M | axe-core rule ID | Rule |
| `impact` | enum[minor, moderate, serious, critical] | M | serious and critical are "severe" (BR-S4-24) | Level |
| `element` | string | M |  | Element |
| `commit` | commit | M |  | Commit hash |

#### Comment (`DesignComment`)

Stored in: `.sdlc/stages/S4/comments.yaml`. Managing component: CMP-24.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `id` | integer | M |  | Sequence number |
| `scr` | code | M |  | SCR code |
| `content` | text | M | 5..2,000 characters (ERR-S4-02) | Content |
| `author` | ref:User | M |  | Author |
| `at` | datetime | M |  | Time |
| `status` | enum[new, fixed, to_cr, wont_fix] | M |  | Status |
| `crCode` | string | O | Required when to_cr | CR code |
| `wontFixReason` | string | O | Required when wont_fix (ERR-S4-03) | Reason for not fixing |
<!-- GEN:ENTITIES:END -->

`Screenshot` is shared by stage 4 and stage 8; the attributes `build`, `uiLanguage`, `ug`, `step`, `highlight`, `environment` exist only in stage 8. The "viewport configuration" of SRS-04 is `Viewport` in `ProjectParams` (DDD-00).

## 4. States

<!-- sdlc:diagram type=state ref=Bộ quy chuẩn giao diện -->
```mermaid
stateDiagram-v2
    [*] --> ChuaDuyet: agent drafts tokens.json
    ChuaDuyet --> ChuaDuyet: author edits
    ChuaDuyet --> DaDuyet: design lead approves
    DaDuyet --> ChuaDuyet: tokens.json edited after approval
```

<!-- sdlc:diagram type=state ref=Thiết kế màn hình -->
```mermaid
stateDiagram-v2
    [*] --> ChuaThietKe: SCR exists in the SRS
    ChuaThietKe --> ThieuTrangThai: at least one state file exists
    ThieuTrangThai --> DuTrangThai: full state set of BR-S4-21
    DuTrangThai --> LechTruong: field set differs from the SRS field table
    LechTruong --> DuTrangThai: design fixed, or a CR on the SRS is re-signed
    DuTrangThai --> ThieuTrangThai: SRS adds a permission level for the SCR
```

<!-- sdlc:diagram type=state ref=Nhận xét -->
```mermaid
stateDiagram-v2
    [*] --> Moi: user writes a comment
    Moi --> DaSua: author confirms it is fixed
    Moi --> ThanhCR: comment requires an SRS change, CR created
    Moi --> KhongSua: reason of 5 to 1,000 characters given
```

The design token set is Approved when `TokensApproval.tokensHash` equals the hash of the current `tokens.json`. The design state of an SCR is a value computed from `screens.yaml`, the files in `prototype/` and the SRS.

## 5. Rules and algorithms

### 5.1. Required states of an SCR (BR-S4-21)

`requiredStates(scr)`: the 4 common states `default`, `loading`, `empty`, `error`, plus one `role-<tên quyền>` state for each permission level listed in the "Permission" column of the SCR in the SRS (split by semicolons). An SCR marked `noDataLoad` with a reason in `screens.yaml` drops `loading` and `empty`. Only SCRs whose phase is less than or equal to the current phase are considered.

### 5.2. Field set comparison (FR-S4-04, BR-S4-03)

`fieldDiff(scr)`: set A is the "Field" column of the SCR's field table in the SRS; set B is the `data-field` values in the `default` state file. Names are compared after normalisation (leading and trailing whitespace removed, case-insensitive). Returns `missing = A \ B` and `extra = B \ A`. If the SCR has no field table in the SRS, A is empty and every `data-field` is extra.

### 5.3. Screenshots and accessibility checks (FR-S4-07, FR-S4-08)

`captureScreens(screens?)`: the server serves `prototype/` at the current content commit at `http://127.0.0.1:<cổng>/prototype/<projectId>/`. For each (SCR, state) pair and each `Viewport`: call `browser.run` of CMP-19 with `job = screenshot`, then `job = a11y` once per pair at the first viewport. Screenshots are saved at `.sdlc/stages/S4/screenshots/<SCR>/<trạng thái>@<tên kích thước>.png`; `index.yaml` records `commit` as the latest commit touching the folder `prototype/<SCR>/` or `tokens.json`. A page that cannot be opened within 30 seconds: ERR-S4-04 for that pair, and the other pairs still run. Accessibility results are written to `.sdlc/stages/S4/a11y/<commit>.yaml`.

Screenshots are regenerable evidence (BR-S4-22). `captureScreens` writes to the repo, in a single commit, `index.yaml` and the image files of the `default` state at every `Viewport`. Screenshots of the other states are written to a cache folder outside the repo, `<thư mục dữ liệu của bản cài đặt>/cache/<projectId>/s4/screenshots/<commit>/<SCR>/<trạng thái>@<tên kích thước>.png`; `listScreenshots` and the review agent read from there, and when the cache folder has no screenshots for the current content commit, CMP-24 recaptures them before returning results. Deleting the cache folder does not change the gate result.

Number of screenshots an SCR needs in the repo under BR-S4-22: the number of `Viewport`s. A screenshot counts when it has a row in `index.yaml` with `state = default`, the image file exists and `Screenshot.commit` equals the latest commit touching the files of that screen. SRS example: 6 states × 2 viewports means the repo needs 2 screenshots, and the full set of 12 screenshots is recaptured when needed.

Severity under BR-S4-24: the axe-core `impact` is `critical` or `serious` (settled by the product owner on 29/11/2026, Open item 33 closed).

### 5.4. Clickable flow check (CHK-S4-04)

For each `ScreenFlow`: find the path from the first node to the last node following the edge order; build a step list that does `open` on the page of the first node in the `default` state, then for each edge does `click` on `a[data-action="<action>"]` and `wait` for the element `main[data-scr="<SCR đích>"]`. Run through `browser.run` with `job = script`, waiting at most 10 seconds per step. Results are written to `.sdlc/stages/S4/flows/<commit>.yaml`. This is external data of the CHK (section 6.2 of the DDD overview).

### 5.5. Values outside the design token set (CHK-S4-05)

Parse each HTML file of the prototype and the inline CSS (library `postcss`): every declaration of a colour property (`color`, `background*`, `border*`, `fill`, `stroke`, `box-shadow`), a font size property (`font-size`, `font`, `line-height`) or a spacing property (`margin*`, `padding*`, `gap`) must have a value of `var(--<tên>)` with a name present in `tokens.json`, or one of `0`, `auto`, `inherit`, `transparent`, `currentColor`. Any other value is a violation, reported with file, line and value.

### 5.6. Comments (FR-S4-09)

`addDesignComment`: content shorter than 5 characters after trimming whitespace: ERR-S4-02. `resolveDesignComment`: `wont_fix` requires a `wontFixReason` of 5 to 1,000 characters (ERR-S4-03, BR-S4-23); `to_cr` requires the `crCode` of an existing CR. Comments are stored in `.sdlc/stages/S4/comments.yaml`; the comment record in `uiux.md` is generated from this file on submission to the gate.

### 5.7. Revising a screen (FR-S4-10)

`reviseScreen(scr, instruction)` calls `startRun` with the `revise` agent and a write scope of `docs/UIUX/prototype/<scr>/` together with `screens.yaml`. `commitUnit` additionally checks: `tokens.json` and `tokens.css` are unchanged; in `screens.yaml` only the rows whose `scr` equals the selected SCR have changed. Violation: the unit is rejected with ERR-S4-05.

### 5.8. Importing designs from external tools (FR-S4-11, Phase 4)

`importDesign` accepts an archive containing HTML files following the conventions in section 2.2 and `screens.yaml`; checks the conventions; writes into `prototype/` in one commit. The exchange format with each specific design tool will be specified by a CR when Phase 4 arrives.

### 5.9. Specific permissions

| Action | Permission |
|---|---|
| Approve the design token set | Signer holding the Design lead signing role of gate 4 |
| Capture screenshots, revise screens, handle comments | Author |
| Write comments | All permissions |

## 6. Endpoints

<!-- GEN:ENDPOINTS:BEGIN -->
| Method and path | Operation | Description | SCR | FR | CMP | Input | Output | Error codes |
|---|---|---|---|---|---|---|---|---|
| **Stage 4** | | | | | | | | |
| `GET /projects/{projectId}/s4/tokens` | `getDesignTokens` | Design token set and approval status | SCR-47 | FR-S4-01 | CMP-24 |  | `{tokens:DesignTokens!, approval:TokensApproval}` |  |
| `POST /projects/{projectId}/s4/tokens/approve` | `approveDesignTokens` | Approve the design token set | SCR-47 | FR-S4-12 | CMP-24 |  | `TokensApproval` | ERR-PRJ-05 |
| `GET /projects/{projectId}/s4/flows` | `listScreenFlows` | Screen flows by UC | SCR-48 | FR-S4-02 | CMP-24 |  | `ScreenFlow[]` |  |
| `GET /projects/{projectId}/s4/screens` | `listScreenDesigns` | SCRs, design states and field differences from the SRS | SCR-49 | FR-S4-03, FR-S4-04, FR-S4-06 | CMP-24 |  | `ScreenDesignView[]` |  |
| `POST /projects/{projectId}/s4/screens/{scr}/revise` | `reviseScreen` | Ask the agent to revise one screen | SCR-50 | FR-S4-10 | CMP-24 | `{instruction:text!}` | `AgentRun` | ERR-S4-01, ERR-S4-05, ERR-AIC-01, ERR-AIC-06 |
| `POST /projects/{projectId}/s4/capture` | `captureScreens` | Capture screenshots and run accessibility checks for all SCRs | SCR-51, SCR-52 | FR-S4-07, FR-S4-08 | CMP-24 | `{screens:list:string}` | `{screenshots:list:Screenshot!, violations:list:A11yViolation!}` | ERR-S4-04, ERR-AIC-06 |
| `GET /projects/{projectId}/s4/screenshots` | `listScreenshots` | Screenshot gallery | SCR-51 | FR-S4-07 | CMP-24 | `{scr:string, capture:boolean}` | `ScreenshotView[]` |  |
| `GET /projects/{projectId}/s4/a11y` | `listA11yViolations` | Latest accessibility check results | SCR-52 | FR-S4-08 | CMP-24 |  | `A11yViolation[]` |  |
| `GET /projects/{projectId}/s4/comments` | `listDesignComments` | Comments on the prototype | SCR-50 | FR-S4-09 | CMP-24 | `{scr:string, status:string}` | `DesignComment[]` |  |
| `POST /projects/{projectId}/s4/comments` | `addDesignComment` | Write a comment on one screen | SCR-50 | FR-S4-09 | CMP-24 | `{scr:code!, content:text!}` | `DesignComment` | ERR-S4-02 |
| `PUT /projects/{projectId}/s4/comments/{commentId}` | `resolveDesignComment` | Choose how to handle a comment | SCR-50 | FR-S4-09 | CMP-24 | `{status:enum[fixed, to_cr, wont_fix]!, crCode:string, wontFixReason:string}` | `DesignComment` | ERR-S4-03 |
| `POST /projects/{projectId}/s4/import` | `importDesign` | Import designs from an external tool (Phase 4) | SCR-49 | FR-S4-11 | CMP-24 | `file` | `ScreenDesign[]` | ERR-PUB-02 |
<!-- GEN:ENDPOINTS:END -->

## 7. Sequence diagrams

<!-- sdlc:diagram type=sequence ref=UC-14.1 -->
```mermaid
sequenceDiagram
    actor ND as Author
    actor TK as Design lead
    ND->>Web: Click draft design token set on SCR-06
    Web->>API: startRun(stage 4, tokens)
    API->>CMP06: startRun
    CMP06->>CMP02: commit tokens.json and tokens.css
    TK->>Web: View on SCR-47
    Web->>API: getDesignTokens
    TK->>Web: Click approve
    Web->>API: approveDesignTokens
    API->>CMP24: check signing role (ERR-PRJ-05), check unique names in each group
    CMP24->>CMP02: commit tokens-approval.yaml with tokensHash
```

<!-- sdlc:diagram type=sequence ref=UC-14.2 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Click design screens on SCR-06
    Web->>API: startRun(stage 4, compose)
    API->>CMP06: startRun
    CMP06->>CMP24: precondition
    alt design token set not approved
        CMP24-->>API: ERR-S4-01
    else
        CMP06->>CMP07: runSession
        CMP06->>CMP02: commit flows.yaml
        loop each SCR
            CMP06->>CMP24: check screen file conventions, values within the design token set
            CMP06->>CMP02: commit the SCR folder and screens.yaml
        end
    end
    ND->>Web: Open SCR-48, SCR-49
    Web->>API: listScreenFlows, listScreenDesigns
    API->>CMP24: requiredStates and fieldDiff for each SCR
```

<!-- sdlc:diagram type=sequence ref=UC-14.3 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Click capture and check on SCR-51
    Web->>API: captureScreens
    API->>CMP24: captureScreens
    loop each SCR, state, viewport
        CMP24->>CMP19: browser.run(screenshot)
        alt page cannot be opened within 30 seconds
            CMP19-->>CMP24: ERR-S4-04 for this pair
        else
            CMP19-->>CMP24: image file
        end
    end
    loop each SCR, state
        CMP24->>CMP19: browser.run(a11y)
        CMP19-->>CMP24: violations by rule, level, element
    end
    CMP24->>CMP02: commit index.yaml, screenshots, a11y by commit
    CMP24-->>API: screenshots and violations
    Web-->>ND: SCR-51, SCR-52
```

<!-- sdlc:diagram type=sequence ref=UC-14.4 -->
```mermaid
sequenceDiagram
    actor ND as User
    actor NS as Author
    ND->>Web: Open the prototype on SCR-50, click through the flow
    Web->>API: load static files of the prototype
    ND->>Web: Write a comment on a screen
    Web->>API: addDesignComment(scr, content)
    API->>CMP24: check length (ERR-S4-02)
    CMP24->>CMP02: commit comments.yaml
    NS->>Web: Choose how to handle it
    Web->>API: resolveDesignComment
    API->>CMP24: check reason for Won't fix (ERR-S4-03), check CR code for To CR
    CMP24->>CMP02: commit
```

<!-- sdlc:diagram type=sequence ref=UC-14.5 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: On SCR-50, enter a request to revise one screen
    Web->>API: reviseScreen(scr, instruction)
    API->>CMP24: reviseScreen
    CMP24->>CMP06: startRun(revise) with the write scope of one SCR
    CMP06->>CMP07: runSession
    CMP06->>CMP06: check tokens unchanged, other screens unchanged
    alt edits outside the scope
        CMP06->>CMP06: reject the unit, record ERR-S4-05
    else
        CMP06->>CMP02: commit (1 commit)
    end
    CMP06-->>Web: result
    Note over CMP24: Old screenshots of the SCR no longer count; recapture before submitting
```

## 8. Implementing the CHK-S4 checks

| Code | Type | Implementation |
|---|---|---|
| CHK-S4-01 | Blocking | Each SCR in the current phase: has a file `prototype/<SCR>/<trạng thái>.html` for every state of `requiredStates` |
| CHK-S4-02 | Blocking | Each screen file has a `data-scr` that is an SCR code declared in the SRS, and that SCR links up to at least one FR |
| CHK-S4-03 | Blocking | `fieldDiff(scr)` is empty for every SCR |
| CHK-S4-04 | Blocking | Requires `flows` data. Every step of every flow passes on the current content commit |
| CHK-S4-05 | Blocking | Section 5.5 finds no violations; `tokens.css` equals the output generated from `tokens.json`; the design token set is Approved |
| CHK-S4-06 | Blocking | Requires `a11y` data. The result file of the current content commit has no `critical` or `serious` violations |
| CHK-S4-07 | Blocking | No `DesignComment` with `status = new` |
| CHK-S4-08 | Blocking | For each SCR: the number of `default` state screenshots counted in the repo equals the required number under section 5.3 |
| CHK-S4-09 | Flag | Before running, CMP-24 recaptures into the cache folder the screenshots of every state at the submission commit (section 5.3). The review agent receives each screenshot and raises a flag when it sees overflowing text, overlapping elements or clipped content |
| CHK-S4-10 | Flag | For each `data-err` element: the element text equals the "User message" column of that ERR code in the SRS, after removing the trailing part matching the expression `,\s*kèm .*$` and normalising whitespace. Accompanying data (file name, port number, CR code) is shown in a separate element immediately after the `data-err` element |
| CHK-S4-11 | Statistics | Number of SCRs, number of designs, number of screenshots, number of accessibility violations by level, number of comments by status |

## 9. API-07 integration

Stage 4 calls `browser.run` with three job types: `screenshot`, `a11y`, `script`. Addresses always belong to `127.0.0.1` of the installation, so the allowed target list contains only that origin. The timeout is 30 seconds per page open and 10 seconds per step; no retries. The prototype contains only sample data that the agent writes into the HTML (NFR-02); the skill forbids copying real data from stage 1 attachments.
