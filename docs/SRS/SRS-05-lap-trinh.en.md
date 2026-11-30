---
sdlc: 1
id: SRS-05
type: SRS
stage: 2
title: "SRS-05. Stage 5: programming"
language: en
version: "0.5"
translationOf: SRS-05
sourceHashes:
  "1": 2eaadebdf9701b9d98e830d74e946f96f57ba0046b777b22602120b413d5fbf0
  "2": 4047aa07f91b711b02d2d4c4eeb561412a6a1985c898d7d3147efe6653fdc20b
  "3": 51c139785b87716163094825dfef4078f34bb0e82502db71d5b17651b6da4a5d
  "4": f490fd6f4afb5f32b6881fa5fef4b50f29b8225880bfaa4f876f25327e7f481f
  "5": fc178a85101560802956dd56a7b5daf691231bada54d8e7bd2e80c75c0f2860c
  "6": 19a28a9dcb00074a9eadb6da67899675449a11fdada994c4a9c76e8200dbe97e
  "7": 8f9433f25e700216bb6f9d5bdd7c0652c4e1f2595da223d222659007c8756b0f
  "8": 1668ecf86d6462b1bc17a05212d2c3644e6bfc81e3d3a51d05948a5878eda930
  "9": 7a59d412e068c5139e5329953b174813219da723b98c53893b08b97fe7b8eb84
  "10": 1c3fef174705c8b189074385f9cc347ea144eaf59ac2655470e53600ebe689c4
  "11": 0890c57150ae56b114c00f997a844d569add8c8cb11a5f7bbb787c0e631851ea
  "12": 32936a7373e324b80d85a7035e5be8219f37e3290be4913c6fbc8b8f3640d8d9
  "13": 94e4584ec1326686162207685d3ef75876b5f7d9207846f74b0aeb23e4a29d4b
  bang-ghi-nhan-thay-doi: c58c00debd5870287220e29858dffa0df36f1fa3b532e8fa6922e4c4ff1ea96f
---
# SRS-05. Stage 5: programming

| Attribute | Value |
|---|---|
| Document code | SRS-05 |
| Version | 0.5 |
| Status | Version 0.1 signed on 28/11/2026. Version 0.2 adds the detailed implementation plan under change request no. 3, and the product owner signed the change on 29/11/2026; version 0.3 per change request no. 4 (the five proposals of stage 4), approved by the product owner on 29/11/2026; version 0.4 per change request no. 8 (content fixes for traceability violations), approved by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview SRS](SRS-SDLC-Studio-tong-quan.vi.md) version 0.4; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) version 0.1 |
| Source BRD | [BRD-05](../BRD/BRD-05-lap-trinh.vi.md) version 1.1: BRQ-S5-11 to BRQ-S5-29, BR-S5-01 to 09, CHK-S5-01 to 14 |
| Function | 15 |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version from BRD-05 | The product owner requested the SRS set | 0.1 |
| 0.1 | 29/11/2026 | Sections 1 to 13 | Change request no. 3: the work plan of the iteration becomes a detailed implementation plan. Added FR-S5-18 to FR-S5-23, UC-15.5, BR-S5-25 to BR-S5-27, ERR-S5-08 to ERR-S5-10, the specification of CHK-S5-13 and CHK-S5-14, acceptance criteria 8 to 10, Open item 58. Changed: the name and FRs of UC-15.1; the pre-conditions, flows 4 and 5 and the exception flow of UC-15.2; SCR-53, SCR-54 and their field tables; the input of API-08; the data in section 6; the statistics of CHK-S5-12. FR-S5-01 to FR-S5-17 keep their content | BRD-05 version 1.1 | 0.2 |
| 0.2 | 29/11/2026 | Section 7.2 (SCR-53), section 13 | Added the field "FRs of the iteration" to the field table of SCR-53; closed Open item 48 | Change request no. 4: the five proposals of stage 4 approved by the product owner when signing stage 4 on 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | FR-S5-01, FR-S5-06 to 10, FR-S5-15, FR-S5-17, FR-S5-19, FR-S5-20 | FRs now refer to BR-S5-01 to 06, BR-S5-09, BR-S5-21 to 24, BR-S5-27, API-09 | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 0.4 |
| 0.4 | 30/11/2026 | BR-S5-21 to 27 | Added the Scope labels; the rule content is unchanged | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 0.5 |

The product owner signed off this document on 28/11/2026; content still marked "(pending confirmation, Open item n)" uses the proposed value until it is decided separately. Shared functions follow SRS-00. Codes FR-S5-01 to FR-S5-14 correspond to BRQ-S5-11 to BRQ-S5-24 respectively. FR-S5-18 to FR-S5-23 belong to version 0.2, correspond to BRQ-S5-25 to BRQ-S5-29, and were signed by the product owner on 29/11/2026.

---

## 1. General description

### 1.1. Purpose

This document specifies the functions that turn the signed design into running source code. SDLC Studio does not build its own programming agent: the system splits the design into tasks, provides the right documents to the code agent running on Claude, checks the output, and keeps the links between source code and requirements.

### 1.2. Scope

In scope: the detailed implementation plan (the work plan of the iteration) and TSKs, the implementation steps of a TSK, the design coverage table, plan revisions, the context pack, assigning work to the code agent, the branch of a TSK, the convention for recording codes in commits, the automated checks, code review, accepting or returning a TSK, traceability from FR to source code, gate 5. Screens SCR-53 to SCR-56. Integrations API-08, API-09.

Out of scope: building our own programming agent; replacing the source code management tool and the CI; SIT and UAT (stage 6); deployment to real environments (stage 7); merge requests on GitHub in Phase 3 (pending confirmation, Open item 38).

An "iteration" in this document is the set of FRs that the technical lead puts into one work plan; each submission to gate 5 corresponds to one iteration.

The "detailed implementation plan" is the work plan of one iteration: the overview (approach, build order by layer, milestones, risks), the TSK table, the implementation steps of each TSK and the design coverage table. "Implementation" here means realising the design as source code, which differs from deployment to environments in stage 7. In this document, "work plan" and "plan" refer to the same plan. A "design item" is a data entity, an API endpoint, an SCR screen or an API-nn integration.

### 1.3. Actors

| Actor | System role | Tasks |
|---|---|---|
| Technical lead | Author, Signer | Reviews, edits and approves the detailed implementation plan and its revisions; signs gate 5 |
| Developer | Author | Assigns work to the agent, views changes, accepts or returns TSKs, fixes code |
| Planning agent | (agent) | Drafts the detailed implementation plan: the overview, the TSKs and the implementation steps of each TSK |
| Code agent | (agent) | Writes code, migrations and unit tests for each TSK |
| Review agent | (agent) | Reviews code changes in a separate session |

### 1.4. Inputs and outputs

| Type | Name | Storage location |
|---|---|---|
| Input | TSD, DDD in the Signed state (mandatory); UI design and design system in the Signed state (when the project has a UI); SRS in the Signed state | `docs` |
| Input | DEFs from stage 6 or stage 7 (when fixing defects) | `docs/TEST` |
| Output | Detailed implementation plan (work plan of the iteration), generating TSK codes; a Markdown reading copy of the plan | `.sdlc`, plan folder |
| Output | Source code, database migrations, unit tests | Source code folder of the repo |
| Output | Check reports of each TSK and of the iteration | `.sdlc/gates` |

## 2. Business process

```mermaid
flowchart TD
    A[Signed TSD, DDD, UI design] --> B[Planning agent drafts the detailed implementation plan: SCR-53]
    B --> C[Technical lead reviews the design coverage table, edits TSKs and implementation steps, approves]
    C --> D[Select a Ready TSK; system builds the context pack: SCR-54]
    D --> E[Assign to the code agent on the TSK's own branch]
    E --> F[System runs the TSK checks; review agent reviews]
    F --> G{Developer decides}
    G -- Return with a reason --> E
    G -- Design error found --> H[Create a CR on the DDD or SRS]
    H --> M[System marks the affected TSKs as needing re-review]
    G -- Plan needs to change --> L[Create a revision with a reason, approve again: SCR-53]
    M --> L
    L --> D
    G -- Accept --> I[Merge the TSK branch into the main branch]
    I --> J{All TSKs of the iteration accepted?}
    J -- Not yet --> D
    J -- Yes --> K[Submit to gate 5]
```

| Step | Actor | Action | Screen | System processing | Next step | Notes |
|---|---|---|---|---|---|---|
| 1 | Technical lead | Selects the FRs of the iteration; clicks create plan | SCR-53 | Runs the planning agent: drafts the overview, the TSKs and the implementation steps; assigns TSK codes; TSKs are in the New state; records the baseline commit hash | 2 | Gate 3 or gate 4 not Signed: ERR-GAT-01. FR-S5-18, FR-S5-19 |
| 2 | Technical lead | Views the design coverage table; edits the overview; edits, merges, splits and reorders TSKs; edits implementation steps; records deferred items; clicks approve | SCR-53 | Checks that each FR of the iteration has a TSK, each design item is covered, and each TSK has a layer and implementation steps; moves TSKs to Ready | 3 | FR-S5-02, FR-S5-17, FR-S5-20; ERR-S5-07, ERR-S5-08 |
| 2a | Technical lead | After approval, when the plan needs to change: opens a revision with a reason; edits; clicks approve | SCR-53 | Checks as in step 2; increments the plan version number; new TSKs move to Ready | 3 | FR-S5-21; ERR-S5-10 |
| 3 | Developer | Opens a TSK; views the implementation steps and the context pack; clicks assign | SCR-54 | Checks prerequisite TSKs, implementation steps and the re-review marker; creates the branch; runs the code agent (API-08); the TSK moves to In progress | 4 | ERR-S5-01, ERR-S5-02, ERR-S5-09 |
| 4 | System | (none) | SCR-54 | When the agent finishes: runs the TSK checks (API-09); runs the review agent; the TSK moves to Awaiting acceptance | 5 | FR-S5-08 to 10 |
| 5 | Developer | Views code changes, check results and flagged points; accepts or returns | SCR-54 | Accept: merges the branch into the main branch, the TSK moves to Accepted. Return: the TSK goes back to In progress, the agent runs again with the return reason | 3 or 6 | BR-S5-05, BR-S5-23 |
| 6 | Technical lead | Submits to gate 5 | SCR-06 | Runs all checks on the main branch; per SRS-00 section 2.1 | End | |

## 3. Use cases

### 3.1. Use case list

<!-- sdlc:table declares=UC -->
| Code | Name | Actor | Priority | Main FRs |
|---|---|---|---|---|
| UC-15.1 | Create, approve and track the detailed implementation plan | Technical lead, planning agent | Must Have | FR-S5-01, FR-S5-02, FR-S5-17 to 20, FR-S5-23 |
| UC-15.2 | Assign a TSK to the code agent | Developer, code agent | Must Have | FR-S5-03 to 07, FR-S5-14, FR-S5-16 |
| UC-15.3 | Accept or return a TSK | Developer | Must Have | FR-S5-08 to 11, FR-S5-15 |
| UC-15.4 | Look up traceability from FR to source code and create a CR from a TSK | Developer | Must Have | FR-S5-12, FR-S5-13 |
| UC-15.5 | Revise the plan after approval and re-review the affected TSKs | Technical lead, developer | Must Have | FR-S5-21, FR-S5-22 |

### 3.2. Main use case specifications

| Attribute | Content |
|---|---|
| Use Case ID | UC-15.2 |
| Name | Assign a TSK to the code agent |
| Description | As a developer, I want to assign a TSK to the code agent together with exactly the related document sections, so that I do not have to paste documents by hand |
| Actor(s) | Developer; code agent |
| Priority | Must Have |
| Trigger | The developer clicks "Assign" on SCR-54 |
| Pre-Condition(s) | The plan has been approved and the TSK is not in an unapproved revision; the TSK is in the Ready state, has at least 1 implementation step and does not carry the re-review marker; every TSK it depends on is in the Accepted state; the Claude connection has been configured |
| Post-Condition(s) | The TSK has its own branch containing the agent's commits, each commit recording the TSK code and at least one FR or DEF code; the TSK is in the Awaiting acceptance state with check results and flagged points |
| Basic Flow | 1. The system builds the context pack: the sections of the SRS, DDD and UI design that the TSK references, together with the UI design system if the TSK has a UI. 2. The system displays the context pack; the developer confirms. 3. The system creates the TSK branch from the main branch. 4. The system runs the code agent with the implementation steps of the TSK, the context pack, the completion condition and the commit convention. 5. The agent works through the implementation steps in order: writes tests, writes code, runs local checks, commits to the TSK branch; for any step not done as planned, the agent records the reason in the run log. 6. The system runs the TSK checks through API-09 and runs the review agent. 7. The system moves the TSK to Awaiting acceptance |
| Alternative Flow | 2a. The developer adds or removes items in the context pack before confirming. 4a. The TSK fixes a DEF: the context pack also contains the DEF, and the completion condition also contains "has a test reproducing the defect that records the DEF code" (BR-S5-07). 5a. The developer stops the agent: the TSK stays In progress; the commits already on the branch are kept |
| Exception Flow | 1a. The plan has not been approved: ERR-S5-01. 1b. A prerequisite TSK is not yet Accepted: ERR-S5-02. 1c. The TSK carries the re-review marker, has no implementation steps, or is in an unapproved revision: ERR-S5-09. 6a. A check tool cannot run: ERR-S5-05; that check records the result "could not run" and counts as failed |
| Business Rules | BR-S5-01, BR-S5-05, BR-S5-07, BR-S5-08, BR-S5-21, BR-S5-22 |
| Non-Functional Requirement | NFR-01, NFR-13 |

## 4. Functional requirements

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-S5-01 | The system splits the DDD into a list of TSKs for the FRs of the iteration. Each TSK has: a code, a description, a CMP, related FRs, prerequisite TSKs, a completion condition (BR-S5-22) | BRQ-S5-11 | Mandatory | 3 |
| FR-S5-02 | Before the plan is approved, the user edits, merges, splits and reorders TSKs on the web; the codes of merged or removed TSKs are not reissued | BRQ-S5-12 | Mandatory | 3 |
| FR-S5-03 | For each TSK, the system builds a context pack containing the sections of the SRS, DDD and UI design that the TSK references, and displays this pack to the user before assigning the work | BRQ-S5-13 | Mandatory | 3 |
| FR-S5-04 | The system assigns the TSK to the code agent running on Claude through API-08, displays progress, and lets the user stop the agent | BRQ-S5-14 | Mandatory | 3 |
| FR-S5-05 | Each TSK is worked on in its own branch created from the main branch. The changes of a TSK are merged into the main branch only when the developer accepts the TSK | BRQ-S5-15 | Mandatory | 3 |
| FR-S5-06 | Each commit of a TSK and each merge commit records the TSK code and at least one FR or DEF code in the commit message; the system checks this before merging (BR-S5-01, BR-S5-21) | BRQ-S5-16 | Mandatory | 3 |
| FR-S5-07 | The code agent writes at least one unit test for each BR that the TSK implements; the name or comment of the test records the BR code (BR-S5-06) | BRQ-S5-17 | Mandatory | 3 |
| FR-S5-08 | The system runs API contract checks: compares the actual API of the source code with the API specification in the DDD by endpoint, field name, type, mandatory status and error code (BR-S5-03, API-09) | BRQ-S5-18 | Mandatory | 3 |
| FR-S5-09 | The system compares the data structure created by the migrations with the data model in the DDD by entity, attribute, type and constraint (BR-S5-04) | BRQ-S5-19 | Mandatory | 3 |
| FR-S5-10 | The system runs static security code scanning, secret scanning and dependency vulnerability scanning with the tools the project configures on SCR-56 (pending confirmation, Open item 37) (BR-S5-24, API-09) | BRQ-S5-20 | Mandatory | 3 |
| FR-S5-11 | The TSK screen displays: the state, the context pack, the agent progress, code changes by file, the result of each check, the review's flagged points | BRQ-S5-21 | Mandatory | 3 |
| FR-S5-12 | The traceability screen displays for each FR: the TSKs, the changed source code files, the unit tests; it opens from an FR in at most 2 clicks | BRQ-S5-22 | Mandatory | 3 |
| FR-S5-13 | From the TSK screen, the user opens the CR form on the DDD or SRS prefilled with the related codes of the TSK | BRQ-S5-23 | Mandatory | 3 |
| FR-S5-14 | When a TSK has a UI, the context pack contains the UI design system of stage 4, and the product UI uses the values of that design system | BRQ-S5-24 | Should have | 3 |
| FR-S5-15 | The system manages TSK states per section 6.2. The developer accepts or returns a TSK in the Awaiting acceptance state; returning requires a reason; the agent does not merge branches by itself (BR-S5-05, BR-S5-23) | BRQ-S5-15 | Mandatory | 3 |
| FR-S5-16 | When a TSK fixes a DEF, the system requires the change to contain at least one test recording that DEF code (BR-S5-07) | BRQ-S5-17 | Mandatory | 3 |
| FR-S5-17 | The system allows TSKs to be assigned only after the technical lead approves the plan; on approval, the system checks that each FR of the iteration has at least one TSK (BR-S5-02) | BRQ-S5-12 | Mandatory | 3 |
| FR-S5-18 | The work plan of the iteration is a detailed implementation plan. Besides the TSK table, the plan stores: the FRs and DEFs of the iteration, the approach, the build order by layer, the milestones, the risks and assumptions, and the baseline commit hash of the SRS, DDD and UI design at the time of creation. The planning agent drafts these parts; the user edits them on SCR-53 before approval. The system exports the plan as a readable Markdown file, regenerated after each approval | BRQ-S5-25 | Mandatory | 3 |
| FR-S5-19 | Each TSK also has: a layer per BR-S5-25, a milestone, a list of design items to realise, and the implementation steps. Each step has: a sequence number, the work to do, the files expected to be created or changed, the BR codes that the step's tests must record, and how to verify that the step is done. The system displays the steps on SCR-54 and passes them in the input of the code agent through API-08; a TSK without implementation steps cannot be assigned (BR-S5-08, BR-S5-27) | BRQ-S5-26 | Mandatory | 3 |
| FR-S5-20 | The system builds the design coverage table of the plan per BR-S5-26: for each design item of the iteration, it lists the TSKs realising it and marks uncovered items. The user records an item as "deferred" with a reason. On approval, a plan with uncovered items, or with TSKs missing a layer or implementation steps, cannot be approved (ERR-S5-08, BR-S5-09) | BRQ-S5-27 | Mandatory | 3 |
| FR-S5-21 | After the plan is approved, the technical lead opens a revision with a reason to: add TSKs; edit, merge, split or remove TSKs in the New and Ready states; edit the implementation steps of TSKs in the In progress and Awaiting acceptance states (effective from the next assignment); edit the overview and deferred items. TSKs in the Accepted state cannot be edited. A revision is approved with the same checks as the first approval; on approval, the system increments the plan version number by 1 and stores the reason, the approver, the time and the list of changed TSKs. Each plan has at most 1 unapproved revision | BRQ-S5-28 | Mandatory | 3 |
| FR-S5-22 | When an approved CR lists in its impact a code or a design item referenced by a TSK not yet in the Accepted state, or when the content of that design item differs from its content at the baseline commit hash of the plan, the system attaches the "needs re-review" marker to the TSK with the CR code and the changed code. The marker is removed when the developer confirms the review on SCR-54 or when a revision containing that TSK is approved. After each comparison, the system records the commit hash just compared as the new baseline commit hash of the plan | BRQ-S5-28 | Mandatory | 3 |
| FR-S5-23 | SCR-53 displays the progress of the iteration by layer and by milestone: the number of TSKs in each state, the number of Ready TSKs waiting for prerequisite TSKs not yet Accepted, the number of TSKs needing re-review | BRQ-S5-29 | Should have | 3 |

## 5. Business rules

BR-S5-01 to BR-S5-09 keep the codes and content of section 6 of BRD-05. Additional rules:

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S5-21 | Commits exempt from recording codes | Scope: CHK-S5 on the commit convention; clarifies the EXCEPTION of BR-S5-01: a commit that changes only files in `docs` and `.sdlc` is exempt. WHEN a commit changes both files in those two folders and files outside them THEN it is not exempt | Applies to CHK-S5-01 |
| BR-S5-22 | Dependency order | Scope: the TSK plan of stage 5. WHEN a TSK has a prerequisite TSK not yet in the Accepted state THEN that TSK cannot be assigned (ERR-S5-02). WHEN the declared dependencies form a cycle THEN the plan cannot be approved | |
| BR-S5-23 | Condition for accepting a TSK | Scope: every TSK of the iteration. WHEN a Blocking check of the TSK fails or cannot run THEN the developer cannot accept the TSK (ERR-S5-06). Blocking checks of a TSK: build, unit tests, coding standards, API contract, migration, security scanning, secret scanning, commit convention, and the test recording the DEF code for a defect-fix TSK | The review's flagged points do not block acceptance |
| BR-S5-24 | Security finding threshold | Scope: CHK-S5-07. WHEN the scanning tool places a finding at the level configured as "high" or a higher level on the tool's scale THEN CHK-S5-07 fails | The "high" level of each tool is declared on SCR-56 (Open item 37) |
| BR-S5-25 | TSK layer | Scope: every TSK of the plan. Each TSK belongs to exactly one layer: database (entities, migrations), backend (business rules), API (endpoints), frontend (screens), integration (API-nn with external systems), other (configuration, tools, code scaffolding). WHEN a TSK does not declare a layer THEN the plan cannot be approved (ERR-S5-08) | Default build order: database, backend, API, frontend, integration. The actual assignment order follows the prerequisite TSKs (BR-S5-22) |
| BR-S5-26 | Calculation of design coverage | Scope: the TSK plan of one iteration. The set of design items of the iteration includes every data entity, API endpoint, SCR and API-nn that the FRs of the iteration link to in the SRS and DDD. An item is covered WHEN at least one TSK of the plan not in the Not applicable state declares it, OR an Accepted TSK of a previous iteration has declared it, OR the item is recorded as "deferred" with a reason of at least 10 characters. Coverage rate = number of covered items ÷ total number of items × 100, rounded to 1 decimal place. WHEN the coverage rate is less than 100.0 % THEN the plan cannot be approved | Example: an iteration with 4 entities, 9 endpoints, 3 SCRs, 1 API-nn, 17 items in total; 15 items have TSKs, 1 item is deferred, 1 item is uncovered. Coverage rate = 16 ÷ 17 × 100 = 94.1 %: cannot be approved. At gate 5, CHK-S5-13 recalculates with the Accepted TSKs |
| BR-S5-27 | TSK size warning | Scope: the TSK plan on SCR-53. WHEN a TSK has more than 10 implementation steps or more than 15 expected files THEN SCR-53 displays the warning "should be split" on that TSK's row; the warning does not block approval (pending confirmation, Open item 58) | Example: a TSK with 11 steps and 6 files: warning shown. A TSK with 10 steps and 15 files: no warning |

## 6. Data

### 6.1. Objects and attributes

| Object | Attributes | Constraints |
|---|---|---|
| Work plan (detailed implementation plan) | Iteration; list of FRs and DEFs of the iteration; version number; state (Not approved, Approved, Under revision); approach; build order by layer; milestones; risks and assumptions; baseline commit hash; deferred design items; approver; time | Each FR of the iteration has at least 1 TSK and the design coverage rate equals 100.0 % on approval |
| TSK | Code; description; layer; milestone; CMP; related FRs; related DEFs; design items to realise; prerequisite TSKs; implementation steps; completion condition; state; re-review marker and cause; branch; number of returns | At least 1 FR or 1 DEF; exactly 1 layer; at least 1 implementation step on approval |
| Implementation step | TSK; sequence number; work to do; files expected to be created or changed; BR codes the tests must record; how to verify the step is done | Sequence numbers start from 1 and are continuous within a TSK; expected files are outside `docs` and `.sdlc` |
| Plan revision | Plan; version number; reason; opened by; opening time; approver; approval time; list of added, edited and removed TSKs | At most 1 unapproved revision per plan |
| Deferred design item | Plan; design item; reason | Reason of 10 to 1,000 characters |
| Context pack | TSK; list of items (document, section, commit hash); items added or removed by the user | |
| Code change | TSK; commit; changed files; FR, DEF and BR codes recorded in commits and in tests | |
| TSK check result | TSK; check type; tool; result (pass, fail, could not run); findings (level, location, description) | |
| Check tool configuration | Check type; run command; working folder; timeout; result reading method; level regarded as "high" | Blocking check types must be configured before the first TSK is assigned |

### 6.2. TSK states

```mermaid
stateDiagram-v2
    [*] --> Moi
    Moi --> SanSang: Plan or revision approved
    SanSang --> DangLam: Assign
    DangLam --> ChoNhan: Agent done, check and review results available
    ChoNhan --> DangLam: Return with a reason
    ChoNhan --> DaNhan: Developer accepts, merge succeeds
    Moi --> KhongApDung: Merged or removed before approval
    SanSang --> KhongApDung: Merged or removed in an approved revision
```

"Needs re-review" (FR-S5-22) is a marker on a TSK, not a state: the TSK keeps its current state and cannot be assigned until the marker is removed.

Plan states: Not approved, moving to Approved when the technical lead approves it; Approved moves to Under revision when a revision is opened; Under revision returns to Approved when the revision is approved or cancelled. When a revision is cancelled, the plan keeps its previous content and version number.

## 7. Screens

### 7.1. Screen list

Stage 5 shares SCR-06, SCR-10, SCR-11, SCR-22 of SRS-00.

<!-- sdlc:table declares=SCR -->
| Code | Name | Purpose and main content | FR | Permission |
|---|---|---|---|---|
| SCR-53 | Detailed implementation plan and TSK table | Selection of the FRs of the iteration; overview (approach, build order by layer, milestones, risks, version number, baseline commit hash); TSK table with layer, milestone, CMP, FRs, dependencies, number of steps, state, re-review marker, size warning; editing, merging, splitting and reordering TSKs and editing implementation steps; design coverage table with uncovered items and deferred items; FRs without TSKs; progress by layer and by milestone; list of revisions; approve button, open revision button | FR-S5-01, FR-S5-02, FR-S5-17 to 21, FR-S5-23 | Edit, approve, open revision: an Author holding the Technical lead role |
| SCR-54 | TSK detail | State; implementation steps; design items to realise; re-review marker with cause; context pack; agent progress; code changes by file, marking files outside the expected list; result of each check; flagged points; buttons to assign, stop, accept, return, create CR, confirm review | FR-S5-03, FR-S5-04, FR-S5-11, FR-S5-13, FR-S5-15, FR-S5-19, FR-S5-22 | Actions: Author |
| SCR-55 | FR to source code traceability | For each FR: TSKs, changed source code files, unit tests; for each BR: unit tests recording the BR code | FR-S5-12 | All permissions |
| SCR-56 | Check tool configuration | The form in section 7.2 for each check type | FR-S5-10 | Project administrator |

### 7.2. Field tables of data entry screens

SCR-53 Detailed implementation plan, overview, deferred items and revision part:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Approach | Multi-line text | M | Drafted by the planning agent | 50 to 10,000 characters: ERR-S5-08 |
| 2 | Build order by layer | Reorderable list | M | Database, backend, API, frontend, integration, other | Contains every layer that has TSKs (BR-S5-25) |
| 3 | Milestones | List of names | O | (empty) | Each name 1 to 100 characters, no duplicates within the plan |
| 4 | Risks and assumptions | Multi-line text | O | Drafted by the planning agent | At most 10,000 characters |
| 5 | Deferral reason | Text | M when a design item is recorded as deferred | (empty) | 10 to 1,000 characters: ERR-S5-08 |
| 6 | Revision reason | Multi-line text | M when a revision is opened | (empty) | 10 to 5,000 characters: ERR-S5-10 |
| 7 | FRs of the iteration | Multiple selection, search by code | M | FRs of the current phase not yet in any approved iteration | At least 1 FR; only FRs of a Signed SRS version; on approval, each FR of the iteration must have at least one TSK (FR-S5-17) |

SCR-53 Detailed implementation plan, one TSK and its implementation steps (in addition to the existing fields description, CMP, FRs, dependencies, completion condition):

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Layer | Single choice | M | Set by the planning agent | One of the 6 layers of BR-S5-25: ERR-S5-08 |
| 2 | Milestone | Single choice | O | (empty) | A milestone declared in the overview |
| 3 | Design items to realise | Multiple selection | O | Set by the planning agent | Entities, endpoints, SCRs, API-nn existing in the SRS and DDD |
| 4 | Step: work to do | Multi-line text | M | Drafted by the planning agent | 10 to 2,000 characters; each TSK has at least 1 step: ERR-S5-08 |
| 5 | Step: expected files | List of paths | O | (empty) | Relative paths in the repo, outside `docs` and `.sdlc` |
| 6 | Step: BR codes of tests | Multiple selection | O | (empty) | The BR exists and is referenced by an FR of the TSK |
| 7 | Step: how to verify done | Text | M | (empty) | 1 to 500 characters |

SCR-54 TSK detail, return part:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Return reason | Multi-line text | M when returning | (empty) | 10 to 5,000 characters: ERR-S5-03; passed to the code agent in the next run |

SCR-56 Check tool configuration (repeated for each type: build, unit tests, coding standards, API contract, migration, static code scanning, secret scanning, dependency scanning):

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Run command | Text | M | (empty) | 1 to 500 characters; contains no secrets (NFR-13) |
| 2 | Working folder | Text | M | Repo root | Relative path in the repo |
| 3 | Timeout | Integer (minutes) | M | 30 | From 1 to 240 |
| 4 | Result reading method | Single choice | M | By exit code | By exit code; by structured report file |
| 5 | Level regarded as "high" | Text | M for the three scan types | (empty) | Level name on the tool's scale (BR-S5-24) |

## 8. Integrations

### 8.1. API-08 Code agent

| Item | Content |
|---|---|
| Purpose | Assigns a TSK to the code agent running on Claude |
| Related FRs | FR-S5-04, FR-S5-05, FR-S5-07, FR-S5-16, FR-S5-19 |
| Input | TSK description and completion condition; implementation steps of the TSK; context pack; TSK branch; commit convention; return reason of the previous run, if any |
| Output | State (completed, stopped, error); list of commits on the TSK branch; log of each step; usage |
| Constraints | The agent writes only to the TSK branch. The agent has no permission to merge into the main branch (BR-S5-05). The agent does not receive environment secrets. Edits to signed documents are detected per BR-COR-04 |
| Timeout, retry, error codes | As for API-01 |

The specific code agent tool awaits the TSD (Open item 36).

### 8.2. API-09 Project check tools

| Item | Content |
|---|---|
| Purpose | Runs a check tool configured by the project and reads the result |
| Related FRs | FR-S5-08, FR-S5-09, FR-S5-10 |
| Input | Run command; working folder; timeout; branch or commit to check |
| Output | Exit code; report file; list of findings (level, location, description) when reading by report file |
| Pass condition | Reading by exit code: the exit code equals 0. Reading by report file: no finding at the "high" level or above |
| Timeout | Per the configuration of each tool; when the timeout is exceeded, the result is "could not run" |
| Retry | No automatic retry |
| Error codes | ERR-S5-05 |

## 9. Error codes

<!-- sdlc:table declares=ERR -->
| Code | Trigger condition | Message to the user | System response | Recommended action | Screen |
|---|---|---|---|---|---|
| ERR-S5-01 | Assigning a TSK when the plan has not been approved | The work plan has not been approved | The work is not assigned | Approve the plan on SCR-53 | SCR-54 |
| ERR-S5-02 | Assigning a TSK while a prerequisite TSK is not yet Accepted | Prerequisite work is not finished, with the TSK codes | The work is not assigned | Complete the prerequisite TSKs | SCR-54 |
| ERR-S5-03 | Returning a TSK without a reason | A return reason is required | The state is not changed | Enter a reason | SCR-54 |
| ERR-S5-04 | Merging the TSK branch into the main branch causes a conflict | Cannot merge due to conflicts, with the list of files | Not merged; the TSK stays in Awaiting acceptance | Return the TSK so the agent updates the branch, or fix by hand | SCR-54 |
| ERR-S5-05 | A check tool is not configured, cannot run or exceeds the timeout | The check could not run, with the check type | Records the result "could not run" | Check the configuration on SCR-56 | SCR-54, SCR-10 |
| ERR-S5-06 | Accepting a TSK while a Blocking check has failed | Some checks have not passed | The branch is not merged | Return the TSK or fix the code | SCR-54 |
| ERR-S5-07 | Approving the plan when an FR of the iteration has no TSK, or dependencies form a cycle | The plan is not valid, with the list of FRs or TSKs | Not approved | Add TSKs or fix the dependencies | SCR-53 |
| ERR-S5-08 | Approving the plan or a revision when design items remain uncovered, TSKs lack a layer or implementation steps, or a field of the overview or a deferred item has an invalid length | The plan is not detailed enough, with the list of design items, TSKs or fields | Not approved | Add TSKs, record deferred items with a reason, or add implementation steps | SCR-53 |
| ERR-S5-09 | Assigning a TSK that carries the re-review marker, has no implementation steps, or is in an unapproved revision | The work must be re-reviewed before assignment, with the cause | The work is not assigned | Confirm the review on SCR-54, or approve the revision on SCR-53 | SCR-54 |
| ERR-S5-10 | Opening a revision without a reason, or when the plan already has an unapproved revision, or editing a TSK in the Accepted state | Cannot open or save the revision, with the cause | The plan is not changed | Enter a reason; approve or cancel the open revision | SCR-53 |

## 10. Gate 5

Default signing role: Technical lead. The layer gate 5 is responsible for under CHK-COR-04: TSKs (linking up to FRs or DEFs). All checks run on the main branch at the commit hash of the submission.

In addition to CHK-COR-01 to CHK-COR-11:

| Code | Type | Data checked | Pass condition | Content of one violation |
|---|---|---|---|---|
| CHK-S5-01 | Blocking | Every commit on the main branch since the most recent Signed gate 5 | Each commit records an existing TSK code and at least one existing FR or DEF code; except commits exempt under BR-S5-21 | Commit hash, missing part |
| CHK-S5-02 | Blocking | Every FR of the iteration | Each FR has at least one TSK in the Accepted state (BR-S5-02) | FR code |
| CHK-S5-03 | Blocking | Build result through API-09 | Pass | Tool message |
| CHK-S5-04 | Blocking | Unit test and coding standards check results through API-09 | Both pass; the number of failed tests equals 0 | Test name or location of the standards violation |
| CHK-S5-05 | Blocking | API contract check result | The number of differences from the API specification in the DDD equals 0 (BR-S5-03) | Endpoint, field, value in the DDD, actual value |
| CHK-S5-06 | Blocking | Migration comparison result | The number of differences from the data model in the DDD equals 0 (BR-S5-04) | Entity, attribute, difference |
| CHK-S5-07 | Blocking | Static code scanning and dependency scanning results | No finding at the "high" level or above per BR-S5-24 | Tool, level, location, description |
| CHK-S5-08 | Blocking | Secret scanning result | The number of findings equals 0 | Location; the secret value is not displayed |
| CHK-S5-09 | Blocking | Every BR referenced by the FRs of the iteration | Each BR has at least one unit test recording the BR code | BR code |
| CHK-S5-10 | Flag | Code changes of the iteration | No change skips, disables or deletes an existing test (BR-S5-06) | Commit, test file, change type |
| CHK-S5-11 | Flag | Code changes of each TSK | The review agent judges the changes to be within the scope of the TSK | TSK code, out-of-scope files |
| CHK-S5-12 | Statistics | Iteration | (no pass condition) | Unit test code coverage reported by the tool; number of TSKs; number of returns; number of plan revisions; number of deferred design items |
| CHK-S5-13 | Blocking | Every design item of the iteration per BR-S5-26 | Each item has at least one Accepted TSK declaring it, or is recorded as deferred with a reason (BR-S5-09); the plan is in the Approved state with no unapproved revision | Design item, item type |
| CHK-S5-14 | Flag | Code changes of each TSK and the expected files in that TSK's implementation steps | Every changed file is in the expected file list; a TSK that declares no expected files is not checked | TSK code, files outside the list |

## 11. Acceptance criteria

| No. | Criterion | Requirement checked |
|---|---|---|
| 1 | From the signed DDD of the sample project, the system creates a TSK plan in which 100 % of the FRs of the iteration have at least one TSK | FR-S5-01, FR-S5-17 |
| 2 | A TSK of the sample project is carried out by the code agent and passes all Blocking checks, without the user pasting documents by hand | FR-S5-03, FR-S5-04 |
| 3 | Source code seeded with 1 commit without an FR code, 1 API deviating from the specification and 1 secret key in the code is blocked by gate 5 with exactly 3 violations under CHK-S5-01, CHK-S5-05, CHK-S5-08 | Gate 5 |
| 4 | From an FR, the user opens the list of related source code files and unit tests in at most 2 clicks | FR-S5-12 |
| 5 | Accepting a TSK with a failing unit test is rejected with ERR-S5-06; the main branch is unchanged | BR-S5-23, FR-S5-15 |
| 6 | A commit that changes only files in `docs` is not counted as a violation by CHK-S5-01; a commit that changes both `docs` and source code without a TSK code is counted | BR-S5-21 |
| 7 | A TSK fixing a DEF without a test recording the DEF code cannot be accepted | FR-S5-16, BR-S5-07 |
| 8 | A plan of the sample project seeded with 1 API endpoint and 1 screen that no TSK declares is rejected for approval with ERR-S5-08, listing exactly 2 uncovered items; after adding 1 TSK and recording 1 deferred item with a reason, it can be approved | FR-S5-20, BR-S5-26 |
| 9 | A TSK without implementation steps cannot be assigned (ERR-S5-09). For a TSK with implementation steps, the input of the code agent contains all steps in the correct order | FR-S5-19, BR-S5-08 |
| 10 | After approving a revision that adds 1 TSK, the plan version number increases by exactly 1, the new TSK is in the Ready state, and the Accepted TSKs are unchanged. An approved CR on an FR of the iteration gives the not-yet-accepted TSKs referencing that FR the re-review marker, and they cannot be assigned | FR-S5-21, FR-S5-22 |

On the sample project, the source code of SDLC Studio itself is written through this stage from the time this stage becomes usable.

## 12. BRQ to FR traceability

<!-- TRACE:BEGIN -->
| Detailed BRQ | Parent BRQ | Satisfying FR |
|---|---|---|
| BRQ-S5-11 | BRQ-S5-01 | FR-S5-01 |
| BRQ-S5-12 | BRQ-S5-01 | FR-S5-02, FR-S5-17 |
| BRQ-S5-13 | BRQ-S5-01 | FR-S5-03 |
| BRQ-S5-14 | BRQ-S5-01 | FR-S5-04 |
| BRQ-S5-15 | BRQ-S5-02 | FR-S5-05, FR-S5-15 |
| BRQ-S5-16 | BRQ-S5-02 | FR-S5-06 |
| BRQ-S5-17 | BRQ-S5-02 | FR-S5-07, FR-S5-16 |
| BRQ-S5-18 | BRQ-S5-03 | FR-S5-08 |
| BRQ-S5-19 | BRQ-S5-03 | FR-S5-09 |
| BRQ-S5-20 | BRQ-S5-03 | FR-S5-10 |
| BRQ-S5-21 | BRQ-S5-01 | FR-S5-11 |
| BRQ-S5-22 | BRQ-S5-02 | FR-S5-12 |
| BRQ-S5-23 | BRQ-S5-01 | FR-S5-13 |
| BRQ-S5-24 | BRQ-S5-01 | FR-S5-14 |
| BRQ-S5-25 | BRQ-S5-01 | FR-S5-18 |
| BRQ-S5-26 | BRQ-S5-01 | FR-S5-19 |
| BRQ-S5-27 | BRQ-S5-01 | FR-S5-20 |
| BRQ-S5-28 | BRQ-S5-01 | FR-S5-21, FR-S5-22 |
| BRQ-S5-29 | BRQ-S5-01 | FR-S5-23 |

19 of 19 detailed requirements of BRD-05 have a satisfying FR.
<!-- TRACE:END -->

## 13. Related open items

See section 12 of the overview SRS: Open item 36, 37, 38, 58. Open item 48 was closed in version 0.3.
