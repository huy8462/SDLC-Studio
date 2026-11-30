---
sdlc: 1
id: SRS-02
type: SRS
stage: 2
title: "SRS-02. Stage 2: business analysis and SRS"
language: en
version: "0.3"
translationOf: SRS-02
sourceHashes:
  "1": 53c9d54778ab6be601ed547d933cf5cfa4b81a63fed06e39867bb519fc423e91
  "2": 4215018c971a421c7bafc6c990ebdddb0cc9713f4a6fcd4af3c4f4af979efd9f
  "3": 9c102c4fa5e2df8afbc96d0768b89d51de58d7d39fb70bd7810a1fb1891e8644
  "4": b607337fe05db212b4ae384ea4751bdc158d78b985b3c94029967788279b5965
  "5": 2ba48d83e13d41a4863f664883625073991534e9059502375ac3162134f0b332
  "6": c7991f4f12a988b4bcbf8c6ea8abaa929aab8031761707ba0f17f8e083aef841
  "7": f5831d950418aba7f68a90f60f2e9f35283ebec2df4d49c89f9ebd89f5bac639
  "8": c7b2731a6eae2591c279dcde594b4158bedc5e0c03ed88dd6cadfd7ef23a97b7
  "9": b4a1b4d01aee1914377e9f97c505bdf5f9058c758f690254c6cf18e4aca75806
  "10": f2f02306af18cbc45c019ddddde2587a841f8726b2c935d4621c34ce6491fa5c
  "11": 9567d700f676815475f267df25f745c297acdf96cc4475daf33272673b6499c8
  "12": 97f4293bb4bd43cc49333aeef93f0c33786997600918b80f18bbc194fb6b387e
  "13": 78ef73cac6d4e2b6663d8eeaf4536cd598930b1850ca2cc06379c2b3a174a46e
  bang-ghi-nhan-thay-doi: b4cc9dbb1e756d37d2ce7674aacc4e1aff19daf53384dca9ea0d82e04cb1fd58
---
# SRS-02. Stage 2: business analysis and SRS

| Attribute | Value |
|---|---|
| Document code | SRS-02 |
| Version | 0.3 |
| Status | Signed: signed off by the product owner on 28/11/2026. Version 0.2 per change request no. 8 (content fixes for traceability violations), approved by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview SRS](SRS-SDLC-Studio-tong-quan.vi.md) version 0.1; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) version 0.1 |
| Source BRD | [BRD-02](../BRD/BRD-02-phan-tich-nghiep-vu-va-srs.vi.md) version 0.2: BRQ-S2-11 to BRQ-S2-24, BR-S2-01 to 06, CHK-S2-01 to 11 |
| Function | 12 |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version from BRD-02 | The product owner requested the SRS set | 0.1 |
| 0.1 | 29/11/2026 | FR-S2-02, FR-S2-04, FR-S2-06 to 09, FR-S2-13; BR-S2-22 | FRs now refer to BR-S2-01 to 05, BR-S2-23; example codes in BR-S2-22 placed in backticks | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 0.2 |
| 0.2 | 30/11/2026 | BR-S2-23 | Added the Scope label | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 0.3 |

The product owner signed off this document on 28/11/2026; content still marked "(pending confirmation, Open item n)" uses the proposed value until it is decided separately. Shared functions follow SRS-00. Codes FR-S2-01 to FR-S2-14 correspond to BRQ-S2-11 to BRQ-S2-24 respectively.

---

## 1. General description

### 1.1. Purpose

This document specifies the functions that turn a signed BRD into an SRS detailed enough for design, coding and testing. The stage 2 pack reuses the product owner's existing SRS skill set: conventions, section writing, business rules, screens, APIs, diagrams, traceability, change management, publishing.

### 1.2. Scope

In scope: the BRD assessment report, the scope table and function list, processes, use cases, FRs, BRs, NFRs, screen specifications and layout-level wireframes, API specifications, error codes, diagrams, the vague word scan, recalculation of numeric examples, gate 2. Screens SCR-31 to SCR-37.

Out of scope: architecture and the physical data model (stage 3); the complete user interface and prototype (stage 4); the test case set (stage 6).

### 1.3. Actors

| Actor | System role | Tasks |
|---|---|---|
| Business analyst (BA) | Author | Drives the agents, answers questions, reviews and edits the SRS |
| Business unit | Signer | Answers business questions, signs the SRS |
| BA team lead | Signer | Signs the SRS |
| Analysis agent | (agent) | Assesses the BRD, drafts the SRS section by section |
| Review agent | (agent) | Reviews the SRS in a separate session |

### 1.4. Inputs and outputs

| Type | Name | Storage location |
|---|---|---|
| Input | BRD in the Signed status (mandatory) | `docs/BRD` |
| Input | Current-state documents uploaded by the user (optional) | `docs/SRS` |
| Output | BRD assessment report | `docs/SRS` |
| Output | SRS, with generated FR, BR, NFR, UC, SCR, API, EVT, ERR codes | `docs/SRS` |
| Output | API specification file (XLSX) and the traceability matrix from BO, BRQ to FR, BR, SCR, API (XLSX, HTML) | Export, regenerated from the source |

## 2. Business process

```mermaid
flowchart TD
    A[Signed BRD] --> B[Agent assesses the BRD: SCR-31]
    B --> C{Question type}
    C -- Business question --> D[BA answers or records as an open item]
    C -- BRD defect --> E[Create a CR on the BRD: FR-S2-02]
    D --> F[Agent prepares the scope table and function list: SCR-32]
    F --> G{BA approves the list?}
    G -- Edit --> F
    G -- Approve --> H[Agent drafts the SRS section by section]
    H --> I[BA reviews each section: SCR-07, SCR-33 to SCR-36]
    I -- Request to rewrite a section --> H
    I --> J[Scan vague words, recalculate numeric examples: SCR-37]
    J --> K[Submit to gate 2]
```

| Step | Actor | Action | Screen | System processing | Next step | Notes |
|---|---|---|---|---|---|---|
| 1 | BA | Clicks assess BRD | SCR-06 | Runs the analysis agent in assessment mode; saves the report | 2 | Gate 1 not yet Signed: ERR-GAT-01 |
| 2 | BA | Answers each question; records it as an open item; or creates a CR on the BRD | SCR-31 | Saves the answer; creates an open item; opens SCR-16 with the related BRQ | 3 | BR-S2-05 |
| 3 | BA | Clicks prepare scope | SCR-32 | Runs the agent; saves the scope table by phase and the function list | 4 | FR-S2-03 |
| 4 | BA | Edits and approves the function list | SCR-32 | Records the approved status | 5 | FR-S2-16 |
| 5 | BA | Clicks draft SRS | SCR-06 | Runs the agent to draft each section in turn; assigns codes; commits after each section | 6 | List not approved: ERR-S2-01 |
| 6 | BA | Reviews; edits manually or requests a rewrite of a section | SCR-07, SCR-33 to 36 | Saves; runs the traceability check; limits the edit scope per BR-S2-22 | 7 | FR-S2-12 |
| 7 | BA | Views the results of the vague word scan and the numeric examples | SCR-37 | Scans against the domain pack's list; recalculates each numeric example | 8 | FR-S2-06, FR-S2-13 |
| 8 | BA | Submits to gate 2 | SCR-06 | Per section 2.1 of SRS-00 | End | |

## 3. Use cases

### 3.1. Use case list

<!-- sdlc:table declares=UC -->
| Code | Name | Actor | Priority | Main FRs |
|---|---|---|---|---|
| UC-12.1 | Assess the BRD and handle questions | BA, analysis agent | Must Have | FR-S2-01, FR-S2-02 |
| UC-12.2 | Prepare and approve the scope and function list | BA | Must Have | FR-S2-03, FR-S2-16 |
| UC-12.3 | Draft the SRS section by section | BA, analysis agent | Must Have | FR-S2-04, FR-S2-05, FR-S2-07 to 11, FR-S2-15 |
| UC-12.4 | Rewrite a section | BA, analysis agent | Must Have | FR-S2-12 |
| UC-12.5 | Scan vague words and recalculate numeric examples | BA | Must Have | FR-S2-06, FR-S2-13 |

### 3.2. Main use case specifications

| Attribute | Content |
|---|---|
| Use Case ID | UC-12.3 |
| Name | Draft the SRS section by section |
| Description | As a BA, I want the agent to draft the SRS section by section from the signed BRD, so that each section is short enough for the agent to handle and I can review each part |
| Actor(s) | BA; analysis agent |
| Priority | Must Have |
| Trigger | The BA clicks "Draft SRS" on SCR-06 |
| Pre-Condition(s) | Gate 1 is in Signed; the function list is approved; the Claude connection is configured |
| Post-Condition(s) | The SRS contains all sections of the template; every FR, BR, NFR, UC, SCR, API, EVT, ERR has a code; the SRS is in Draft |
| Basic Flow | 1. The system sets the drafting order: general description and scope; processes and diagrams; use cases; the FRs and BRs of each function; NFRs; screens; APIs; error codes; impact assessment, transition, operational readiness. 2. For each section, the system runs the agent with the BRD, the BA's answers, the function list and the related SRS sections already drafted as input. 3. The agent writes the section; the system assigns codes and commits. 4. The system runs the traceability check and displays the progress by section on SCR-22. 5. After the last section, the system opens the SRS on SCR-07 |
| Alternative Flow | 2a. The BA chooses to draft a subset of functions instead of all: the system drafts only the sections of those functions. 4a. The BA stops the agent: the committed sections are kept; the next run continues from the first section not yet drafted |
| Exception Flow | 1a. The function list is not approved: ERR-S2-01. 3a. The agent writes a numeric example without the full structure: the section is still saved, ERR-S2-02 is displayed on SCR-37 |
| Business Rules | BR-S2-01 to BR-S2-04, BR-S2-06, BR-S2-21 |
| Non-Functional Requirement | NFR-12 |

| Attribute | Content |
|---|---|
| Use Case ID | UC-12.4 |
| Name | Rewrite a section |
| Description | As a BA, I want to ask the agent in words to rewrite a section without changing the rest of the SRS |
| Actor(s) | BA; analysis agent |
| Priority | Must Have |
| Trigger | The BA selects a section on SCR-07, enters a request and clicks "Rewrite" |
| Pre-Condition(s) | The SRS is in Draft or Needs update |
| Post-Condition(s) | Only the selected section and the sections that directly refer to its codes have changed; the codes of the section are unchanged |
| Basic Flow | 1. The system determines the set of sections allowed to be edited per BR-S2-22. 2. The system runs the agent with the selected section, the BA's request and the set of sections allowed to be edited. 3. The system compares the content before and after. 4. The system displays the differences by section for the BA to accept or discard. 5. The BA accepts: the system commits |
| Alternative Flow | 4a. The BA discards: the system does not commit, the content stays as before |
| Exception Flow | 3a. The agent edits a section outside the allowed set: the system removes that edit and reports ERR-S2-03 with the list of removed sections |
| Business Rules | BR-S2-22, BR-COR-06 |
| Non-Functional Requirement | NFR-12 |

## 4. Functional requirements

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-S2-01 | Before drafting the SRS, the system prepares a BRD assessment report containing: the list of BRQs lacking the information needed to write FRs, the list of contradictions, the list of questions for the business; each row records the related BRQ code | BRQ-S2-11 | Mandatory | 1 |
| FR-S2-02 | From a question that points out a BRD defect, the user clicks a button to open the CR form prefilled with the related BRQ code and the question content (BR-S2-05) | BRQ-S2-12 | Should have | 1 |
| FR-S2-03 | The SRS has a scope table by phase and a function list table. Each FR records one phase that exists in the scope table; each UC belongs to exactly one function in the list | BRQ-S2-13 | Mandatory | 1 |
| FR-S2-04 | Each FR has: a code, a single-idea statement with a subject and a verb, at least one source BRQ, a phase, a priority (BR-S2-01) | BRQ-S2-14 | Mandatory | 1 |
| FR-S2-05 | Each BR has: a scope, a WHEN condition, a THEN behaviour, and an EXCEPTION if any. A BR with a formula has at least one numeric example declared per BR-S2-21 | BRQ-S2-15 | Mandatory | 1 |
| FR-S2-06 | The system recalculates each numeric example with a deterministic calculator, without calling an AI model, and compares the result with the result recorded in the SRS (BR-S2-02) | BRQ-S2-16 | Mandatory | 1 |
| FR-S2-07 | Each NFR has a numeric target with a unit and a verification method. An undecided number is recorded as "(proposed)" or "(pending confirmation, Open item n)" and is in the open item list (BR-S2-03) | BRQ-S2-17 | Mandatory | 1 |
| FR-S2-08 | Each SCR has: a purpose, related FRs, a region-level layout wireframe, a field table (name, type, mandatory, validation rule), permissions, states, messages (pending confirmation, Open item 29) (BR-S2-04) | BRQ-S2-18 | Mandatory | 1 |
| FR-S2-09 | Each API has: a purpose, related FRs, an input table, an output table, error codes, repeated call rules, timeout and retry, sample data. The system exports the API specification file to XLSX (BR-S2-04) | BRQ-S2-19 | Mandatory | 1 |
| FR-S2-10 | Each ERR error code has: a trigger condition, a message to the user, a system response, a recommended action | BRQ-S2-20 | Mandatory | 1 |
| FR-S2-11 | The system draws process, sequence, state and use case diagrams from text descriptions in the SRS, displays them on the web and inserts them as images into the DOCX and HTML exports | BRQ-S2-21 | Mandatory | 1 |
| FR-S2-12 | The user asks the agent in words to rewrite a section. The system accepts changes only in that section and in the sections that directly refer to its codes (BR-S2-22) | BRQ-S2-22 | Mandatory | 1 |
| FR-S2-13 | The system scans for vague words against the domain pack's list in the statements of FRs, BRs, NFRs, and points out each location with a suggestion to rewrite it as a measurable target (BR-S2-23) | BRQ-S2-23 | Mandatory | 1 |
| FR-S2-14 | The stage 2 pack reuses the existing SRS skill set, after replacing the internal bank template with a self-built template that keeps the section structure (pending confirmation, Open item 30) | BRQ-S2-24 | Mandatory | 0 |
| FR-S2-15 | The system drafts the SRS section by section, commits after each section, and can continue from the first section not yet drafted after being stopped | BRQ-S2-13 | Mandatory | 1 |
| FR-S2-16 | The system runs the agent to draft detailed sections only after the user approves the function list | BRQ-S2-13 | Mandatory | 1 |

## 5. Business rules

BR-S2-01 to BR-S2-06 keep the codes and content in section 6 of BRD-02. Additional rules:

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S2-21 | Declaring and recalculating numeric examples | Scope: every BR with a formula. Each numeric example declares 4 parts: the expression, the value of each variable, the rounding rule (truncation or rounding to k decimal places), the result. WHEN the result recalculated by the deterministic calculator differs from the declared result THEN CHK-S2-05 fails; the allowed difference is 0 | Example: expression A ÷ B × 100, A = 39, B = 41, truncated to 1 decimal place, declared result 95.1. Recalculation: 95.1219 truncated to 95.1: matches. If the SRS records 95.2, it does not match |
| BR-S2-22 | Edit scope when rewriting a section | Scope: FR-S2-12. Set of sections allowed to be edited = the selected section + every section that directly refers to a code declared in the selected section. WHEN the agent edits a section outside this set THEN the system removes that edit | Example: rewriting `FR-BAL-03`; `BR-BAL-02` and SCR-04 refer to `FR-BAL-03` so they belong to the set; `FR-BAL-04` does not refer to it so it does not belong |
| BR-S2-23 | Location of the vague word scan | Scope: CHK-COR-09 on the SRS. WHEN a word from the list appears in the statement of an FR, BR or NFR THEN CHK-COR-09 fails. EXCEPTION: the word is in a verbatim quotation from the BRD, in the glossary, or in the vague word list table itself | Reduces false reports in parts that are not requirements |

## 6. Data

| Object | Attributes | Constraints |
|---|---|---|
| BRD assessment row | Type (missing information, contradiction, business question); related BRQ; content; status (New, Answered, Became open item, Became CR); answer; related CR | At least 1 BRQ |
| Function | Number; name; phase; notes; approval status | Number is unique |
| UC | Code; name; description; actors; priority; pre-conditions, post-conditions; basic flow, alternative flow, exception flow; BRs; NFRs | Belongs to exactly 1 function |
| FR | Code; statement; source BRQs; priority; phase | At least 1 source BRQ |
| BR | Code; name; scope; WHEN; THEN; EXCEPTION; numeric examples | Has a numeric example if it has a formula |
| Numeric example | BR; expression; variable values; rounding rule; result; recalculated result | Per BR-S2-21 |
| NFR | Code; requirement; target; unit; verification method; phase | Has a target or an open item |
| SCR | Code; name; purpose; FRs; wireframe; fields; permissions; states; messages; "internal screen" flag | At least 1 FR |
| SCR field | Name; type; mandatory; default; validation rule | Has a type and a validation rule |
| API, EVT | Code; name; purpose; FRs; input; output; error codes; repeated calls; timeout; retry; examples | At least 1 FR |
| ERR | Code; condition; message; response; action; "displayed to end users" flag | |
| Diagram | Type (process, sequence, state, use case); text description; containing section | |

## 7. Screens

### 7.1. Screen list

Stage 2 shares SCR-06, SCR-07 (section-based SRS editor), SCR-10 and SCR-11 of SRS-00.

<!-- sdlc:table declares=SCR -->
| Code | Name | Purpose and main content | FR | Permission |
|---|---|---|---|---|
| SCR-31 | BRD assessment and questions | Three lists: missing information, contradictions, questions; answer box; "record as open item" button; "create CR on BRD" button | FR-S2-01, FR-S2-02 | Edit: Author |
| SCR-32 | Scope and function list | Scope table by phase; function table; edit, add, remove; approve button | FR-S2-03, FR-S2-16 | Edit: Author |
| SCR-33 | FR, BR, NFR tables | Three tables filterable by function, phase, priority; marks rows missing a source BRQ or a target | FR-S2-04, FR-S2-05, FR-S2-07 | All roles |
| SCR-34 | Screens and wireframes | SCR list; wireframe; field table; permissions; states; messages | FR-S2-08 | All roles |
| SCR-35 | API and error code tables | API, EVT list; input and output tables; ERR table; export XLSX button | FR-S2-09, FR-S2-10 | All roles |
| SCR-36 | Diagrams | Diagram list by type; drawing; source description; syntax errors if any | FR-S2-11 | All roles |
| SCR-37 | Vague words and numeric examples | List of vague words with locations and suggestions; numeric example table with the declared result, the recalculated result, match or not | FR-S2-06, FR-S2-13 | All roles |

### 7.2. Field tables of data entry screens

SCR-31 BRD assessment and questions:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Answer | Multi-line text | M when "Answered" is chosen | (empty) | 1 to 5,000 characters |
| 2 | Handling | Single choice | M | (empty) | Answered; Record as open item; Create CR on BRD |
| 3 | Recommendation for the open item | Text | O | (empty) | At most 500 characters; used when "Record as open item" is chosen |

SCR-32 Scope and function list:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Function name | Text | M | (empty) | 1 to 150 characters; not duplicated within the list |
| 2 | Phase | Drop-down list | M | First phase of the scope table | Only phases in the scope table can be chosen |
| 3 | Notes | Text | O | (empty) | At most 500 characters |

## 8. Integrations

Stage 2 has no integration interface of its own. The analysis agent goes through API-01. The API specification XLSX file and the traceability matrix are exports per FR-PUB-02.

## 9. Error codes

<!-- sdlc:table declares=ERR -->
| Code | Trigger condition | Message to the user | System response | Recommended action | Screen |
|---|---|---|---|---|---|
| ERR-S2-01 | Running the drafting of detailed sections while the function list is not approved | The function list must be approved first | Does not run the agent | Approve on SCR-32 | SCR-06 |
| ERR-S2-02 | A numeric example is missing one of the 4 parts of BR-S2-21 | The numeric example lacks the information needed for recalculation, with the BR code | Marks the example as "cannot be recalculated"; CHK-S2-05 fails on submission | Add the missing part | SCR-37 |
| ERR-S2-03 | The agent edits a section outside the allowed set when rewriting a section | Some out-of-scope changes were removed, with the list of sections | Removes the edits outside the set; keeps the valid edits for the user to view | If that section needs editing, request a separate rewrite | SCR-07 |
| ERR-S2-04 | The diagram description has invalid syntax | The diagram cannot be drawn, with the error location | Displays the source description instead of the drawing | Fix the diagram description | SCR-36, SCR-07 |

## 10. Gate 2

Default signing roles: BA team lead, Business unit. The layers gate 2 is responsible for under CHK-COR-04: FR (links up to a BRQ); BR, UC, SCR, API, EVT (link up to an FR). CHK-COR-09 is of the Blocking type at this gate, per BR-S2-23.

In addition to CHK-COR-01 to CHK-COR-11:

| Code | Type | Data checked | Pass condition | Content of one violation |
|---|---|---|---|---|
| CHK-S2-01 | Blocking | Every BRQ with Mandatory priority within the scope of the SRS | Each BRQ has at least one FR recording it as a source, or is recorded as "Not applicable" with a reason in the SRS (BR-S2-01) | BRQ code |
| CHK-S2-02 | Blocking | FR table | Each FR has at least one existing source BRQ, has a phase in the scope table, has a priority among the 3 values | FR code, missing column |
| CHK-S2-03 | Blocking | Every SCR, API, EVT | Each code records at least one existing FR (BR-S2-04) | SCR, API or EVT code |
| CHK-S2-04 | Blocking | NFR table | Each NFR has a target consisting of a number and a unit, or has a note pointing to an existing open item (BR-S2-03) | NFR code |
| CHK-S2-05 | Blocking | Every numeric example | Each example has all 4 parts and the recalculated result equals the declared result (BR-S2-02, BR-S2-21) | BR code, declared result, recalculated result |
| CHK-S2-06 | Blocking | BR table | Each BR has a non-empty scope, WHEN and THEN | BR code, missing part |
| CHK-S2-07 | Blocking | Every ERR code referred to by an SCR or API | Each code is in the ERR table | ERR code, reference location |
| CHK-S2-08 | Blocking | Every field of every SCR | Each field has a non-empty type and validation rule | SCR code, field name |
| CHK-S2-09 | Flag | Each FR | The review agent judges whether the FR has exactly one idea and is verifiable | FR code, reason |
| CHK-S2-10 | Flag | Each BR | The review agent judges whether the boundary cases of the condition have been described | BR code, missing boundary case |
| CHK-S2-11 | Statistics | SRS | (no pass condition) | Number of FRs, BRs, NFRs, SCRs, APIs; number of open items |

## 11. Acceptance criteria

| No. | Criterion | Requirement checked |
|---|---|---|
| 1 | From the signed BRD of the sample project, the system produces an SRS containing: the scope table, the function list, FRs, BRs, NFRs, SCRs, APIs, ERRs, diagrams | FR-S2-03 to 11 |
| 2 | The coverage rate from BO through BRQ to FR of the sample project is 100.0 % per BR-COR-21 | CHK-S2-01, FR-TRC-02 |
| 3 | An SRS seeded with 1 Mandatory BRQ without an FR, 1 NFR without a target, 1 incorrect numeric example and 1 vague word is blocked by gate 2 with exactly 4 violations under CHK-S2-01, CHK-S2-04, CHK-S2-05, CHK-COR-09 | Gate 2 |
| 4 | A request to rewrite an FR does not change the content of the sections that do not refer to that FR: the differences before and after lie only within the set of sections of BR-S2-22 | FR-S2-12 |
| 5 | The SRS can be exported to DOCX and HTML in both languages; the API specification file can be exported to XLSX | FR-S2-09, FR-PUB-01, FR-PUB-02 |
| 6 | The example of BR-S2-21 is recalculated as 95.1 and reported as matching; changing the declared result to 95.2 makes it report a mismatch | FR-S2-06 |
| 7 | Stopping the agent after 3 sections have been drafted and then running it again: the 3 earlier sections are not redrafted, the agent continues from the 4th section | FR-S2-15 |

This SRS set of SDLC Studio itself is the first product of stage 2 on the sample project.

## 12. BRQ to FR traceability

<!-- TRACE:BEGIN -->
| Detailed BRQ | Parent BRQ | Satisfying FR |
|---|---|---|
| BRQ-S2-11 | BRQ-S2-01 | FR-S2-01 |
| BRQ-S2-12 | BRQ-S2-01 | FR-S2-02 |
| BRQ-S2-13 | BRQ-S2-01 | FR-S2-03, FR-S2-15, FR-S2-16 |
| BRQ-S2-14 | BRQ-S2-01 | FR-S2-04 |
| BRQ-S2-15 | BRQ-S2-01 | FR-S2-05 |
| BRQ-S2-16 | BRQ-S2-02 | FR-S2-06 |
| BRQ-S2-17 | BRQ-S2-01 | FR-S2-07 |
| BRQ-S2-18 | BRQ-S2-01 | FR-S2-08 |
| BRQ-S2-19 | BRQ-S2-01 | FR-S2-09 |
| BRQ-S2-20 | BRQ-S2-01 | FR-S2-10 |
| BRQ-S2-21 | BRQ-S2-01 | FR-S2-11 |
| BRQ-S2-22 | BRQ-S2-01 | FR-S2-12 |
| BRQ-S2-23 | BRQ-S2-02 | FR-S2-13 |
| BRQ-S2-24 | BRQ-S2-01 | FR-S2-14 |

14 of 14 detailed requirements of BRD-02 have a satisfying FR.
<!-- TRACE:END -->

## 13. Related open items

See section 12 of the overview SRS: Open item 29, 30, 48, 49.
