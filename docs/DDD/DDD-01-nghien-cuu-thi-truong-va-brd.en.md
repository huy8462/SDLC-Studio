---
sdlc: 1
id: DDD-01
type: DDD
stage: 3
title: "DDD-01. Stage 1 pack: market research and BRD"
language: en
version: "0.3"
translationOf: DDD-01
sourceHashes:
  "1": 746c00baaa7000ab11bea035226dbfa12d74744c7acf6c3e52d96a713a034395
  "2": becc33f3e38d4a9a44c946496ea535a723714de72f8104ae402685581c97ea03
  "3": 98167c2b3349e2fcdfb359c4415680a845e96ad06a0f3f67ea1c3348393c1f9f
  "4": f98473baf26a97ad39167eac8a29bf4336ab3ff150374e0f39a2b2228f6fdd55
  "5": a6b7f146be35143cb13812defcb4d64c0c8a816b849ef08368f1afa756a38fbc
  "6": 3f06727b8e394dd6213de2ed48f54b53367ba9315830e58760b043c620214798
  "7": 9fb201d388877f816206bac5eace025fea3fec3bb9cd2df88346225f335facf5
  "8": a09d5bcab71e37a4f571e7374daa892ae64eb78c6efe0ea8c9a8542e3b56ac1e
  "9": be3478f0f911ebb44cdab91ae581617f17d69c2e7eaaa7efe55d9681dd1258ec
  bang-ghi-nhan-thay-doi: 026dfa04bcf2bcca4cd8bafe3e5cd6952535976c0b9a9dd67c558c9fade57f9b
---
# DDD-01. Stage 1 pack: market research and BRD

| Attribute | Value |
|---|---|
| Document code | DDD-01 |
| Version | 0.3 |
| Status | Signed: signed off by the product owner on 29/11/2026; version 0.2 per change request no. 13 (results of Phase 1), approved by the product owner on 01/12/2026 |
| Date created | 29/11/2026 |
| Parent document | [DDD overview](DDD-SDLC-Studio-tong-quan.vi.md) version 0.1 |
| Source SRS | [SRS-01](../SRS/SRS-01-nghien-cuu-thi-truong-va-brd.vi.md), signed 28/11/2026 |
| Component | CMP-21 (`packages/stages/s1`) |

## Change log

<!-- sdlc:changelog -->
| Old version | Date of change | Location of change | Description of change | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 29/11/2026 | Whole document | First draft prepared | The product owner signed the SRS set and requested the TSD and DDD | 0.1 |
| 0.1 | 01/12/2026 | End of section 3, section 5, section 8 | `IdeaBrief.attachments` accepts xlsx; the `MarketReview` entity; where link check results are stored; `StagePack` in the stage pack; the gate 1 layer is BRQ; CHK-S1-04 via the Parent column; skill names; new open item numbers; authority to decide open items | Change request no. 13: results of TSK-034 to TSK-089 (Phase 1), approved by the product owner on 01/12/2026 | 0.2 |
| 0.2 | 01/12/2026 | Section 3 (`LinkCheck`); section 5 (`listSources`, `checkSourceLinks`) | Link check results are stored as collected results of gate 1; `listSources` also returns the market report and link check results; `checkSourceLinks` returns a list | Change request no. 14: results of TSK-090 to TSK-111 (Phase 2) | 0.3 |

## 1. Scope

This document designs CMP-21, implementing the 16 FRs of group S1, the 10 CHK-S1 checks, the 5 UCs from UC-11.1 to UC-11.5 and the API-06 integration. Shared parts (running agents, submitting to a gate, signing, CRs) belong to DDD-00.

## 2. Registration with the core

### 2.1. Document types

| Type | File in `docs/BRD/` | Domain pack template | Declared codes |
|---|---|---|---|
| MKT (market report) | `bao-cao-thi-truong.<ngôn ngữ>.md` | `mkt@1`, the 7 sections of FR-S1-03 | (none) |
| BRD | `brd-tong-quan.<ngôn ngữ>.md`; after splitting, also `brd-<nn>-<tên>.<ngôn ngữ>.md` | `brd@1`, the 14 sections of FR-S1-08; `brd-detail@1` | BO, BRQ, BR, CHK |
| BC (business case) | `business-case.<ngôn ngữ>.md` | `bc@1` | (none) |

Accompanying data files in `docs/BRD/_data/`: `idea.yaml`, `questions.yaml`, `sources.yaml`, `data-points.yaml`, `claims.yaml`, `open-items.yaml`. Files uploaded by users are in `docs/BRD/_data/attachments/`. These files are part of the signed content of gate 1.

### 2.2. Agents

| Type | Skill | Input | May write | Tools | Commit unit | Precondition |
|---|---|---|---|---|---|---|
| `clarify` | `skills/clarify` | `idea.yaml`, attachments | `_data/questions.yaml` | Read files | Document | Valid idea brief (ERR-S1-01) |
| `research` | `skills/research` | `idea.yaml`, `questions.yaml`, attachments | Market report; `sources.yaml`, `data-points.yaml`, `claims.yaml` | Read files, write files, web search, read web pages | Section | No `unanswered` questions remain (ERR-S1-02) |
| `compose` | `skills/brd` | All files above | BRD, business case; `open-items.yaml` | Read files, write files | Section | No `unanswered` questions remain (ERR-S1-02); market report review completed (ERR-S1-05) |
| `review` | `skills/review-s1` | Gate 1 documents at the submission commit; CHK-S1-09 | `review.json` | Read files | (no commit) | Called by the gate engine |

The `research` agent is the only agent in the system allowed to use the web search and web page reading tools; these two tools are built-in Claude Code tools and go through API-01 (FR-S1-15). The skill requires: each figure written to `data-points.yaml` records the source number, the retrieval date and a verbatim excerpt of at most 500 characters; the text only contains `[[SL-n]]` and does not restate the number.

## 3. Data model

### 3.1. Relationship diagram

<!-- sdlc:diagram type=er ref=DDD-01 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    IdeaBrief
    ClarifyQuestion
    Source
    LinkCheck
    DataPoint
    Claim
    OpenItem
```
<!-- GEN:ER:END -->

### 3.2. Entities

<!-- GEN:ENTITIES:BEGIN -->
#### Idea brief (`IdeaBrief`)

Stored in: `docs/BRD/_data/idea.yaml`. Managing component: CMP-21.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `problem` | text | M | 10..5,000 characters | Problem |
| `users` | text | M | 10..5,000 characters | Intended users |
| `outcome` | text | M | 10..5,000 characters | Desired outcome |
| `constraints` | text | M | 10..5,000 characters | Known constraints |
| `attachments` | list:path | O | Each file at most 20 MB; formats pdf, docx, md, txt, png, jpg | Reference documents, stored in `docs/BRD/_data/attachments/` |

#### Clarifying question (`ClarifyQuestion`)

Stored in: `docs/BRD/_data/questions.yaml`. Managing component: CMP-21.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `id` | integer | M | Increasing | Sequence number |
| `content` | text | M |  | Question content |
| `status` | enum[unanswered, answered, undecided] | M |  | Status |
| `answer` | text | O | Required when answered | Answer |
| `openItem` | integer | O | Present when undecided | Related open item number |

#### Source (`Source`)

Stored in: `docs/BRD/_data/sources.yaml`. Managing component: CMP-21.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `no` | integer | M | Unique within the report, never reused | Sequence number |
| `kind` | enum[url, upload, owner] | M |  | Kind |
| `ref` | string | M | For url: starts with http or https | Link or document name |
| `status` | enum[used, unused] | M | Default used | Status |

#### Link check result (`LinkCheck`)

Stored in: `.sdlc/stages/S1/collected/link-check.yaml` (collected results of gate 1). Managing component: CMP-21. Output of API-06.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `sourceNo` | integer | M |  | Source |
| `checkedAt` | datetime | M |  | Check time |
| `finalStatus` | integer | O | Empty on timeout | Final response code |
| `passed` | boolean | M | true when finalStatus is from 200 to 299 | Passed or not |

#### Figure (`DataPoint`)

Stored in: `docs/BRD/_data/data-points.yaml`; referenced in text by `[[SL-n]]`. Managing component: CMP-21.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `id` | integer | M | Unique | Sequence number |
| `value` | string | M |  | Value |
| `unit` | string | O |  | Unit |
| `sourceNo` | integer | M | Source exists | Source |
| `retrievedOn` | date | M | Not after the current date | Date the figure was retrieved |
| `excerpt` | string | M | 1..500 characters | Excerpt of the source containing the figure |
| `needsFix` | boolean | M | true when the source changes to unused | "Needs correction" status |

#### Statement (`Claim`)

Stored in: `docs/BRD/_data/claims.yaml`; referenced in text by `[[ND-n]]`. Managing component: CMP-21.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `id` | integer | M | Unique | Sequence number |
| `content` | text | M |  | Content |
| `kind` | enum[derived, unverified] | M |  | Derived from sources or unverified |
| `sourceNos` | list:integer | O | At least 1 when kind is derived | Supporting sources |
| `needsFix` | boolean | M |  | "Needs correction" status |

#### Open item (`OpenItem`)

Stored in: `docs/BRD/_data/open-items.yaml`. Managing component: CMP-21. The core reads the file of the same name in the folder of each document type for CHK-COR-07, CHK-COR-11.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `no` | integer | M | Never reused | Number |
| `content` | text | M |  | Content |
| `options` | list:string | M | At least 2 | Options |
| `recommendation` | string | O |  | Recommendation |
| `blocking` | enum[blocks_srs, before_milestone, none] | M |  | Blocking level |
| `decision` | string | O |  | Chosen option |
| `decidedOn` | date | O |  | Decision date |
| `history` | list:string | O |  | Previous decisions |
<!-- GEN:ENTITIES:END -->

### 3.3. Data held in the text

| SRS object | How it is recorded | Table columns |
|---|---|---|
| BO | Table after `<!-- sdlc:table declares=BO -->` in the BRD | Code; objective; metric; threshold or how the threshold is set |
| BRQ | Table after `<!-- sdlc:table declares=BRQ -->` | Code; requirement; related BO; parent BRQ; priority; phase |
| Figures in the text | `[[SL-n]]` where `n` is `DataPoint.id` | When displayed and published, replaced by the value, unit and a note with the source and retrieval date (FR-S1-04) |
| Statements | `[[ND-n]]` where `n` is `Claim.id`, placed at the end of the paragraph | A paragraph in the market report with no `[[SL-n]]` and no `[[ND-n]]` is an "unclassified" paragraph and is counted by CHK-S1-10 (FR-S1-05) |

A `[[SL-n]]` reference to a figure that does not exist is a structural error when the agent commits a unit, and is a violation of CHK-S1-01.

Added per change request no. 13 (Phase 1): `IdeaBrief.attachments` also accepts xlsx files. Add the `MarketReview` entity (market report review result). Source link check results are stored in `.sdlc/stages/S1/collected/link-check.yaml`.


## 4. States

<!-- sdlc:diagram type=state ref=Câu hỏi làm rõ -->
```mermaid
stateDiagram-v2
    [*] --> ChuaTraLoi: agent raises the question
    ChuaTraLoi --> DaTraLoi: user answers
    ChuaTraLoi --> ChuaQuyetDinh: user chooses "undecided", system creates an open item
    DaTraLoi --> DaTraLoi: answer edited
    ChuaQuyetDinh --> DaTraLoi: related open item is decided
```

<!-- sdlc:diagram type=state ref=Điểm mở -->
```mermaid
stateDiagram-v2
    [*] --> Mo: created by an agent or a user
    Mo --> DaQuyetDinh: product owner chooses an option
    DaQuyetDinh --> DaQuyetDinh: decision changed while the BRD is not signed, old decision goes to history
    DaQuyetDinh --> DaQuyetDinh: decision changed while the BRD is Signed, only via an Approved CR
```

The status of an open item is a computed value: `Open` when `decision` is empty. Open item numbers are allocated through `counters.yaml` and are never reused. Sources (`used`, `unused`) and the `needsFix` flag of figures and statements are two-valued attributes with no lifecycle of their own.

## 5. Rules and algorithms

### 5.1. Idea brief and questions (FR-S1-01, FR-S1-02)

`saveIdeaBrief` checks the 4 fields `problem`, `users`, `outcome`, `constraints`: each field is 10 to 5,000 characters after trimming leading and trailing whitespace (ERR-S1-01). Attachments: at most 20 MB; extension is one of `pdf`, `docx`, `xlsx`, `md`, `txt`, `png`, `jpg`; the file signature is checked as well, not only the extension (ERR-S1-04).

`answerClarifyQuestion` with `status = undecided` creates an `OpenItem` whose `content` is the question, with `blocking = none`, and writes the open item number to `ClarifyQuestion.openItem`, in the same commit.

### 5.2. Sources, figures, statements (FR-S1-04 to FR-S1-07, FR-S1-16)

`markSource(no, unused)`: sets `Source.status`; sets `needsFix = true` for every `DataPoint` with `sourceNo = no` and every `derived` `Claim` that has no `used` source left after this source is removed. Marking a source as used again recomputes by the same rule. One commit.

Figure age per BR-S1-21: `age = calendar days between retrievedOn and the date of the submission commit time` (in UTC). If `age > ProjectParams.maxDataAgeDays`, the figure is flagged. On SCR-27, the displayed age is computed up to the current date and labeled "provisional".

`completeMarketReview` writes `.sdlc/stages/S1/market-review.yaml` with the reviewer, the time and the content commit of the report. The record becomes invalid when the report's content commit changes; `compose` is then rejected with ERR-S1-05.

### 5.3. Open items (FR-S1-11, FR-S1-12)

`decideOpenItem`: when the BRD's `documentStatus` is Signed and there is no Approved CR with the BRD in its impact list, return ERR-S1-03. Otherwise, move the existing `decision` (if any) together with `decidedOn` into `history`, and write the new decision and date. The string "(chờ xác nhận, Open item n)" in the text is not removed automatically by the system; the author or an agent edits the wording, and CHK-S1-10 counts the remaining strings of decided open items.

### 5.4. Splitting the BRD (FR-S1-14)

`splitBrd(parts)`, where each part has a file name and a list of level-2 sections of the overview BRD: creates a detailed BRD file with `parent` set to the overview BRD; moves the selected sections verbatim; leaves the section heading and one link line in the overview BRD. Codes do not change. Conditions: each declared code appears in exactly one file after the split; if the BRD is Signed, a CR is required (ERR-DOC-03). Both languages are split in the same commit.

### 5.5. Specific permissions

| Operation | Permission |
|---|---|
| Save the idea brief, answer questions, mark sources, complete the review, split the BRD | Author |
| Decide open items | Signer holding a sign role of gate 1 |

Added per change request no. 13 (Phase 1): `StagePack` is defined in the stage pack. The gate 1 layer for CHK-COR-04 is BRQ. CHK-S1-04 accepts a BRQ linked to a BO via the Parent column. The agent skills are named `compose`, `review`. A new open item number is the largest existing number plus 1. Deciding open items uses the `document.edit` permission.


## 6. Endpoints

<!-- GEN:ENDPOINTS:BEGIN -->
| Method and path | Operation | Description | SCR | FR | CMP | Input | Output | Error codes |
|---|---|---|---|---|---|---|---|---|
| **Stage 1** | | | | | | | | |
| `GET /projects/{projectId}/s1/idea` | `getIdeaBrief` | Idea brief | SCR-25 | FR-S1-01 | CMP-21 |  | `IdeaBrief` |  |
| `PUT /projects/{projectId}/s1/idea` | `saveIdeaBrief` | Save the idea brief | SCR-25 | FR-S1-01 | CMP-21 | `IdeaBrief` | `IdeaBrief` | ERR-S1-01 |
| `POST /projects/{projectId}/s1/idea/attachments` | `uploadIdeaAttachment` | Attach a file to the idea brief | SCR-25 | FR-S1-01 | CMP-21 | `file` | `{path:path!}` | ERR-S1-04 |
| `GET /projects/{projectId}/s1/questions` | `listClarifyQuestions` | Clarifying questions | SCR-26 | FR-S1-02 | CMP-21 |  | `ClarifyQuestion[]` |  |
| `PUT /projects/{projectId}/s1/questions/{questionId}` | `answerClarifyQuestion` | Answer or skip a question with a reason | SCR-26 | FR-S1-02 | CMP-21 | `{status:enum[answered, undecided]!, answer:text}` | `ClarifyQuestion` | ERR-S1-01 |
| `GET /projects/{projectId}/s1/sources` | `listSources` | Sources, figures and statements of the market report | SCR-27 | FR-S1-03, FR-S1-04, FR-S1-05, FR-S1-16 | CMP-21 |  | `{sources:list:Source!, dataPoints:list:DataPoint!, claims:list:Claim!, report:object, linkChecks:list:LinkCheck!}` |  |
| `PUT /projects/{projectId}/s1/sources/{sourceId}` | `markSource` | Mark a source as "not used" or used again | SCR-27 | FR-S1-07 | CMP-21 | `{status:enum[used, unused]!}` | `Source` |  |
| `POST /projects/{projectId}/s1/sources/check-links` | `checkSourceLinks` | Check each source link via API-06 | SCR-27 | FR-S1-06 | CMP-21 |  | `LinkCheck[]` |  |
| `POST /projects/{projectId}/s1/review-done` | `completeMarketReview` | Record that the market report review is complete | SCR-27 | FR-S1-03 | CMP-21 |  |  | ERR-PRJ-05 |
| `PUT /projects/{projectId}/s1/open-items/{itemId}` | `decideOpenItem` | Choose an option for an open item | SCR-29 | FR-S1-11, FR-S1-12 | CMP-21 | `{decision:string!}` | `OpenItem` | ERR-S1-03 |
| `POST /projects/{projectId}/s1/brd/split` | `splitBrd` | Split the BRD into an overview BRD and detailed BRDs | SCR-28 | FR-S1-14 | CMP-21 | `{parts:list:object!}` | `Document[]` | ERR-DOC-03 |
<!-- GEN:ENDPOINTS:END -->

## 7. Sequence diagrams

<!-- sdlc:diagram type=sequence ref=UC-11.1 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Enter the idea brief on SCR-25
    Web->>API: saveIdeaBrief
    API->>CMP21: check the 4 fields (ERR-S1-01)
    CMP21->>CMP02: commit idea.yaml
    ND->>Web: Click to raise clarifying questions
    Web->>API: startRun(stage 1, clarify)
    API->>CMP06: startRun
    CMP06->>CMP07: runSession
    CMP06->>CMP02: commit questions.yaml
    loop each question on SCR-26
        ND->>Web: Answer or choose "undecided"
        Web->>API: answerClarifyQuestion
        API->>CMP21: write the answer, create an open item when undecided
        CMP21->>CMP02: commit
    end
```

<!-- sdlc:diagram type=sequence ref=UC-11.2 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Click run research on SCR-06
    Web->>API: startRun(stage 1, research)
    API->>CMP06: startRun
    CMP06->>CMP21: precondition
    alt unanswered questions remain
        CMP21-->>API: ERR-S1-02
    else
        CMP06->>CMP07: runSession with web search and web page reading tools
        loop each section of the report
            CMP06->>CMP02: commit section, sources, data-points, claims
        end
    end
    ND->>Web: Review on SCR-27
    opt source not used
        Web->>API: markSource(unused)
        API->>CMP21: mark figures and statements as needing correction
    end
    ND->>Web: Click complete review
    Web->>API: completeMarketReview
    API->>CMP21: write market-review.yaml
```

<!-- sdlc:diagram type=sequence ref=UC-11.3 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Click compose BRD on SCR-06
    Web->>API: startRun(stage 1, compose)
    API->>CMP06: startRun
    CMP06->>CMP21: precondition
    alt market report review not completed
        CMP21-->>API: ERR-S1-05
    else
        CMP06->>CMP07: runSession with template brd@1
        loop 14 sections of the BRD, then the business case
            CMP06->>CMP06: check write scope, structure, BO and BRQ codes within the allocated range
            CMP06->>CMP02: commit section
        end
    end
    ND->>Web: View and edit BO, BRQ on SCR-28
    Web->>API: saveSection
    ND->>Web: Submit to gate 1
    Web->>API: submitToGate(1)
    API->>CMP04: collection step calls checkSourceLinks, then runs CHK-COR and CHK-S1
```

<!-- sdlc:diagram type=sequence ref=UC-11.4 -->
```mermaid
sequenceDiagram
    actor ND as Gate 1 signer
    ND->>Web: Open SCR-29
    Web->>API: listOpenItems
    ND->>Web: Choose an option for an open item
    Web->>API: decideOpenItem(decision)
    API->>CMP21: decideOpenItem
    CMP21->>CMP04: documentStatus of the BRD
    alt BRD Signed and no Approved CR
        CMP21-->>API: ERR-S1-03
        Web-->>ND: Suggest creating a CR
    else
        CMP21->>CMP02: commit open-items.yaml, old decision goes to history
        CMP21-->>API: OpenItem
    end
```

<!-- sdlc:diagram type=sequence ref=UC-11.5 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Choose the sections to move to each detailed BRD on SCR-28
    Web->>API: splitBrd(parts)
    API->>CMP21: splitBrd
    CMP21->>CMP01: read the overview BRD in both languages
    CMP21->>CMP21: check that each code belongs to exactly one file
    alt BRD Signed and no CR
        CMP21-->>API: ERR-DOC-03
    else
        CMP21->>CMP02: commit the detailed BRD files and the overview BRD
        CMP21->>CMP03: checkTrace
        CMP21-->>API: Document[]
    end
```

## 8. Implementing the CHK-S1 checks

| Code | Type | How it is implemented |
|---|---|---|
| CHK-S1-01 | Blocking | Each `[[SL-n]]` in the gate documents points to a `DataPoint` with an existing `sourceNo` and a `retrievedOn`; an `upload` source has a file in `attachments/`; an `owner` source has a date. A number string with a unit (expression `\d[\d.,]*\s?(%|triệu|tỷ|USD|VND|người|...)` per the domain pack's unit list) outside `[[SL-n]]` in the market report and the business case is a "figure without a source" violation |
| CHK-S1-02 | Blocking | Requires `link-check` data. For each `url` `Source` in the `used` status: has a `LinkCheck` in the file `.sdlc/stages/S1/link-checks/<commit>.yaml` of exactly the submission's content commit, with `passed = true` (BR-S1-23) |
| CHK-S1-03 | Blocking | Each BO table row has a non-empty metric column and a non-empty threshold column |
| CHK-S1-04 | Blocking | The "Related BO" column of each BRQ has at least one existing BO code; each BO has at least one BRQ linked to it |
| CHK-S1-05 | Blocking | The priority column is one of Mandatory, Should have, Optional (in English: Must, Should, Could); the phase column is an integer |
| CHK-S1-06 | Blocking | No `OpenItem` with `blocking = blocks_srs` and an empty `decision` |
| CHK-S1-07 | Blocking | The scope section of the BRD has the two subsections from the template, each with at least one list line or one table row |
| CHK-S1-08 | Flag | Each referenced `DataPoint` has an `age` not greater than `maxDataAgeDays` |
| CHK-S1-09 | Flag | The review agent receives each `derived` statement together with the excerpts of the supporting figures, and raises a flag when the statement cannot be inferred from the excerpts |
| CHK-S1-10 | Statistics | Number of used and unused sources; number of figures; number of statements by kind; number of unclassified paragraphs; number of open items still open |

Added per change request no. 13 (Phase 1): the source link check (CHK-S1) reads `.sdlc/stages/S1/collected/link-check.yaml` as `link-check` collected data of the gate engine, written by `sdlc collect 1` or `checkSourceLinks` with a `gate.collect` commit; `checkSourceLinks` returns one `LinkCheck` row for each source.


## 9. API-06 integration

`checkSourceLinks` calls `http.checkLink` of CMP-20 for each `url` source in the `used` status, with at most 4 concurrent calls, following the contract in [integrations.yaml](api/integrations.yaml): 15-second timeout, at most 2 retries 5 seconds apart, passed when the final response code is from 200 to 299 after at most 5 redirects. Requests use the GET method and read at most the first 64 KB of the response body. Results are written as one file per content commit. A failing source does not make the operation fail; it makes CHK-S1-02 fail, and the author chooses to fix the link or mark it "not used".
