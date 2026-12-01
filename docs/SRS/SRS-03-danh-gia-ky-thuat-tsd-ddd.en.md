---
sdlc: 1
id: SRS-03
type: SRS
stage: 2
title: "SRS-03. Stage 3: technical assessment, TSD and DDD"
language: en
version: "0.3"
translationOf: SRS-03
sourceHashes:
  "1": 9f11bd34a1fef884ec3f81809343677bf7e0f91a4b2aced8f683d25f28b272be
  "2": 95902639d3cccf8341e3cf8e8cbb12ae0b5289b04c96cfaff6c8239129669910
  "3": 24d7ed1b746face3d3fc81c7d167b07fc9f0f68b6427760f9a87295b62dff816
  "4": 652d4563ca0803168bb55a21f79ef8be3c59314394f72163e6fee41a39441114
  "5": d63fd8c95ba3ce430377f1637c2e4c07982281dac2006860757df7bd06f4c6bc
  "6": 0cd2a803377c7e11810820994d9a30eeb8afdd9613aa804c60f2caa58ee5bfcb
  "7": 31fec5bfc3bc014afd3df18d89e736f8547e15028236a6484570c19593ce987a
  "8": 7dcd6bf147777f7251c2a5cd54d56f8f3dd505876439912ece68702567d2eeeb
  "9": 3b03881426d65621454e1391cad8a0d004ec1385aed17e8c001ac636be8ccdb2
  "10": d01d10cb821c1db1be08fcb2de4c14457f87c298820e52126dc8f446d68872ce
  "11": 478cc38352e61f30383f8eef83ea927a31b55252091a380eed989229e2124876
  "12": bcef8102d90edd9b79c716944a1288549f6feead8888315fd3f43e658b36a700
  "13": 7acea955438ffe2f6c80b398f6514b4c2b01102a5e21024de1532507b5acfc13
  bang-ghi-nhan-thay-doi: 61d78cf41f817a838dbddec6764587276e7c6a263a9755481b71506c023cf839
---
# SRS-03. Stage 3: technical assessment, TSD and DDD

| Attribute | Value |
|---|---|
| Document code | SRS-03 |
| Version | 0.3 |
| Status | Signed: signed off by the product owner on 28/11/2026. Version 0.2 per change request no. 8 (content fixes for traceability violations), approved by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview SRS](SRS-SDLC-Studio-tong-quan.vi.md) version 0.1; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) version 0.1 |
| Source BRD | [BRD-03](../BRD/BRD-03-danh-gia-ky-thuat-tsd-ddd.vi.md) version 0.2: BRQ-S3-11 to BRQ-S3-23, BR-S3-01 to 06, CHK-S3-01 to 12 |
| Function | 13 |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version from BRD-03 | The product owner requested the SRS set | 0.1 |
| 0.1 | 29/11/2026 | FR-S3-01, FR-S3-03, FR-S3-05, FR-S3-06, FR-S3-09 | FRs now refer to BR-S3-01 to 06, BR-S3-22, BR-S3-24 | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 0.2 |
| 0.2 | 30/11/2026 | BR-S3-22 to 24 | Added the Scope, WHEN and THEN labels; the rule content is unchanged | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 0.3 |

The product owner signed off this document on 28/11/2026; content still marked "(pending confirmation, Open item n)" uses the proposed value until it is decided separately. Shared functions follow SRS-00. Codes FR-S3-01 to FR-S3-13 correspond to BRQ-S3-11 to BRQ-S3-23 respectively.

---

## 1. General description

### 1.1. Purpose

This document specifies the functions that turn a signed SRS into two technical documents: the TSD states the architecture, the technologies and the reasons for choosing them; the DDD states a design detailed enough for coding, covering data, APIs, processing flows and states.

### 1.2. Scope

In scope: technical constraints, architecture options and the comparison table, ADRs, architecture diagrams at 3 levels, the CMP list, technologies, the table assigning FRs and NFRs to CMPs, the data model, the detailed API specification and its comparison with the SRS, sequence and state diagrams, the threat model, gate 3. Screens SCR-39 to SCR-46.

Out of scope: writing source code (stage 5); building the real infrastructure (stage 7); user interface design (stage 4).

Stage 3 and stage 4 open together when gate 2 is Signed (pending confirmation, Open item 31).

### 1.3. Actors

| Actor | System role | Tasks |
|---|---|---|
| Architect | Author, Signer | Enters constraints, controls agents, selects options, signs the TSD and DDD |
| Information security | Signer | Reviews the threat model, signs the TSD |
| Technical lead | Viewer | Reviews the feasibility of the DDD |
| Architecture agent | (agent) | Proposes options, drafts the TSD |
| Detailed design agent | (agent) | Drafts the DDD CMP by CMP |
| Review agent | (agent) | Reviews in a separate session |

### 1.4. Inputs and outputs

| Type | Name | Storage location |
|---|---|---|
| Input | SRS in the Signed state (mandatory) | `docs/SRS` |
| Input | Technical constraints entered by the user | `docs/TSD` |
| Input | Existing source code of the running system (optional) | The project repo |
| Output | TSD, with generated CMP and ADR codes; includes the threat model | `docs/TSD` |
| Output | DDD: data model, API specification in a machine-readable format, diagrams | `docs/DDD` |
| Output | Table assigning FRs and NFRs to CMPs | `docs/TSD`; part of the traceability matrix |

## 2. Business process

```mermaid
flowchart TD
    A[Signed SRS] --> B[Enter technical constraints: SCR-39]
    B --> C[Agent proposes 2 to 3 options, compared NFR by NFR: SCR-40]
    C --> D[Architect selects an option; ADR recorded: SCR-41]
    D --> E[Agent drafts the TSD: 3-level diagrams, CMPs, technologies, threats]
    E --> F[Agent assigns FRs and NFRs to CMPs: SCR-43]
    F --> G[Agent drafts the DDD CMP by CMP]
    G --> H[System compares the DDD APIs with the SRS: SCR-45]
    H -- Mismatch because the SRS is incomplete or infeasible --> I[Create a CR on the SRS: FR-S3-13]
    H -- Mismatch caused by the DDD --> G
    H -- Match --> J[Submit the TSD and DDD to gate 3]
```

| Step | Actor | Action | Screen | System processing | Next step | Notes |
|---|---|---|---|---|---|---|
| 1 | Architect | Enters the list of technical constraints | SCR-39 | Checks for duplicates and contradictions; saves | 2 | ERR-S3-02 |
| 2 | Architect | Clicks propose options | SCR-06 | Runs the architecture agent; for a running system, the agent first reads the source code and records the current architecture | 3 | FR-S3-02, FR-S3-12 |
| 3 | Architect | Views the comparison table; selects one option for each decision | SCR-40, SCR-41 | Records the ADR in the Selected state; the other options are recorded in the rejected options part | 4 | ERR-S3-01 |
| 4 | Architect | Clicks draft TSD | SCR-06 | Runs the agent; assigns CMP codes; saves the diagrams, technologies and threat model | 5 | FR-S3-04, FR-S3-05, FR-S3-11 |
| 5 | Architect | Reviews the assignment table; edits | SCR-43 | Counts the unassigned FRs and NFRs and the CMPs without requirements | 6 | FR-S3-06 |
| 6 | Architect | Clicks draft DDD | SCR-06 | Runs the agent CMP by CMP; commits after each CMP | 7 | FR-S3-07 to 10, FR-S3-14 |
| 7 | Architect | Views the API comparison result | SCR-45 | Compares each SRS API with the endpoints in the DDD per BR-S3-21 | 6, 8 or create a CR | FR-S3-09 |
| 8 | Architect | Submits to gate 3 | SCR-06 | Per SRS-00 section 2.1 | End | |

## 3. Use cases

### 3.1. Use case list

<!-- sdlc:table declares=UC -->
| Code | Name | Actor | Priority | Main FRs |
|---|---|---|---|---|
| UC-13.1 | Enter technical constraints | Architect | Must Have | FR-S3-01 |
| UC-13.2 | Compare and select an architecture option | Architect, architecture agent | Must Have | FR-S3-02, FR-S3-03, FR-S3-12 |
| UC-13.3 | Draft the TSD and assign requirements to components | Architect, architecture agent | Must Have | FR-S3-04 to 06, FR-S3-11 |
| UC-13.4 | Draft the DDD and compare APIs with the SRS | Architect, detailed design agent | Must Have | FR-S3-07 to 10, FR-S3-14 |
| UC-13.5 | Create a CR on the SRS from stage 3 | Architect | Must Have | FR-S3-13 |

### 3.2. Main use case specifications

| Attribute | Content |
|---|---|
| Use Case ID | UC-13.2 |
| Name | Compare and select an architecture option |
| Description | As an architect, I want to see at least 2 architecture options compared against each NFR of the SRS, so that I can choose on a sound basis and with a record |
| Actor(s) | Architect; architecture agent |
| Priority | Must Have |
| Trigger | The architect clicks "Propose options" on SCR-06 |
| Pre-Condition(s) | Gate 2 is in Signed; the technical constraints are saved (an empty list is valid) |
| Post-Condition(s) | Each architecture decision has one ADR in the Selected state, recording the context, decision, rejected options, consequences and related NFRs |
| Basic Flow | 1. The system runs the architecture agent with the SRS and the technical constraints. 2. The agent writes 2 to 3 options, each with advantages, disadvantages and the level to which it meets each NFR per BR-S3-23. 3. The system displays the comparison table on SCR-40, with one row per NFR and one column per option. 4. The architect selects an option and enters a reason. 5. The system creates the ADR in the Selected state, assigns the ADR code, commits |
| Alternative Flow | 1a. The project has existing source code: the agent writes the "current architecture" section before proposing options (FR-S3-12). 4a. The architect asks the agent for one more option: the system reruns step 1 and keeps the existing options |
| Exception Flow | 4b. There is only 1 option: ERR-S3-01. 4c. The selected option uses a technology on the "must not use" list: the system shows a warning on SCR-40; if it is still selected, CHK-S3-07 fails on submission |
| Business Rules | BR-S3-04, BR-S3-05, BR-S3-06, BR-S3-22, BR-S3-23 |
| Non-Functional Requirement | NFR-07, NFR-15 |

## 4. Functional requirements

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-S3-01 | The user enters technical constraints as a structured list, each row belonging to one of three types: must use, must not use, available (BR-S3-06) | BRQ-S3-11 | Mandatory | 2 |
| FR-S3-02 | The system proposes at least 2 and at most 3 architecture options, with a table comparing how well each meets each NFR of the SRS per BR-S3-23 | BRQ-S3-12 | Mandatory | 2 |
| FR-S3-03 | Each architecture decision is recorded as an ADR with: code, state (Proposed, Selected, Superseded), context, decision, rejected options, consequences, related NFRs (BR-S3-05, BR-S3-22) | BRQ-S3-13 | Mandatory | 2 |
| FR-S3-04 | The TSD has architecture diagrams at 3 levels: system context, container, component. Each component has a CMP code, a name and a responsibility | BRQ-S3-14 | Mandatory | 2 |
| FR-S3-05 | Each selected technology records: name, version, licence, reason for choice, related ADR code (BR-S3-04) | BRQ-S3-15 | Mandatory | 2 |
| FR-S3-06 | The system builds a table assigning each FR and each NFR of the current phase to at least one CMP, and displays the number of unassigned FRs and NFRs and the number of CMPs without requirements (BR-S3-01, BR-S3-02, BR-S3-24) | BRQ-S3-16 | Mandatory | 2 |
| FR-S3-07 | The DDD has a data model containing entities, attributes, types, constraints, relationships, and an entity relationship diagram | BRQ-S3-17 | Mandatory | 2 |
| FR-S3-08 | The DDD has a detailed API specification in a machine-readable format. Each API of the SRS corresponds to at least one endpoint in the specification, and that endpoint records the SRS API code | BRQ-S3-18 | Mandatory | 2 |
| FR-S3-09 | The system compares the detailed API specification with the API specification of the SRS on field name, type, mandatory flag and error codes per BR-S3-21, and displays each difference (BR-S3-03) | BRQ-S3-19 | Mandatory | 2 |
| FR-S3-10 | The DDD has one sequence diagram for each UC and one state diagram for each stateful object stated in the SRS; each diagram records the UC code or object name | BRQ-S3-20 | Mandatory | 2 |
| FR-S3-11 | The threat model lists assets, trust boundaries, threats and mitigations. Each mitigation records the code of a security NFR or a CMP (pending confirmation, Open item 32) | BRQ-S3-21 | Should have | 2 |
| FR-S3-12 | For a running system, the agent reads the existing source code in the repo and writes the "current architecture" section into the TSD before proposing changes | BRQ-S3-22 | Should have | 2 |
| FR-S3-13 | From a stage 3 screen, the user opens the CR form on the SRS prefilled with the related FR, NFR or API codes | BRQ-S3-23 | Mandatory | 2 |
| FR-S3-14 | The system drafts the DDD CMP by CMP, commits after each CMP, and can resume from the first CMP not yet drafted after being stopped | BRQ-S3-17 | Mandatory | 2 |

## 5. Business rules

BR-S3-01 to BR-S3-06 keep the codes and content of section 6 of BRD-03. Additional rules:

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S3-21 | API comparison method | Scope: every API and EVT of the SRS in the current phase. For each API of the SRS, the system finds the endpoints in the DDD that record that API code, then compares 4 attributes: field name, type, mandatory flag, error codes. WHEN a field of the SRS is not in the DDD, or has a different type, or a different mandatory flag, or an error code of the SRS is not in the DDD, or the DDD has a field or error code that the SRS does not have THEN one difference is recorded. EXCEPTION: the DDD field is marked "technical" and records an ADR code | A number of differences greater than 0 makes CHK-S3-04 fail (BR-S3-03) |
| BR-S3-22 | ADR lifecycle | Scope: every ADR of the project. WHEN a new ADR replaces an ADR in the Selected state THEN the old ADR moves to Superseded and records the code of the ADR replacing it. ADRs are not deleted | Valid state transitions: Proposed to Selected; Selected to Superseded |
| BR-S3-23 | Level to which an option meets an NFR | Scope: the option comparison table of stage 3. WHEN a cell of the comparison table is written THEN the cell takes one of 3 values: Meets, Partially meets, Does not meet, with a reason of 1 to 500 characters | An empty cell makes the option unselectable |
| BR-S3-24 | Scope by phase | Scope: the CHKs of stage 3. WHEN requirement coverage is checked (BR-S3-01) THEN only FRs and NFRs with a phase less than or equal to the current phase of the project are counted | Unassigned FRs of a later phase do not block the gate |

## 6. Data

| Object | Attributes | Constraints |
|---|---|---|
| Technical constraint | Type (must use, must not use, available); technology or infrastructure name; version; note | A name does not belong to both "must use" and "must not use" at the same time |
| Architecture option | Name; description; advantages; disadvantages; level of meeting each NFR | Each decision has 2 to 3 options |
| ADR | Code; title; state; context; decision; rejected options; consequences; related NFRs; superseding ADR | Per BR-S3-22 |
| CMP | Code; name; responsibility; diagram level; type (business, shared infrastructure); explaining ADR (for the infrastructure type) | |
| Technology | Name; version; licence; reason for choice; ADR | Has an ADR, a version and a licence |
| Requirement assignment | FR or NFR code; CMP code; how it is met (for NFRs) | |
| Data entity | Name; attributes (name, type, constraints); relationships; CMPs or APIs using it | Used by at least 1 API or CMP |
| API endpoint | SRS API code; path and method, or event name; input fields, output fields (name, type, mandatory, technical marker); error codes | Records at least 1 SRS API code |
| Diagram | Type (context, container, component, entity relationship, sequence, state); UC code or object name; text description | |
| Threat | Asset; trust boundary; threat; mitigation; NFR or CMP of the mitigation | |

## 7. Screens

### 7.1. Screen list

Stage 3 shares SCR-06, SCR-07 (TSD and DDD editor), SCR-10 and SCR-11 of SRS-00.

<!-- sdlc:table declares=SCR -->
| Code | Name | Purpose and main content | FR | Permission |
|---|---|---|---|---|
| SCR-39 | Technical constraints | Form in section 7.2; constraint table by the 3 types | FR-S3-01 | Edit: Author |
| SCR-40 | Architecture option comparison | NFR × option table with the level met and the reason; advantages and disadvantages; warning on prohibited technologies; select button | FR-S3-02 | Select: Author |
| SCR-41 | ADR | ADR list by state; details of each ADR; link to the superseding ADR | FR-S3-03 | All permissions |
| SCR-42 | Architecture diagrams and CMPs | Three diagrams by level; CMP table with responsibilities; technology table | FR-S3-04, FR-S3-05, FR-S3-12 | All permissions |
| SCR-43 | Table assigning FRs and NFRs to CMPs | Requirement × CMP matrix; number of unassigned requirements; number of CMPs without requirements; edit assignments | FR-S3-06 | Edit: Author |
| SCR-44 | Data model | Entity relationship diagram; attribute table; where used | FR-S3-07 | All permissions |
| SCR-45 | API specification and comparison | Endpoint list by API code; table of differences with the SRS; create CR on SRS button | FR-S3-08, FR-S3-09, FR-S3-10, FR-S3-13 | Create CR: Author |
| SCR-46 | Threat model | Table of assets, boundaries, threats, mitigations; marks threats without a mitigation | FR-S3-11 | All permissions |

### 7.2. Field tables of data entry screens

SCR-39 Technical constraints:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Type | Single choice | M | Must use | Must use; Must not use; Available |
| 2 | Technology or infrastructure name | Text | M | (empty) | 1 to 100 characters; the same name with a contradicting type: ERR-S3-02 |
| 3 | Version | Text | O | (empty) | At most 50 characters |
| 4 | Note | Text | O | (empty) | At most 500 characters |

SCR-40 Select an option:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Selected option | Single choice | M | (empty) | There must be at least 2 options: ERR-S3-01; an option with an empty cell in the comparison table: ERR-S3-04 |
| 2 | Reason for choice | Multi-line text | M | (empty) | 10 to 2,000 characters; written into the "decision" part of the ADR |

## 8. Integrations

Stage 3 has no integration interface of its own. Agents go through API-01; existing source code is read through API-02. The machine-readable format of the API specification and the format validation rule set (CHK-S3-03) are chosen by the TSD of SDLC Studio.

## 9. Error codes

<!-- sdlc:table declares=ERR -->
| Code | Trigger condition | Message to the user | System response | Recommended action | Screen |
|---|---|---|---|---|---|
| ERR-S3-01 | Selecting an option when the decision has fewer than 2 options | At least 2 options are needed to select | No ADR is created | Ask the agent for more options | SCR-40 |
| ERR-S3-02 | A name belongs to both "must use" and "must not use" | Contradicting constraints, with the name | The new row is not saved | Edit one of the two rows | SCR-39 |
| ERR-S3-03 | The detailed API specification cannot be read in the chosen format | Invalid API specification, with the location | The comparison is not run; CHK-S3-03 fails on submission | Fix the specification | SCR-45 |
| ERR-S3-04 | The selected option still has an empty cell in the comparison table | The option has not been fully assessed against the NFRs | No ADR is created | Add the level met and the reason | SCR-40 |

## 10. Gate 3

Default signing roles: the Architect signs the TSD and DDD; Information security signs the TSD. The layers gate 3 is responsible for under CHK-COR-04: CMP (links up to an FR or NFR) and ADR (links up to an NFR or CMP).

In addition to CHK-COR-01 to CHK-COR-11:

| Code | Type | Data checked | Pass condition | Content of one violation |
|---|---|---|---|---|
| CHK-S3-01 | Blocking | Every FR and NFR with a phase less than or equal to the current phase | Each code is assigned to at least one CMP (BR-S3-01, BR-S3-24) | FR or NFR code |
| CHK-S3-02 | Blocking | Every CMP | Each CMP has at least one FR or NFR; or is of the shared infrastructure type and has an ADR (BR-S3-02) | CMP code |
| CHK-S3-03 | Blocking | Detailed API specification | Readable and does not violate the format validation rule set | Location, violated rule |
| CHK-S3-04 | Blocking | Comparison result per BR-S3-21 | The number of differences is 0 | API code, field or error code, value in the SRS, value in the DDD |
| CHK-S3-05 | Blocking | Technology table | Each technology has an existing ADR, a version and a licence (BR-S3-04) | Technology name, missing part |
| CHK-S3-06 | Blocking | Every NFR | Each NFR is recorded as related by at least one ADR, or has a way of being met in the assignment table (BR-S3-05) | NFR code |
| CHK-S3-07 | Blocking | Technology table and technical constraints | No technology has the same name as a "must not use" row (BR-S3-06) | Technology name |
| CHK-S3-08 | Blocking | Every UC and every stateful object in the SRS, in the current phase | Each UC has a sequence diagram recording the UC code; each object has a state diagram recording the object name | UC code or object name |
| CHK-S3-09 | Blocking | Every data entity | Each entity is used by at least one API endpoint or one CMP | Entity name |
| CHK-S3-10 | Flag | Threat model | Each threat has at least one mitigation | Threat |
| CHK-S3-11 | Flag | Each NFR and the selected option | The review agent judges whether the option can meet the NFR threshold | NFR code, reason |
| CHK-S3-12 | Statistics | TSD, DDD | (no pass condition) | Number of CMPs, ADRs, entities, API endpoints |

## 11. Acceptance criteria

| No. | Criterion | Requirement checked |
|---|---|---|
| 1 | From the signed SRS of the sample project, the system produces a TSD and DDD with all ADRs, the 3-level diagrams, the technology table, the assignment table, the data model, the API specification, sequence and state diagrams | FR-S3-03 to 10 |
| 2 | The rate of FRs and NFRs of the current phase assigned to a CMP is 100.0 % | FR-S3-06, CHK-S3-01 |
| 3 | A DDD seeded with 1 API field whose type differs from the SRS, 1 FR not assigned to a CMP and 1 technology without an ADR is blocked by gate 3 with exactly 3 violations under CHK-S3-04, CHK-S3-01, CHK-S3-05 | Gate 3 |
| 4 | A CR that changes an API in the SRS reopens gate 3, and the impact list contains exactly the endpoints and sequence diagrams in the answer key | FR-CHG-02, FR-CHG-05 |
| 5 | Selecting an option when there is only 1 option is rejected with ERR-S3-01 | FR-S3-02 |
| 6 | A DDD field marked "technical" with an ADR is not counted as a difference; removing the ADR makes it counted | BR-S3-21 |

The TSD of SDLC Studio itself on the sample project will decide Open item 21, 24, 26, 36, 37, 42.

## 12. BRQ to FR traceability

<!-- TRACE:BEGIN -->
| Detailed BRQ | Parent BRQ | Satisfying FR |
|---|---|---|
| BRQ-S3-11 | BRQ-S3-01 | FR-S3-01 |
| BRQ-S3-12 | BRQ-S3-01 | FR-S3-02 |
| BRQ-S3-13 | BRQ-S3-01 | FR-S3-03 |
| BRQ-S3-14 | BRQ-S3-01 | FR-S3-04 |
| BRQ-S3-15 | BRQ-S3-01 | FR-S3-05 |
| BRQ-S3-16 | BRQ-S3-03 | FR-S3-06 |
| BRQ-S3-17 | BRQ-S3-01 | FR-S3-07, FR-S3-14 |
| BRQ-S3-18 | BRQ-S3-01 | FR-S3-08 |
| BRQ-S3-19 | BRQ-S3-03 | FR-S3-09 |
| BRQ-S3-20 | BRQ-S3-01 | FR-S3-10 |
| BRQ-S3-21 | BRQ-S3-02 | FR-S3-11 |
| BRQ-S3-22 | BRQ-S3-01 | FR-S3-12 |
| BRQ-S3-23 | BRQ-S3-01 | FR-S3-13 |

13 of 13 detailed requirements of BRD-03 have a satisfying FR.
<!-- TRACE:END -->

## 13. Related open items

See section 12 of the overview SRS: Open item 21, 24, 26, 31, 32, 36, 37, 42, 48.
