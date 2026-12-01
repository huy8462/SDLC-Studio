---
sdlc: 1
id: DDD-03
type: DDD
stage: 3
title: "DDD-03. Stage 3 pack: technical assessment, TSD and DDD"
language: en
version: "0.1"
translationOf: DDD-03
sourceHashes:
  "1": 237a2d7afc328f89b9673ec8a2b7f5c432dd2a7b48e2f81dc67941bec5b7421e
  "2": 3ccb2bc8873e01cfc2d420fdfca3986548ad50af3e2c46665da84fac5167345f
  "3": 19d5535765171c7fb7f1d143424688d461b4bca54cf08dd03582b60f4d795702
  "4": 20414fbe14c6d4d31aa32ad6a5ed25598f3dd14d56d74ff31f5f63203b18257f
  "5": f8832e2ed935c01d63b62e32634d24aed3ba948338314ecef89fadd895e20283
  "6": bb0613fa93f6f64d85f7fdf7fd52c592da3e78deb788cca9d94bed9489f9c28a
  "7": 2f91355f75d2009d1f5e6ec991e0e6f4231ba7a4549ce40de528769f4bdfab85
  "8": c349fcefc9c07337ff2bee0608b6970f2d8346cf4665f1a0094cdaa87730e5fe
  bang-ghi-nhan-thay-doi: 094219ce034bb32130ebf7e19efb3dc9b0e750224f75fead0eedb7953221f492
---
# DDD-03. Stage 3 pack: technical assessment, TSD and DDD

| Attribute | Value |
|---|---|
| Document code | DDD-03 |
| Version | 0.1 |
| Status | Signed: signed off by the product owner on 29/11/2026 |
| Date created | 29/11/2026 |
| Parent document | [DDD overview](DDD-SDLC-Studio-tong-quan.vi.md) version 0.1 |
| Source SRS | [SRS-03](../SRS/SRS-03-danh-gia-ky-thuat-tsd-ddd.vi.md), signed 28/11/2026 |
| Component | CMP-23 (`packages/stages/s3`) |

## Change log

<!-- sdlc:changelog -->
| Old version | Date of change | Location of change | Description of change | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 29/11/2026 | Whole document | First draft prepared | The product owner signed the SRS set and requested the TSD and DDD | 0.1 |

## 1. Scope

This document designs CMP-23, implementing the 14 FRs of group S3, the 12 CHK-S3 checks and the 5 UCs from UC-13.1 to UC-13.5. Stage 3 has no integration interface of its own. The TSD and DDD set of SDLC Studio itself (this document) is the sample output of the pack: the file structure, directives and machine-readable files here are the format that CMP-23 will generate and check.

## 2. Registration with the core

### 2.1. Document types

| Type | File | Template | Declared codes |
|---|---|---|---|
| TSD | `docs/TSD/tsd.<ngôn ngữ>.md` | `tsd@1`: general description, constraints, current state, options, 3-level diagrams, CMP, technology, requirement assignment, deployment, threats, open items | CMP |
| ADR log | `docs/TSD/adr.<ngôn ngữ>.md` | `adr@1` | ADR |
| Assignment table | `docs/TSD/gan-yeu-cau.<ngôn ngữ>.md` | `assignment@1` | (none; references only) |
| DDD overview | `docs/DDD/ddd-tong-quan.<ngôn ngữ>.md` | `ddd-overview@1` | (none) |
| Detailed DDD | `docs/DDD/ddd-<nn>-<tên>.<ngôn ngữ>.md` | `ddd-detail@1` | (none) |
| API specification | `docs/DDD/api/openapi.yaml`, `docs/DDD/api/integrations.yaml` | (schema) | (none) |

Data files in `docs/TSD/_data/`: `constraints.yaml`, `options.yaml`, `open-items.yaml`. The files `docs/DDD/_data/entities.yaml` and `endpoints.yaml` are the source of the entity tables, the endpoint tables and `openapi.yaml` (in version 0.1 of SDLC Studio itself, these two files are `tools/tsd-ddd/spec/*.txt`).

### 2.2. Agents

| Type | Skill | Input | May write | Commit unit | Precondition |
|---|---|---|---|---|---|
| `options` | `skills/arch-options` | SRS (NFR, scope), `constraints.yaml`; for a running system: source code in the repo (read-only) | `options.yaml`; current state section of the TSD | Document | At least one constraint row exists, or the user confirms "no constraints" |
| `compose-tsd` | `skills/tsd` | SRS, `constraints.yaml`, `options.yaml` with the chosen options | TSD, ADR log | Section | Every decision in `options.yaml` has a chosen option |
| `compose-ddd` | `skills/ddd` | TSD, ADR log, SRS | DDD, `entities.yaml`, `endpoints.yaml`, `integrations.yaml` | CMP | The TSD has a CMP list |
| `review` | `skills/review-s3` | TSD, DDD at the submission commit; CHK-S3-10, CHK-S3-11 | `review.json` | (no commit) | Called by the gate engine |

`compose-ddd` writes one CMP at a time, in code order, and commits after each CMP (FR-S3-14). After each unit, the orchestrator runs the generator (section 5.5) to rebuild `openapi.yaml` and the tables in the text, and includes the result in the same commit. For a running system (FR-S3-12), the `options` agent has the source code folder added to its read-only list and must write the "Current architecture" section; it may not write outside `docs/TSD`.

## 3. Data model

### 3.1. Relationship diagram

<!-- sdlc:diagram type=er ref=DDD-03 -->
<!-- GEN:ER:BEGIN -->
```mermaid
erDiagram
    ArchOption }o--o{ NfrRating : ratings
    TechConstraint
    ApiDiff
    AssignmentStats
```
<!-- GEN:ER:END -->

### 3.2. Entities

<!-- GEN:ENTITIES:BEGIN -->
#### Technical constraint (`TechConstraint`)

Stored in: `docs/TSD/_data/constraints.yaml`. Managing component: CMP-23.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `kind` | enum[must_use, must_not_use, available] | M | Default must_use | Kind |
| `name` | string | M | 1..100 characters; not both must_use and must_not_use (ERR-S3-02) | Technology or infrastructure name |
| `version` | string | O | At most 50 characters | Version |
| `note` | string | O | At most 500 characters | Note |

#### Architecture option (`ArchOption`)

Stored in: `docs/TSD/_data/options.yaml`. Managing component: CMP-23.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `decisionKey` | string | M |  | Decision the option belongs to |
| `name` | string | M |  | Name |
| `description` | text | M |  | Description |
| `pros` | text | M |  | Advantages |
| `cons` | text | M |  | Disadvantages |
| `ratings` | list:NfrRating | M | Can only be chosen when every NFR of the current phase is covered (ERR-S3-04) | Fulfilment level for each NFR |
| `chosen` | boolean | M | At most 1 chosen option per decisionKey | Chosen |
| `id` | string | O | Form <decision key>.<sequence number from 1>; present in `listArchOptions` | Option code in the path |
| `decisionTitle` | string | O | Present in `listArchOptions` when the decision has a title | Title of the decision |

#### NFR fulfilment level (`NfrRating`)

Stored in: Inside ArchOption. Managing component: CMP-23.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `nfr` | code | M |  | NFR |
| `level` | enum[meets, partial, fails] | M |  | Fulfilment level (BR-S3-23) |
| `reason` | string | M | 1..500 characters | Reason |

#### API difference between SRS and DDD (`ApiDiff`)

Stored in: Computed value. Managing component: CMP-23. Per BR-S3-21.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `api` | code | M |  | API code of the SRS |
| `operation` | string | O |  | Operation in the DDD |
| `subject` | enum[field, error, operation] | M |  | Subject of the difference |
| `name` | string | M |  | Field name or error code |
| `attribute` | enum[missing_in_ddd, extra_in_ddd, type, required] | M |  | Differing attribute |
| `srsValue` | string | O |  | Value in the SRS |
| `dddValue` | string | O |  | Value in the DDD |

#### Assignment table statistics (`AssignmentStats`)

Stored in: Computed value. Managing component: CMP-23.

| Attribute | Type | Required | Constraint | Description |
|---|---|---|---|---|
| `unassignedRequirements` | list:code | M |  | FRs and NFRs not yet assigned to a CMP in the current phase |
| `emptyComponents` | list:code | M |  | CMPs with no requirements that are not infrastructure with an ADR |
<!-- GEN:ENTITIES:END -->

### 3.3. Data held in the text

| SRS object | How it is recorded |
|---|---|
| ADR | A row in the `sdlc:table declares=ADR` table (code, title, status, related NFRs, superseding ADR) and an `sdlc:item code=ADR-nnn` item with a 6-row table: status, context, decision, rejected options, consequences, related NFRs |
| CMP | The `sdlc:table declares=CMP` table: code, name, responsibility, kind, source code location, explaining ADR, phase |
| Technology | The table after `<!-- sdlc:table declares=TECH -->` with columns: name, version, licence, reason for choice, ADR. `TECH` is a type without codes; the key is the name |
| FR assignment | Table in the assignment table file: FR, phase, main CMP, participating CMPs |
| NFR assignment | Table in the TSD: NFR, CMP, ADR, how it is met |
| Data entity | `entities.yaml`; the tables in the DDD are generated |
| Endpoint | `endpoints.yaml`, `integrations.yaml` |
| Diagram | A `mermaid` block after the `sdlc:diagram` directive |
| Threat | The table after `<!-- sdlc:table declares=THREAT -->`: number, asset, trust boundary, threat, mitigation, NFR or CMP of the mitigation |

## 4. States

<!-- sdlc:diagram type=state ref=ADR -->
```mermaid
stateDiagram-v2
    [*] --> DeXuat: agent or author writes the ADR
    DeXuat --> DaChon: architect chooses an option, or gate 3 is signed
    DaChon --> BiThayThe: a new ADR supersedes this ADR
    BiThayThe --> [*]
```

The ADR status is held in the text (the status column of the ADR table) because it is signed content. Valid transitions per BR-S3-22: Proposed to Chosen; Chosen to Superseded. ADRs are not deleted: `commitUnit` rejects a unit that removes an existing ADR code.

## 5. Rules and algorithms

### 5.1. Technical constraints (FR-S3-01)

`saveConstraints` normalises names (removing extra whitespace, comparing case-insensitively) and then checks: a name may not have both a `must_use` row and a `must_not_use` row (ERR-S3-02). The version is optional; constraints with a version are compared by name, not by version.

### 5.2. Options and choosing an option (FR-S3-02, BR-S3-23)

`options.yaml` groups options by `decisionKey` (for example `architecture-style`, `storage`). `chooseArchOption(optionId, reason)`:

1. Fewer than 2 options with the same `decisionKey`: ERR-S3-01. More than 3 is blocked as soon as the agent commits `options.yaml`.
2. The chosen option must have `ratings` for every NFR whose phase is less than or equal to the current phase, each row with a `level` and a `reason` of 1 to 500 characters: otherwise ERR-S3-04 with the list of NFRs still empty.
3. Set `chosen = true` for this option and `false` for the other options with the same `decisionKey`.
4. Add an ADR to the ADR log with status Chosen: the context is taken from the decision description; the decision is the name and description of the option; the rejected options are the remaining options with their disadvantages; the related NFRs are the NFRs whose `level` is not `fails`. The ADR code is allocated via `allocateCode`.
5. One commit for `options.yaml` and the ADR log.

`supersedeAdr(adr, reason)`: the ADR must be Chosen; a new ADR is created as Proposed with a context containing the reason; when the new ADR becomes Chosen, the old ADR becomes Superseded and records the code of the ADR replacing it. If the document is Signed, a CR is required (ERR-DOC-03).

### 5.3. Assignment table (FR-S3-06, BR-S3-24)

The FR assignment table is generated, not written by hand: the default assignment rules by FR group and the list of per-FR overrides are in `docs/TSD/_data/assignment-rules.yaml`; the `compose-tsd` agent writes the rules file and the generator writes the table. `getAssignment(phase)` returns each row and `AssignmentStats`: `unassignedRequirements` are the FRs and NFRs whose phase is less than or equal to `phase` and that have no CMP; `emptyComponents` are the CMPs with no FR or NFR that are not of the shared infrastructure kind with an ADR.

### 5.4. API comparison (FR-S3-09, BR-S3-21)

`compareApiSpec` performs the algorithm in section 6.5 of the DDD overview and returns each difference as an `ApiDiff`. The result is not stored; CHK-S3-04 recomputes it on the `Snapshot`. From a difference, SCR-45 has a button that opens the CR form on the SRS with the API code prefilled (FR-S3-13).

### 5.5. DDD generator

`generate(snap) -> tệp`: reads `entities.yaml` and `endpoints.yaml`; generates `openapi.yaml`; generates the entity tables, the relationship diagram and the endpoint tables between the `GEN` lines of each DDD file; generates the assignment table. The generator is a pure function and its output is stable in declaration order. CHK-S3-03 additionally checks that rerunning the generator on the `Snapshot` yields exactly the content currently in the repo, to detect generated parts edited by hand.

### 5.6. Data model and threats on the web

`getDataModel` reads `entities.yaml` and also returns `unused`: entities not referenced by any endpoint and with no managing CMP. `listThreats` reads the `THREAT` table of the TSD.

### 5.7. Specific permissions

| Operation | Permission |
|---|---|
| Save constraints, edit fulfilment levels | Author |
| Choose an option, supersede an ADR | Signer holding the Architect sign role of gate 3 |

## 6. Endpoints

<!-- GEN:ENDPOINTS:BEGIN -->
| Method and path | Operation | Description | SCR | FR | CMP | Input | Output | Error codes |
|---|---|---|---|---|---|---|---|---|
| **Stage 3** | | | | | | | | |
| `GET /projects/{projectId}/s3/constraints` | `listConstraints` | Technical constraints | SCR-39 | FR-S3-01 | CMP-23 |  | `TechConstraint[]` |  |
| `PUT /projects/{projectId}/s3/constraints` | `saveConstraints` | Save the constraint list | SCR-39 | FR-S3-01 | CMP-23 | `{constraints:list:TechConstraint!}` | `{constraints:list:TechConstraint!}` | ERR-S3-02 |
| `GET /projects/{projectId}/s3/options` | `listArchOptions` | Architecture options and NFR comparison table | SCR-40 | FR-S3-02 | CMP-23 |  | `ArchOption[]` |  |
| `PUT /projects/{projectId}/s3/options/{optionId}/ratings` | `saveOptionRatings` | Edit the NFR fulfilment levels of an option | SCR-40 | FR-S3-02 | CMP-23 | `{ratings:list:NfrRating!}` | `ArchOption` |  |
| `POST /projects/{projectId}/s3/options/{optionId}/choose` | `chooseArchOption` | Choose an option, create an ADR with status Chosen | SCR-40, SCR-41 | FR-S3-02, FR-S3-03 | CMP-23 | `{reason:text!}` | `{adr:code!}` | ERR-S3-01, ERR-S3-04 |
| `POST /projects/{projectId}/s3/adrs/{adr}/supersede` | `supersedeAdr` | Supersede a Chosen ADR with a new ADR | SCR-41 | FR-S3-03 | CMP-23 | `{reason:text!}` | `{adr:code!}` | ERR-DOC-03 |
| `GET /projects/{projectId}/s3/assignment` | `getAssignment` | Table assigning FRs and NFRs to CMPs, with statistics | SCR-43 | FR-S3-06 | CMP-23 | `{phase:integer}` | `{rows:list:object!, stats:AssignmentStats!}` |  |
| `GET /projects/{projectId}/s3/data-model` | `getDataModel` | Entities, attributes and relationship diagram read from the DDD | SCR-44 | FR-S3-07 | CMP-23 |  | `{entities:list:object!, unused:list:string!}` |  |
| `POST /projects/{projectId}/s3/api-diff` | `compareApiSpec` | Compare the detailed API specification with the SRS | SCR-45 | FR-S3-08, FR-S3-09 | CMP-23 |  | `ApiDiff[]` | ERR-S3-03 |
| `GET /projects/{projectId}/s3/threats` | `listThreats` | Threat model read from the TSD | SCR-46 | FR-S3-11 | CMP-23 |  | `{threats:list:object!}` |  |
<!-- GEN:ENDPOINTS:END -->

## 7. Sequence diagrams

<!-- sdlc:diagram type=sequence ref=UC-13.1 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Enter constraints on SCR-39
    Web->>API: saveConstraints
    API->>CMP23: normalise names, check for duplicates across the two kinds
    alt a name is both must use and must not use
        CMP23-->>API: ERR-S3-02
    else
        CMP23->>CMP02: commit constraints.yaml
        CMP23-->>API: constraint list
    end
```

<!-- sdlc:diagram type=sequence ref=UC-13.2 -->
```mermaid
sequenceDiagram
    actor ND as Author
    actor KT as Architect
    ND->>Web: Click propose options on SCR-06
    Web->>API: startRun(stage 3, options)
    API->>CMP06: startRun
    CMP06->>CMP07: runSession
    CMP06->>CMP02: commit options.yaml (2 to 3 options per decision)
    KT->>Web: View the comparison table on SCR-40, edit fulfilment levels
    Web->>API: saveOptionRatings
    KT->>Web: Choose an option, enter a reason
    Web->>API: chooseArchOption
    API->>CMP23: chooseArchOption
    alt fewer than 2 options or empty cells remain
        CMP23-->>API: ERR-S3-01 or ERR-S3-04
    else
        CMP23->>CMP01: allocateCode(ADR)
        CMP23->>CMP02: commit options.yaml and the Chosen ADR
        CMP23-->>API: ADR code
    end
```

<!-- sdlc:diagram type=sequence ref=UC-13.3 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Click compose TSD on SCR-06
    Web->>API: startRun(stage 3, compose-tsd)
    API->>CMP06: startRun
    CMP06->>CMP07: runSession
    loop each section of the TSD
        CMP06->>CMP06: check structure, CMP and ADR codes within range
        CMP06->>CMP23: generate the assignment table from the assignment rules
        CMP06->>CMP02: commit section
    end
    ND->>Web: Open SCR-42, SCR-43
    Web->>API: getAssignment(phase)
    API->>CMP23: assignment table and statistics
    CMP23->>CMP03: FRs, NFRs by phase; CMPs
    CMP23-->>API: assignment rows, unassigned requirements, empty CMPs
```

<!-- sdlc:diagram type=sequence ref=UC-13.4 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: Click compose DDD on SCR-06
    Web->>API: startRun(stage 3, compose-ddd)
    API->>CMP06: startRun
    loop each CMP in code order
        CMP06->>CMP07: runSession continues
        CMP06->>CMP23: generate openapi.yaml and the tables
        CMP06->>CMP06: check the entities, endpoints, integrations schemas
        CMP06->>CMP02: commit CMP
    end
    ND->>Web: Open SCR-45
    Web->>API: compareApiSpec
    API->>CMP23: compare with the API table of the SRS
    alt the specification file cannot be read
        CMP23-->>API: ERR-S3-03
    else
        CMP23-->>API: ApiDiff[]
    end
```

<!-- sdlc:diagram type=sequence ref=UC-13.5 -->
```mermaid
sequenceDiagram
    actor ND as Author
    ND->>Web: From a difference on SCR-45 or an FR on SCR-43, click create CR on the SRS
    Web->>API: previewImpact(API code or FR)
    API->>CMP10: previewImpact
    CMP10-->>API: impact list
    ND->>Web: Confirm the SCR-16 form
    Web->>API: createCr
    API->>CMP10: createCr
    CMP10->>CMP02: commit CR
    Note over CMP04: When the SRS signer approves the CR, gate 2 is Reopened and gate 3 cannot be submitted until gate 2 is signed again (ERR-GAT-06)
```

## 8. Implementation of the CHK-S3 checks

| Code | Kind | Implementation |
|---|---|---|
| CHK-S3-01 | Blocking | Each effective FR and NFR whose phase is less than or equal to `currentPhase`: has at least one assignment row to an existing CMP |
| CHK-S3-02 | Blocking | Each CMP: has at least one FR or NFR assigned to it; or the kind column is "Hạ tầng dùng chung" and the ADR column holds an existing ADR code |
| CHK-S3-03 | Blocking | The rule set in section 6.4 of the DDD overview; and the generator output equals the content in the repo |
| CHK-S3-04 | Blocking | `compareApiSpec` returns an empty list, considering the SRS APIs whose related FRs belong to the current phase |
| CHK-S3-05 | Blocking | Each row of the `TECH` table: the version and licence columns are not empty; the ADR column holds an existing ADR code |
| CHK-S3-06 | Blocking | Each NFR: an ADR lists that NFR in its "Related NFRs" row and the ADR is not Superseded; or the NFR assignment row has a non-empty how-it-is-met column |
| CHK-S3-07 | Blocking | No name in the `TECH` table matches (after normalisation) a `must_not_use` row |
| CHK-S3-08 | Blocking | Each UC of the SRS in the current phase has exactly one `sdlc:diagram type=sequence ref=<mã UC>` directive in the DDD; each stateful object (listed in `docs/DDD/_data/stateful-objects.yaml`, prepared by the agent from the state diagrams and state tables of the SRS and approved by the author) has a `type=state ref=<tên>` directive |
| CHK-S3-09 | Blocking | Each entity in `entities.yaml` has an existing managing CMP, or is referenced by an endpoint |
| CHK-S3-10 | Flag | Each row of the `THREAT` table has a non-empty mitigation column |
| CHK-S3-11 | Flag | The review agent receives each NFR with its ADR and how it is met, and raises a flag when the option does not show that the threshold is reached |
| CHK-S3-12 | Statistics | Number of ADRs by status, number of CMPs, number of technologies, number of entities, number of endpoints, number of diagrams by type |

The layer that gate 3 is responsible for in CHK-COR-04: ADRs link up to NFRs or FRs; CMPs link up to FRs or NFRs (via the assignment table).
