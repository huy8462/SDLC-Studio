---
sdlc: 1
id: DDD-08
type: DDD
stage: 3
title: "DDD-08. Stage 8 pack: operations documentation and user guide"
language: en
version: "0.2"
translationOf: DDD-08
sourceHashes:
  "1": 1a296d5e3c2defc19e418b4d1e8c2475019c37841538efe7cf7c8822a94a0dc8
  "2": 929c7897226a6df8beaeac5c3524d1ed1ac088d50480895c70a3281da1086681
  "3": f49dd41d5072326ffaf18e448c6dccc38d47740dae935f8ef4ecc6eb6d5be70d
  "4": 91192c5fcceeb3cafe515eeebc10af6e34f6e96ddd6facc1fe0a4436231663d0
  "5": 1e5ab84dc5b05a13f311cdc1a3b03840f2e3f2356aeadf7880828cd4c5edfb15
  "6": c11b0c1bafc0e5607410485c71ccf78c14b634002b950d40748a1321e67d5f30
  "7": 9cf0ea5353d63990231e3d38ce434474e1d53e10ff1b363ff7fd1071c09c906e
  "8": 58ddf181c038258a8342c3e00cdd4a0a3b4638ab51ea97b62f281b6498e0ac31
  "9": d6dd9b951d133a686f7c1412d147c1bad9a863eefdea1e810a94dbd1db67972b
  bang-ghi-nhan-thay-doi: 066e1cd27984ea4a9add9832a2ee9546f31745a32028639886dd7b493fd172fa
---
# DDD-08. Stage 8 pack: operations documentation and user guide

| Attribute | Value |
|---|---|
| Document code | DDD-08 |
| Version | 0.2 |
| Status | Signed: the product owner signed it off on 29/11/2026. Version 0.2 follows change request no. 8 (content fixes for traceability violations), approved by the product owner on 29/11/2026 |
| Date created | 29/11/2026 |
| Parent document | [DDD overview](DDD-SDLC-Studio-tong-quan.vi.md) version 0.1 |
| Source SRS | [SRS-08](../SRS/SRS-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md), signed on 28/11/2026 |
| Component | CMP-28 (`packages/stages/s8`) |

## Change log

<!-- sdlc:changelog -->
| Old version | Date of change | Location of change | Description of change | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 29/11/2026 | Whole document | First draft prepared | The product owner signed the SRS set and requested the TSD and DDD | 0.1 |
| 0.1 | 29/11/2026 | Section 5.4 | Example codes placed in backticks | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 0.2 |

## 1. Scope

This document designs CMP-28, implementing the 17 FRs of group S8, the 10 CHK-S8 checks, the 5 UCs from UC-18.1 to UC-18.5 and the stage 8 use of API-07. Stage 8 opens together with stage 7 when gate 6 is Signed, and gate 8 must be Signed before submission to gate 7 (BR-COR-25). Building of the pack starts in Phase 4.

## 2. Registration with the core

### 2.1. Document types

| Type | File | Template | Declared code |
|---|---|---|---|
| Operations documentation | `docs/OPS/van-hanh.<ngôn ngữ>.md` | `ops@1`, the 8 fixed sections of FR-S8-01 | OPS |
| User guide | `docs/UG/huong-dan-<vai trò>.<ngôn ngữ>.md`, one file per user role (FR-S8-07) | `ug@1` | UG |
| Release notes | `docs/OPS/release-notes/REL-<phiên bản>.<ngôn ngữ>.md` | `release-notes@1`, the 4 parts of FR-S8-10 | (none; references FR, DEF) |

Data files: `docs/OPS/_data/alerts.yaml`; `docs/UG/_data/capture/<mã UG>.yaml` (the capture script of each UG item); `docs/UG/images/<REL>/<ngôn ngữ>/<mã UG>-<bước>.png` (images used in the guide, part of the signed content). The records are in `.sdlc/stages/S8/`: `trials/`, `updates/`, `screenshots/index.yaml`, `screenshots/failures.yaml`.

### 2.2. The two signing groups of gate 8 (FR-S8-17)

Gate 8 has two signing roles in `GateConfig.signRoles`: Operations (signs the operations documentation and release notes) and Product owner (signs the user guide). The core requires both records on the same submission (BR-COR-26). The pack declares `documentTypes[].signRole` so that SCR-11 shows each signer only the documents and flagged points of their group; the signing record still lists all documents of the submission.

### 2.3. Agents

| Type | Skill | Input | May write | Commit unit | Precondition |
|---|---|---|---|---|---|
| `compose-ops` | `skills/ops-docs` | TSD (CMP, deployment), infrastructure description, `alerts.yaml`, rollback plan | Operations documentation | Section | Gate 6 Signed |
| `compose-ug` | `skills/user-guide` | SRS (UC, SCR, ERR marked for end users), captured images | User guide, `capture/<UG>.yaml` | UG item | Gate 6 Signed |
| `release-notes` | `skills/release-notes` | REL (FR, DEF), SRS, DEF | Release notes of the REL in both languages | Document | The project has at least one REL (ERR-S8-07) |
| `review` | `skills/review-s8` | Documents and images at the commit of the submission; CHK-S8-08, CHK-S8-09 | `review.json` | (no commit) | Called by the gate engine |

The two compose agents of stage 8 write to two different folders, but the rule "one compose agent per stage" (BR-COR-27) still applies: they run one after the other.

## 3. Data model

### 3.1. Relationship diagram

<!-- sdlc:diagram type=er ref=DDD-08 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    Alert
    TrialRun
    ErrorHelp
    ReleaseNotes
    UpdateItem
    CaptureStepFailure
```
<!-- GEN:ER:END -->

### 3.2. Entities

<!-- GEN:ENTITIES:BEGIN -->
#### Alert (`Alert`)

Stored in: `docs/OPS/_data/alerts.yaml`. Managing component: CMP-28.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `name` | string | M | Unique within the project (ERR-S8-01) | Name |
| `meaning` | text | M |  | Meaning |
| `level` | enum[info, warning, critical] | M |  | Level |
| `emitter` | string | M |  | Emitting source |
| `cmp` | code | O |  | Related CMP |
| `ops` | code | O | If missing, CHK-S8-03 fails | Handling OPS item |

#### Trial run result (`TrialRun`)

Stored in: `.sdlc/stages/S8/trials/<số>.yaml`. Managing component: CMP-28. Not editable, not deletable.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `ops` | code | M | An OPS item of the procedure type | OPS item |
| `contentHash` | hash | M | Hash of the item content at the time of the trial run (BR-S8-21) | Content hash |
| `runBy` | string | M |  | Run by |
| `date` | date | M |  | Date |
| `environment` | string | M | Not production (ERR-S8-02) | Environment |
| `build` | string | M |  | Build |
| `passed` | boolean | M |  | Result |
| `note` | string | O |  | Note |

#### Error help item (`ErrorHelp`)

Stored in: the `declares=UGERR` table in `docs/UG/*.md`. Managing component: CMP-28.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `err` | code | M | An ERR marked as shown to end users; exactly 1 item per ERR | ERR code |
| `message` | string | M |  | Message |
| `cause` | text | M |  | Cause |
| `fix` | text | M |  | Resolution |
| `ug` | code | M |  | Containing UG item |

#### Release notes (`ReleaseNotes`)

Stored in: `docs/OPS/release-notes/REL-<phiên bản>.<ngôn ngữ>.md`. Managing component: CMP-28.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `rel` | code | M |  | REL |
| `language` | enum[vi, en] | M | 1 version per language for each REL | Language |
| `frCodes` | list:code | M |  | FRs mentioned |
| `defCodes` | list:code | M |  | DEFs mentioned |

#### Item to update (`UpdateItem`)

Stored in: `.sdlc/stages/S8/updates/<REL>.yaml`. Managing component: CMP-28.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `rel` | code | M |  | REL |
| `target` | code | M | An OPS or UG item | Item |
| `cause` | list:string | M | Changed SCR, FR or CMP codes or alert names | Reason |
| `status` | enum[pending, updated, no_change] | M |  | Status |
| `noChangeReason` | string | O | Required when no_change | Reason no change is needed |

#### Step that could not be captured (`CaptureStepFailure`)

Stored in: `.sdlc/stages/S8/screenshots/failures.yaml`. Managing component: CMP-28.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `ug` | code | M |  | UG item |
| `step` | integer | M |  | Step |
| `build` | string | M |  | Build |
| `uiLanguage` | enum[vi, en] | M |  | Interface language |
| `error` | string | M | ERR-S8-05 with the browser message | Error |
<!-- GEN:ENTITIES:END -->

Stage 8 screenshots use the `Screenshot` entity of DDD-04 with the attributes `build`, `uiLanguage`, `ug`, `step`, `highlight`, `environment`.

### 3.3. Data held in the text

OPS item: `<!-- sdlc:item code=OPS-nn -->` before the heading, with an attribute table (type: procedure or reference; applicability condition; related CMP; related alerts), a step table after `<!-- sdlc:steps -->` (sequence number; action or command; expected result) and a rollback step table after `<!-- sdlc:rollback -->`. Each OPS item sits under one of the 8 level-2 sections of the template.

UG item: `<!-- sdlc:item code=UG-nn -->` before the heading, with an attribute table (UC; applicable roles; purpose; preconditions; related SCRs and FRs) and a step table (sequence number; action; SCR; image). The image column records the relative path to the image file for that language.

Error help item: the table after `<!-- sdlc:table declares=UGERR -->` in the user guide, with the columns: ERR code; message; cause; resolution. `UGERR` is a type that issues no codes; its key is the ERR code.

Content hash of an OPS item: SHA-256 of the text from the `sdlc:item` directive to the end of the declaration region, after trailing whitespace is removed from each line (FR-S8-15).

## 4. States

<!-- sdlc:diagram type=state ref=Mục OPS -->
```mermaid
stateDiagram-v2
    [*] --> ChuaChayThu: procedure-type item composed
    ChuaChayThu --> DaChayThuDat: latest trial run result Passed, hash matches current content
    ChuaChayThu --> ChayThuKhongDat: latest trial run result Failed
    ChayThuKhongDat --> DaChayThuDat: trial run repeated, Passed
    DaChayThuDat --> CanChayThuLai: item content changed, hash differs
    CanChayThuLai --> DaChayThuDat: trial run repeated on new content, Passed
    CanChayThuLai --> ChayThuKhongDat: trial run repeated, Failed
```

<!-- sdlc:diagram type=state ref=Mục cần cập nhật -->
```mermaid
stateDiagram-v2
    [*] --> ChuaCapNhat: a new REL puts the OPS or UG item in the changed list
    ChuaCapNhat --> DaCapNhat: item content changed after the REL was created
    ChuaCapNhat --> KhongCanDoi: author confirms with a reason
```

The state of an OPS item is a value computed under BR-S8-21 from `TrialRun` and the current content. Reference-type items have no trial run lifecycle. `UpdateItem.status` is stored; the system proposes the change to `updated` when the item hash differs from the hash at the time the list was created, and the author confirms it.

## 5. Rules and algorithms

### 5.1. OPS items and alerts (FR-S8-01 to FR-S8-03, FR-S8-14)

`checkOpsDocs` returns violations for: a procedure-type item with no steps or no rollback steps (ERR-S8-08); a step of a procedure-type item whose action column is only a general description, with no command in inline code and no named screen and button (FR-S8-14, checked by the condition: the action column has at least one inline code span or one string in double quotes); a document with a string that matches a secret pattern through Gitleaks (ERR-S8-06). `saveSection` on the operations documentation and `commitUnit` of `compose-ops` call the same function and refuse to save when ERR-S8-06 or ERR-S8-08 is present.

`addAlert`, `saveAlert`: the name is unique within the project after normalising case and whitespace (ERR-S8-01); `ops`, if given, must be an existing OPS code; `cmp`, if given, must be an existing CMP.

### 5.2. Runbook trial runs (FR-S8-04, FR-S8-15, BR-S8-21)

`addTrialRun`: an environment with `isProduction` gives ERR-S8-02. The system records `contentHash` as the current hash of the OPS item and `runBy` as the caller. Records are not edited or deleted; a repeated run writes a new record.

`trialValid(ops)`: the record with the latest `date` (on the same day, the highest sequence number) has `passed` true and `contentHash` equal to the current hash of the item. `listTrialRuns` returns each record with a "hash out of date" flag.

### 5.3. User guide and coverage (FR-S8-05 to FR-S8-07, FR-S8-16, BR-S8-24)

`getUgCoverage`:

- SCRs for end users: SCRs of the SRS whose phase is less than or equal to the current phase and that are not marked "internal screen". `missingScreens` are those SCRs that do not appear in the SCR column of any step in any UG item.
- ERRs shown to end users: ERRs marked in the "Shown to end users" column of the ERR table. `missingErrors` are those ERRs that have no row in the `UGERR` table, or that have a row whose cause column or resolution column is empty. An ERR with two rows is a violation.
- Each UG item must record at least one SCR and one FR, and one existing UC.

The current SRS set of SDLC Studio does not yet have the "internal screen" column and the "shown to end users" column in every table; when a column is absent, every SCR is treated as being for end users, and every ERR with a non-empty "Message to the user" column is treated as shown to end users.

### 5.4. Capturing images from the build (FR-S8-08, FR-S8-09, FR-S8-13, BR-S8-23, BR-S8-26)

`captureGuideScreens(rel, environment, ugCodes?)`, checked in order:

1. The environment has `isProduction`, or does not have `usesSampleData`: ERR-S8-03. There are no exceptions and no bypass parameter.
2. The build running on the environment: call `GET <address>/api/v1/session` (for other products: the version check address declared in `environments.yaml`) and compare the `version` field with `Release.build`. Different: ERR-S8-04.
3. For each UG item and each interface language of the product: call `browser.run` with the script `capture/<UG>.yaml`, a window size of 1440 x 900, `uiLanguage`, and the `accountRef` of the applicable role. Each step with `capture: true` gives a PNG image and the box coordinates of the element acted on.
4. A step that cannot be performed within 30 seconds: retry once; if it still fails, record a `CaptureStepFailure` with ERR-S8-05 and continue with the next step of another item; the remaining steps of that item are skipped.
5. Region highlighting: draw a frame and the step number on a copy of the image at the box coordinates (the `sharp` library), saved to `docs/UG/images/<REL>/<ngôn ngữ>/`; the original image and `highlight` are saved to `.sdlc/stages/S8/screenshots/`.
6. One commit for the images, the index and the list of failed steps.

Number of images required under BR-S8-26: each step with an image in a UG item needs exactly `n` images, where `n` is the number of interface languages, with the same `build`. SRS example: 2 languages, item `UG-03` has 4 steps with images: 8 images are needed.

### 5.5. Release notes (FR-S8-10, BR-S8-25)

`composeReleaseNotes(rel)`: if the project has no REL yet: ERR-S8-07. The agent receives the `frCodes` and `defCodes` lists of the REL and writes the 4 parts of the template. `commitUnit` checks coverage: each FR code and each DEF code of the REL appears at least once in the file; if any is missing, the unit is rejected and the missing codes are named. `ReleaseNotes.frCodes` and `defCodes` are the codes found in the file. SRS example: a REL with 5 FRs and 3 DEFs, release notes mentioning 5 FRs and 2 DEFs: fails, 1 DEF missing.

### 5.6. Items to update per REL (FR-S8-11, BR-S8-22)

When `createRelease` of CMP-27 records a new REL, CMP-28 creates `updates/<REL>.yaml`:

1. Changed list: the FRs of the REL; the SCRs linked up to those FRs, plus the SCRs whose declaration region in the SRS differs between the commit of the previous REL and the current commit; the CMPs assigned those FRs; the alerts whose content changed since the previous REL.
2. A UG item needs updating when the SCR column of a step, or the related SCR and FR row, has a code in the changed list.
3. An OPS item needs updating when its related CMP or related alert is in the changed list.
4. Each item becomes an `UpdateItem` with `cause` set to the causing codes and `status = pending`.

`resolveUpdateItem`: `no_change` requires a `noChangeReason` of 5 to 500 characters; `updated` is accepted only when the item hash differs from the hash at the time the list was created. For an `updated` UG item with steps leading to an SCR in the changed list, the images of those steps must be recaptured on the build of the REL (CHK-S8-04). First REL of the project: all OPS and UG items are treated as new, and the list is empty.

### 5.7. Publishing the user guide (FR-S8-12)

Uses the core publisher: HTML embeds images as inline data so that one file is self-contained; DOCX embeds PNG images with a maximum width equal to the width of the print area. Images are taken in the language of the publication.

### 5.8. Specific permissions

| Operation | Permission |
|---|---|
| Compose documents, capture images, compose release notes, resolve items to update | Author |
| Declare alerts, record trial run results | Signer holding the Operations signing role of gate 8 |

## 6. Endpoints

<!-- GEN:ENDPOINTS:BEGIN -->
| Method and path | Operation | Description | SCR | FR | CMP | Input | Output | Error codes |
|---|---|---|---|---|---|---|---|---|
| **Stage 8** | | | | | | | | |
| `GET /projects/{projectId}/s8/alerts` | `listAlerts` | Alerts and handling items | SCR-75 | FR-S8-03 | CMP-28 |  | `Alert[]` |  |
| `POST /projects/{projectId}/s8/alerts` | `addAlert` | Declare an alert | SCR-75 | FR-S8-03 | CMP-28 | `{name:string!, meaning:text!, level:enum[info, warning, critical]!, emitter:string, cmp:code, ops:code}` | `Alert` | ERR-S8-01 |
| `PUT /projects/{projectId}/s8/alerts/{alertId}` | `saveAlert` | Edit an alert, attach the handling OPS item | SCR-75 | FR-S8-03 | CMP-28 | `{name:string!, meaning:text!, level:enum[info, warning, critical]!, emitter:string, cmp:code, ops:code}` | `Alert` | ERR-S8-01 |
| `GET /projects/{projectId}/s8/ops-check` | `checkOpsDocs` | Check OPS items: steps, rollback steps, secret information | SCR-74 | FR-S8-01, FR-S8-02, FR-S8-14 | CMP-28 |  | `{violations:list:Violation!}` | ERR-S8-06, ERR-S8-08 |
| `GET /projects/{projectId}/s8/trials` | `listTrialRuns` | Runbook trial run results and items with an out-of-date hash | SCR-76 | FR-S8-04, FR-S8-15 | CMP-28 | `{opsCode:string}` | `TrialRun[]` |  |
| `POST /projects/{projectId}/s8/trials` | `addTrialRun` | Record the trial run result of a runbook item | SCR-76 | FR-S8-04, FR-S8-15 | CMP-28 | `{ops:code!, environment:string!, build:string!, date:date!, passed:boolean!, note:string}` | `TrialRun` | ERR-S8-02 |
| `GET /projects/{projectId}/s8/ug-coverage` | `getUgCoverage` | SCRs and ERRs for end users without a UG item | SCR-77 | FR-S8-05, FR-S8-06, FR-S8-07, FR-S8-16 | CMP-28 |  | `{missingScreens:list:string!, missingErrors:list:string!, errorHelp:list:ErrorHelp!}` |  |
| `POST /projects/{projectId}/s8/capture` | `captureGuideScreens` | Capture screenshots from the build for the user guide | SCR-78 | FR-S8-08, FR-S8-09, FR-S8-13 | CMP-28 | `{rel:string!, environment:string!, ugCodes:list:string}` | `{screenshots:list:Screenshot!, failures:list:CaptureStepFailure!}` | ERR-S8-03..05 |
| `GET /projects/{projectId}/s8/screenshots` | `listGuideScreenshots` | Image library of the user guide | SCR-78 | FR-S8-08 | CMP-28 | `{rel:string}` | `Screenshot[]` |  |
| `POST /projects/{projectId}/s8/release-notes/{rel}` | `composeReleaseNotes` | Run the release notes compose agent for a REL | SCR-79 | FR-S8-10 | CMP-28 |  | `AgentRun` | ERR-S8-07, ERR-AIC-01 |
| `GET /projects/{projectId}/s8/release-notes/{rel}` | `getReleaseNotes` | Release notes of a REL | SCR-79 | FR-S8-10 | CMP-28 | `{language:enum[vi, en]}` | `ReleaseNotes` |  |
| `GET /projects/{projectId}/s8/updates/{rel}` | `listUpdateItems` | OPS and UG items that must be updated for a new REL | SCR-80 | FR-S8-11 | CMP-28 |  | `UpdateItem[]` |  |
| `PUT /projects/{projectId}/s8/updates/{rel}/{itemId}` | `resolveUpdateItem` | Mark an item as updated, or as needing no update with a reason | SCR-80 | FR-S8-11 | CMP-28 | `{status:enum[updated, no_change]!, noChangeReason:string}` | `UpdateItem` |  |
<!-- GEN:ENDPOINTS:END -->

## 7. Sequence diagrams

<!-- sdlc:diagram type=sequence ref=UC-18.1 -->
```mermaid
sequenceDiagram
    actor VH as Operations
    actor ND as Author
    VH->>Web: Declare an alert on SCR-75
    Web->>API: addAlert
    API->>CMP28: check the name is not a duplicate (ERR-S8-01)
    CMP28->>CMP02: commit alerts.yaml
    ND->>Web: Click compose operations documentation on SCR-06
    Web->>API: startRun(stage 8, compose-ops)
    API->>CMP06: startRun
    loop 8 sections of the template
        CMP06->>CMP28: checkOpsDocs on the section
        alt missing steps, missing rollback steps, or contains secrets
            CMP06->>CMP06: reject the unit, record ERR-S8-08 or ERR-S8-06
        else
            CMP06->>CMP02: commit the section
        end
    end
    VH->>Web: Attach the handling OPS item to each alert
    Web->>API: saveAlert
```

<!-- sdlc:diagram type=sequence ref=UC-18.2 -->
```mermaid
sequenceDiagram
    actor VH as Operations
    VH->>Web: Open an OPS item on SCR-76, follow the steps on the test environment
    VH->>Web: Record the trial run result
    Web->>API: addTrialRun
    API->>CMP28: addTrialRun
    CMP28->>CMP27: is the environment production
    alt production environment
        CMP28-->>API: ERR-S8-02
    else
        CMP28->>CMP01: current content hash of the OPS item
        CMP28->>CMP02: commit TrialRun with the hash
        CMP28-->>API: TrialRun
    end
    Web->>API: listTrialRuns
    API-->>Web: results with the hash out-of-date flag
```

<!-- sdlc:diagram type=sequence ref=UC-18.3 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Click compose user guide on SCR-06
    Web->>API: startRun(stage 8, compose-ug)
    API->>CMP06: startRun
    loop each UG item
        CMP06->>CMP02: commit the UG item and capture script
    end
    ND->>Web: Choose the REL and environment on SCR-78, click capture
    Web->>API: captureGuideScreens
    API->>CMP28: captureGuideScreens
    alt production environment or no sample data
        CMP28-->>API: ERR-S8-03
    else build on the environment differs from the REL build
        CMP28->>CMP20: read the running version
        CMP28-->>API: ERR-S8-04
    else
        loop each UG item, each language
            CMP28->>CMP19: browser.run following the capture script
            CMP19-->>CMP28: image and coordinates of each step, or failed step after 1 retry
        end
        CMP28->>CMP02: commit highlighted images, index, failed steps (ERR-S8-05)
        CMP28-->>API: images and list of steps that could not be captured
    end
    Web->>API: getUgCoverage
```

<!-- sdlc:diagram type=sequence ref=UC-18.4 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Choose a REL on SCR-79, click compose release notes
    Web->>API: composeReleaseNotes(rel)
    API->>CMP28: composeReleaseNotes
    CMP28->>CMP27: REL and its FR, DEF list
    alt project has no REL
        CMP28-->>API: ERR-S8-07
    else
        CMP28->>CMP06: startRun(release-notes)
        CMP06->>CMP07: runSession
        CMP06->>CMP28: check each FR and DEF of the REL is mentioned
        alt codes missing
            CMP06->>CMP06: reject the unit, name the missing codes
        else
            CMP06->>CMP02: commit release notes in both languages
        end
    end
```

<!-- sdlc:diagram type=sequence ref=UC-18.5 -->
```mermaid
sequenceDiagram
    actor ND as Author
    Note over CMP27,CMP28: When a new REL is created, CMP-28 creates the list of items to update
    CMP28->>CMP03: FRs of the REL, SCRs and CMPs linked to them
    CMP28->>CMP02: commit updates/REL.yaml
    ND->>Web: Open SCR-80
    Web->>API: listUpdateItems(rel)
    loop each item
        alt needs editing
            ND->>Web: Edit the OPS or UG item on SCR-07
            Web->>API: saveSection
            ND->>Web: Confirm it is updated
            Web->>API: resolveUpdateItem(updated)
            API->>CMP28: check the item hash has changed
        else no change needed
            ND->>Web: Enter a reason
            Web->>API: resolveUpdateItem(no_change)
        end
        CMP28->>CMP02: commit
    end
    ND->>Web: Recapture images of the steps leading to changed SCRs
    Web->>API: captureGuideScreens(rel)
```

## 8. Implementation of the CHK-S8 checks

| Code | Type | Implementation |
|---|---|---|
| CHK-S8-01 | Blocking | `missingScreens` of section 5.3 is empty |
| CHK-S8-02 | Blocking | `missingErrors` of section 5.3 is empty |
| CHK-S8-03 | Blocking | Each `Alert` has `ops` set to an existing OPS code, and that OPS item has at least one step |
| CHK-S8-04 | Blocking | For the latest REL: each step with an image in a UG item that leads to an SCR in the changed list has all `n` images under BR-S8-26 with `build` equal to `Release.build`; the image file recorded in the image column exists; no `CaptureStepFailure` remains for those steps |
| CHK-S8-05 | Blocking | Each procedure-type OPS item has `trialValid` true |
| CHK-S8-06 | Blocking | For the latest REL: each code in `Release.frCodes` and `Release.defCodes` appears in the release notes of the REL in each language |
| CHK-S8-07 | Blocking | The operations documentation has all 8 level-2 sections of the template and each section has content other than the placeholder text (a special case of CHK-COR-05, reported by the section names of FR-S8-01) |
| CHK-S8-08 | Flag | The review agent receives each UG item with the FRs it records, and raises a flagged point when the item describes behaviour that no FR states |
| CHK-S8-09 | Flag | The review agent receives each step with its image, and raises a flagged point when the step content does not match the image |
| CHK-S8-10 | Statistics | Number of OPS items by type; number of items with a still-valid trial run result; number of UG items; number of images by language; number of items to update by status |

Layers that gate 8 is responsible for in CHK-COR-04: OPS links up to CMP or NFR; UG links up to UC or SCR.

## 9. API-07 integration in stage 8

The `browser.run` contract in [integrations.yaml](api/integrations.yaml), with these specific points: the address belongs to an environment that has passed the BR-S8-23 check; window size 1440 x 900; a timeout of 30 seconds per step; 1 retry for each step that could not be captured; error codes ERR-S8-03, ERR-S8-04, ERR-S8-05. Sample accounts per role are stored in the secret store under the key `sdlc-studio/sample-account/<dự án>/<vai trò>`; the password is typed into the page by CMP-19 and does not appear in the capture script, in the logs or in the images (password fields are masked before capture).

The capture script (`capture/<UG>.yaml`) is a list of `open`, `click`, `fill`, `wait` steps with selectors by `data-scr` and by element role and label; each step corresponds to a step of the UG item that has the `capture` flag.
