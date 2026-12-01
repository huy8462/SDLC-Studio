---
sdlc: 1
id: SRS-06
type: SRS
stage: 2
title: "SRS-06. Stage 6: test cases, SIT and UAT"
language: en
version: "0.5"
translationOf: SRS-06
sourceHashes:
  "1": cb246873afc59df3f4e5dc71c045337caafe1bd12c7bea06b939a384484c1c5a
  "2": 96414b5ef5f45cfb7db9e60f6857dbdded15f2f6d92bd8e72066228397525b66
  "3": 3fa4ec125c1ead011c7f3b4a179fc5b17250246db9d8fbeb2ec43fcd750edcc5
  "4": cceec7e347ac2bde7c7d33fad813d6ef570f0e17ef15649253cf47c14cca83da
  "5": 6ef5b4697c6b5f6dd12c9c850eccc6aa60e08c3e5bda22226d4c09e58ceb24b4
  "6": 4434fda4a6bd639b0e54de8674065eefe40ee94019f46ff68cc10d7c5985a8a6
  "7": 402a9ac7c9c1869ed7be6c6f600335396256c690acfecef36a0cc3c74bddd307
  "8": 9b950a10e6e43eed5217b40e9d14223de1ba57e5d6f7495374d03a7295f9188c
  "9": d88aea190bbbab606a6610de156a89dcab9b94a80c21c366dcec1452e80aba51
  "10": ba4be5c3c869d678d4e9812efc468c9bb1104067ac0dfafb9437ff33402ccf5c
  "11": f3643c9df6240dd601d0445b5e5175cbaa3e27ccf54d1e0c8d02891b2baac5a4
  "12": 1b33f7621463cd15f03acdfbc1343e2312393e9dce01ae1c2cae6ad17569a3a1
  "13": 7e3fa579e16db7560e13dbfedffee5642d46e819860ef06084206a8373861c68
  bang-ghi-nhan-thay-doi: 8742924244094cb74ede97ebc4019da1bd0be465bcee8a6595c95790738e20ff
---
# SRS-06. Stage 6: test cases, SIT and UAT

| Attribute | Value |
|---|---|
| Document code | SRS-06 |
| Version | 0.5 |
| Status | Signed: the product owner signed off on 28/11/2026; version 0.3 per change request no. 4 (the five proposals of stage 4), approved by the product owner on 29/11/2026; version 0.4 per change request no. 8 (content fixes for traceability violations), approved by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview SRS](SRS-SDLC-Studio-tong-quan.vi.md) version 0.2; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) version 0.2 |
| Source BRD | [BRD-06](../BRD/BRD-06-kiem-thu-sit-uat.vi.md) version 0.2: BRQ-S6-11 to BRQ-S6-27, BR-S6-01 to 07, CHK-S6-01 to 11 |
| Function | 16 |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version from BRD-06 | The product owner requested the SRS set | 0.1 |
| 0.1 | 28/11/2026 | Section 1.2 | Removed the pending-confirmation note on the test design part opening after gate 2 | Decided by the product owner on 28/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | Section 7.2, section 13 | Added the field table of SCR-60 (2 fields); closed Open item 48 | Change request no. 4: the five proposals of stage 4 approved by the product owner when signing stage 4 on 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | FR-S6-06, FR-S6-08, FR-S6-10 to 12 | FRs now refer to BR-S6-01, BR-S6-02, BR-S6-06, BR-S6-07, BR-S6-24, BR-S6-25 | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 0.4 |
| 0.4 | 30/11/2026 | BR-S6-21 to 25; after the BR table | Added the Scope, WHEN, THEN labels; added a numeric example block for BR-S6-21 | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 0.5 |

The product owner signed off this document on 28/11/2026; content still marked "(pending confirmation, Open item n)" uses the proposed value until it is decided separately. Shared functions follow SRS-00. Codes FR-S6-01 to FR-S6-17 correspond to BRQ-S6-11 to BRQ-S6-27 respectively.

---

## 1. General description

### 1.1. Purpose

This document specifies the functions that help prove the software meets its requirements through two rounds: SIT performed by the test team and UAT performed by the business, with a defect log and an acceptance record.

### 1.2. Scope

In scope: the test plan, test cases, test data, the coverage matrix, automated scripts, SIT runs, manual test results, the defect log, UAT scripts and sessions, the acceptance record, gate 6. Screens SCR-57 to SCR-64. Integration API-10; reuses API-07.

Out of scope: unit tests (stage 5); performance and security testing (stage 7); integration with external defect management tools in Phase 3 (pending confirmation, Open item 40).

Stage 6 has two parts (BR-COR-25; decided by the product owner on 28/11/2026):

| Part | Content | Opens when | Phase |
|---|---|---|---|
| Test design | Generating and approving test cases, test data, the coverage matrix | Gate 2 Signed | 2 |
| SIT and UAT | Automated scripts, SIT runs, defect log, UAT, acceptance record | Gate 5 Signed | 3 |

Gate 6 is a single gate with two signatures (pending confirmation, Open item 41).

### 1.3. Actors

| Actor | System role | Tasks |
|---|---|---|
| Test lead | Author, Signer | Approves the plan and test cases, signs the SIT result |
| Tester | Author | Drives the agents, runs manual tests, records defects |
| Business unit | Author (records UAT results), Signer | Performs UAT, signs the acceptance record |
| Developer | Author | Fixes defects through stage 5 |
| Test design agent | (agent) | Generates test cases and test data from the SRS, in a session separate from the code agent |
| Automation agent | (agent) | Writes automated scripts for UI and API |
| Review agent | (agent) | Reviews coverage in a separate session |

### 1.4. Inputs and outputs

| Type | Name | Storage location |
|---|---|---|
| Input | SRS in the Signed state: FR, BR, SCR, API, ERR, numeric examples | `docs/SRS` |
| Input | DDD in the Signed state: detailed API specification (for the SIT part) | `docs/DDD` |
| Input | Build that has passed gate 5 | Commit hash of the main branch |
| Output | Test plan; test case set, generating TC codes | `docs/TEST` |
| Output | Automated scripts | Test folder of the repo |
| Output | SIT report; defect log, generating DEF codes; evidence | `docs/TEST` |
| Output | UAT scripts; acceptance record | `docs/TEST` |

## 2. Business process

```mermaid
flowchart TD
    A[Signed SRS] --> B[Agent generates test cases and data: SCR-58]
    B --> C[Test lead approves the test case set; views the coverage matrix: SCR-59]
    C --> D[Agent writes automated scripts]
    E[Build passed gate 5] --> F[Run SIT: SCR-60, SCR-61]
    D --> F
    F --> G{Any failed TC?}
    G -- Yes --> H[Record DEF: SCR-62; fix through stage 5] --> F
    G -- No Critical or High DEF left --> I[UAT session: SCR-63]
    I --> J{Any failed step?}
    J -- Yes --> H
    J -- No --> K[Acceptance record: SCR-64]
    K --> L[Submit to gate 6]
```

| Step | Actor | Action | Screen | System processing | Next step | Notes |
|---|---|---|---|---|---|---|
| 1 | Tester | Clicks generate test cases | SCR-06 | Runs the test design agent with the SRS; assigns TC codes; generates fake data | 2 | Gate 2 not Signed: ERR-GAT-01 |
| 2 | Test lead | Reviews, edits, approves the test case set | SCR-58, SCR-59 | Records the approval state; calculates the coverage matrix | 3 | FR-S6-19 |
| 3 | Tester | Clicks write automated scripts | SCR-06 | Runs the automation agent for TCs whose run mode is "automated" | 4 | Gate 5 not Signed: ERR-GAT-01 |
| 4 | Tester | Declares the build and environment; clicks run SIT | SCR-60 | Runs the scripts through API-07, API-10; stores results and evidence per TC | 5 | ERR-S6-01, ERR-S6-07 |
| 5 | Tester | Runs manual TCs, enters the result of each step, attaches evidence | SCR-61 | Stores results linked to the build | 6 | FR-S6-09 |
| 6 | Tester | For each failed TC: creates a DEF or links it to an open DEF | SCR-62 | Assigns a DEF code; prefills the TC, requirement code, build, evidence | 7 | FR-S6-10 |
| 7 | Developer | Fixes the defect through stage 5; moves the DEF to Awaiting retest | SCR-62 | Reruns the TC that found the defect and the TCs with the same requirement code | 4 or 8 | FR-S6-12 |
| 8 | Business unit | Starts a UAT session; records the result of each step | SCR-63 | Checks BR-S6-03; a failed step creates a DEF | 7 or 9 | ERR-S6-02 |
| 9 | Tester | Clicks create acceptance record | SCR-64 | Collects the scope, build, results by UC, open DEFs | 10 | FR-S6-15 |
| 10 | Test lead | Submits to gate 6 | SCR-06 | Per SRS-00 section 2.1 | End | |

## 3. Use cases

### 3.1. Use case list

<!-- sdlc:table declares=UC -->
| Code | Name | Actor | Priority | Main FRs |
|---|---|---|---|---|
| UC-16.1 | Generate and approve test cases | Tester, Test lead | Must Have | FR-S6-01 to 06, FR-S6-18, FR-S6-19 |
| UC-16.2 | Write automated scripts | Tester, automation agent | Must Have | FR-S6-07 |
| UC-16.3 | Run SIT and enter manual results | Tester | Must Have | FR-S6-08, FR-S6-09, FR-S6-17, FR-S6-21 |
| UC-16.4 | Manage defects | Tester, Developer | Must Have | FR-S6-10 to 12, FR-S6-16 |
| UC-16.5 | Perform UAT | Business unit | Must Have | FR-S6-13, FR-S6-14, FR-S6-20 |
| UC-16.6 | Create the acceptance record | Tester, Business unit | Must Have | FR-S6-15 |

### 3.2. Main use case specifications

| Attribute | Content |
|---|---|
| Use Case ID | UC-16.3 |
| Name | Run SIT and enter manual results |
| Description | As a tester, I want to run the whole test case set on a specific build and store evidence for each test case |
| Actor(s) | Tester |
| Priority | Must Have |
| Trigger | The user clicks "Run SIT" on SCR-60 |
| Pre-Condition(s) | Gate 5 is Signed; the test case set is approved; the build and the SIT environment address are declared |
| Post-Condition(s) | Each TC run has one result linked to the build code, with evidence; each failed TC has a DEF |
| Basic Flow | 1. The user selects the build and environment. 2. The system runs the automated scripts in turn: UI TCs through API-07, API TCs through API-10. 3. The system stores the result of each TC with a screenshot or the request and response content. 4. The user opens each manual TC on SCR-61, follows the steps, selects Pass or Fail for each step and attaches evidence. 5. The system calculates the TC result: Pass when every step passes. 6. The system displays a summary by TC and by FR |
| Alternative Flow | 2a. The user reruns only the failed TCs or the TCs of one requirement code. 3a. A TC has a result different from the previous run on the same build: the system marks the TC as "flaky" (BR-S6-23) |
| Exception Flow | 1a. The build or environment is not declared: ERR-S6-01. 2b. The SIT environment cannot be reached: ERR-S6-07; the run stops, the results obtained so far are kept. 4a. A failed step has no comment: ERR-S6-06 |
| Business Rules | BR-S6-04, BR-S6-23 |
| Non-Functional Requirement | NFR-02, NFR-13 |

| Attribute | Content |
|---|---|
| Use Case ID | UC-16.5 |
| Name | Perform UAT |
| Description | As a business unit, I want to follow UAT scripts written in business language and record the result of each step, so that I have grounds to sign the acceptance record |
| Actor(s) | Business unit |
| Priority | Must Have |
| Trigger | The user clicks "Start UAT session" on SCR-63 |
| Pre-Condition(s) | No DEF of Critical or High severity remains in a state other than Closed and Not a defect (BR-S6-03); a UAT script exists for every UC of the iteration |
| Post-Condition(s) | Each step of each script has a Pass or Fail result linked to the build; each failed step has a DEF |
| Basic Flow | 1. The system displays the list of scripts by UC. 2. The user opens a script; the system displays each step with the expected result and FR code. 3. The user performs the step in the software, selects Pass or Fail, enters a comment. 4. The system stores the result. 5. After the last step, the system calculates the UC result: Pass when every step passes |
| Alternative Flow | 3a. A failed step: the system creates a DEF prefilled with the UC, step, FR code, build, comment; the user selects the severity |
| Exception Flow | 1a. A Critical or High DEF is not yet closed: ERR-S6-02. 3b. A failed step has no comment: ERR-S6-06. 3c. The build changes during the session: results recorded on the old build are not counted (BR-S6-04); the system reports the number of steps to redo |
| Business Rules | BR-S6-02, BR-S6-03, BR-S6-04 |
| Non-Functional Requirement | NFR-15 |

## 4. Functional requirements

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-S6-01 | Each TC has: a code, the source requirement code (FR, BR, SCR or API), pre-conditions, data, steps, the expected result, the type (positive, boundary, error), the run mode (automated, manual), the priority | BRQ-S6-11 | Mandatory | 2 |
| FR-S6-02 | For each BR, the system generates at least the number of TCs per BR-S6-21: one positive TC, two TCs for each threshold of the condition, one TC for each exception | BRQ-S6-12 | Mandatory | 2 |
| FR-S6-03 | The system creates one TC for each numeric example of a BR in the SRS, using exactly the variable values and result of the example | BRQ-S6-13 | Mandatory | 2 |
| FR-S6-04 | For each API, the system generates TCs from the input table and the error code table; for each SCR, TCs from the validation rules of each field, each permission level and each state | BRQ-S6-14 | Mandatory | 2 |
| FR-S6-05 | The system generates test data as fake data; the data is marked "sample data" and is not taken from real data sources (NFR-02) | BRQ-S6-15 | Mandatory | 2 |
| FR-S6-06 | The system displays the coverage matrix: how many TCs each FR, BR, SCR, API has and the result of the most recent run on the selected build (BR-S6-01) | BRQ-S6-16 | Mandatory | 2 |
| FR-S6-07 | The automation agent writes browser-driving scripts for UI TCs (API-07) and API-calling scripts for API TCs (API-10); each script records the TC code | BRQ-S6-17 | Mandatory | 3 |
| FR-S6-08 | The system runs SIT on a specific build and stores the result of each TC with evidence: a screenshot for UI TCs, the request and response content for API TCs (BR-S6-24) | BRQ-S6-18 | Mandatory | 3 |
| FR-S6-09 | The user enters manual test results on the web step by step and attaches evidence | BRQ-S6-19 | Mandatory | 3 |
| FR-S6-10 | Each DEF has: a code, the detecting TC, the requirement code, the build, the severity, the reproduction steps, the evidence, the state (severity definitions: pending confirmation, Open item 39) (BR-S6-02, BR-S6-25) | BRQ-S6-20 | Mandatory | 3 |
| FR-S6-11 | The system manages DEF states per section 6.2: New, Fixing, Awaiting retest, Closed, Not a defect, Deferred. Moving to Deferred or Not a defect requires a reason and a decision maker (BR-S6-06) | BRQ-S6-21 | Mandatory | 3 |
| FR-S6-12 | When a DEF moves to Awaiting retest, the system reruns the TC that found the defect and every TC with the same requirement code on the build containing the fix (BR-S6-07) | BRQ-S6-22 | Mandatory | 3 |
| FR-S6-13 | The system creates one UAT script for each UC of the iteration, written in business language; each step records the expected result and the FR code | BRQ-S6-23 | Mandatory | 3 |
| FR-S6-14 | Business users record the result of each UAT step on the web: Pass or Fail, with a comment. A failed step creates one DEF | BRQ-S6-24 | Mandatory | 3 |
| FR-S6-15 | The system creates the acceptance record with 5 sections: scope, build, results by UC, the list of open DEFs and the decision on each DEF, conclusion; and exports it to DOCX | BRQ-S6-25 | Mandatory | 3 |
| FR-S6-16 | The system reports the number of defects leaked from SIT to UAT per BR-S6-22 | BRQ-S6-26 | Should have | 3 |
| FR-S6-17 | The system detects TCs that give different results between runs on the same build and marks them "flaky" per BR-S6-23 | BRQ-S6-27 | Should have | 3 |
| FR-S6-18 | The system drafts the test plan with the scope, environment, entry criteria and exit criteria of SIT and UAT | BRQ-S6-11 | Mandatory | 2 |
| FR-S6-19 | The test lead approves the test case set. After approval, every edit to the expected result of a TC is recorded and flagged with a comparison against the source BR (BR-S6-05) | BRQ-S6-11 | Mandatory | 2 |
| FR-S6-20 | The system allows a UAT session to start only when the condition of BR-S6-03 is met | BRQ-S6-23 | Mandatory | 3 |
| FR-S6-21 | Each TC result and each UAT step result is linked to one build code; when calculating for gate 6, the system uses only results on the build submitted to the gate (BR-S6-04) | BRQ-S6-18 | Mandatory | 3 |

## 5. Business rules

BR-S6-01 to BR-S6-07 keep the codes and content of section 6 of BRD-06. Additional rules:

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S6-21 | Minimum number of TCs for a BR | Scope: every BR of the iteration. WHEN checking the TC coverage of a BR THEN the minimum number of TCs = 1 + 2 × G + N, where G is the number of thresholds in the WHEN condition of the BR and N is the number of EXCEPTIONS. Each threshold has two boundary TCs: one TC at exactly the threshold value and one TC at the value adjacent to the threshold on the side that changes the result | Example with BR-S1-21 (one threshold N = 90, no exception): 1 + 2 × 1 + 0 = 3 TCs: one positive TC, one TC with an age of 90 days (not flagged), one TC with an age of 91 days (flagged) |
| BR-S6-22 | Defects leaked from SIT to UAT | Scope: DEFs of stage 6. WHEN a DEF is created from a UAT step and the requirement code of the DEF has at least one TC that passed in SIT on the same build THEN the DEF is counted as a leaked defect | The number of leaked defects is the number of DEFs meeting the condition; included in CHK-S6-11 |
| BR-S6-23 | Flaky TC | Scope: automated TCs of stage 6. WHEN a TC has two runs on the same build with two different results THEN the TC is marked "flaky" and is not counted as Pass. WHEN that TC has 3 consecutive passing runs on the same build THEN the mark is removed | Applies to automated TCs |
| BR-S6-24 | Pass rate | Scope: one build in SIT or UAT. WHEN calculating the pass rate THEN pass rate = number of TCs with a Pass result ÷ number of TCs run × 100 on the build under consideration, truncated to 1 decimal place | Example: 188 TCs passed out of 200 TCs run: 94.0 % |
| BR-S6-25 | Default severity of a DEF | Scope: newly created DEFs of stage 6. WHEN a DEF is created THEN the default severity follows these levels. Critical: a Mandatory-priority FR cannot be used and has no workaround, or data is lost or corrupted. High: a Mandatory-priority FR gives a result that contradicts the BR but has a workaround. Medium: a Should-have or Optional-priority FR gives a wrong result. Low: a presentation or wording defect that does not change the business result | The domain pack may redefine them (Open item 39) |

Machine-recomputable numeric example for BR-S6-21 (BR-S2-21):

```sdlc-example
br: BR-S6-21
expression: 1 + 2 × G + N
variables: {G: 1, N: 0}
rounding: none
decimals: 0
result: "3"
```

## 6. Data

### 6.1. Objects and attributes

| Object | Attributes | Constraints |
|---|---|---|
| Test plan | Scope (iteration, FRs); environment; entry criteria; exit criteria; approval state | |
| TC | Code; source requirement code; pre-conditions; data; steps; expected result; type; run mode; priority; approval state; flaky mark; history of expected result edits | At least 1 source requirement code; priority is one of Mandatory, Should have, Optional |
| Test data | Set name; content; "sample data" mark | |
| Automated script | TC code; type (UI, API); script file | Records exactly 1 TC code |
| SIT run | Sequence number; build; environment; run by; start; end | |
| TC result | Run; TC code; build; result (Pass, Fail, Not run); result of each step; evidence; related DEF | |
| DEF | Code; detecting TC or UAT step; requirement code or the "out of requirements" classification with a CR code; build; severity; reproduction steps; evidence; state; source (SIT, UAT, performance, security); reason and decision maker (for Deferred, Not a defect); build containing the fix | Per BR-S6-02 |
| UAT script | UC code; steps (description, expected result, FR code) | Each step records at least 1 FR |
| UAT result | Script; step; build; result; comment; recorded by; time | |
| Acceptance record | Scope; build; results by UC; open DEFs and decisions; conclusion | All 5 sections present |

### 6.2. DEF states

```mermaid
stateDiagram-v2
    [*] --> Moi
    Moi --> DangSua: Developer takes on the fix
    Moi --> KhongPhaiLoi: With a reason and a decision maker
    Moi --> Hoan: Gate 6 signer decides, with a reason
    DangSua --> ChoKiemThuLai: The fix is in a build
    DangSua --> Hoan: Gate 6 signer decides, with a reason
    ChoKiemThuLai --> DaDong: The detecting TC passes on the build containing the fix
    ChoKiemThuLai --> DangSua: The detecting TC still fails
    Hoan --> DangSua: Reopen
```

## 7. Screens

### 7.1. Screen list

Stage 6 shares SCR-06, SCR-07, SCR-10, SCR-11 of SRS-00.

<!-- sdlc:table declares=SCR -->
| Code | Name | Purpose and main content | FR | Permission |
|---|---|---|---|---|
| SCR-57 | Test plan | Scope, environment, entry and exit criteria; approval state | FR-S6-18 | Edit: Author |
| SCR-58 | Test case table | TC table with requirement code, type, run mode, priority; step details and expected results; history of expected result edits; approve button | FR-S6-01 to 05, FR-S6-19 | Edit: Author; approve: Test lead |
| SCR-59 | Coverage matrix | For each FR, BR, SCR, API: number of TCs, result of the most recent run; marks codes without TCs | FR-S6-06 | All permissions |
| SCR-60 | SIT run | Selection of build and environment; progress; results by TC and by FR; evidence; flaky TCs; pass rate | FR-S6-08, FR-S6-17, FR-S6-21 | Run: Author |
| SCR-61 | Manual result entry | Steps of the TC; selection of Pass, Fail for each step; attaching evidence | FR-S6-09 | Author |
| SCR-62 | Defect log and DEF detail | DEF table filtered by state, severity, requirement code; the form in section 7.2; state history; number of leaked defects | FR-S6-10 to 12, FR-S6-16 | Edit: Author; decide Deferred: Signer |
| SCR-63 | UAT session | List of scripts by UC; each step with expected result, FR code; selection of Pass, Fail; comment | FR-S6-13, FR-S6-14, FR-S6-20 | Record results: a person holding the Business unit role |
| SCR-64 | Acceptance record | The 5 sections of the record; the decision on each open DEF; DOCX export | FR-S6-15 | All permissions |

### 7.2. Field tables of data entry screens

SCR-60 SIT run:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Build | Drop-down list | M | Most recent declared build | Not selected when clicking run: ERR-S6-01 (FR-S6-08) |
| 2 | Environment | Drop-down list | M | Declared SIT environment | Not selected when clicking run: ERR-S6-01; cannot be reached: ERR-S6-07 |

SCR-62 DEF detail:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Title | Text | M | (empty) | 5 to 150 characters |
| 2 | Detecting TC or UAT step | Single choice | M | The TC or step currently open | Must exist |
| 3 | Requirement code | Multiple selection | M, unless "out of requirements" is selected | Source requirement code of the TC | Missing: ERR-S6-05 |
| 4 | Out of requirements | Checkbox | O | Not selected | When selected, a CR code proposing the additional requirement is mandatory (BR-S6-02) |
| 5 | Build | Text | M | Build of the run | An existing commit hash or build number |
| 6 | Severity | Single choice | M | (empty) | Critical, High, Medium, Low |
| 7 | Reproduction steps | Multi-line text | M | Steps of the TC | 10 to 5,000 characters |
| 8 | Evidence | File attachment | O | Evidence of the TC result | Each file at most 20 MB |
| 9 | Reason | Multi-line text | M when moving to Deferred or Not a defect | (empty) | 10 to 2,000 characters: ERR-S6-03 |
| 10 | Decision maker | Single user choice | M when moving to Deferred or Not a defect | (empty) | For Deferred: a person holding the signing role of gate 6 (BR-S6-06) |

SCR-61 and SCR-63, result of one step:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Result | Single choice | M | (empty) | Pass; Fail |
| 2 | Comment | Multi-line text | M when Fail | (empty) | 5 to 2,000 characters: ERR-S6-06 |
| 3 | Evidence | File attachment | O | (empty) | Each file at most 20 MB |

## 8. Integrations

### 8.1. API-10 System under test

| Item | Content |
|---|---|
| Purpose | Sends the requests of API TCs to the system under test in the SIT environment and receives the responses |
| Related FRs | FR-S6-07, FR-S6-08 |
| Input | SIT environment address; method; path; headers; request body taken from the TC data |
| Output | Response code; response body; response time |
| Timeout | 30 seconds per request; when the timeout is exceeded, the TC fails |
| Retry | No retry; the result is recorded exactly as from the call |
| Constraints | Environment credentials are stored outside the repo and are not written into evidence (NFR-13). Calls go only to environment addresses declared by the project |
| Error codes | ERR-S6-07 |

UI TCs run through API-07 (SRS-04 section 8.1). For installations on a personal computer, the SIT environment runs locally.

## 9. Error codes

<!-- sdlc:table declares=ERR -->
| Code | Trigger condition | Message to the user | System response | Recommended action | Screen |
|---|---|---|---|---|---|
| ERR-S6-01 | Running SIT when the build or environment is not declared | A build and an environment must be selected | Does not run | Declare them on SCR-60 | SCR-60 |
| ERR-S6-02 | Starting UAT while a Critical or High DEF is not yet closed | Critical or High defects are not yet closed, with the list of DEF codes | The UAT session is not opened | Close those DEFs | SCR-63 |
| ERR-S6-03 | Moving a DEF to Deferred or Not a defect without a reason or a decision maker | A reason and a decision maker are required | The state is not changed | Enter both | SCR-62 |
| ERR-S6-04 | Closing a DEF when the detecting TC has not passed on the build containing the fix | No passing retest result yet | The state is not changed | Rerun the TC | SCR-62 |
| ERR-S6-05 | Saving a DEF without a requirement code and without selecting "out of requirements" with a CR | A requirement code is required, or create a CR | Not saved | Select a requirement code or create a CR | SCR-62 |
| ERR-S6-06 | Recording a failed step without a comment | A comment is required for a failed step | Not saved | Enter a comment | SCR-61, SCR-63 |
| ERR-S6-07 | The SIT environment cannot be reached | Cannot connect to the test environment | Stops the run; keeps the results obtained | Check the environment, run again | SCR-60 |

## 10. Gate 6

Default signing roles: the Test lead signs the SIT result; the Business unit signs the acceptance record. The layers gate 6 is responsible for under CHK-COR-04: TCs (linking up to FRs, BRs, SCRs or APIs) and DEFs (linking up to requirement codes or CRs). All results are taken on the build submitted to the gate (BR-S6-04).

In addition to CHK-COR-01 to CHK-COR-11:

| Code | Type | Data checked | Pass condition | Content of one violation |
|---|---|---|---|---|
| CHK-S6-01 | Blocking | Every FR, BR of the iteration | Each code has at least one TC (BR-S6-01) | FR or BR code |
| CHK-S6-02 | Blocking | Every numeric example of the SRS | Each example has one TC using exactly the variable values and result of the example | BR code, example |
| CHK-S6-03 | Blocking | Every Mandatory-priority TC | Each TC has a Pass or Fail result on the build submitted to the gate | TC code |
| CHK-S6-04 | Blocking | Every DEF | Each DEF records at least one existing requirement code, or is classified "out of requirements" and records an existing CR code (BR-S6-02) | DEF code |
| CHK-S6-05 | Blocking | Every DEF of Critical or High severity | Each DEF is in Closed or Not a defect | DEF code, state |
| CHK-S6-06 | Blocking | Every DEF in Deferred | Each DEF has a reason and a decision maker holding the signing role of gate 6 (BR-S6-06) | DEF code |
| CHK-S6-07 | Blocking | Every UC of the iteration and the acceptance record | Each UC has UAT results for every step on the build submitted to the gate; the record has all 5 sections | UC code or missing section |
| CHK-S6-08 | Flag | History of expected result edits of approved TCs | No edit after approval (BR-S6-05) | TC code, old value, new value, source BR |
| CHK-S6-09 | Flag | Every TC | No TC is currently marked "flaky" (BR-S6-23) | TC code, the differing results |
| CHK-S6-10 | Flag | Each BR and its TCs | The review agent judges that the boundary cases have TCs | BR code, missing boundary cases |
| CHK-S6-11 | Statistics | Iteration | (no pass condition) | Number of TCs by type and run mode; pass rate per BR-S6-24; number of DEFs by severity; number of leaked defects per BR-S6-22 |

## 11. Acceptance criteria

| No. | Criterion | Requirement checked |
|---|---|---|
| 1 | From the signed SRS of the sample project, the system generates a TC set in which 100 % of the FRs and BRs have TCs and every numeric example has a TC | FR-S6-02, FR-S6-03, CHK-S6-01, CHK-S6-02 |
| 2 | The automated scripts run on the build of the sample project and store evidence for each TC | FR-S6-07, FR-S6-08 |
| 3 | For a build seeded with 1 defect violating a BR, SIT detects the defect and creates a DEF recording exactly that BR code | FR-S6-08, FR-S6-10 |
| 4 | With 1 FR without a TC, 1 DEF without a requirement code and 1 High DEF not yet closed, gate 6 blocks with exactly 3 violations under CHK-S6-01, CHK-S6-04, CHK-S6-05 | Gate 6 |
| 5 | The acceptance record can be exported to DOCX in both languages | FR-S6-15, FR-PUB-06 |
| 6 | BR-S1-21 has exactly 3 minimum TCs per the example of BR-S6-21; the example of BR-S6-24 gives 94.0 % | BR-S6-21, BR-S6-24 |
| 7 | Starting UAT while 1 High DEF is in Fixing is rejected with ERR-S6-02 | FR-S6-20, BR-S6-03 |
| 8 | Changing the build after SIT has run makes CHK-S6-03 fail until the TCs are rerun on the new build | FR-S6-21, BR-S6-04 |
| 9 | The test design part runs when gate 2 is Signed and gate 5 is not yet open; the SIT part is rejected with ERR-GAT-01 | BR-COR-25 |

## 12. BRQ to FR traceability

<!-- TRACE:BEGIN -->
| Detailed BRQ | Parent BRQ | Satisfying FR |
|---|---|---|
| BRQ-S6-11 | BRQ-S6-01 | FR-S6-01, FR-S6-18, FR-S6-19 |
| BRQ-S6-12 | BRQ-S6-01 | FR-S6-02 |
| BRQ-S6-13 | BRQ-S6-01 | FR-S6-03 |
| BRQ-S6-14 | BRQ-S6-01 | FR-S6-04 |
| BRQ-S6-15 | BRQ-S6-01 | FR-S6-05 |
| BRQ-S6-16 | BRQ-S6-04 | FR-S6-06 |
| BRQ-S6-17 | BRQ-S6-02 | FR-S6-07 |
| BRQ-S6-18 | BRQ-S6-02 | FR-S6-08, FR-S6-21 |
| BRQ-S6-19 | BRQ-S6-02 | FR-S6-09 |
| BRQ-S6-20 | BRQ-S6-03 | FR-S6-10 |
| BRQ-S6-21 | BRQ-S6-03 | FR-S6-11 |
| BRQ-S6-22 | BRQ-S6-02 | FR-S6-12 |
| BRQ-S6-23 | BRQ-S6-03 | FR-S6-13, FR-S6-20 |
| BRQ-S6-24 | BRQ-S6-03 | FR-S6-14 |
| BRQ-S6-25 | BRQ-S6-03 | FR-S6-15 |
| BRQ-S6-26 | BRQ-S6-04 | FR-S6-16 |
| BRQ-S6-27 | BRQ-S6-02 | FR-S6-17 |

17 of 17 detailed requirements of BRD-06 have a satisfying FR.
<!-- TRACE:END -->

## 13. Related open items

See section 12 of the overview SRS: Open item 39, 40, 41, 51. Open item 48 was closed in version 0.3.
