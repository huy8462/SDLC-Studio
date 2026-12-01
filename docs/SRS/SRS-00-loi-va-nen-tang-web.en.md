---
sdlc: 1
id: SRS-00
type: SRS
stage: 2
title: SRS-00. Shared core and web platform
language: en
version: "0.8"
translationOf: SRS-00
sourceHashes:
  "1": d6237a9248d8a0c611eacd9c27614dc90a95d2c58e200353e931c240cfe652bf
  "2": 1b52e9f1a64e7d310ff9acd0ea3c9499a76f5e8376e64afd0cc5ee5402032b61
  "3": 19f3a9f26923a27f4d600b70c5617b1f8d2d3b8cd2195fb2f6ed8bd4acceeee7
  "4": 80c78d02191727abe33653fbe82dcb50e5b88f2e1810d1e15a81ee037144f723
  "5": b8908122719fcc29df394e612ef1bebbba0061ee71c55453acb850b4b1ef5987
  "6": 4217e222f3c354672e04919fb095bab398023323c7aabb4c30ea3dca4d3fef70
  "7": e477dcb44cc6458aad84d3650bc08e22c3f5d171c06db7e1046601dc98242b3e
  "8": 03246fca50ed11876e29611becfee9032d0ac807fee9d3b5db8cb1a896a3ef42
  "9": c517a1054fb9cfcbec7330c850dd314026b0476255df2745af4acf74eeeaa191
  "10": 59e62a6cf4bd09fc5d27ec5352997d6ddb75343b97fd64aa93283c92aa89c46e
  "11": c2e8e5faed178792df1d3d69a423f2f83d4afeab07a03c592c61540c53a3978f
  "12": 99a031661c197c418726cdb4e6cf1165bbc445e70ef1874e69c29efd7593211e
  "13": 22710f149eaa536dbd85059a9894e4747d3ce74e98be89ba11feddf880d4d2de
  bang-ghi-nhan-thay-doi: 3d1ae21df999944e8ac900a64940788c139950393b1cc2b7c0a81b9de7f5e03e
---
# SRS-00. Shared core and web platform

| Attribute | Value |
|---|---|
| Document code | SRS-00 |
| Version | 0.7 |
| Status | Signed: signed off by the product owner on 28/11/2026; version 0.3 per two change requests approved by the product owner on 29/11/2026; version 0.4 per change request no. 4 (five proposals from stage 4), approved by the product owner on 29/11/2026; version 0.5 per change request no. 8 (content fixes for traceability violations), approved by the product owner on 29/11/2026; version 0.6 per change request no. 11 (results of TSK-019 to TSK-021), approved by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview SRS](SRS-SDLC-Studio-tong-quan.vi.md) version 0.5 |
| Source BRD | [BRD-00](../BRD/BRD-00-loi-va-nen-tang-web.vi.md) version 0.2: BRQ-COR-21 to BRQ-COR-59, BR-COR-01 to 09, CHK-COR-01 to 11 |
| Functions | 1 to 8 per section 5.2 of the overview SRS |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version from BRD-00 | The product owner requested the SRS set | 0.1 |
| 0.1 | 28/11/2026 | FR-AIC-07, BR-COR-25 | Removed the pending-confirmation notes: usage is recorded from Phase 1; the opening order of stages 6, 7, 8 and gate 8 before gate 7 | Decided by the product owner on 28/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | FR-AIC-01, FR-AIC-03, SCR-20 field 3, API-01 row "Input", FR-DOC-07 | With the subscription method, the system does not store login credentials; the user logs in within Claude Code; the version number and change log row are written at submission to the gate instead of at signing | Two proposals in section 11 of the TSD (closing Open item 24), approved by the product owner on 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | Section 7.2, section 9, section 13 | Added field tables for SCR-01, SCR-05, SCR-07, SCR-08, SCR-09, SCR-19 (24 fields); added ERR-PRJ-06 as the generic error code when a screen cannot load data; closed Open item 48 | Change request no. 4: five proposals from stage 4 approved by the product owner when signing stage 4 on 29/11/2026 | 0.4 |
| 0.4 | 29/11/2026 | FR-PRJ-02, FR-PUB-07, FR-GAT-13, FR-AIC-01, FR-AIC-05; BR table in section 5 | FRs now refer to BR-COR-08, BR-COR-26, BR-COR-27, API-01, API-02; split the BR table: BR-COR-01, BR-COR-04 (clarifications of BRD-00 rules) moved to a lookup table | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 0.5 |
| 0.5 | 29/11/2026 | Section 7.2 (SCR-01 field table) | Added optional field 2 "Email"; interface language becomes field 3 | Change request no. 11: result of TSK-020 | 0.6 |
| 0.6 | 30/11/2026 | FR-CHG-01; BR table in section 5; after the BR table | The Phase column of FR-CHG-01 is now a single number; added Scope, WHEN, THEN labels to BR-COR-23 to 27; added numeric example blocks for BR-COR-21, 23, 24 | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 0.7 |
| 0.7 | 01/12/2026 | Section 8.3 (API-03, API-04, API-05) | The outputs of API-03 and API-05 are written as field names with the explanation in parentheses; exit code 2 of API-04 names ERR-TRC-01, of API-05 names ERR-AIC-01 | Change request no. 14: result of TSK-111, comparing the SRS APIs with the detailed specification (CHK-S3-04) | 0.8 |

All content is in the (proposed) state, except the points that fall under the product owner's decisions in section 13.1 of the overview BRD. Scope by phase, the code system, NFRs and open items follow the overview SRS and are not repeated here.

---

## 1. General description

### 1.1. Purpose

This document specifies the functions shared by all 8 stages: projects and users, documents and the code system, traceability, gates and sign-off, publishing and bilingual support, change requests, the Claude connection and agents, and the evaluation suite. SRS-01 to SRS-08 specify only the stage-specific parts and refer back to the functions here by FR code.

### 1.2. Scope

In scope: functions 1 to 8; screens SCR-01 to SCR-23; integrations API-01 to API-05; shared checks CHK-COR-01 to CHK-COR-11.

Out of scope: the content, templates and checks specific to each stage; architecture and technology (covered by the TSD); the interface between the browser and the SDLC Studio server (covered by the DDD).

### 1.3. Actors

| Actor | Description |
|---|---|
| Project administrator | Creates and configures projects, assigns roles, configures the Claude connection |
| Author | Runs agents, edits documents, submits to a gate, creates CRs |
| Signer | Approves or returns at the gates of their signing role; approves CRs |
| Viewer | Reads documents, the traceability matrix and gate records; publishes |
| Project CI | Calls the traceability check command, runs gates, runs the evaluation suite |
| Claude | External system that runs the authoring, review and translation agent sessions |

## 2. Business process

### 2.1. Authoring and passing the gate

```mermaid
flowchart TD
    A[Author opens the stage on SCR-06] --> B{Stage open? BR-COR-01, BR-COR-25}
    B -- No --> X[ERR-GAT-01]
    B -- Yes --> C[Run the authoring agent: FR-AIC-05]
    C --> D[Agent writes source files to the repo]
    D --> E[Author reviews and edits on SCR-07: FR-DOC-03]
    E --> F[Submit to the gate: FR-GAT-04]
    F --> G{Any Blocking CHK failed?}
    G -- Yes --> H[Gate: Automated checks failed; violations shown on SCR-10] --> E
    G -- No --> I[Run the review agent in a separate session: FR-GAT-06]
    I --> J[Gate: Awaiting signature; document: Awaiting signature]
    J --> K[Signer handles each flagged point on SCR-11]
    K --> L{Decision}
    L -- Return with reason --> E
    L -- Approve --> M{All signatures per configuration?}
    M -- Not yet --> K
    M -- Complete --> N[Write sign-off record; document and gate: Signed; open the next stage]
```

| Step | Actor | Action | Screen | System processing | Next step | Notes |
|---|---|---|---|---|---|---|
| 1 | Author | Opens the stage, clicks to run the authoring agent | SCR-06 | Checks BR-COR-01, BR-COR-25; builds the input from the Signed documents of the previous stage; creates a run | 2 | Stage not open: ERR-GAT-01 |
| 2 | System | (none) | SCR-22 | Runs the agent session, writes source files, commits | 3 | The author can stop it: FR-AIC-06 |
| 3 | Author | Reviews, edits each section, saves | SCR-07 | Creates a commit; runs the traceability check | 4 | FR-DOC-03, FR-TRC-05 |
| 4 | Author | Clicks submit to the gate | SCR-06 | Runs every CHK of the gate on the current commit; stores the submission | 5 or 6 | FR-GAT-04 |
| 5 | Author | Reviews each violation, fixes it | SCR-10 | Gate is in Automated checks failed | 3 | BR-COR-02 |
| 6 | System | (none) | SCR-22 | Runs the review agent; stores flagged points; moves to Awaiting signature | 7 | BR-COR-03 |
| 7 | Signer | Records how each flagged point is handled; approves or returns | SCR-11 | Checks permission and signing role; writes the sign-off record or the return reason | 8 or 3 | ERR-GAT-03, ERR-GAT-04 |
| 8 | System | (none) | SCR-04 | When all signatures are present: document and gate move to Signed; opens the next stage | End | FR-GAT-13 |

### 2.2. Change request

```mermaid
flowchart TD
    A[Create CR, select the changed codes: FR-CHG-01] --> B[System builds the impact list: FR-CHG-02]
    B --> C[Creator adds or removes rows with reasons: FR-CHG-03]
    C --> D{Signer of the original document decides}
    D -- Reject --> E[CR: Rejected]
    D -- Approve --> F[CR: Approved; document: Needs update; gate: Reopened]
    F --> G[Each document goes through process 2.1 again; CR: In progress]
    G --> H{All reopened gates back to Signed?}
    H -- Not yet --> G
    H -- Yes --> I[CR: Closed]
```

### 2.3. State lifecycle

Document states and gate states follow sections 3.2 and 3.4 of BRD-00. Table of valid state transitions:

| Object | From | To | Condition | Requirement |
|---|---|---|---|---|
| Document | Draft | Awaiting signature | The latest submission has no failed Blocking CHK and has a review result | FR-GAT-04, FR-GAT-06 |
| Document | Awaiting signature | Draft | The signer returns it; or the source file changes after the submission | FR-GAT-08, FR-GAT-16 |
| Document | Awaiting signature | Signed | All signatures present | FR-GAT-13 |
| Document | Signed | Needs update | An Approved CR has the document in its impact list | FR-CHG-05 |
| Document | Signed | Draft | The source file changes without an Approved CR | FR-GAT-16, BR-COR-04 |
| Document | Needs update | Awaiting signature | Same as Draft to Awaiting signature | FR-GAT-04 |
| Document | Signed | Obsolete | The project is closed or the document is superseded | FR-DOC-04 |
| Gate | Not open | In progress | BR-COR-01 and BR-COR-25 are satisfied | FR-GAT-02 |
| Gate | In progress, Automated checks failed | Automated checks failed | The submission has at least one failed Blocking CHK | FR-GAT-05 |
| Gate | In progress, Automated checks failed, Reopened | Awaiting signature | The submission has no failed Blocking CHK and has a review result | FR-GAT-06 |
| Gate | Awaiting signature | In progress | The signer returns it; or the source file changes after the submission | FR-GAT-08, FR-GAT-16 |
| Gate | Awaiting signature | Signed | All signatures present | FR-GAT-13 |
| Gate | Signed | Reopened | An Approved CR affects a document of the gate | FR-CHG-05 |
| Gate | Signed | In progress | The source file of a Signed document changes without a CR | FR-GAT-16 |
| CR | New | Approved, Rejected | The signer of the original document decides | FR-CHG-04 |
| CR | Approved | In progress | The first document in the impact list is edited | FR-CHG-05 |
| CR | In progress | Closed | All reopened gates are back to Signed | FR-CHG-08 |

Any state transition not in the table is rejected with ERR-DOC-01.

## 3. Use cases

### 3.1. Use case list

<!-- sdlc:table declares=UC -->
| Code | Name | Actor | Priority | Main FRs |
|---|---|---|---|---|
| UC-1.1 | Create a project | Project administrator | Must Have | FR-PRJ-01 to 03 |
| UC-1.2 | View the project list and project overview | All permissions | Must Have | FR-PRJ-04, FR-PRJ-05 |
| UC-1.3 | Assign roles | Project administrator | Must Have | FR-PRJ-06, FR-PRJ-07 |
| UC-1.4 | Configure a project | Project administrator | Must Have | FR-PRJ-09, FR-PRJ-10 |
| UC-2.1 | View a document | All permissions | Must Have | FR-DOC-02 |
| UC-2.2 | Edit a document | Author | Must Have | FR-DOC-03, FR-DOC-05 |
| UC-2.3 | Compare two versions | All permissions | Should Have | FR-DOC-08 |
| UC-2.4 | Drop a section that has a code | Author | Must Have | FR-DOC-06 |
| UC-3.1 | Run the traceability check | Author, CI | Must Have | FR-TRC-01 to 05 |
| UC-3.2 | View the traceability matrix | All permissions | Must Have | FR-TRC-06, FR-TRC-08 |
| UC-3.3 | Look up by code | All permissions | Must Have | FR-TRC-07 |
| UC-4.1 | Submit to the gate | Author | Must Have | FR-GAT-04 to 07 |
| UC-4.2 | Approve or return | Signer | Must Have | FR-GAT-08 to 13 |
| UC-4.3 | View the sign-off record history | All permissions | Must Have | FR-GAT-14 |
| UC-4.4 | Run a gate in CI | CI | Must Have | FR-GAT-15 |
| UC-5.1 | Publish a document | All permissions | Must Have | FR-PUB-01 to 05 |
| UC-5.2 | Translate and synchronize the translation | Author | Must Have | FR-PUB-06, FR-PUB-07, FR-PUB-10 |
| UC-5.3 | Choose the domain pack and interface language | Project administrator, all permissions | Must Have | FR-PUB-08, FR-PUB-09 |
| UC-6.1 | Create a change request | Author | Must Have | FR-CHG-01 to 03 |
| UC-6.2 | Approve a change request | Signer | Must Have | FR-CHG-04 to 06 |
| UC-6.3 | Track and close a change request | Author | Must Have | FR-CHG-07 to 09 |
| UC-7.1 | Configure the Claude connection | Project administrator | Must Have | FR-AIC-01 to 04 |
| UC-7.2 | Run an agent | Author | Must Have | FR-AIC-05, FR-AIC-10 |
| UC-7.3 | Monitor and stop an agent | Author | Must Have | FR-AIC-06 |
| UC-7.4 | View the time and cost report | All permissions | Should Have | FR-AIC-07 to 09 |
| UC-8.1 | Run the evaluation suite | Author, CI | Must Have | FR-EVL-01 to 04 |

### 3.2. Main use case specifications

| Attribute | Content |
|---|---|
| Use Case ID | UC-1.1 |
| Name | Create a project |
| Description | As a Project administrator, I want to create a project tied to a git repo so that I can start stage 1 |
| Actor(s) | Project administrator |
| Priority | Must Have |
| Trigger | The user clicks "Create project" on SCR-02 |
| Pre-Condition(s) | The user has the Project administrator permission; the repo folder already exists on the installation machine |
| Post-Condition(s) | The project is in the list; the repo has the fixed folder structure and the project configuration file; gate 1 is In progress, gates 2 to 8 are Not open |
| Basic Flow | 1. The user opens SCR-03. 2. The user enters the code, name, description and repo path, and chooses the domain pack and source language. 3. The user clicks "Create". 4. The system validates the data and checks the repo per FR-PRJ-02. 5. The system creates the folder structure and configuration file and commits them to the repo. 6. The system opens SCR-04 of the new project |
| Alternative Flow | 4a. The repo already has the SDLC Studio folder structure and does not belong to any project in this installation: the system asks the user whether to reopen the project from the repo; if yes, it reads the state from the repo (NFR-20) and skips step 5 |
| Exception Flow | 4b. Duplicate project code: ERR-PRJ-01. 4c. The path does not exist or is not a git repo: ERR-PRJ-02. 4d. The repo already belongs to another project: ERR-PRJ-03. 5a. Cannot write to the repo: ERR-PRJ-04, the project is not created |
| Business Rules | BR-COR-09 |
| Non-Functional Requirement | NFR-12, NFR-15 |

| Attribute | Content |
|---|---|
| Use Case ID | UC-4.1 |
| Name | Submit to the gate |
| Description | As an Author, I want to submit the stage's documents to the gate so that the automated checks and the review agent run before the documents go for signature |
| Actor(s) | Author; Claude |
| Priority | Must Have |
| Trigger | The author clicks "Submit to gate" on SCR-06 |
| Pre-Condition(s) | The gate is In progress, Automated checks failed or Reopened; no earlier gate is Reopened (BR-COR-07); no agent is running on the stage |
| Post-Condition(s) | A new submission exists, tied to the current commit hash, with the result of each CHK; the gate is Automated checks failed or Awaiting signature |
| Basic Flow | 1. The author clicks "Submit to gate". 2. The system records the current commit hash of the repo. 3. The system runs CHK-COR-01 to 11, the stage's CHKs and the domain pack's additional CHKs. 4. The system stores the result of each CHK. 5. No Blocking CHK failed: the system runs the review agent in a separate session. 6. The system stores the list of flagged points, moves the gate and documents to Awaiting signature, and opens SCR-11 |
| Alternative Flow | 5a. The review agent flags no points: the list is empty, the gate still moves to Awaiting signature |
| Exception Flow | 1a. An earlier gate is Reopened: ERR-GAT-06. 3a. A Blocking CHK failed: the gate moves to Automated checks failed, SCR-10 opens, end. 5b. The review session has a connection error: ERR-AIC-05; the gate keeps its state from before step 5; the author clicks to rerun the review without rerunning the CHKs if the commit hash has not changed |
| Business Rules | BR-COR-02, BR-COR-03, BR-COR-07, BR-COR-08 |
| Non-Functional Requirement | NFR-04, NFR-11 |

| Attribute | Content |
|---|---|
| Use Case ID | UC-4.2 |
| Name | Approve or return |
| Description | As a Signer, I want to view the document, the automated check results and the flagged points, then approve or return it, so that every stage transition has a record |
| Actor(s) | Signer |
| Priority | Must Have |
| Trigger | The signer opens SCR-11 of a gate that is Awaiting signature |
| Pre-Condition(s) | The gate is Awaiting signature; the user has the Signer permission and holds a signing role that the gate requires, and that role has not signed this submission |
| Post-Condition(s) | Approve: a new sign-off record exists in the repo. Return: the document goes back to Draft or Needs update as before the submission, the gate goes back to In progress or Reopened, and the reason is recorded |
| Basic Flow | 1. The system shows the document, the result of each CHK and the list of flagged points. 2. The signer chooses a handling option for each flagged point: Fixed, Accepted, Not applicable. 3. The signer chooses the signing role and clicks "Approve". 4. The system checks that the commit hash of the repo matches the commit hash of the submission. 5. The system writes the sign-off record to a file and commits it. 6. The system checks whether all signatures are present; if so, it moves the document and gate to Signed and opens the next stage |
| Alternative Flow | 3a. The signer clicks "Return" and enters a reason: the system stores the reason, changes the state, end. 6a. Not all signatures present: the gate stays Awaiting signature and shows the missing signing roles |
| Exception Flow | 3b. A flagged point has no handling option yet: ERR-GAT-04. 3c. Return without a reason: ERR-GAT-03. 3d. The user does not hold a signing role the gate requires: ERR-GAT-05. 4a. The commit hash has changed: ERR-GAT-07, FR-GAT-16 applies |
| Business Rules | BR-COR-03, BR-COR-04 |
| Non-Functional Requirement | NFR-06, NFR-15 |

| Attribute | Content |
|---|---|
| Use Case ID | UC-6.1 |
| Name | Create a change request |
| Description | As an Author, I want to record a change request pointing to the changed codes so that I know every affected document and gate |
| Actor(s) | Author |
| Priority | Must Have |
| Trigger | The user clicks "Create CR" on SCR-15, or clicks "Create CR" from a code on SCR-14, or from a stage screen (SRS-02 to SRS-05) |
| Pre-Condition(s) | At least one document is Signed |
| Post-Condition(s) | The CR is in the New state with its impact list stored |
| Basic Flow | 1. The user enters the title and description and selects at least one changed code. 2. The system traverses the trace chain in both directions from each selected code and builds the impact list of documents, sections, codes and gates, grouped by stage. 3. The user reviews the list, adds or removes rows, and records a reason for each added or removed row. 4. The user clicks "Submit for approval". 5. The system assigns a CR code and stores the CR in the repo |
| Alternative Flow | 2a. The selected code has no links: the list contains only the document that holds the code |
| Exception Flow | 1a. No code selected: ERR-CHG-01. 3a. A row is added or removed without a reason: ERR-CHG-02 |
| Business Rules | BR-COR-06, BR-COR-07 |
| Non-Functional Requirement | NFR-15 |

## 4. Functional requirements

### 4.1. Function 1: project and user management

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-PRJ-01 | The system lets the Project administrator create a project with the fields: code, name, description, risk level, domain pack, source language, git repo path | BRQ-COR-21 | Mandatory | 0 |
| FR-PRJ-02 | When a project is created, the system checks the repo path: it exists, is a git repo, is writable, and does not belong to any other project (BR-COR-09, API-02) | BRQ-COR-21 | Mandatory | 0 |
| FR-PRJ-03 | When a project is created, the system creates the fixed folder structure of section 6.2 in the repo and commits it | BRQ-COR-25 | Mandatory | 0 |
| FR-PRJ-04 | The system shows the list of projects the user has permission for; each row contains the code, name, current stage, and the gate state of that stage | BRQ-COR-24 | Mandatory | 0 |
| FR-PRJ-05 | The project overview screen shows the 8 stages, the gate state of each stage, the traceability coverage of each layer pair per BR-COR-21, and the number of CRs in the New, Approved and In progress states | BRQ-COR-23 | Mandatory | 0 |
| FR-PRJ-06 | The Project administrator assigns to each person, per project, one or more system permissions and one or more signing roles | BRQ-COR-22 | Mandatory | 0 |
| FR-PRJ-07 | The system allows an action only when the user has the corresponding permission in the permission matrix of section 4.9; a rejected action returns ERR-PRJ-05 | BRQ-COR-22 | Mandatory | 0 |
| FR-PRJ-08 | In Phase 0, the system runs with one local user created at first run on SCR-01; this user has all 4 system permissions and every signing role (pending confirmation, Open item 23) | BRQ-COR-22 | Mandatory | 0 |
| FR-PRJ-09 | The Project administrator edits the name, description and the parameters in section 11.2 of the overview SRS. The project code, repo path and domain pack cannot be changed after creation | BRQ-COR-21 | Mandatory | 0 |
| FR-PRJ-10 | The Project administrator chooses the risk level Low, Medium or High. The risk level decides which gates are mandatory and which signing roles each gate needs. Before Phase 4, the system uses a single level with all 8 gates (pending confirmation, Open item 22) | BRQ-COR-42 | Should have | 4 |

### 4.2. Function 2: document and code system management

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-DOC-01 | The system stores each document as a structured source file in the project repo, in the stage folder per section 6.2 (file format: pending confirmation, Open item 21) | BRQ-COR-25 | Mandatory | 0 |
| FR-DOC-02 | The system shows a document on the web by section, with a table of contents, the identifier codes of each section, diagrams, the version number, the state and the language | BRQ-COR-26 | Mandatory | 0 |
| FR-DOC-03 | The author edits each section on the web. Each save creates exactly one commit that records the editor and the time. If the file has changed since it was opened, the system refuses to save with ERR-DOC-02 | BRQ-COR-26 | Mandatory | 0 |
| FR-DOC-04 | The system manages document states and allows only the state transitions in section 2.3 | BRQ-COR-27 | Mandatory | 1 |
| FR-DOC-05 | When the author or an agent adds a section that needs a code, the system assigns the next code in the format of the code type and group; the next number is the highest number ever assigned in the project plus 1, including the numbers of dropped sections | BRQ-COR-28 | Mandatory | 0 |
| FR-DOC-06 | When the author drops a section that has a code, the system keeps the section with the note "Not applicable" and requires a reason (BR-COR-05) | BRQ-COR-28 | Mandatory | 0 |
| FR-DOC-07 | Each document has a version number in the form M.n and a 6-column change log. When the document is submitted to a gate, the system increments the version number per BR-S2-06 and adds a row to the table, with the CR code if any, in one commit before running the checks; that version number takes effect when all signatures are present. Returning and resubmitting does not increment it again | BRQ-COR-29 | Mandatory | 1 |
| FR-DOC-08 | The system shows the differences between two versions of a document section by section: added sections, dropped sections, and edited sections with old and new content | BRQ-COR-30 | Should have | 1 |
| FR-DOC-09 | The system recognizes three information states in the content: confirmed, "(proposed)", "(pending confirmation, Open item n)", and lists the open items of the document | BRQ-COR-27 | Mandatory | 1 |

### 4.3. Function 3: traceability

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-TRC-01 | The traceability checker reads every source file in the repo and builds an index: where each code is declared, where each code is referenced, and which two codes each link connects | BRQ-COR-31 | Mandatory | 0 |
| FR-TRC-02 | The checker reports 4 types of violation: malformed code, duplicate code, reference to a nonexistent code, orphan code; and computes the coverage of each layer pair per BR-COR-21 | BRQ-COR-32 | Mandatory | 0 |
| FR-TRC-03 | Each violation contains: violation type, code, document, location (section and line in the source file) | BRQ-COR-32 | Mandatory | 0 |
| FR-TRC-04 | The checker runs from the web and from the command line (API-03) and gives the same list of violations on the same commit | BRQ-COR-31 | Mandatory | 0 |
| FR-TRC-05 | The system runs the checker after each document save on the web and shows the number of violations by type on SCR-07 | BRQ-COR-31 | Mandatory | 0 |
| FR-TRC-06 | The traceability matrix screen shows the layers BO, BRQ, FR and NFR, BR, SCR, API, TC, DEF, REL, UG; filters by code, by stage, and by missing-link state | BRQ-COR-33 | Mandatory | 1 |
| FR-TRC-07 | From any code, the system shows every code linked to it in the layer above and the layer below, with the document and section that hold each code | BRQ-COR-34 | Mandatory | 1 |
| FR-TRC-08 | The system exports the displayed traceability matrix to XLSX and HTML | BRQ-COR-33 | Mandatory | 1 |

### 4.4. Function 4: gates, review and sign-off

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-GAT-01 | The system manages the states of the 8 gates and allows only the state transitions in section 2.3 | BRQ-COR-35 | Mandatory | 1 |
| FR-GAT-02 | The system opens a stage when the conditions of BR-COR-01 and BR-COR-25 are satisfied; the authoring agent cannot run on a stage that is not open | BRQ-COR-35 | Mandatory | 1 |
| FR-GAT-03 | Each CHK has a code, a description, a type (Blocking, Flagging, Statistic) and a result. Blocking CHKs use only deterministic checks and do not call an AI model | BRQ-COR-36 | Mandatory | 1 |
| FR-GAT-04 | When the author submits to the gate, the system runs every shared CHK, the stage's CHKs and the domain pack's additional CHKs on the current commit, and stores the submission with the result of each CHK | BRQ-COR-35, BRQ-COR-36 | Mandatory | 1 |
| FR-GAT-05 | When a Blocking CHK fails, the system shows each violation with its location and does not allow submission for signature. The system has no function to bypass a Blocking CHK (BR-COR-02) | BRQ-COR-36 | Mandatory | 1 |
| FR-GAT-06 | When no Blocking CHK fails, the system runs the review agent in a separate session. This session receives only the submitted documents and the stage inputs, not the conversation history of the authoring session | BRQ-COR-37 | Mandatory | 1 |
| FR-GAT-07 | The review result is a list of flagged points; each point contains the location, the content and the related Flagging CHK code. Flagged points neither block the gate nor approve it | BRQ-COR-37 | Mandatory | 1 |
| FR-GAT-08 | The signer approves or returns on the web. Returning requires a reason | BRQ-COR-38 | Mandatory | 1 |
| FR-GAT-09 | Before approving, the signer chooses a handling option for each flagged point: Fixed, Accepted, Not applicable (BR-COR-03) | BRQ-COR-39 | Mandatory | 1 |
| FR-GAT-10 | For each approval, the system writes a sign-off record containing: signer, signing role, time, commit hash of the document, document version, result of each CHK, list of flagged points and the handling of each point | BRQ-COR-39 | Mandatory | 1 |
| FR-GAT-11 | The system stores sign-off records as files in the repo. The system has no function to edit or delete a sign-off record; signing again creates a new record | BRQ-COR-40 | Mandatory | 1 |
| FR-GAT-12 | When the signer is the same person who created the latest content commit of the document, the system writes "author and signer are the same person" in the sign-off record and shows it on SCR-12 | BRQ-COR-41 | Mandatory | 1 |
| FR-GAT-13 | When every signing role the gate requires has a sign-off record on the same submission, the system moves the document and gate to Signed and opens the next stages per BR-COR-01 (BR-COR-26) | BRQ-COR-35, BRQ-COR-38 | Mandatory | 1 |
| FR-GAT-14 | The system shows the sign-off record history of each gate and can retrieve it by project code, gate code and document version | BRQ-COR-40 | Mandatory | 1 |
| FR-GAT-15 | The gate run command (API-04) runs every Blocking and Statistic CHK of a gate on the current commit, does not run the review agent, and returns an exit code per NFR-04 | BRQ-COR-36 | Mandatory | 1 |
| FR-GAT-16 | When the latest commit hash touching a document's source files differs from the commit hash recorded in the valid submission or sign-off record, the system applies BR-COR-04: the document returns to Draft, the gate returns to In progress, and the sign-off record is marked invalid. Changes made under an Approved CR are not in this case | BRQ-COR-27, BRQ-COR-40 | Mandatory | 1 |
| FR-GAT-17 | The system computes the first-submission pass rate per BR-COR-23 for each gate and for the whole project, and shows it on SCR-18 | BRQ-COR-36 | Mandatory | 1 |

### 4.5. Function 5: publishing, bilingual support and domain packs

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-PUB-01 | The system exports a document to DOCX and HTML using the domain pack template, from the source files at a specific commit | BRQ-COR-43 | Mandatory | 1 |
| FR-PUB-02 | The system exports specification tables (FR, BR, API and test case tables) and matrices to XLSX | BRQ-COR-43 | Mandatory | 1 |
| FR-PUB-03 | Each export records the version number, document state, language and source commit hash on the first page or first worksheet | BRQ-COR-43 | Mandatory | 1 |
| FR-PUB-04 | Exports of documents that are not Signed carry the label "Draft" on every page (DOCX), every worksheet (XLSX) and the page header (HTML) | BRQ-COR-44 | Mandatory | 1 |
| FR-PUB-05 | The system has no function to import a hand-edited export back into the source; each export regenerates all files from the source | BRQ-COR-43 | Mandatory | 1 |
| FR-PUB-06 | Each document has a Vietnamese version and an English version. The author chooses one version as the original; the system runs the translation agent to create the other version and marks it as the translation | BRQ-COR-45 | Mandatory | 1 |
| FR-PUB-07 | When a section of the original changes, the system marks the corresponding section of the translation as "outdated" until that section is translated again or the author confirms that no change is needed (BR-COR-08) | BRQ-COR-46 | Mandatory | 1 |
| FR-PUB-08 | A domain pack provides: templates for each document type, a glossary with Vietnamese and English pairs, a list of ambiguous words, and a list of additional CHKs. The Project administrator chooses the domain pack when creating the project | BRQ-COR-47 | Mandatory | 1 |
| FR-PUB-09 | The web interface is shown in Vietnamese or English according to each user's choice; the choice is kept between sessions | BRQ-COR-48 | Mandatory | 1 |
| FR-PUB-10 | The translation agent receives the domain pack glossary as a mandatory input; identifier codes, figures and proper names stay the same in both versions | BRQ-COR-45 | Mandatory | 1 |

### 4.6. Function 6: change requests

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-CHG-01 | The author creates a CR with a title, a description and at least one changed code. The system assigns the code CR-nn; phase 1 for BRD and SRS, phase 4 for all 8 stages | BRQ-COR-49 | Mandatory | 1 |
| FR-CHG-02 | The system traverses the trace chain in both directions from each changed code and builds an impact list of documents, sections, codes and gates | BRQ-COR-50 | Mandatory | 1 |
| FR-CHG-03 | The system shows the impact list by stage. The user adds or removes rows; each added or removed row requires a reason and is marked as a manual edit | BRQ-COR-50 | Mandatory | 1 |
| FR-CHG-04 | The signer of the document that holds the changed code approves or rejects the CR; rejection requires a reason | BRQ-COR-49 | Mandatory | 1 |
| FR-CHG-05 | When the CR is approved, the system moves every Signed document in the impact list to Needs update and every gate containing those documents to Reopened (BR-COR-06, BR-COR-07) | BRQ-COR-49 | Mandatory | 1 |
| FR-CHG-06 | While a gate is Reopened, the system rejects submissions to every gate after it with ERR-GAT-06; content being authored in later stages is kept unchanged | BRQ-COR-49 | Mandatory | 1 |
| FR-CHG-07 | When a document in the impact list is signed again, the system writes the CR code in the new row of the change log | BRQ-COR-49 | Mandatory | 1 |
| FR-CHG-08 | The system moves the CR to Closed when every gate reopened by that CR is back to Signed | BRQ-COR-49 | Mandatory | 1 |
| FR-CHG-09 | The system shows the list of CRs, filtered by state: New, Approved, In progress, Closed, Rejected | BRQ-COR-51 | Mandatory | 1 |

### 4.7. Function 7: Claude connection, agents and cost

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-AIC-01 | The Project administrator configures the Claude connection in one of two ways: a subscription account or an API key. In both ways, the system runs the unmodified Claude Code installed by the user (ADR-006 of the TSD) (API-01) | BRQ-COR-52 | Mandatory | 0 |
| FR-AIC-02 | The system tests the connection when the configuration is saved and when the user clicks "Test", and reports the result: success, invalid credentials, quota exhausted, cannot connect | BRQ-COR-52 | Mandatory | 0 |
| FR-AIC-03 | The system stores the API key outside the repo; after entry, the screen shows only the last 4 characters. With the subscription method, the system stores no login credentials or session tokens: the user logs in within Claude Code and Claude Code keeps the login session itself | BRQ-COR-53 | Mandatory | 0 |
| FR-AIC-04 | The Project administrator chooses the Claude model for the authoring agent and the review agent of each stage, from the list of configured models | BRQ-COR-54 | Should have | 1 |
| FR-AIC-05 | The system runs a stage agent with the stage pack skill and the Signed documents that stage needs as input. At most one authoring agent runs at a time on a stage of a project (BR-COR-27) | BRQ-COR-55 | Mandatory | 1 |
| FR-AIC-06 | The system shows the progress of the running agent: current step, files written, elapsed time. The author can stop the agent; after stopping, the repo has no partial uncommitted files in the document folders | BRQ-COR-55 | Mandatory | 1 |
| FR-AIC-07 | For each agent run, the system records: stage, agent type, model, start and end time, usage, result (completed, stopped, error). The data is recorded from Phase 1 (decided by the product owner on 28/11/2026); the cost report comes in Phase 3 | BRQ-COR-56 | Should have | 1 |
| FR-AIC-08 | With an API connection, the system converts usage to cost using the price table configured by the user (BR-COR-22). With a subscription connection, the system reports usage only and does not convert it to money | BRQ-COR-56 | Should have | 3 |
| FR-AIC-09 | The project report summarizes agent run time, usage and cost by stage and by agent type | BRQ-COR-57 | Should have | 3 |
| FR-AIC-10 | The system calls only models in the configured model list, and writes one log line for each call with the time, model, stage and run; the log contains no document content | BRQ-COR-52 | Mandatory | 0 |
| FR-AIC-11 | Skill content contains no model name and no connection method; these two values are passed in at run time | BRQ-COR-54 | Mandatory | 1 |

### 4.8. Function 8: evaluation suite

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-EVL-01 | The evaluation suite consists of sample projects; each sample project has inputs, an answer key and a list of seeded defects (orphan code, duplicate code, reference to a nonexistent code, requirement without a test case) | BRQ-COR-58 | Mandatory | 0 |
| FR-EVL-02 | The suite run command (API-05) runs every sample project and reports by stage: the rate of seeded defects detected and the rate of correctly listed CR impacts per BR-COR-24 | BRQ-COR-59 | Mandatory | 1 (Phase 0: traceability defects part) |
| FR-EVL-03 | The system stores the result of each suite run with the skill version and model, and shows a comparison between runs on SCR-23 | BRQ-COR-59 | Mandatory | 1 |
| FR-EVL-04 | The suite contains only sample data (NFR-02) | BRQ-COR-58 | Mandatory | 0 |

### 4.9. Permission matrix

| Action | Project administrator | Author | Signer | Viewer |
|---|---|---|---|---|
| Create and configure projects; assign roles; configure the Claude connection | Yes | No | No | No |
| Run and stop agents; edit documents; submit to a gate | No | Yes | No | No |
| Create CRs; edit the impact list | No | Yes | Yes | No |
| Approve or return at a gate; approve or reject CRs | No | No | Yes, per signing role | No |
| View documents, the traceability matrix, gate records and reports; publish | Yes | Yes | Yes | Yes |
| Run the traceability check, run the evaluation suite | Yes | Yes | No | No |

## 5. Business rules

BR-COR-01 to BR-COR-09 keep the codes and content in section 6 of BRD-00; that is where they originate. The table below records only the SRS clarifications and the additional rules.

| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-COR-01 | Opening a stage (clarification) | The "immediately preceding stage" of each stage: for stage 2 it is stage 1; for stages 3 and 4 it is stage 2; for stage 5 it is stages 3 and 4; for stage 7 it is stage 6. Stages 6 and 8 follow BR-COR-25 | Replaces the reading of diagram 6.1 of the overview BRD for stages 6 and 8 |
| BR-COR-04 | Signature validity (clarification) | The comparison scope is the source files of the gate's documents, in both languages. A commit that only adds a sign-off record, a submission result or a run record does not count as a change | Implemented by FR-GAT-16 |

Additional rules of SRS-00:

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-COR-21 | Coverage between two layers | Scope: every layer pair in diagram 6.2 of the overview BRD. Coverage = A ÷ B × 100, where B is the number of valid codes in the upper layer within the scope considered, and A is the number of codes in B with at least one link to the lower layer. The result is truncated to 1 decimal place, not rounded up. WHEN B = 0 THEN show "Not applicable" | Codes marked "Not applicable" are not counted in B. Example: 41 BRQs, 39 BRQs have an FR: 39 ÷ 41 × 100 = 95,12, shown as 95,1 %. Boundary example: 1.999 out of 2.000 = 99,95, shown as 99,9 %, not 100 % |
| BR-COR-22 | Cost conversion for the API connection | Scope: runs using the API connection. Cost = input tokens ÷ 1.000.000 × input unit price + output tokens ÷ 1.000.000 × output unit price, with the unit prices of the model at run time from the price table configured by the user. WHEN the model has no unit price THEN the cost is left blank and the run is marked "no unit price" | Example with assumed unit prices entered by the user of 3,00 and 15,00 per 1.000.000 tokens: 120.000 input tokens and 30.000 output tokens give 0,12 × 3,00 + 0,03 × 15,00 = 0,36 + 0,45 = 0,81 currency units |
| BR-COR-23 | First-submission pass rate | Scope: one gate or the whole project. WHEN computing the first-submission pass rate THEN rate = C ÷ D × 100, where D is the number of documents with at least one submission, and C is the number of documents in D whose first submission had no failed Blocking CHK and was not returned by the signer. Truncated to 1 decimal place | Example: 8 documents submitted, 6 documents passed on the first submission: 6 ÷ 8 × 100 = 75,0 % |
| BR-COR-24 | Rate of correctly listed CR impacts | Scope: the evaluation suite. WHEN scoring a case with a CR THEN rate = E ÷ F × 100, where F is the number of impact rows in the answer key, and E is the number of rows in F that appear in the list built by the system before any manual edit by the user. Rows listed by the system but absent from the answer key are reported separately as "extra rows". Truncated to 1 decimal place | Example: the answer key has 12 rows, the system lists 13 rows of which 11 match the answer key: 11 ÷ 12 × 100 = 91,66, shown as 91,6 %; extra rows: 2 |
| BR-COR-25 | Opening stage 6 and stage 8 | Scope: stages 6, 7, 8 of every project. WHEN gate 2 is Signed THEN the test design part of stage 6 opens. WHEN gate 5 is Signed THEN the SIT and UAT part of stage 6 opens. WHEN gate 6 is Signed THEN stage 7 and stage 8 open together. WHEN gate 8 is not yet Signed THEN no submission to gate 7 is possible. EXCEPTION: a gate that is not mandatory for the risk level is treated as Signed | Decided by the product owner on 28/11/2026 |
| BR-COR-26 | All signatures present | Scope: every gate of the project. WHEN every signing role the project configuration requires for the gate has a sign-off record on the same submission THEN the gate has all signatures. A person who holds several signing roles must sign separately for each role | Each sign-off record records exactly one signing role |
| BR-COR-27 | One authoring agent per stage | Scope: the document authoring agents of every stage. WHEN an authoring agent is already running on a stage of a project THEN a request to run a second authoring agent on that stage is rejected with ERR-AIC-06 | Prevents two sessions from overwriting each other's files |

Numeric examples that the automated checks can recompute for BR-COR-21, BR-COR-23, BR-COR-24 (BR-S2-21):

```sdlc-example
br: BR-COR-21
expression: A ÷ B × 100
variables: {A: 39, B: 41}
rounding: truncate
decimals: 1
result: "95,1"
```

```sdlc-example
br: BR-COR-23
expression: C ÷ D × 100
variables: {C: 6, D: 8}
rounding: truncate
decimals: 1
result: "75,0"
```

```sdlc-example
br: BR-COR-24
expression: E ÷ F × 100
variables: {E: 11, F: 12}
rounding: truncate
decimals: 1
result: "91,6"
```

## 6. Data

### 6.1. Objects and attributes

| Object | Attributes | Constraints |
|---|---|---|
| Project | Code; name; description; risk level; domain pack and pack version; source language; repo path; creation date | Code: 3 to 20 characters of uppercase letters, digits and hyphens; unique within the installation. Name: 1 to 100 characters. Risk level: Low, Medium, High. Source language: vi or en |
| User | Display name; identifier; interface language | Unique identifier |
| Role assignment | User; project; system permission; signing role | Each user has at least one system permission on the project |
| Document | Type (BRD, SRS, TSD, DDD and the types of stages 4 to 8); stage; language; original or translation; version; state; change log | Version in the form M.n; both language versions have the same version |
| Identifier code | Code; code type; document; section; state (valid, not applicable); reason for not applicable | Unique within the project; matches the format of the code type |
| Link | Source code; target code; document and location where the link is declared | Both codes exist |
| Submission | Gate; sequence number; commit hash; submitter; time; overall result (passed, failed) | Sequence number increases per gate |
| CHK result | Submission; CHK code; type; result (passed, failed, statistic value); list of violations (code, document, location, description) | |
| Flagged point | Submission; related CHK code; location; content; handling; handled by | Handling: Fixed, Accepted, Not applicable |
| Sign-off record | Gate; submission; signer; signing role; time; commit hash; document version; result of each CHK; flagged points and their handling; flag "author and signer are the same person"; validity | No editing, no deletion |
| CR | Code; title; description; changed codes; creator; state; approver; rejection reason | Title 1 to 150 characters; at least 1 changed code |
| Impact row | CR; stage; document; section; code; gate; source (system, manual edit); manual edit reason | A manual edit requires a reason |
| Agent run | Project; stage; agent type (authoring, review, translation and the stage-specific types); model; connection method; start; end; input tokens; output tokens; cost; result | Conversation content is not stored in the repo |
| Claude connection | Connection method; credentials; model list; price table by model | Stored outside the repo |

### 6.2. Folder structure in the repo

Fixed structure (proposed; exact folder names to be decided with Open item 21):

| Folder | Content |
|---|---|
| `docs/BRD`, `docs/SRS`, `docs/TSD`, `docs/DDD` | Document source files of stages 1, 2, 3 |
| `docs/UIUX`, `docs/TEST`, `docs/RELEASE`, `docs/OPS`, `docs/UG` | Document source files of stages 4, 6, 7, 8 |
| `.sdlc/project` | Project configuration, users and role assignments |
| `.sdlc/gates` | Submissions, CHK results and flagged points by gate |
| `.sdlc/signoffs` | Sign-off records |
| `.sdlc/cr` | CRs and impact lists |
| `.sdlc/runs` | Agent run records |

The Vietnamese and English versions of a document are in the same folder, distinguished by a language suffix.

## 7. Screens

### 7.1. Screen list

<!-- sdlc:table declares=SCR -->
| Code | Name | Purpose and main content | FR | Permission | Phase |
|---|---|---|---|---|---|
| SCR-01 | First-time setup | Create the local user, choose the interface language | FR-PRJ-08, FR-PUB-09 | (first run) | 0 |
| SCR-02 | Project list | Project table; create project button | FR-PRJ-04 | All permissions | 0 |
| SCR-03 | Create project | Form in section 7.2 | FR-PRJ-01 to 03 | Project administrator | 0 |
| SCR-04 | Project overview | 8 stage tiles with gate states; traceability coverage; number of open CRs | FR-PRJ-05 | All permissions | 0 |
| SCR-05 | Project configuration | Name, description, risk level, signing roles of each gate, parameters | FR-PRJ-09, FR-PRJ-10 | Project administrator | 0 |
| SCR-06 | Stage workspace | Inputs; run agent button; document list; gate state; submit to gate button | FR-AIC-05, FR-GAT-02, FR-GAT-04 | Author; others view only | 1 |
| SCR-07 | View and edit document | Table of contents; content by section; section editing; language switch; "outdated" mark of the translation; number of traceability violations | FR-DOC-02, FR-DOC-03, FR-DOC-05, FR-DOC-06, FR-DOC-09, FR-TRC-05, FR-PUB-06, FR-PUB-07 | Edit: Author | 0 |
| SCR-08 | Version comparison | Choose two versions; differences by section | FR-DOC-08 | All permissions | 1 |
| SCR-09 | Publishing | Choose documents, languages, format; download files | FR-PUB-01 to 05 | All permissions | 1 |
| SCR-10 | CHK results | List of CHKs of the submission by type; each violation with a link to its location | FR-GAT-03, FR-GAT-05 | All permissions | 1 |
| SCR-11 | Sign-off | Document; CHK results; flagged points and handling; approve, return | FR-GAT-07 to 10, FR-GAT-12 | Signer | 1 |
| SCR-12 | Sign-off record history | List of sign-off records by gate; validity; author-is-signer flag | FR-GAT-11, FR-GAT-12, FR-GAT-14 | All permissions | 1 |
| SCR-13 | Traceability matrix | Table by layer; filters; export to XLSX, HTML | FR-TRC-06, FR-TRC-08 | All permissions | 1 |
| SCR-14 | Lookup by code | Code input box; codes in the layer above and below; create CR from code button | FR-TRC-07 | All permissions | 1 |
| SCR-15 | CR list | CR table; filter by state | FR-CHG-09 | All permissions | 1 |
| SCR-16 | CR details | Form in section 7.2; impact list; approve, reject | FR-CHG-01 to 08 | Author, Signer | 1 |
| SCR-17 | Time and cost report | Table by stage and agent type | FR-AIC-09 | All permissions | 3 |
| SCR-18 | Gate report | First-submission pass rate; number of submissions; number of returns by gate | FR-GAT-17 | All permissions | 1 |
| SCR-19 | Users and roles | User table; system permissions; signing roles | FR-PRJ-06, FR-PRJ-07 | Project administrator | 0 |
| SCR-20 | Claude connection | Form in section 7.2 | FR-AIC-01 to 04, FR-AIC-08 | Project administrator | 0 |
| SCR-21 | Domain pack | Pack in use; templates; glossary; list of ambiguous words; additional CHKs | FR-PUB-08 | View: all permissions | 1 |
| SCR-22 | Agent progress | Running and completed runs; current step; stop button | FR-AIC-06, FR-AIC-07 | Stop: Author | 1 |
| SCR-23 | Evaluation suite | Result of each run by stage; comparison between runs | FR-EVL-02, FR-EVL-03 | All permissions | 1 |

### 7.2. Field tables of data entry screens

SCR-01 First-time setup:

| No. | Field | Type | Required | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Display name | Text | M | (blank) | 1 to 100 characters; written to sign-off records and the change history (FR-PRJ-08) |
| 2 | Email | Text | O | (blank) | 3 to 254 characters, in the form name@domain; used as the commit author email (change requests no. 10, 11) |
| 3 | Interface language | Single choice | M | Vietnamese | Vietnamese, English; can be changed on every screen (FR-PUB-09) |

SCR-05 Project configuration, general information, signing roles and parameters part (the screenshot size part is in section 7.2 of SRS-04):

| No. | Field | Type | Required | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Project name | Text | M | Stored value | 1 to 100 characters (FR-PRJ-09) |
| 2 | Description | Multi-line text | O | Stored value | At most 1.000 characters |
| 3 | Risk level | Drop-down list | M | Medium | Low, Medium, High; before Phase 4 this field is for recording only (FR-PRJ-10) |
| 4 | Signing roles of gate 1 | Text, multiple roles separated by commas | M | Product owner | At least 1 signing role; each role name 1 to 50 characters; default per section 10 of the detailed SRS of the stage (FR-PRJ-10) |
| 5 | Signing roles of gate 2 | Text, multiple roles separated by commas | M | Business unit, BA lead | At least 1 signing role; each role name 1 to 50 characters; default per section 10 of the detailed SRS of the stage (FR-PRJ-10) |
| 6 | Signing roles of gate 3 | Text, multiple roles separated by commas | M | Chief architect | At least 1 signing role; each role name 1 to 50 characters; default per section 10 of the detailed SRS of the stage (FR-PRJ-10) |
| 7 | Signing roles of gate 4 | Text, multiple roles separated by commas | M | Business unit, Design lead | At least 1 signing role; each role name 1 to 50 characters; default per section 10 of the detailed SRS of the stage (FR-PRJ-10) |
| 8 | Signing roles of gate 5 | Text, multiple roles separated by commas | M | Technical lead | At least 1 signing role; each role name 1 to 50 characters; default per section 10 of the detailed SRS of the stage (FR-PRJ-10) |
| 9 | Signing roles of gate 6 | Text, multiple roles separated by commas | M | Test lead, Business unit | At least 1 signing role; each role name 1 to 50 characters; default per section 10 of the detailed SRS of the stage (FR-PRJ-10) |
| 10 | Signing roles of gate 7 | Text, multiple roles separated by commas | M | Operations, Information security | At least 1 signing role; each role name 1 to 50 characters; default per section 10 of the detailed SRS of the stage (FR-PRJ-10) |
| 11 | Signing roles of gate 8 | Text, multiple roles separated by commas | M | Operations, Business unit | At least 1 signing role; each role name 1 to 50 characters; default per section 10 of the detailed SRS of the stage (FR-PRJ-10) |
| 12 | Maximum data age in days | Integer | M | 90 | From 1 to 3.650; used by BR-S1-21 |

SCR-07 View and edit document, section editing part:

| No. | Field | Type | Required | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Section content | Multi-line text (Markdown) | M when editing a section | Current content of the section | New codes are assigned on save (FR-DOC-05); source file changed since it was opened: ERR-DOC-02; Signed document without an Approved CR: ERR-DOC-03 |
| 2 | Reason for not applicable | Text | M when dropping a section that has a code | (blank) | 5 to 500 characters; blank: ERR-DOC-04 |

SCR-08 Version comparison:

| No. | Field | Type | Required | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Document | Drop-down list | M | The document being viewed if opened from SCR-07 | Only documents of the project |
| 2 | Old version | Drop-down list | M | The version immediately before the new version | Must differ from the new version (FR-DOC-08) |
| 3 | New version | Drop-down list | M | The working draft | A recorded version or the working draft |

SCR-09 Publishing:

| No. | Field | Type | Required | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Documents | Multiple choice, search by name | M | The document being viewed if opened from SCR-07 | At least 1 document |
| 2 | Languages | Multiple choice | M | Source language of the project | Vietnamese, English; at least 1 |
| 3 | Format | Single choice | M | DOCX | DOCX, XLSX, HTML; XLSX only for specification tables and matrices (FR-PUB-02); domain pack has no template: ERR-PUB-01 |

SCR-19 Users and roles (repeated for each user):

| No. | Field | Type | Required | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | System permissions | Multiple choice | M | (blank) | Project administrator, Author, Signer, Viewer; at least 1 permission (FR-PRJ-06) |
| 2 | Signing roles | Multiple choice | O | (blank) | Only from the signing roles configured for the gates on SCR-05 |

SCR-03 Create project:

| No. | Field | Type | Required | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Project code | Text | M | (blank) | 3 to 20 characters; uppercase letters, digits, hyphens; duplicate: ERR-PRJ-01 |
| 2 | Project name | Text | M | (blank) | 1 to 100 characters |
| 3 | Description | Multi-line text | O | (blank) | At most 1.000 characters |
| 4 | Repo path | Text | M | (blank) | Per FR-PRJ-02: ERR-PRJ-02, ERR-PRJ-03, ERR-PRJ-04 |
| 5 | Domain pack | Drop-down list | M | The first pack in the installed list | Cannot be changed after creation |
| 6 | Source language | Drop-down list | M | Vietnamese | Vietnamese, English |
| 7 | Risk level | Drop-down list | M | Medium | Before Phase 4 this field is for recording only |

SCR-11 Sign-off:

| No. | Field | Type | Required | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Handling of each flagged point | Drop-down list | M | (blank) | Fixed, Accepted, Not applicable; still blank when approving: ERR-GAT-04 |
| 2 | Signing role | Drop-down list | M | The first missing signing role that the user holds | Shows only signing roles that the gate requires and the user holds |
| 3 | Return reason | Multi-line text | M when returning | (blank) | 10 to 2.000 characters; blank: ERR-GAT-03 |
| 4 | Signer note | Multi-line text | O | (blank) | At most 2.000 characters; written to the sign-off record |

SCR-16 CR details:

| No. | Field | Type | Required | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Title | Text | M | (blank) | 1 to 150 characters |
| 2 | Change description | Multi-line text | M | (blank) | 10 to 5.000 characters |
| 3 | Changed codes | Multiple choice, search by code | M | The code being viewed if opened from SCR-14 | At least 1 code; the code must exist and be valid: ERR-CHG-01 |
| 4 | Reason for adding or removing an impact row | Text | M for manually edited rows | (blank) | 5 to 500 characters: ERR-CHG-02 |
| 5 | Rejection reason | Multi-line text | M when rejecting | (blank) | 10 to 2.000 characters: ERR-CHG-03 |

SCR-20 Claude connection:

| No. | Field | Type | Required | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Connection method | Single choice | M | (blank) | Subscription account; API key |
| 2 | API key | Password | M when API key is chosen | (blank) | After saving, only the last 4 characters are shown; not written to the repo or logs |
| 3 | Claude Code login status | Read-only, with a "Test" button | Shown when subscription is chosen | Not tested | Shows whether logged in and the time of the latest test; if not logged in, shows instructions for logging in within Claude Code. The system does not receive or store login credentials |
| 4 | Allowed model list | Multiple choice | M | (blank) | At least 1 Claude model |
| 5 | Model for the authoring agent and review agent of each stage | Drop-down list | O | The first model in the list | Only from field 4 |
| 6 | Input and output unit prices by model | Decimal | O | (blank) | Greater than or equal to 0; at most 4 decimal places; applies to API key only |
| 7 | Currency | Text | O | USD | 3 characters |

## 8. Integrations

Command names, field names and formats are proposed by the author; the detailed specification is decided in the DDD.

### 8.1. API-01 Claude connection

| Item | Content |
|---|---|
| Purpose | Test the connection; run the authoring, review and translation agent sessions and the stage-specific agents |
| Related FRs | FR-AIC-01, FR-AIC-02, FR-AIC-05, FR-AIC-06, FR-AIC-10, FR-GAT-06, FR-PUB-06 |
| Input | Connection method; credentials (API key only; with a subscription, Claude Code uses its own login session); model; skill content; list of input files; folders allowed for writing; tools allowed for use |
| Output | Status (completed, stopped, error); list of files written; step-by-step events to show progress; input and output tokens (API connection) or usage reported by the subscription plan (subscription connection) |
| Timeout | Connection test: at most 30 seconds. Agent session: if there is no new event for 10 minutes, the system reports "not responding" on SCR-22 and the author decides whether to stop or wait |
| Retry | Transient errors (lost connection, overload): retry at most 3 times, at intervals of 5, 15 and 45 seconds. Authentication errors and exhausted quota: no retry |
| Error codes | ERR-AIC-01 to ERR-AIC-05 |
| Constraints | The review session does not receive the history of the authoring session (FR-GAT-06). Only models in the configured list are called (NFR-01) |

### 8.2. API-02 Project git repo

| Item | Content |
|---|---|
| Purpose | Read and write source files; create commits; read history and differences between two commits |
| Related FRs | FR-PRJ-02, FR-PRJ-03, FR-DOC-01, FR-DOC-03, FR-DOC-08, FR-GAT-11, FR-GAT-16 |
| Operations | Check that a folder is a git repo; read a file at a commit; write files and commit with an author and message; get the latest commit hash touching a set of files; get the differences between two commits |
| Constraints | Each save is exactly 1 commit (NFR-12). The system does not push to a remote git server. The system does not rewrite history |
| Error codes | ERR-PRJ-02, ERR-PRJ-04, ERR-DOC-02 |

### 8.3. API-03, API-04, API-05 Command-line interface

| Item | API-03 Traceability check | API-04 Gate run | API-05 Evaluation suite run |
|---|---|---|---|
| Command (proposed) | `sdlc check` | `sdlc gate <số cổng>` | `sdlc eval` |
| Related FRs | FR-TRC-01 to 04 | FR-GAT-15 | FR-EVL-02, FR-EVL-03 |
| Input | Repo path (default: current folder) | Repo path; gate number from 1 to 8 | Suite path; stages to run (default: all) |
| Output | List of violations (type, code, document, location); coverage of each layer pair (both as a table for human readers and in a structured form for machines) | Result of each Blocking and Statistic CHK; list of violations | Results by stage (rate of seeded defects detected, rate per BR-COR-24, number of extra rows) |
| Exit code | 0: no violations; 1: at least one violation; 2: cannot run (ERR-TRC-01) | 0: all Blocking CHKs passed; 1: a Blocking CHK failed; 2: cannot run (ERR-TRC-01) | 0: run completed; 2: cannot run (ERR-AIC-01 when the part that needs an agent has no Claude connection) |
| Constraints | No web server needed (NFR-19); no AI model calls; no internet needed | Same as API-03; does not run the review agent | Parts that need an agent need the Claude connection |

## 9. Error codes

<!-- sdlc:table declares=ERR -->
| Code | Trigger condition | Message to the user | System response | Recommended action | Screen |
|---|---|---|---|---|---|
| ERR-PRJ-01 | The project code already exists | The project code is already in use | The project is not created | Enter a different code | SCR-03 |
| ERR-PRJ-02 | The path does not exist or is not a git repo | The folder is not a git repo | The project is not created | Initialize git in the folder or choose another folder | SCR-03 |
| ERR-PRJ-03 | The repo already belongs to another project | This repo is already tied to another project | The project is not created | Choose another repo | SCR-03 |
| ERR-PRJ-04 | Cannot write to the repo | Cannot write to the repo folder | No data is changed | Check the write permission of the folder | SCR-03, SCR-07 |
| ERR-PRJ-05 | The user does not have permission for the action | You do not have permission to perform this action | The action is refused | Contact the Project administrator | All screens |
| ERR-PRJ-06 | The screen cannot load data: lost connection to the server, timeout, or the server reports an error | Cannot load data | Shows the screen error state; keeps the content the user is entering | Click "Retry"; if the error persists, check that the SDLC Studio server is still running | All screens |
| ERR-DOC-01 | A state transition not listed in section 2.3 | Cannot change the document state | Keeps the old state | Check the current state of the gate | SCR-06, SCR-07 |
| ERR-DOC-02 | The source file has changed since it was opened for editing | The document has changed since you opened it | Does not save; keeps the content being edited on screen | Reload, review the differences, then edit again | SCR-07 |
| ERR-DOC-03 | Editing a Signed document without an Approved CR | The document is signed; an approved change request is required | Asks for confirmation; if the user still saves, BR-COR-04 applies | Create a CR before editing | SCR-07 |
| ERR-DOC-04 | Dropping a section that has a code without entering a reason | A reason for not applicable is required | Does not save | Enter a reason | SCR-07 |
| ERR-TRC-01 | A source file is malformed and cannot be read | Cannot read the source file, with the file name | Stops the check; exit code 2 | Fix the file at the reported location | SCR-07, command line |
| ERR-GAT-01 | Running the authoring agent when the stage is not open | The stage is not open, with the missing gate | The agent is not run | Complete the missing gate | SCR-06 |
| ERR-GAT-02 | Submitting for signature when a Blocking CHK failed | Some checks have not passed | Not submitted for signature | Fix the violations on SCR-10 | SCR-06, SCR-10 |
| ERR-GAT-03 | Returning without a reason | A return reason is required | Does not save | Enter a reason | SCR-11 |
| ERR-GAT-04 | Approving while some flagged points are not handled | Some flagged points have no handling option | No sign-off record is written | Choose a handling option for each point | SCR-11 |
| ERR-GAT-05 | The user does not hold a signing role the gate requires | You do not hold a signing role of this gate | Refused | Contact the Project administrator | SCR-11 |
| ERR-GAT-06 | Submitting to a gate when an earlier gate is Reopened | An earlier gate is reopened, with the gate number and CR code | No submission is created | Complete the reopened gate | SCR-06 |
| ERR-GAT-07 | Signing when the commit hash differs from the submission | The document has changed after submission | No sign-off record is written; FR-GAT-16 applies | Submit to the gate again | SCR-11 |
| ERR-PUB-01 | The domain pack has no template for the selected document type and format | No template is available for this format | Not exported | Choose another format or add a template | SCR-09 |
| ERR-PUB-02 | Error while generating the file | Publishing failed | No partial file is created | Try again; check the log | SCR-09 |
| ERR-CHG-01 | The CR has no changed code, or the code does not exist | At least one valid code must be selected | Does not save | Select a code | SCR-16 |
| ERR-CHG-02 | Adding or removing an impact row without a reason | A reason is required | The row is not saved | Enter a reason | SCR-16 |
| ERR-CHG-03 | Rejecting a CR without a reason | A rejection reason is required | Does not save | Enter a reason | SCR-16 |
| ERR-AIC-01 | Running an agent when no connection is configured | The Claude connection is not configured | Not run | Configure it on SCR-20 | SCR-06 |
| ERR-AIC-02 | Credentials are invalid or expired | Cannot authenticate with Claude | Not run; no retry | Re-enter the API key or log in again | SCR-20, SCR-22 |
| ERR-AIC-03 | The subscription plan quota or API key quota is exhausted | The usage quota is exhausted | Stops the run; keeps the committed files | Wait for a new quota or change the connection method | SCR-22 |
| ERR-AIC-04 | The model is not in the configured list | The model is not allowed | Not run | Add the model on SCR-20 | SCR-06 |
| ERR-AIC-05 | Connection lost after 3 retries | Lost connection to Claude | Stops the run; records an error result | Check the network, run again | SCR-22 |
| ERR-AIC-06 | An authoring agent is already running on the stage | An agent is already running in this stage | The second run is not started | Wait or stop the current run | SCR-06 |

ERR-PRJ-06 is the generic error code for the error state of every screen when loading data. A screen that has a specific error code for a specific cause shows that specific code.

## 10. Shared check specification for all gates

Each CHK runs on the source files at the commit hash of the submission. "Documents of the gate" means every document of the gate's stage, in both languages.

| Code | Type | Data checked | Pass condition | Content of one violation |
|---|---|---|---|---|
| CHK-COR-01 | Blocking | Every code declared in the documents of the gate | Each code matches the format of its code type in section 4 of the overview SRS | Code, document, location, expected format |
| CHK-COR-02 | Blocking | Code index of the whole project | No code is declared in two locations in the same language | Code, the two declaration locations |
| CHK-COR-03 | Blocking | Every reference in the documents of the gate | Each referenced code is declared in the project | Referenced code, reference location |
| CHK-COR-04 | Blocking | The layers the gate's stage is responsible for (stated in section 10 of each detailed SRS) | Each valid code of that layer has at least one link to the layer above | Code, layer, missing link type |
| CHK-COR-05 | Blocking | Section structure of the document against the domain pack template | Every mandatory section of the template exists and has content; no template placeholder text remains | Missing or empty section; location of placeholder text |
| CHK-COR-06 | Blocking | The two language versions of each document | Both versions have the same set of declared codes and the same version number (BR-COR-08) | Code present in only one version; the two version numbers |
| CHK-COR-07 | Blocking | Every string "(pending confirmation, Open item n)" | Number n is in the open item list of the document or of the overview document of the same type | Location, nonexistent number n |
| CHK-COR-08 | Blocking | Change log | A row exists whose "New version" column equals the current version number | Current version number |
| CHK-COR-09 | Blocking at gate 2; Flagging at other gates | Document content against the domain pack list of ambiguous words | No word from the list appears in requirement statements | Word, location, suggested rewording |
| CHK-COR-10 | Flagging | Document content against the glossary | No synonym marked as not to be used in the glossary is used | Word, location, standard term |
| CHK-COR-11 | Statistic | Open item list | (no pass condition) | Number of undecided open items |

## 11. Acceptance criteria

| No. | Criterion | Requirements verified | Phase |
|---|---|---|---|
| 1 | Create a sample project on the web and tie it to an empty repo in at most 5 data entry steps | FR-PRJ-01 to 03 | 0 |
| 2 | On a sample project seeded with 1 duplicate code, 1 orphan code and 1 reference to a nonexistent code, the checker reports exactly 3 violations with locations; the web and the command line give the same result; the command-line exit code is 1 | FR-TRC-01 to 04, NFR-04, NFR-11 | 0 |
| 3 | A document with a failed Blocking CHK cannot be submitted for signature by any action on the web | FR-GAT-05, BR-COR-02 | 1 |
| 4 | Editing the source file of a Signed document without a CR returns the document to Draft, the gate to In progress, and marks the sign-off record invalid | FR-GAT-16, BR-COR-04 | 1 |
| 5 | A CR on a BO of the sample project lists an impact list that reaches 100,0 % per BR-COR-24 with 0 extra rows, and reopens exactly the gates in the answer key | FR-CHG-02, FR-CHG-05, FR-EVL-02 | 1 |
| 6 | A document can be exported to DOCX and HTML in both languages; the export records the correct version, state and commit hash; the export of an unsigned document has the "Draft" label on every page | FR-PUB-01, FR-PUB-03, FR-PUB-04, FR-PUB-06 | 1 |
| 7 | The Claude connection works with a subscription account and with an API key; a secret scan of the repo gives 0 findings | FR-AIC-01 to 03, NFR-13 | 0 |
| 8 | Stopping a running agent: the run has the result "stopped" and the repo has no partial uncommitted files | FR-AIC-06, NFR-12 | 1 |
| 9 | Two language versions that differ by one code make CHK-COR-06 fail and name the mismatched code correctly | CHK-COR-06, BR-COR-08 | 1 |
| 10 | The numeric examples of BR-COR-21 to BR-COR-24 give the correct results 95,1 %; 99,9 %; 0,81; 75,0 %; 91,6 % | BR-COR-21 to 24 | 1 |

## 12. BRQ to FR traceability

<!-- TRACE:BEGIN -->
| Detailed BRQ | Parent BRQ | Satisfying FRs |
|---|---|---|
| BRQ-COR-21 | BRQ-COR-15 | FR-PRJ-01, FR-PRJ-02, FR-PRJ-09 |
| BRQ-COR-22 | BRQ-COR-06 | FR-PRJ-06, FR-PRJ-07, FR-PRJ-08 |
| BRQ-COR-23 | BRQ-COR-15 | FR-PRJ-05 |
| BRQ-COR-24 | BRQ-COR-15 | FR-PRJ-04 |
| BRQ-COR-25 | BRQ-COR-02 | FR-PRJ-03, FR-DOC-01 |
| BRQ-COR-26 | BRQ-COR-02 | FR-DOC-02, FR-DOC-03 |
| BRQ-COR-27 | BRQ-COR-05 | FR-DOC-04, FR-DOC-09, FR-GAT-16 |
| BRQ-COR-28 | BRQ-COR-01 | FR-DOC-05, FR-DOC-06 |
| BRQ-COR-29 | BRQ-COR-02 | FR-DOC-07 |
| BRQ-COR-30 | BRQ-COR-02 | FR-DOC-08 |
| BRQ-COR-31 | BRQ-COR-03 | FR-TRC-01, FR-TRC-04, FR-TRC-05 |
| BRQ-COR-32 | BRQ-COR-03 | FR-TRC-02, FR-TRC-03 |
| BRQ-COR-33 | BRQ-COR-04 | FR-TRC-06, FR-TRC-08 |
| BRQ-COR-34 | BRQ-COR-04 | FR-TRC-07 |
| BRQ-COR-35 | BRQ-COR-05 | FR-GAT-01, FR-GAT-02, FR-GAT-04, FR-GAT-13 |
| BRQ-COR-36 | BRQ-COR-05 | FR-GAT-03, FR-GAT-04, FR-GAT-05, FR-GAT-15, FR-GAT-17 |
| BRQ-COR-37 | BRQ-COR-07 | FR-GAT-06, FR-GAT-07 |
| BRQ-COR-38 | BRQ-COR-06 | FR-GAT-08, FR-GAT-13 |
| BRQ-COR-39 | BRQ-COR-06 | FR-GAT-09, FR-GAT-10 |
| BRQ-COR-40 | BRQ-COR-06 | FR-GAT-11, FR-GAT-14, FR-GAT-16 |
| BRQ-COR-41 | BRQ-COR-06 | FR-GAT-12 |
| BRQ-COR-42 | BRQ-COR-10 | FR-PRJ-10 |
| BRQ-COR-43 | BRQ-COR-08 | FR-PUB-01, FR-PUB-02, FR-PUB-03, FR-PUB-05 |
| BRQ-COR-44 | BRQ-COR-08 | FR-PUB-04 |
| BRQ-COR-45 | BRQ-COR-16 | FR-PUB-06, FR-PUB-10 |
| BRQ-COR-46 | BRQ-COR-16 | FR-PUB-07 |
| BRQ-COR-47 | BRQ-COR-11 | FR-PUB-08 |
| BRQ-COR-48 | BRQ-COR-16 | FR-PUB-09 |
| BRQ-COR-49 | BRQ-COR-09 | FR-CHG-01, FR-CHG-04, FR-CHG-05, FR-CHG-06, FR-CHG-07, FR-CHG-08 |
| BRQ-COR-50 | BRQ-COR-09 | FR-CHG-02, FR-CHG-03 |
| BRQ-COR-51 | BRQ-COR-09 | FR-CHG-09 |
| BRQ-COR-52 | BRQ-COR-12 | FR-AIC-01, FR-AIC-02, FR-AIC-10 |
| BRQ-COR-53 | BRQ-COR-12 | FR-AIC-03 |
| BRQ-COR-54 | BRQ-COR-12 | FR-AIC-04, FR-AIC-11 |
| BRQ-COR-55 | BRQ-COR-15 | FR-AIC-05, FR-AIC-06 |
| BRQ-COR-56 | BRQ-COR-13 | FR-AIC-07, FR-AIC-08 |
| BRQ-COR-57 | BRQ-COR-13 | FR-AIC-09 |
| BRQ-COR-58 | BRQ-COR-14 | FR-EVL-01, FR-EVL-04 |
| BRQ-COR-59 | BRQ-COR-14 | FR-EVL-02, FR-EVL-03 |

39 out of 39 detailed requirements of BRD-00 have a satisfying FR.
<!-- TRACE:END -->

## 13. Related open items

See section 12 of the overview SRS: Open items 21, 22, 23, 24, 25, 26, 49, 50, 51, 52. Open item 48 was closed in version 0.4.
