---
sdlc: 1
id: DDD-02
type: DDD
stage: 3
title: "DDD-02. Stage 2 pack: business analysis and SRS"
language: en
version: "0.4"
translationOf: DDD-02
sourceHashes:
  "1": 292ad2fb29fa69eb9393081062f2c43fe42965859bee2418f7be25e48cc6ef41
  "2": 1d02cd888ecb990da27a534be8597e31131a011e41f1f0e9b7cff8ac4be4ea19
  "3": 4b9ae3d44bcc684a5d7651a19ea2919afd1bedd1eaca2925f2fa69a834c8b2a2
  "4": cf0a8f140ace434675a315780f11fa27d8e30d4c7c070f683f1251da5f3cdf42
  "5": 1af6da52e6cef46fd9380b0402e11c821753a2f0d580d3fb040c39c76713f6f7
  "6": f65d1662231f937e9be7b2220d635f9fdde20f4a281cdf8f4c2f7e0e51dc5a6e
  "7": b6c6d683770ca43d139d05edf24b2cc89410ca13a840869d30a16cdea5d2d7e4
  "8": 4d6dd5ece78d1d180998e1b84327778cfe74fc1d815e4d9e6442115b537c5dd0
  bang-ghi-nhan-thay-doi: 340f2753d9b9a316fe170f40d54971187452ea33903184c54d773dbcc5a2651e
---
# DDD-02. Stage 2 pack: business analysis and SRS

| Attribute | Value |
|---|---|
| Document code | DDD-02 |
| Version | 0.4 |
| Status | Signed: signed off by the product owner on 29/11/2026; version 0.2 per change request no. 12; version 0.3 per change request no. 13 (results of Phase 1), approved by the product owner on 01/12/2026 |
| Date created | 29/11/2026 |
| Parent document | [DDD overview](DDD-SDLC-Studio-tong-quan.vi.md) version 0.1 |
| Source SRS | [SRS-02](../SRS/SRS-02-phan-tich-nghiep-vu-va-srs.vi.md), signed 28/11/2026 |
| Component | CMP-22 (`packages/stages/s2`) |

## Change log

<!-- sdlc:changelog -->
| Old version | Date of change | Location of change | Description of change | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 29/11/2026 | Whole document | First draft prepared | The product owner signed the SRS set and requested the TSD and DDD | 0.1 |
| 0.1 | 29/11/2026 | Section 2.1; section 2.2 | The overview SRS only declares NFRs; the skills of the `compose` and `review` agents are two folders merged from the SRS skill set; skill and template locations recorded | Change request no. 12: results of TSK-030 | 0.2 |
| 0.2 | 01/12/2026 | End of section 2, section 3, section 5 | `decimal.js`; NFR unit list; the `scope` skill; `scanVagueWords` in the core; attaching `sdlc-example` blocks to BRs; the "Rule" column; how BRs with a formula are recognised; CHK-S2-01 via descendants; scope check via `beforeUnit`; permissions of the endpoints | Change request no. 13: results of TSK-034 to TSK-089 (Phase 1), approved by the product owner on 01/12/2026 | 0.3 |
| 0.3 | 01/12/2026 | Section 3 (`NumericExample`, `ExampleResult`); section 5 (`answerBrdReviewLine`, `listFunctions`, `recomputeExamples`, `renderDiagram`) | `NumericExample.variables` accepts numbers or strings; the `ExampleResult` entity is the output of `recomputeExamples`; `answerBrdReviewLine` accepts a recommendation, a status and a CR code; `listFunctions` returns the scope table; `renderDiagram` limits length and diagram types | Change request no. 14: results of TSK-090 to TSK-111 (Phase 2) | 0.4 |

## 1. Scope

This document designs CMP-22, implementing the 16 FRs of group S2, the 11 CHK-S2 checks and the 5 UCs from UC-12.1 to UC-12.5. Stage 2 has no integration interface of its own.

## 2. Registration with the core

### 2.1. Document types

| Type | File in `docs/SRS/` | Template | Declared codes |
|---|---|---|---|
| Overview SRS | `srs-tong-quan.<ngôn ngữ>.md` | `srs-overview@1` | NFR. The UC, SCR and API lists here carry no declaration directive, because those codes are declared in the detailed SRS (declaring in two places is CHK-COR-02; change request no. 12) |
| Detailed SRS | `srs-<nn>-<tên>.<ngôn ngữ>.md` | `srs-detail@1` | FR, BR, UC, SCR, API, ERR, CHK |

Data files in `docs/SRS/_data/`: `brd-review.yaml`, `functions.yaml`, `open-items.yaml`. The function list approval record is at `.sdlc/stages/S2/function-approval.yaml`.

### 2.2. Agents

| Type | Skill | Input | May write | Commit unit | Precondition |
|---|---|---|---|---|---|
| `brd-review` | `skills/srs-writing-ba` (BRD review step) | Signed BRD set | `brd-review.yaml` | Document | Gate 1 Signed |
| `scope` | `skills/srs-section-writing` (scope) | BRD, `brd-review.yaml` | `functions.yaml`; scope section of the overview SRS | Document | Every review line has a status other than New |
| `compose` | `skills/compose`: merges the composing parts of the SRS skill set (process, conventions, each section, business rules, screens, APIs) | BRD, `functions.yaml`, existing SRS sections | SRS files | Section | Function list approved (ERR-S2-01) |
| `rewrite` | `skills/rewrite-section` | Selected section, the sections referring to it, user instruction | Sections in the allowed set of BR-S2-22 | Document | Same as `compose` |
| `review` | `skills/review`: the traceability and review parts of the SRS skill set | SRS at the submission commit; CHK-S2-09, CHK-S2-10 | `review.json` | (no commit) | Called by the gate engine |

The existing SRS skill set is reused after replacing the banking templates with the domain pack templates (FR-S2-14). The conversion consists of: removing every reference to the templates and terminology of a specific bank; replacing the skill's DOCX and HTML export step with a call to the core's publisher; adding the `sdlc:table` and `sdlc:item` directives to the output skeleton. The skill set's Python scripts are not called by the core (chờ xác nhận, Open item 56). Skills are located at `packages/stages/s2/skills/<loại tác tử>/SKILL.md` per section 4.1 of the DDD overview; templates at `packs/default/templates/<loại>/<tên>@<n>.<ngôn ngữ>.md` (change request no. 12).

`compose` writes sections one by one in the fixed order of the template: general description, process, use cases, FR, BR, data, SCR, API, ERR, CHK, acceptance criteria, traceability (FR-S2-15). After each section, the orchestrator commits; if a run stops midway, the next run reads the list of sections whose content differs from the placeholder text and continues from the next section.

Added per change request no. 13 (Phase 1): the `decimal.js` library for recomputing numeric examples. The NFR unit list is placed in the stage 2 pack. Add the `scope` skill for the scope agent. `scanVagueWords` is placed in the core so that CHK-COR and CHK-S2 share it.


## 3. Data model

### 3.1. Relationship diagram

<!-- sdlc:diagram type=er ref=DDD-02 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    FunctionListApproval }o--|| User : approvedBy
    ExampleResult }o--|| NumericExample : example
    BrdReviewLine
    FunctionItem
    VagueWordHit
```
<!-- GEN:ER:END -->

### 3.2. Entities

<!-- GEN:ENTITIES:BEGIN -->
#### BRD review line (`BrdReviewLine`)

Stored in: `docs/SRS/_data/brd-review.yaml`. Managing component: CMP-22.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `id` | integer | M |  | Sequence number |
| `kind` | enum[missing_info, conflict, question] | M |  | Kind |
| `brqCodes` | list:code | M | At least 1 BRQ | Related BRQs |
| `content` | text | M |  | Content |
| `status` | enum[new, answered, open_item, cr] | M |  | Status |
| `answer` | text | O |  | Answer |
| `crCode` | string | O | Present when status is cr | Related CR |

#### Function (`FunctionItem`)

Stored in: `docs/SRS/_data/functions.yaml`. Managing component: CMP-22.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `no` | integer | M | Unique | Sequence number |
| `name` | string | M | 1..150 characters | Name |
| `phase` | integer | M | Belongs to the scope-by-phase table | Phase |
| `note` | string | O |  | Note |

#### Function list approval (`FunctionListApproval`)

Stored in: `.sdlc/stages/S2/function-approval.yaml`. Managing component: CMP-22.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `approvedBy` | ref:User | M |  | Approver |
| `approvedAt` | datetime | M |  | Time |
| `listHash` | hash | M | Hash of `functions.yaml` at approval time; if it differs, the list is treated as not approved | Fingerprint of the approved content |

#### Numeric example (`NumericExample`)

Stored in: An `sdlc-example` block in the "Result, notes" cell of the BR table, or `docs/SRS/_data/examples.yaml`. Managing component: CMP-22. Per BR-S2-21.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `br` | code | M | BR exists | Rule |
| `expression` | string | M | Only numbers, variable names, + - * / and parentheses | Expression |
| `variables` | object | M | Each variable is a decimal number | Variable values |
| `rounding` | enum[truncate, half_up, none] | M |  | Rounding rule |
| `decimals` | integer | M | 0..6 | Number of decimal places |
| `result` | decimal | M |  | Declared result |

#### Numeric example recomputation result (`ExampleResult`)

Stored in: Computed value. Managing component: CMP-22.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `br` | code | M |  | BR code of the example |
| `docId` | string | O |  | Document containing the sdlc-example block; absent when the example is in examples.yaml |
| `line` | integer | O |  | Line of the block |
| `example` | NumericExample | O |  | Declared numeric example |
| `computed` | string | O |  | Recomputed result after rounding; absent when it cannot be computed |
| `matches` | boolean | M |  | Recomputed result equals the declared result (difference 0) |
| `problem` | string | O |  | Reason it cannot be computed (missing variable, division by 0), or ERR-S2-02 when the example is missing parts |
| `missing` | list:string | O |  | Missing parts of the example (ERR-S2-02) |

#### Vague word location (`VagueWordHit`)

Stored in: Computed value. Managing component: CMP-22.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `word` | string | M | Belongs to the domain pack's list | Word |
| `docId` | string | M |  | Document |
| `code` | string | O | FR, BR or NFR containing the word | Requirement code |
| `line` | integer | M |  | Line |
| `suggestion` | string | O |  | Rewrite suggestion |
<!-- GEN:ENTITIES:END -->

### 3.3. Data held in the text

The FR, BR, NFR, UC, SCR objects, SCR fields, APIs, ERRs and diagrams of section 6 in SRS-02 are content of the SRS files and have no separate data file. The table reader of CMP-22 (`readSpecTables`) returns them as typed objects for CHKs and for later stages.

| Object | Directive | Required columns (column names per the template, matched case-insensitively) |
|---|---|---|
| FR | `sdlc:table declares=FR` | Code; Requirement; Source BRQ; Priority; Phase |
| BR | `sdlc:table declares=BR` | Code; Name; Rule (with the labels Scope, WHEN, THEN, EXCEPTION); Result, notes |
| NFR | `sdlc:table declares=NFR` | Code; Requirement; Target; Verification method; Phase |
| UC | `sdlc:item code=UC-x.y` before the heading, with a property table | Actor; Precondition; Main flow; Alternative flow; Exception flow |
| SCR | `sdlc:table declares=SCR` for the list; `sdlc:item code=SCR-nn` for the specification, with a field table | Field; Type; Required; Default; Validation and notes |
| API | `sdlc:item code=API-nn` with an item/content table | Purpose; Related FR; Input; Output; Error codes; Timeout; Retry |
| ERR | `sdlc:table declares=ERR` | Code; Trigger condition; Message to the user; System response; Recommended action; Screen; Shown to end users |
| Numeric example | `sdlc-example` code block in the declaration area of a BR | Per `NumericExample` |

A numeric example block:

````text
```sdlc-example
expression: A / B * 100
variables: {A: 39, B: 41}
rounding: truncate
decimals: 1
result: "95.1"
```
````

Added per change request no. 13 (Phase 1): an `sdlc-example` block is attached to a BR by the `br` key; without the key, it is attached to the nearest preceding BR. The BR table accepts a "Rule" column as the name of the BR.


## 4. States

<!-- sdlc:diagram type=state ref=Dòng đánh giá BRD -->
```mermaid
stateDiagram-v2
    [*] --> Moi: BRD review agent raises it
    Moi --> DaTraLoi: user answers
    Moi --> ThanhDiemMo: user turns it into an open item of the SRS
    Moi --> ThanhCR: user creates a CR on the BRD from this line
    DaTraLoi --> ThanhCR: the answer shows the BRD must be changed
```

<!-- sdlc:diagram type=state ref=Danh sách chức năng -->
```mermaid
stateDiagram-v2
    [*] --> ChuaDuyet: agent prepares the list
    ChuaDuyet --> ChuaDuyet: user edits
    ChuaDuyet --> DaDuyet: holder of a gate 2 sign role approves
    DaDuyet --> ChuaDuyet: list edited after approval
```

The approval status is a computed value: Approved when `FunctionListApproval.listHash` equals the SHA-256 hash of the current `functions.yaml`.

## 5. Rules and algorithms

### 5.1. Creating a CR on the BRD from a review line (FR-S2-02)

`createCrFromReviewLine` does not create a CR. It returns prefilled data for the SCR-16 form: the title is the first 150 characters of the line's content; the description consists of the content and the answer; the changed codes are `brqCodes`. The user reviews, edits, then calls the core's `createCr`. When the CR is created, the interface calls `answerBrdReviewLine` to write `status = cr` and `crCode`.

### 5.2. Deterministic calculator for numeric examples (FR-S2-06, BR-S2-21)

`evaluateExample(ex) -> decimal`:

1. Parse `expression` with a hand-written parser for the grammar: numbers, variable names, `+ - * /`, parentheses, and the functions `min`, `max`, `floor`, `ceil`, `abs`. `eval` is not used. The `×` and `÷` signs are accepted as `*` and `/`.
2. Compute with arbitrary-precision decimal numbers (the `decimal.js` library, 40 significant digits), not floating-point numbers.
3. Apply `rounding` with `decimals`: `truncate` cuts toward 0; `half_up` rounds half up; `none` leaves the value unchanged.
4. Compare with `result` after normalisation: remove thousands separators, convert a decimal comma to a decimal point.

An example missing one of the 4 parts `expression`, `variables`, `rounding`, `result` returns ERR-S2-02. A variable in the expression with no value, or a division by 0, is a violation of CHK-S2-05 whose content names the variable. A BR with a formula (the rule column contains a `=` sign together with an arithmetic operator) that has no example block is also a violation.

### 5.3. Vague word scan (FR-S2-13, BR-S2-23)

`scanVagueWords`: for each declaration area of an FR, BR or NFR, take the text of the statement column; drop the parts in double quotes and the part after the label "Trích BRD:"; split words on Unicode boundaries; compare with the language's `vague-words.yaml`, case-insensitively, with multi-word phrases matched as contiguous strings. The glossary and the vague word list table are not in the declaration area of any FR, BR or NFR, so they are not scanned. Each result is a `VagueWordHit` with a suggestion from the list. CHK-COR-09 uses this same function.

### 5.4. Rewriting a section (FR-S2-12, BR-S2-22)

Set of sections allowed to be edited = the selected section, plus every section (in any SRS file) with at least one reference to a code declared in the selected section. CMP-22 computes this set from the index before the run and gives it to the orchestrator as a section-level write scope. After the session, the orchestrator compares each level-2 section of each changed file: if a section outside the set has a hash different from before, the whole unit is rejected with ERR-S2-03 and the names of the violating sections. Codes declared in the selected section must not disappear.

### 5.5. Diagrams (FR-S2-11)

`renderDiagram` receives a Mermaid description and calls CMP-19 to render it to SVG on a local page; a syntax error returns ERR-S2-04 with Mermaid's error line. Accepted diagram types: `flowchart`, `sequenceDiagram`, `stateDiagram-v2`, and `flowchart` with the `type=usecase` directive. When an agent commits a section containing a `mermaid` block, the orchestrator checks the syntax with the parser of the `mermaid` library in Node, without opening a browser.

### 5.6. Specific permissions

| Operation | Permission |
|---|---|
| Answer review lines, edit the function list, rewrite a section | Author |
| Approve the function list | Signer holding a sign role of gate 2 |

Added per change request no. 13 (Phase 1): a BR is treated as "having a formula" when the rule column has a `=` sign and an arithmetic operator between two operands that are numbers, short upper-case variable names or parentheses; hyphenated codes such as FR-S2-12 do not count as subtraction. CHK-S2-01 accepts a parent BRQ through any level of descendants. The scope check when rewriting runs via `beforeUnit`; a failure returns ERR-S2-03. `saveFunctions` and `answerBrdReviewLine` require the `document.edit` permission; `approveFunctions` requires the `gate.approve` permission of a holder of a gate 2 sign role; `createCrFromReviewLine` requires the `cr.create` permission and only returns prefilled data, without creating the CR itself.


## 6. Endpoints

<!-- GEN:ENDPOINTS:BEGIN -->
| Method and path | Operation | Description | SCR | FR | CMP | Input | Output | Error codes |
|---|---|---|---|---|---|---|---|---|
| **Stage 2** | | | | | | | | |
| `GET /projects/{projectId}/s2/brd-review` | `getBrdReview` | BRD review report and questions | SCR-31 | FR-S2-01 | CMP-22 |  | `BrdReviewLine[]` |  |
| `PUT /projects/{projectId}/s2/brd-review/{lineId}` | `answerBrdReviewLine` | Answer a question of the review report | SCR-31 | FR-S2-01 | CMP-22 | `{answer:text, recommendation:string, status:enum[answered, open_item, cr], crCode:string}` | `BrdReviewLine` |  |
| `POST /projects/{projectId}/s2/brd-review/{lineId}/cr` | `createCrFromReviewLine` | Open a CR form on the BRD prefilled from a question | SCR-31 | FR-S2-02 | CMP-22 |  | `{title:string!, description:text!, changedCodes:list:code!}` |  |
| `GET /projects/{projectId}/s2/functions` | `listFunctions` | Scope by phase and function list | SCR-32 | FR-S2-03 | CMP-22 |  | `{functions:list:FunctionItem!, approval:FunctionListApproval, scope:object}` |  |
| `PUT /projects/{projectId}/s2/functions` | `saveFunctions` | Edit the function list before approval | SCR-32 | FR-S2-03 | CMP-22 | `{functions:list:FunctionItem!}` | `{functions:list:FunctionItem!}` | ERR-DOC-03 |
| `POST /projects/{projectId}/s2/functions/approve` | `approveFunctions` | Approve the function list | SCR-32 | FR-S2-16 | CMP-22 |  | `FunctionListApproval` | ERR-PRJ-05 |
| `POST /projects/{projectId}/s2/sections/{sectionId}/rewrite` | `rewriteSection` | Ask an agent to rewrite a section | SCR-33, SCR-34, SCR-35 | FR-S2-12 | CMP-22 | `{docId:string!, instruction:text!}` | `AgentRun` | ERR-S2-01, ERR-S2-03, ERR-AIC-01, ERR-AIC-06 |
| `GET /projects/{projectId}/s2/vague-words` | `scanVagueWords` | Scan for vague words in FR, BR, NFR statements | SCR-37 | FR-S2-13 | CMP-22 |  | `VagueWordHit[]` |  |
| `POST /projects/{projectId}/s2/examples/recompute` | `recomputeExamples` | Recompute every numeric example with the deterministic calculator | SCR-37 | FR-S2-06 | CMP-22 |  | `ExampleResult[]` | ERR-S2-02 |
| `POST /projects/{projectId}/s2/diagrams/render` | `renderDiagram` | Render a diagram from a text description | SCR-36 | FR-S2-11 | CMP-22 | `{source:text!, type:enum[flowchart, sequence, state, usecase]!}` | `{svg:text!}` | ERR-S2-04 |
<!-- GEN:ENDPOINTS:END -->

## 7. Sequence diagrams

<!-- sdlc:diagram type=sequence ref=UC-12.1 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Click review BRD on SCR-06
    Web->>API: startRun(stage 2, brd-review)
    API->>CMP06: startRun
    CMP06->>CMP07: runSession
    CMP06->>CMP02: commit brd-review.yaml
    loop each line on SCR-31
        alt answer
            Web->>API: answerBrdReviewLine
            API->>CMP22: write the answer
        else BRD has an error
            Web->>API: createCrFromReviewLine
            API-->>Web: prefilled data
            ND->>Web: Confirm on SCR-16
            Web->>API: createCr
            API->>CMP10: createCr on the BRD
        end
    end
```

<!-- sdlc:diagram type=sequence ref=UC-12.2 -->
```mermaid
sequenceDiagram
    actor ND as Author
    actor NK as Gate 2 signer
    ND->>Web: Click prepare scope on SCR-06
    Web->>API: startRun(stage 2, scope)
    API->>CMP06: startRun
    CMP06->>CMP02: commit functions.yaml and the scope section
    ND->>Web: Edit the list on SCR-32
    Web->>API: saveFunctions
    API->>CMP22: check unique sequence numbers, valid phases
    CMP22->>CMP02: commit
    NK->>Web: Click approve
    Web->>API: approveFunctions
    API->>CMP22: check sign role (ERR-PRJ-05)
    CMP22->>CMP02: commit function-approval.yaml with listHash
```

<!-- sdlc:diagram type=sequence ref=UC-12.3 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Click compose SRS on SCR-06
    Web->>API: startRun(stage 2, compose)
    API->>CMP06: startRun
    CMP06->>CMP22: precondition
    alt function list not approved
        CMP22-->>API: ERR-S2-01
    else
        CMP06->>CMP07: runSession with the SRS skill set
        loop each section in template order
            CMP07-->>CMP06: unit-done
            CMP06->>CMP06: check structure, codes within range, diagram syntax
            CMP06->>CMP02: commit section
            CMP06-->>Web: progress event
        end
    end
    ND->>Web: Review on SCR-33 to SCR-36, edit each section
    Web->>API: saveSection
```

<!-- sdlc:diagram type=sequence ref=UC-12.4 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Select a section, enter a rewrite instruction
    Web->>API: rewriteSection(docId, sectionId, instruction)
    API->>CMP22: compute the set of sections allowed to be edited (BR-S2-22)
    CMP22->>CMP03: sections referring to codes of the selected section
    CMP22->>CMP06: startRun(rewrite) with a section-level write scope
    CMP06->>CMP07: runSession
    CMP06->>CMP06: compare hashes of each section outside the set
    alt a section outside the set was edited
        CMP06->>CMP06: reject the unit, record ERR-S2-03
    else
        CMP06->>CMP02: commit (1 commit)
        CMP06->>CMP03: checkTrace
    end
    CMP06-->>Web: run result
```

<!-- sdlc:diagram type=sequence ref=UC-12.5 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Open SCR-37
    Web->>API: scanVagueWords
    API->>CMP22: scanVagueWords(snap)
    CMP22->>CMP09: vague word list of the domain pack
    CMP22-->>API: VagueWordHit[]
    Web->>API: recomputeExamples
    API->>CMP22: evaluateExample for each sdlc-example block
    alt example missing parts
        CMP22-->>API: ERR-S2-02 with location
    else
        CMP22-->>API: each example with its recomputed result
    end
    Web-->>ND: Vague word locations; examples with mismatched results
```

## 8. Implementing the CHK-S2 checks

| Code | Type | How it is implemented |
|---|---|---|
| CHK-S2-01 | Blocking | For each BRQ with Mandatory priority and a phase within the scope table of the SRS: at least one FR links up to it, or the SRS has a line recording the BRQ code with "Không áp dụng: <lý do>" |
| CHK-S2-02 | Blocking | Each FR table row: the source BRQ column has at least one existing BRQ code; the phase column belongs to the scope table; the priority column is one of the 3 values |
| CHK-S2-03 | Blocking | Each SCR and API: the declaration area has at least one reference to an existing FR |
| CHK-S2-04 | Blocking | The target column of each NFR matches `\d` followed by a unit in the domain pack's unit list, or contains the string "(chờ xác nhận, Open item n)" with an existing `n` |
| CHK-S2-05 | Blocking | Each `sdlc-example` block has all 4 parts and `evaluateExample` equals `result`; a BR with a formula must have at least one block |
| CHK-S2-06 | Blocking | The rule column of each BR has the three labels Scope, WHEN, THEN and the part after each label is not empty. A BR kept verbatim from the BRD in "clarification" form is exempt when its name contains the string "(làm rõ)" |
| CHK-S2-07 | Blocking | Each ERR code referenced in the declaration area of an SCR or API is declared in an ERR table |
| CHK-S2-08 | Blocking | Each row of each field table: the Type column and the Validation column are not empty |
| CHK-S2-09 | Flag | The review agent receives each FR and raises a flag when the statement has more than one idea or cannot be verified |
| CHK-S2-10 | Flag | The review agent receives each BR and raises a flag when the boundary cases of the condition are not described |
| CHK-S2-11 | Statistics | Number of FRs, BRs, NFRs, UCs, SCRs, APIs, ERRs; number of FRs by phase; number of open items |

The layer that gate 2 is responsible for in CHK-COR-04: FR and NFR link up to BRQ; BR, UC, SCR, API link up to FR.
