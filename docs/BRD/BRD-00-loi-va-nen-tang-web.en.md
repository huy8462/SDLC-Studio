---
sdlc: 1
id: BRD-00
type: BRD
stage: 1
title: BRD-00. Shared core and web platform
language: en
version: "1.2"
parent: BRD-SDLC-STUDIO
translationOf: BRD-00
sourceHashes:
  "1": 6c0910df2215f2a6264b845ecb29e18237135d7d888516d991c50aea3f9246ca
  "2": 9869498849035fb8b735962e97ba0c61742a0045f57a714a93b16301e971dc3f
  "3": fe175f4b4409f54c5d275a93c83407f3de188ae407f712251a6b36585149b0d9
  "4": d389122651aa2efe450452ae429134f1b6e249b348bb9ff0cfac5a12f2470706
  "5": 29eccd4ea14b09219ebd4e9fac88bbef18d03466b2c6454eec208a61d1db0614
  "6": 1eeb51c5bef901b06c629494560a7f31f3f3025f19960fe83e3bdd33569d7f03
  "7": a5ac32567ce838addaa7464753c209dd6c39a4dac4b379d96274b58eff146b40
  "8": 6d4189ede41b2adcc3c85e72647f7505d26b5a2bff50bbeab9288ddf904d251e
  "9": 20bb32352549ed479dc66ec4e0a8efb34648e8c775b548c885dcc077332fac38
  "10": 6091a33822931ad4e6dac74dc9bc88fd86484823e7a625c33605410c939bd48a
  bang-ghi-nhan-thay-doi: 3f8470b6d7d4eed3737a4d30467a20a08fe2864aebbc6d1bf8c89aa0312a15fc
  cach-doc-tai-lieu: ee4c783c886249199383bc5d85518c37d69de637bf100b867d636d566c844755
---
# BRD-00. Shared core and web platform

| Attribute | Value |
|---|---|
| Document code | BRD-00 |
| Version | 1.2 |
| Status | Approved. Signed off by the product owner on 29/11/2026. Version 1.1 per change request no. 8 (content fixes for traceability violations), approved by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview BRD](BRD-SDLC-Studio-tong-quan.vi.md) version 1.0 |
| Source requirements | BRQ-COR-01 to BRQ-COR-16; NFR-01 to NFR-08 |
| Related objectives | BO-01 to BO-08 |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version | Detailing the overview BRD | 0.1 |
| 0.1 | 28/11/2026 | Document header, section 10 | Turned two assumptions (the sample project is SDLC Studio itself; the web platform is self-installed on the product owner's machine) into confirmed decisions | The product owner confirmed decisions 14 and 17 of the overview BRD | 0.2 |
| 0.2 | 29/11/2026 | Document header | Recorded the product owner's approval of the document. Content unchanged from version 0.2 | The product owner signed off the BRD set | 1.0 |
| 1.0 | 29/11/2026 | Section 3.2 | Put example codes in backticks so they are not read as references | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 1.1 |
| 1.1 | 30/11/2026 | Document header; BRQ-COR-49 | Added parent document BRD-SDLC-STUDIO; the Phase column of BRQ-COR-49 is now a single number (1), the phase note moved into the statement | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 1.2 |

## How to read this document

The product owner approved this document at version 1.0. The open items in section 10 have not been decided one by one; the accompanying recommendation is the default option until another decision is made. The document is based on two decisions of the product owner (decisions 14 and 17 in the overview BRD):

- The sample project is SDLC Studio itself.
- The web platform is self-installed by the user and runs first on the product owner's machine; documents are stored in the git repo of each project.

Detailed requirement codes continue from number 21 within the same group as the parent requirement in the overview BRD. The "Parent" column holds the requirement code in the overview BRD.

---

## 1. Purpose and scope

This document describes the capabilities shared by all 8 stages: projects, documents, the code system, traceability, gates, sign-off, publishing, bilingual support, change requests, the AI model connection and the web platform. The eight documents BRD-01 to BRD-08 describe only the stage-specific parts and refer back to this document.

Out of scope: the content, templates and checklists specific to each stage.

## 2. Users and roles

The first user is the product owner, one person who holds every role. The system still separates roles so that it can extend to many people without changing the data.

| Role | Main permissions |
|---|---|
| Project administrator | Create projects, configure the risk level, assign roles, configure the Claude connection |
| Author | Run agents, edit documents, submit documents to a gate |
| Signer | Approve or return documents at the gates assigned to their role |
| Viewer | Read documents, the traceability matrix and gate records |

## 3. Business concepts

### 3.1. Project

A project is a piece of software that goes through the 8 stages. Each project is tied to exactly one git repo. A project has a code, a name, a risk level, a domain pack, a language and a list of people by role.

### 3.2. Documents and sections

A document is the output of a stage, for example a BRD, SRS or TSD. A document consists of sections. Each section may declare identifier codes (for example `FR-BAL-03`) and reference other codes.

Document states:

```mermaid
stateDiagram-v2
    [*] --> Nhap
    Nhap --> ChoKy: Automated checks passed and review result available
    ChoKy --> Nhap: Signer returns
    ChoKy --> DaKy: Signer approves
    DaKy --> CanCapNhat: An approved change request exists
    CanCapNhat --> ChoKy: Fixed, automated checks passed, reviewed
    DaKy --> HetHieuLuc: Project closed or document superseded
```

| State | Meaning |
|---|---|
| Draft | Being written; not yet through automated checks, or automated checks not passed |
| Awaiting signature | Automated checks passed, independent review result available, waiting for the signer |
| Signed | Has a sign-off record; is a valid input for the next stage |
| Needs update | Affected by an approved change request; the next stage is locked until it is signed again |
| Obsolete | No longer used as an input |

### 3.3. Identifier code system

| Code | Object | Created at stage | Format |
|---|---|---|---|
| BO | Business objective | 1 | BO-nn |
| BRQ | Business requirement | 1 | BRQ-<GROUP>-nn |
| FR | Functional requirement | 2 | FR-<GROUP>-nn |
| BR | Business rule | 2 | BR-<GROUP>-nn |
| NFR | Non-functional requirement | 2 | NFR-nn |
| UC | Use case | 2 | UC-<function>.<order> |
| SCR | Screen | 2 | SCR-nn |
| API, EVT | Integration API, event | 2 | API-nn, EVT-nn |
| ERR | Error code | 2 | ERR-<GROUP>-nn |
| CMP | Architecture component | 3 | CMP-nn |
| ADR | Architecture decision | 3 | ADR-nn |
| TSK | Programming task | 5 | TSK-nn |
| TC | Test case | 6 | TC-<GROUP>-nn |
| DEF | Defect | 6 | DEF-nn |
| REL | Release | 7 | REL-<version number> |
| OPS | Operations document section | 8 | OPS-nn |
| UG | User guide section | 8 | UG-nn |
| CR | Change request | All stages | CR-nn |
| CHK | Gate check | Core and stage packs | CHK-<GROUP>-nn |

The codes CMP, ADR, TSK, OPS and UG are additions to the list in BRQ-COR-01 of the overview BRD (proposed).

### 3.4. Gate

Each stage has one gate. A gate consists of the CHK checklist run by the machine, the independent review result and the sign-off record.

| Gate state | Meaning |
|---|---|
| Not open | The gate of the previous stage is not in the Signed state |
| In progress | The stage is being worked on, not yet submitted |
| Automated checks failed | At least one blocking CHK has failed |
| Awaiting signature | All blocking CHKs passed, review result available |
| Signed | All signatures required by the risk level are present |
| Reopened | An approved change request affects a document of the gate |

Each CHK belongs to one of three types: Blocking (automated, deterministic), Flagging (agent review or a warning to the signer), Statistic (count only, included in reports).

## 4. Shared business processes

### 4.1. Authoring and passing the gate

1. The author opens the stage on the web and runs the authoring agent with the Signed documents of the previous stage as input.
2. The agent writes the documents into the repo as source files. The author reviews and edits them on the web.
3. The author submits to the gate. The system runs all CHKs of the gate.
4. If a blocking CHK fails, the system shows each violation with its location. Return to step 2.
5. If all pass, the system runs the review agent in a session separate from the authoring session. The result is a list of flagged points.
6. The signer reviews the document, the automated check results and the flagged points, then approves or returns it with a reason.
7. When all signatures are present, the system writes the sign-off record, moves the document to Signed and opens the next stage.

### 4.2. Change request

1. The user creates a CR, selects the changed codes and describes the change.
2. The system walks the trace chain in both directions and builds the impact list: documents, sections, codes, gates.
3. The signer of the source document approves or rejects the CR.
4. When the CR is approved, the documents in the list move to Needs update and the related gates move to Reopened.
5. Each document goes through process 4.1 again. The document's change log gets a new row with the CR code.
6. The CR is closed when every reopened gate is back to Signed.

## 5. Detailed business requirements

### 5.1. Projects and users

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-COR-21 | The user creates a project on the web with the following information: code, name, description, risk level, domain pack, git repo | BRQ-COR-15 | Mandatory | 0 |
| BRQ-COR-22 | The system assigns the roles in section 2 to each person per project. One person may hold several roles | BRQ-COR-06 | Mandatory | 0 |
| BRQ-COR-23 | The project overview screen shows the 8 stages, the gate state of each stage, the traceability rate and the number of open CRs | BRQ-COR-15 | Mandatory | 0 |
| BRQ-COR-24 | The system shows the user's list of projects with the current stage of each | BRQ-COR-15 | Mandatory | 0 |

### 5.2. Documents and the code system

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-COR-25 | Each document is stored as a structured source file in the project repo, following a fixed folder structure for each stage | BRQ-COR-02 | Mandatory | 0 |
| BRQ-COR-26 | The user reads and edits documents on the web. Each save creates a commit that records the editor and the time | BRQ-COR-02 | Mandatory | 0 |
| BRQ-COR-27 | The system manages document states per section 3.2 and allows only the transitions in the diagram | BRQ-COR-05 | Mandatory | 1 |
| BRQ-COR-28 | The system issues new codes in the format in section 3.3 and never reissues a used code, including codes of dropped sections | BRQ-COR-01 | Mandatory | 0 |
| BRQ-COR-29 | Each document has a version number in the form M.n and a change log. The system adds a row to the log automatically when the document is signed again | BRQ-COR-02 | Mandatory | 1 |
| BRQ-COR-30 | The system shows the differences between two versions of a document, section by section | BRQ-COR-02 | Should have | 1 |

### 5.3. Traceability

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-COR-31 | The traceability check command runs from the web and from the command line in CI, and gives the same result | BRQ-COR-03 | Mandatory | 0 |
| BRQ-COR-32 | The check result lists each violation with: violation type, code, document, location | BRQ-COR-03 | Mandatory | 0 |
| BRQ-COR-33 | The traceability matrix screen shows the layers in section 6.2 of the overview BRD, filtered by code, by stage and by missing-link status | BRQ-COR-04 | Mandatory | 1 |
| BRQ-COR-34 | From any code, the user can open the list of all codes linked to it in the layers above and below | BRQ-COR-04 | Mandatory | 1 |

### 5.4. Gates, review and sign-off

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-COR-35 | The system manages gate states per section 3.4 | BRQ-COR-05 | Mandatory | 1 |
| BRQ-COR-36 | Each CHK has a code, a description, a type (Blocking, Flagging, Statistic) and a result. Blocking CHKs are used only for deterministic checks | BRQ-COR-05 | Mandatory | 1 |
| BRQ-COR-37 | The review agent runs in its own session, does not receive the conversation history of the authoring session, and receives only the documents and the inputs of the stage | BRQ-COR-07 | Mandatory | 1 |
| BRQ-COR-38 | The signer approves or returns on the web. A return requires a reason | BRQ-COR-06 | Mandatory | 1 |
| BRQ-COR-39 | The sign-off record contains: signer, role, time, commit hash of the document, result of each CHK, list of flagged points and how the signer handled each point | BRQ-COR-06 | Mandatory | 1 |
| BRQ-COR-40 | The sign-off record is stored as a file in the repo and cannot be edited after it is written. Signing again creates a new record | BRQ-COR-06 | Mandatory | 1 |
| BRQ-COR-41 | When the author and the signer are the same person, the system states this explicitly in the sign-off record | BRQ-COR-06 | Mandatory | 1 |
| BRQ-COR-42 | The project administrator configures the risk level Low, Medium or High. The risk level decides which gates are mandatory and which roles must sign each gate | BRQ-COR-10 | Should have | 4 |

### 5.5. Publishing and bilingual support

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-COR-43 | The user exports a document to DOCX and HTML, and exports specification tables and matrices to XLSX. The export shows the version number, the state and the source commit hash | BRQ-COR-08 | Mandatory | 1 |
| BRQ-COR-44 | The export of a document that is not in the Signed state carries the label "Draft" on every page | BRQ-COR-08 | Mandatory | 1 |
| BRQ-COR-45 | Each document has a Vietnamese version and an English version. The user chooses one as the source; the other is translated by an agent and marked as a translation | BRQ-COR-16 | Mandatory | 1 |
| BRQ-COR-46 | When the source changes, the system marks the sections of the translation that have not been updated | BRQ-COR-16 | Mandatory | 1 |
| BRQ-COR-47 | A domain pack provides templates, a glossary with Vietnamese and English pairs, and a list of additional CHKs. A project chooses its domain pack at creation | BRQ-COR-11 | Mandatory | 1 |
| BRQ-COR-48 | The web interface is shown in Vietnamese or English according to the user's choice | BRQ-COR-16 | Mandatory | 1 |

### 5.6. Change requests

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-COR-49 | The user creates a CR on the web following process 4.2; phase 1 covers BRD and SRS, phase 4 covers all 8 stages | BRQ-COR-09 | Mandatory | 1 |
| BRQ-COR-50 | The CR impact list is shown by stage, including the affected documents, sections, codes and gates. The user may add or remove rows and must give a reason | BRQ-COR-09 | Mandatory | 1 |
| BRQ-COR-51 | The system shows the list of CRs by state: New, Approved, In progress, Closed, Rejected | BRQ-COR-09 | Mandatory | 1 |

### 5.7. AI model connection and cost

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-COR-52 | The project administrator configures the Claude connection in one of two ways: a subscription account or an API key. The system tests the connection and reports the result | BRQ-COR-12 | Mandatory | 0 |
| BRQ-COR-53 | Login credentials and API keys are stored outside the repo and are never shown in full on the web after entry | BRQ-COR-12 | Mandatory | 0 |
| BRQ-COR-54 | The project administrator chooses the Claude model used by the authoring agent and the review agent of each stage | BRQ-COR-12 | Should have | 1 |
| BRQ-COR-55 | The user follows the progress of a running agent on the web and can stop the agent | BRQ-COR-15 | Mandatory | 1 |
| BRQ-COR-56 | For each agent run, the system records: stage, run time, model, usage. With an API connection, the system converts usage to cost using the price table configured by the user | BRQ-COR-13 | Should have | 3 |
| BRQ-COR-57 | The project report summarizes time and cost by stage | BRQ-COR-13 | Should have | 3 |

### 5.8. Evaluation suite

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-COR-58 | The evaluation suite consists of sample projects; each project has inputs, an answer key and seeded defects (orphan codes, duplicate codes, requirements without test cases) | BRQ-COR-14 | Mandatory | 0 |
| BRQ-COR-59 | One command runs the whole evaluation suite and reports results by stage: the rate of seeded defects detected and the rate of CR impacts listed correctly | BRQ-COR-14 | Mandatory | 1 |

## 6. Business rules

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-COR-01 | Opening a stage | WHEN the gate of any immediately preceding stage is not in the Signed state THEN the stage is in the Not open state and the authoring agent cannot run. EXCEPTION: stage 1 is always open; a gate that is not mandatory for the risk level is treated as Signed | The order follows diagram 6.1 of the overview BRD: stage 5 needs both gate 3 and gate 4 |
| BR-COR-02 | Blocking authority | WHEN a Blocking CHK fails THEN the gate is in the Automated checks failed state and cannot be submitted for signature | No exceptions; there is no bypass function |
| BR-COR-03 | Review does not block | WHEN the review agent flags points THEN the gate still moves to Awaiting signature; the signer must record how each flagged point is handled before approving | Handling options: Fixed, Accepted, Not applicable |
| BR-COR-04 | Signature validity | WHEN the document's source file changes after the signing time THEN the sign-off record becomes invalid, the document returns to Draft and the gate returns to In progress. EXCEPTION: changes made through a CR per BR-COR-06 | Compared using the commit hash recorded in the sign-off record |
| BR-COR-05 | No code reuse | WHEN a section with a code is dropped THEN the section is kept with the note "Not applicable" and a reason; the code is not issued to another section | Per the conventions of the SRS skill set |
| BR-COR-06 | Changes after signing | WHEN a Signed document must be edited THEN there must be a CR in the Approved state pointing to that document | The document moves to Needs update, not to Draft |
| BR-COR-07 | Reopen propagation | WHEN a CR is approved THEN every gate with a document in the impact list moves to Reopened, and the stages after that gate cannot submit to their gates until the gate is back to Signed | Work in progress in later stages is not deleted |
| BR-COR-08 | Bilingual synchronization | WHEN the two language versions of a document differ in their set of identifier codes or version number THEN CHK-COR-06 fails | The source version prevails when the two versions differ in meaning |
| BR-COR-09 | One project, one repo | WHEN a project is created THEN the selected repo does not belong to any other project | Ensures that the commit history is the history of a single project |

## 7. Shared checks for all gates

<!-- sdlc:table declares=CHK -->
| Code | Check | Type |
|---|---|---|
| CHK-COR-01 | Every code follows the format in section 3.3 | Blocking |
| CHK-COR-02 | No duplicate codes across the whole project | Blocking |
| CHK-COR-03 | Every referenced code exists | Blocking |
| CHK-COR-04 | No orphan codes in the layers the current stage is responsible for | Blocking |
| CHK-COR-05 | The document has all mandatory sections of the template; no empty sections or template placeholder text remain | Blocking |
| CHK-COR-06 | The two language versions have the same set of identifier codes and the same version number | Blocking |
| CHK-COR-07 | Every "(pending confirmation)" item points to an open item that exists in the document | Blocking |
| CHK-COR-08 | The change log has a row for the current version | Blocking |
| CHK-COR-09 | No words from the domain pack's list of ambiguous words | Blocking at stage 2; Flagging at other stages |
| CHK-COR-10 | Terms follow the domain pack's glossary | Flagging |
| CHK-COR-11 | Number of open items remaining in the document | Statistic |

## 8. Web platform screen groups

A business-level list; SCR codes and detailed specifications belong to the SRS.

| Group | Screens |
|---|---|
| Project | Project list; create project; project overview with 8 stages; project configuration |
| Stage | Stage workspace: inputs, agent runs, document list, gate state |
| Document | View and edit documents; compare versions; switch language; publish |
| Gate | CHK results; review flagged points; sign-off; sign-off record history |
| Traceability | Traceability matrix; lookup by code |
| Change | CR list; create CR; impact list |
| Report | Time and cost by stage; first-pass gate rate |
| Administration | Users and roles; Claude connection; domain packs |

## 9. Acceptance criteria

1. Create the sample project on the web and attach it to an empty repo in at most 5 input steps.
2. On a sample project seeded with 1 duplicate code, 1 orphan code and 1 reference to a non-existent code, the traceability check command reports all 3 violations correctly with their locations, and gives the same result on the web and in CI.
3. A document with a failed Blocking CHK cannot be submitted for signature by any action on the web.
4. Editing the source file of a Signed document without a CR returns the document to Draft and the gate to In progress.
5. A CR on a BO of the sample project lists the impact list correctly according to the answer key of the evaluation suite, and reopens exactly the related gates.
6. A document can be exported to DOCX and HTML in both languages; the export shows the correct version, state and commit hash.
7. The Claude connection works with a subscription account and with an API key; the API key does not appear in the repo.

## 10. Assumptions, risks and specific open items

| Type | Content |
|---|---|
| Decision | The sample project is SDLC Studio itself (decision 14 of the overview BRD) |
| Decision | The web platform is self-installed, runs on the user's machine, and reads and writes directly to the local git repo (decision 17 of the overview BRD) |
| Assumption | The terms of the Claude subscription plan allow running agents from a self-installed web application (GD-06 of the overview BRD); not yet verified |
| Risk | The author and the signer are the same person in the early phases, so the signature has no independent control value. Mitigation: BRQ-COR-41 states this explicitly in the record; automated checks and independent review are the main control layer |
| Risk | The user edits files directly in the repo, outside the web platform. Mitigation: BR-COR-04 is based on the commit hash, so such changes are still detected |
| Open item 00-1 | Source file format of documents (Markdown with a structured header, or another format). To be decided in the TSD |
| Open item 00-2 | Which gates and signing roles correspond to each of the three risk levels. Recommendation: defer to phase 4; the early phases use one level with all 8 gates |
| Open item 00-3 | Whether phase 0 needs multi-user login or only a single local user. Recommendation: a single local user, keeping the role model in the data |
