---
sdlc: 1
id: SRS-SDLC-STUDIO
type: SRS
stage: 2
title: SDLC Studio project overview SRS
language: en
version: "0.9"
translationOf: SRS-SDLC-STUDIO
sourceHashes:
  "1": 360992cc78bcbe769889b995a3cb3911005a92f260d513c024197ee320c8d15b
  "2": f766b691499226c3592931e7ab8738ad24f2596033511a2d085bcd135091483f
  "3": 6e733c5da39bb0f7722999698d0db0fd66d34ea5a3f2ce50dfe0ac3004fb8736
  "4": e7d8aff5e577e997486e02c8b83d3c8ff8ef8619bc8803e7153474ea9d56eee8
  "5": d972c0b1d34674dff977aaf0944996d4aa4e89a3050b4dc5e1163893de3e091c
  "6": feb2c3cd90d33811094c4bc7300b330799191153d17691a50ea329a7860605e7
  "7": 3e11c57240a7dea7401176207abfba27815f96f4291234bd5e1bc616c848d51e
  "8": 766814eb201a59cc44b7c633aa233adf8651d8964cce2db1be91f2290c115b13
  "9": 884ded054aa8b4a4147a9bdd7268df74662298616d01d7b08dd976f0d980e220
  "10": 68b8fadf7699a76fbe7abcb140f9ebeec653d940e65e53b445fd68330ea18c32
  "11": c6b3cbe5bf046957b70fcbe0675215eb99a3a7eecd90d2a73b035c56a4a78be4
  "12": bb8e53894e7fc599530d6e5cc290f63a4232f72151739fc0a7ec5f0c845e9a9c
  "13": b983ffe632b1f328cb2a22412e477b8c5025b831173038ad8d2cdff4e345d940
  "14": 0bc40e3cf41aa82f76967e6b60327758bd0598ff00436b8227dbbb21312ad529
  bang-ghi-nhan-thay-doi: 1fdcfa6a3cfe61f920c2cb28168d5c57855445d89c6ff5eada5fd84ea7399a98
  cach-doc-tai-lieu: 9b67747fc21b2b0c0ac54be532fb88a5714d8ace54d29b3e7c13f2a98d631e1b
  phu-luc-a.-danh-gia-bo-brd-dau-vao: a7b4ac6014ae81f6f2af2835cb0da5be70851bf63168b2f8c6e2044da41517ff
---
# SDLC Studio project overview SRS

Software Requirement Specification

| Attribute | Value |
|---|---|
| Document code | SRS-SDLC-STUDIO |
| Version | 0.9 |
| Status | Signed: signed off by the product owner on 28/11/2026; version 0.3 per two change requests approved by the product owner on 29/11/2026; version 0.4 per change request no. 3 (detailed implementation plan in stage 5), the product owner signed the change on 29/11/2026; version 0.5 per change request no. 4 (five proposals from stage 4), approved by the product owner on 29/11/2026; version 0.6 records the product owner's decisions of 29/11/2026 on Open items 33, 34, 35; version 0.7 records the Apache-2.0 license decided per change request no. 5 (closing Open item 16); version 0.8 per change request no. 8 (content fixes for traceability violations), approved by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Product owner | Huy |
| Author | Claude, at the request of the product owner |
| Input documents | [Overview BRD](../BRD/BRD-SDLC-Studio-tong-quan.vi.md) version 0.4; [BRD-00](../BRD/BRD-00-loi-va-nen-tang-web.vi.md) to [BRD-08](../BRD/BRD-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md) version 0.2 |
| Child documents | SRS-00 to SRS-08, index in [README](README.md) |
| Next documents | TSD and DDD of SDLC Studio (not yet created; the SRS set has been signed, so they may be created) |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version from the BRD set | The product owner requested the overview SRS and the detailed SRSs | 0.1 |
| 0.1 | 28/11/2026 | Sections 2, 3.1, 12, Appendix A | Turned Open items 50, 51, 52 into decided items; recorded that the BRD set has been signed and the rule that documents are signed before the next stage's documents are created (Open item 49); recorded that FR-S7-21 tracing directly to BRQ-S7-05 has been decided | Decided by the product owner on 28/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | Section 12 (Open item 24) | Closed Open item 24: the subscription plan can be used when the system runs native Claude Code and does not store subscription login credentials; SRS-00 moved to version 0.3 (FR-AIC-01, FR-AIC-03, SCR-20, API-01, FR-DOC-07) | Two proposals in section 11 of the TSD, approved by the product owner on 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | Sections 1.1, 4.1, 5.1, 8.1, 12, 13, Appendix A | Change request no. 3: SRS-05 moved to version 0.2 (added FR-S5-18 to FR-S5-23, UC-15.5, BR-S5-25 to 27, ERR-S5-08 to 10; BRD-05 version 1.1 added BRQ-S5-25 to 29, BR-S5-08, BR-S5-09, CHK-S5-13, CHK-S5-14). Updated counts, the trace row of BRQ-S5-01 and the name of SCR-53; added Open item 58 | The product owner requested a detailed implementation plan in stage 5 | 0.4 |
| 0.4 | 29/11/2026 | Section 8.1, section 12 (Open item 48) | Change request no. 4: closed Open item 48 (added field tables for 16 screens, 40 field rows, matching 48 input fields on the prototype); SRS-00 moved to version 0.4 (added ERR-PRJ-06), SRS-04 to version 0.2 (regenerable screenshots, CHK-S4-10), SRS-01 to version 0.2, SRS-05, SRS-06, SRS-07, SRS-08 to version 0.3. Total error codes: 82 | Change request no. 4: five proposals from stage 4 approved by the product owner when signing stage 4 on 29/11/2026 | 0.5 |
| 0.5 | 29/11/2026 | NFR-18, section 11.2, section 12 (Open items 33, 34, 35) | Decided Open items 33, 34, 35 at the proposed values; SRS-04 moved to version 0.3 | The product owner decided Open items 33, 34, 35 on 29/11/2026 | 0.6 |
| 0.6 | 29/11/2026 | NFR-08, section 12 (Open item 16) | Recorded the decided Apache-2.0 license in NFR-08 and closed Open item 16; the LICENSE file is at the repo root | Change request no. 5; the product owner decided on Apache-2.0 on 29/11/2026; TSK-001 added the LICENSE file | 0.7 |
| 0.7 | 29/11/2026 | NFR table | Split the table: NFR-01 to 08 restated from the overview BRD as a lookup table, NFR-09 to 20 keep the declaration; added a "Source" column tracing each NFR to a BRQ or BO | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 0.8 |
| 0.8 | 30/11/2026 | NFR-09, NFR-10, NFR-14, API table in section 8, section 12 | The NFR-14 target states a measure (0 connections from other machines); added an FR column for API-01 to API-13; closed Open item 25 per the product owner's decision of 30/11/2026 (NFR-09, NFR-10 drop the pending-confirmation note) | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 0.9 |

## How to read this document

The SRS set consists of this document and 9 detailed documents. This document is the single source of: scope by phase, the code system, the function list, the logical data model, non-functional requirements (NFR), the screen and integration catalogues, and the open item list. The nine detailed documents only refer back here and do not repeat it.

Information states follow the convention of the SRS skill set, the same as the BRD set:

- No note: content taken from the product owner's decisions (section 13.1 of the overview BRD), treated as confirmed.
- "(proposed)": proposed by the author, not yet confirmed by the product owner.
- "(pending confirmation, Open item n)": depends on an open item in section 12.

The product owner signed off the input BRD set (overview BRD version 0.4, BRD-00 to BRD-08 version 0.2) and this SRS set on 28/11/2026 (section 14). The product owner also set the rule: the documents of a stage must be signed by the product owner before the documents of the next stage are created. Content still marked "(pending confirmation, Open item n)" uses the proposed value in section 12 until the product owner decides each item separately.

In the SRS set, the word "stage" always refers to the 8 SDLC stages the product supports. The product's delivery order is called a "phase" (Phase 0 to Phase 4), per section 5.3 of the overview BRD. The "Phase" column in every requirement table replaces the "Stage" column (GĐ1, GĐ2) of the SRS template.

---

## 1. General description

### 1.1. Purpose

This document specifies what the SDLC Studio software must do to meet the 41 high-level business requirements and 153 detailed business requirements of the BRD set. Readers: the product owner (approval), the authors of the TSD and DDD (stage 3), the interface designers (stage 4), the developers and testers (stages 5, 6). Because the sample project is SDLC Studio itself (decision 14), this SRS set is also the first output of stage 2 and an input of the evaluation suite.

### 1.2. Business context

| Part | Content |
|---|---|
| Current state (As-Is) | Each SDLC stage uses its own tool and format (VD-01). There is no code chain linking business objectives to the release (VD-02). When a requirement changes, there is no way to tell which documents must be updated with it (VD-03). Existing AI tools generate Markdown for agents to read, not documents for people to sign (VD-04), lack control gates outside the programming stage (VD-05), and leave both ends of the lifecycle empty (VD-06). Of the 11 reference projects scored on 28/11/2026, only stage 5 is fully covered |
| What the software handles | A self-installed web platform that reads and writes the git repo of each project, consisting of: a shared core (code system, documents, traceability, gates, sign-off, publishing, bilingual support, change requests, Claude connection) and 8 stage packs |
| Future state (To-Be) | A project goes through 8 stages on one platform. Each stage follows three steps: the agent drafts, the machine checks, a person signs. All codes link to each other from BO to REL and user guide sections. Every stage transition has a sign-off record stored in the repo. A change request lists every affected document |

```mermaid
flowchart LR
    subgraph AsIs[Current state]
        A1[One tool per stage] --> A2[Manual re-entry]
        A2 --> A3[Inconsistent documents, no traceability]
    end
    subgraph IT[Software handles]
        B1[Core: codes, documents, traceability, gates, sign-off, publishing, CR]
        B2[8 stage packs running agents on Claude]
    end
    subgraph ToBe[Future state]
        C1[One content source in the git repo]
        C2[Code chain BO to REL, UG]
        C3[8 gates with machine checks and sign-off records]
    end
    AsIs --> IT --> ToBe
```

### 1.3. Objectives

Business objectives BO-01 to BO-08 remain as in section 3.2 of the overview BRD. The SRS adds no objectives. The thresholds of BO-02, BO-05, BO-06 are measured on the sample project in Phase 1 before being set (decision 10), so the SRS only specifies how to measure them: FR-GAT-17 (first-pass gate rate), FR-EVL-02 (rate of CR impacts listed correctly), FR-AIC-07 to FR-AIC-09 (time and cost).

### 1.4. Overall solution

1. Document content is structured source files in the project's git repo. The commit history is the change history. The specific file format is decided in the TSD (pending confirmation, Open item 21).
2. A web platform installed by the user, running first on the product owner's machine, reading and writing directly to the local git repo (decision 17).
3. The core is separate from the interface: all traceability checks, gates and the evaluation suite run from the command line without the web (NFR-19).
4. Only Claude AI models are used, connected through a subscription account or an API key (decision 9). The model and connection method are configuration parameters.
5. Each document has two language versions, Vietnamese and English, sharing the same identifier and version number (decision 11).
6. Templates, the glossary, the vague-word list and additional checks for each industry are in installable domain packs. The first pack is the banking pack with a template set built by the project (decision 8).
7. The system does not build its own coding agent and does not sign on behalf of people.

### 1.5. SRS document set

| Document | Content | Source BRD |
|---|---|---|
| Overview SRS (this document) | Scope, code system, function list, logical data, NFRs, screen and integration catalogues, open items, high-level BRQ traceability | Overview BRD |
| [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) | Shared core and web platform: functions 1 to 8 | BRD-00 |
| [SRS-01](SRS-01-nghien-cuu-thi-truong-va-brd.vi.md) | Stage 1: market research and BRD; gate 1 | BRD-01 |
| [SRS-02](SRS-02-phan-tich-nghiep-vu-va-srs.vi.md) | Stage 2: business analysis and SRS; gate 2 | BRD-02 |
| [SRS-03](SRS-03-danh-gia-ky-thuat-tsd-ddd.vi.md) | Stage 3: TSD and DDD; gate 3 | BRD-03 |
| [SRS-04](SRS-04-thiet-ke-ui-ux-va-prototype.vi.md) | Stage 4: UI/UX and prototype; gate 4 | BRD-04 |
| [SRS-05](SRS-05-lap-trinh.vi.md) | Stage 5: programming; gate 5 | BRD-05 |
| [SRS-06](SRS-06-kiem-thu-sit-uat.vi.md) | Stage 6: test cases, SIT, UAT; gate 6 | BRD-06 |
| [SRS-07](SRS-07-ha-tang-performance-pentest-go-live.vi.md) | Stage 7: infrastructure, performance, security, go-live; gate 7 | BRD-07 |
| [SRS-08](SRS-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md) | Stage 8: operations documentation and user guide; gate 8 | BRD-08 |

Common structure of a detailed SRS: general description; processes; use cases; functional requirements (FR); business rules (BR); data; screens (SCR); integrations (API); error codes (ERR); gate check specifications (CHK); acceptance criteria; BRQ to FR traceability; related open items.

### 1.6. Terms and abbreviations

Use the glossary in section 12 of the overview BRD. Additions for the SRS:

| Term | Explanation |
|---|---|
| FR, BR, NFR, UC, SCR, API, EVT, ERR | Functional requirement, business rule, non-functional requirement, use case, screen, integration interface, event, error code |
| CHK | A gate check, of type Blocking, Flagging or Statistics |
| CMP, ADR, TSK, TC, DEF, REL, OPS, UG, CR | Architecture component, architecture decision, programming task, test case, defect, release, operations documentation section, user guide section, change request |
| Phase | A delivery round of the SDLC Studio product, from Phase 0 to Phase 4 |
| Source file | A structured text file in the repo, the single source of a document's content |
| Sign-off record | A file in the repo recording one sign-off at a gate |
| Submission | One time the author submits a document to a gate; each submission has one set of CHK results |
| Agent session | One run of an agent on Claude with a defined set of inputs |
| Source version, translation | Of the two language versions of a document, the one the user chose as the reference and the other one |
| System permission | One of 4 permissions: Project administrator, Author, Signer, Viewer |
| Signing role | A business role required to sign at a gate, for example Product owner, Architect |
| P95 | The value that 95 % of measurements do not exceed |
| WCAG | Web Content Accessibility Guidelines, the set of criteria for web content accessibility |

## 2. Scope

### 2.1. Organizational and user scope

| Type | Content |
|---|---|
| Organization | Phase 0 to Phase 4: one user, the product owner, installed on a personal machine. Project teams in banks and the open source community are the next group (proposed, per section 4.2 of the overview BRD) |
| System permissions | Project administrator, Author, Signer, Viewer. One person can hold several permissions |
| Signing roles | Product owner, Business unit, BA lead, Architect, Information security, Design lead, Technical lead, Test lead, Operations, Change board, Training. The list is a default and configurable (decision 13). In the early phases, the product owner holds every signing role |
| Agents | The drafting agent and review agent of each stage, running on Claude. Agents have no system permission, cannot sign and cannot deploy to production |

### 2.2. Integration scope

| External system | Direction | Purpose | Code | Phase |
|---|---|---|---|---|
| Claude (subscription or API) | SDLC Studio calls out | Check the connection, run drafting and review agent sessions | API-01 | 0 |
| The project's local git repo | Two-way | Read and write source files; create commits; read history | API-02 | 0 |
| The project's CI | CI calls in through the command line | Check traceability, run gates, run the evaluation suite | API-03, API-04, API-05 | 0, 1 |
| Public websites | SDLC Studio calls out | Check that source links are still reachable | API-06 | 1 |
| Browser automation tool | SDLC Studio calls out | Take screenshots, check accessibility, run interface scripts | API-07 | 2 |
| Coding agent on Claude | SDLC Studio calls out | Carry out TSKs | API-08 | 3 |
| The project's check tools | SDLC Studio calls out | Build, unit test, code conventions, static code scanning, secret scanning, dependency scanning | API-09 | 3 |
| System under test in the SIT environment | SDLC Studio calls out | Run automated scripts for APIs | API-10 | 3 |
| Load testing tool | SDLC Studio calls out | Run load scripts, receive measurement results | API-11 | 4 |
| Active security scanning tool | SDLC Studio calls out | Scan within the scope of the authorization letter | API-12 | 4 |
| Pentest report from an external party | Imported | Import security findings from a file | API-13 | 4 |

The specific tool name of each row is chosen by the TSD (Open items 36, 37, 42, 43). The SRS only specifies the exchanged data at the logical level.

### 2.3. Scope by phase

This table is the single source for the "Phase" column of every FR. The exit criteria of each phase follow section 5.3 of the overview BRD.

| Phase | Core functions (SRS-00) | SDLC stages delivered |
|---|---|---|
| 0. Foundation | Projects and users (except risk level); source files, viewing and editing documents, code assignment; traceability checks from the web and command line; Claude connection; first version of the evaluation suite | No stage yet; bring the SRS skill set into the repo (FR-S2-14) |
| 1. Requirements | Document status, versions; gates, review, sign-off; traceability matrix; DOCX, XLSX, HTML publishing; bilingual support; domain packs; CRs for BRD and SRS; agent monitoring; recording time and usage of each run | Stages 1 and 2 |
| 2. Design | No additional core functions | Stages 3, 4; the test design part of stage 6 |
| 3. Build and test | Cost conversion and time and cost reports | Stage 5; the SIT and UAT part of stage 6 |
| 4. Release and operations | CRs for all 8 stages; risk level determines gates and signing roles | Stages 7 and 8 |

Items in one phase do not depend on items that exist only in a later phase. The two places where the BRD did not ensure this were resolved by the product owner on 28/11/2026 (Open items 51 and 52).

### 2.4. Out of scope

Section 5.2 of the overview BRD remains: no building of a coding agent or AI model; no replacement of project management, source control, CI/CD, design, load testing or security scanning tools; no pentest without an authorization letter; no operation of a SaaS service; no automatic sign-off. The SRS adds (proposed):

- No function to edit published DOCX, XLSX, HTML outputs directly and import them back into the source.
- No function to bypass a Blocking CHK.
- No sync of the repo to a remote git server; pushing to GitHub is done by the user with git (Open item 38).
- No simultaneous editing of one document by several people in Phase 0 to Phase 4.

### 2.5. Assumptions and dependencies

GD-02 to GD-06 and section 9.3 of the overview BRD remain. Additions:

| Code | Assumption | Status |
|---|---|---|
| GD-07 | The installation machine has git and write access to the project's repo folder | (proposed) |
| GD-08 | The installation machine has an internet connection to the Claude service when running agents; viewing, editing, traceability checks, deterministic CHKs and publishing do not need the internet | (proposed) |
| GD-09 | The user does not edit files in SDLC Studio's record folder in the repo by hand; if edited, the system detects it through the commit hash (BR-COR-04) but does not restore on the user's behalf | (proposed) |

## 3. Processes and components

### 3.1. The 8-stage flow

Per diagram 6.1 of the overview BRD, with two adjustments (proposed) to resolve the conflicts noted in Appendix A:

```mermaid
flowchart LR
    G1[S1 BRD] --> C1{Gate 1} --> G2[S2 SRS] --> C2{Gate 2}
    C2 --> G3[S3 TSD, DDD] --> C3{Gate 3}
    C2 --> G4[S4 UI/UX] --> C4{Gate 4}
    C2 --> G6a[S6 test design part]
    C3 --> G5[S5 Programming]
    C4 --> G5
    G5 --> C5{Gate 5} --> G6b[S6 SIT, UAT part]
    G6a --> G6b --> C6{Gate 6}
    C6 --> G7[S7 Infrastructure, performance, security]
    C6 --> G8[S8 Operations, user guide] --> C8{Gate 8}
    G7 --> C7{Gate 7}
    C8 --> C7
    C7 --> P[People deploy to production, record REL]
```

- Stage 6 has two parts. The test design part opens when gate 2 is Signed; the SIT and UAT part opens when gate 5 is Signed (decided by the product owner on 28/11/2026).
- Stage 8 opens when gate 6 is Signed and runs in parallel with stage 7. Gate 8 must be Signed before submission to gate 7, because the "operations documentation" item of the go-live checklist takes its status from gate 8 (decided by the product owner on 28/11/2026).

The adjusted stage opening rules are BR-COR-01 and BR-COR-25 in SRS-00.

### 3.2. Three steps in each gate

```mermaid
flowchart LR
    A[Agent drafts, author edits] --> B[Submit: machine runs CHKs]
    B -- A Blocking CHK fails --> A
    B -- Passed --> C[Review agent flags in a separate session]
    C --> D[Signer handles each flagged point]
    D -- Returned with reason --> A
    D -- Approved, all signatures --> E[Record sign-off, open next stage]
```

### 3.3. Logical components

The table below is a logical breakdown for assigning requirements, not an architecture. The architecture and CMP codes are decided by the TSD. All components are [New build].

| No. | Logical component | Function | Phase |
|---|---|---|---|
| 1 | Web interface | Screens SCR-01 to SCR-80, two languages | 0 onward |
| 2 | Document store | Read and write source files; commit; history; code assignment | 0 |
| 3 | Traceability checker | Index codes and links; report violations; compute coverage | 0 |
| 4 | Gate engine | Run CHKs, manage gate and document status, sign-off records | 1 |
| 5 | Agent orchestrator | Prepare inputs, run agent sessions on Claude, monitor, stop, record usage | 0 onward |
| 6 | Publisher | Generate DOCX, XLSX, HTML from source files using the domain pack templates | 1 |
| 7 | Change manager | CRs, impact analysis, reopening gates | 1 |
| 8 | Domain pack | Templates, glossary, vague-word list, additional CHKs | 1 |
| 9 | Stage packs 1 to 8 | Skills, templates, CHK lists, stage-specific screens | 1 to 4 |
| 10 | Command-line interface | Commands to check traceability, run gates, run the evaluation suite | 0, 1 |
| 11 | Evaluation suite | Sample projects with answer keys and seeded errors | 0 onward |

## 4. Identifier code system

Per section 3.3 of BRD-00 and the conventions of the SRS skill set. Rules specific to this SRS set (proposed):

| Type | Format | Groups used in the SRS set |
|---|---|---|
| FR | FR-<GROUP>-nn | Core: PRJ (projects, users), DOC (documents, code system), TRC (traceability), GAT (gates, review, sign-off), PUB (publishing, bilingual support, domain packs), CHG (change requests), AIC (Claude connection, agents, cost), EVL (evaluation suite). Stages: S1 to S8, same group names as the BRQs |
| BR | BR-<GROUP>-nn | Keep the codes and content of the 61 rules of the BRD set (BR-COR-01 to 09, BR-S1 to BR-S8). Rules added by the SRS are numbered from 21 in the same group |
| CHK | CHK-<GROUP>-nn | Keep the 102 checks of the BRD set. The SRS specifies the input data and pass condition of each check without changing codes |
| NFR | NFR-nn | NFR-01 to NFR-08 keep the codes of the overview BRD, with added measurement targets. New NFRs are numbered from NFR-09 |
| UC | UC-<function>.<order> | Function numbers per section 5: 1 to 8 are the core; 11 to 18 are stages 1 to 8; numbers 9 and 10 are reserved |
| SCR | SCR-nn | Numbered continuously across the set: SCR-01 to SCR-23 core; SCR-25 to SCR-80 stages (section 8.1). Numbers 24, 30, 38 are reserved |
| API | API-nn | Only interfaces between SDLC Studio and external systems (section 2.2). Interfaces between the browser and SDLC Studio's own server belong to the DDD |
| ERR | ERR-<GROUP>-nn | Same groups as FR |
| Open item | Sequence number | 15 and 16 keep the numbers of the overview BRD; SRS open items are numbered from 21 |

Codes are unique across the set, never reused, and do not change when content is edited. A dropped requirement keeps its code, marked "Not applicable" with a reason.

## 5. Use cases and function list

### 5.1. Overall use case diagram

```mermaid
flowchart LR
    QT((Project administrator)) --- U1[Create and configure a project]
    QT --- U7[Configure the Claude connection]
    NS((Author)) --- U2[Run agents, edit documents]
    NS --- U4a[Submit to a gate]
    NS --- U6[Create a change request]
    NK((Signer)) --- U4b[Approve or return at a gate]
    NK --- U6b[Approve a change request]
    NX((Viewer)) --- U3[View documents, traceability matrix, gate records]
    NX --- U5[Publish]
    CI((Project CI)) --- U3b[Check traceability and run gates from the command line]
    U2 -.uses.-> CL[(Claude)]
    U4a -.uses.-> CL
```

### 5.2. Function list

| No. | Function | Use cases | Document | Phase |
|---|---|---|---|---|
| 1 | Project and user management | UC-1.1 to UC-1.4 | SRS-00 | 0 (risk level: 4) |
| 2 | Document and code system management | UC-2.1 to UC-2.4 | SRS-00 | 0, 1 |
| 3 | Traceability | UC-3.1 to UC-3.3 | SRS-00 | 0, 1 |
| 4 | Gates, review and sign-off | UC-4.1 to UC-4.4 | SRS-00 | 1 |
| 5 | Publishing, bilingual support and domain packs | UC-5.1 to UC-5.3 | SRS-00 | 1 |
| 6 | Change requests | UC-6.1 to UC-6.3 | SRS-00 | 1, 4 |
| 7 | Claude connection, agents and cost | UC-7.1 to UC-7.4 | SRS-00 | 0, 1, 3 |
| 8 | Evaluation suite | UC-8.1 | SRS-00 | 0, 1 |
| 11 | Stage 1: market research and BRD | UC-11.1 to UC-11.5 | SRS-01 | 1 |
| 12 | Stage 2: business analysis and SRS | UC-12.1 to UC-12.5 | SRS-02 | 1 |
| 13 | Stage 3: TSD and DDD | UC-13.1 to UC-13.5 | SRS-03 | 2 |
| 14 | Stage 4: UI/UX and prototype | UC-14.1 to UC-14.5 | SRS-04 | 2 |
| 15 | Stage 5: detailed implementation plan and programming | UC-15.1 to UC-15.5 | SRS-05 | 3 |
| 16 | Stage 6: test cases, SIT, UAT | UC-16.1 to UC-16.6 | SRS-06 | 2, 3 |
| 17 | Stage 7: infrastructure, performance, security, go-live | UC-17.1 to UC-17.6 | SRS-07 | 4 |
| 18 | Stage 8: operations documentation and user guide | UC-18.1 to UC-18.5 | SRS-08 | 4 |

## 6. Logical data model

The model is at the business level. Attributes, types and physical storage are decided by the DDD. The "Storage" column follows decision 17 and BRQ-COR-53.

| Object | Main attributes | Storage | Specified in |
|---|---|---|---|
| Project | Code, name, description, risk level, domain pack, source language, repo path | In the repo, except the repo path | SRS-00 section 6 |
| User, role assignment | Name, system permission, signing roles per project | In the repo | SRS-00 section 6 |
| Document | Type, stage, language, source version or translation, version, status, change log | In the repo | SRS-00 section 6 |
| Section, identifier code, link | Code, code type, document, location, status (active, not applicable), referenced code | In the repo (derived from source files) | SRS-00 section 6 |
| Gate, submission, CHK result, flagged point | Gate status; commit hash; result of each CHK; violations; handling of flagged points | In the repo | SRS-00 section 6 |
| Sign-off record | Signer, signing role, time, commit hash, CHK results, flagged points | In the repo, not editable | SRS-00 section 6 |
| CR, impact row | Code, changed code, description, status, impact list | In the repo | SRS-00 section 6 |
| Agent run | Stage, agent type, model, time, usage, result | In the repo, excluding conversation content | SRS-00 section 6 |
| Claude connection | Connection method, login credentials or API key, price table | Outside the repo | SRS-00 section 6 |
| Domain pack | Templates, glossary, vague-word list, additional CHKs | In the installation; the project records the pack name and version | SRS-00 section 6 |
| Stage-specific objects | Sources, open items, ADRs, CMPs, comments, TSKs, TCs, DEFs, authorization letters, RELs, alerts, screenshots | In the repo | SRS-01 to SRS-08, section 6 |

The entire state of a project can be rebuilt from the repo (NFR-20).

## 7. Non-functional requirements

NFR-01 to NFR-08 are taken from section 8 of the overview BRD, with added measurement targets. NFR-09 onward are added by the SRS. All figures are in the (proposed) state; figures tied to an open item say so explicitly.

| Code | Requirement | Measurement target | Verification method | Phase | Source |
|---|---|---|---|---|---|
| NFR-01 | Project data is sent only to Claude models in the configured model list | 0 calls to models outside the list in the model call log; 100 % of calls have a record | Review the model call log on the sample project | 0 | BRQ-COR-12 |
| NFR-02 | The evaluation suite, examples, guides and screenshots use only sample data | 0 real data records in the repo at each release | Review the repo before each release | 0 | BRQ-COR-14 |
| NFR-03 | The platform can be installed in the user's infrastructure without depending on services operated by the SDLC Studio project | 0 network calls to SDLC Studio project servers when running the sample project | Install on a clean environment, run the sample project, record outbound network connections | 0 | BRQ-COR-15 |
| NFR-04 | All gates and traceability check commands run in CI | Exit code 0 when passed; non-zero when there is at least one Blocking violation | Run in CI on the sample project in both a passing and a failing case | 0, 1 | BRQ-COR-05 |
| NFR-05 | Documents and the interface are in two languages, Vietnamese and English; terms follow the domain pack glossary | 100 % of documents passing a gate have two versions with the same code set and the same version number; 100 % of interface strings exist in both languages | CHK-COR-06; scan the interface string files | 1 | BRQ-COR-16 |
| NFR-06 | Sign-off records and gate results can be retrieved from the repo history | Retrieval by project code, gate code, document version returns exactly 1 record for each sign-off | Trial retrieval on the sample project | 1 | BRQ-COR-06 |
| NFR-07 | Third-party components are used only when their license permits | 100 % of components have a name, version and license in the component list | Review the component list in the repo | 0 | BO-07 |
| NFR-08 | Source code, skills, templates and the evaluation suite are released under the Apache-2.0 open source license (decided by the product owner on 29/11/2026, Open item 16 closed) | A LICENSE file at the repo root; 0 internal documents of other organizations in the repo | Review the repo | 0 | BO-07 |

NFRs added by the SRS:

<!-- sdlc:table declares=NFR -->
| Code | Requirement | Measurement target | Verification method | Phase | Source |
|---|---|---|---|---|---|
| NFR-09 | Response time of viewing screens | P95 at most 2 seconds for: the project list, the project overview, opening a document with up to 300 sections, on the reference machine, the product owner's Windows machine (Open item 25 closed) | Measure on the sample project, 100 times per action | 0 | BRQ-COR-15 |
| NFR-10 | Traceability check run time | At most 30 seconds for a project with 5,000 codes and 20,000 links, on the reference machine, the product owner's Windows machine (Open item 25 closed) | Measure on a pre-generated dataset | 0 | BRQ-COR-03 |
| NFR-11 | Determinism of the checker | Two runs on the same commit give 0 differences in the violation list; web and command line give 0 differences | Compare the results of two runs and two run channels | 0 | BRQ-COR-31 |
| NFR-12 | Write integrity | Each save is exactly 1 commit; after an agent is stopped, the number of uncommitted partial files in the document folder is 0 | Stop an agent at 10 different points on the sample project | 0 | BRQ-COR-26 |
| NFR-13 | Protection of secrets | 0 API keys or login credentials in the repo, logs or published outputs; screens show only the last 4 characters | Secret scan on the repo and log folder | 0 | BRQ-COR-53 |
| NFR-14 | Network access limits of the installation | In Phase 0 to Phase 4, with the default configuration: 0 connections from other machines accepted; the web server accepts connections only from the installation machine itself | Try to connect from another machine on the same network: refused | 0 | BRQ-COR-15 |
| NFR-15 | Audit trail | 100 % of sign, return, CR approve and reject actions, project configuration changes and Claude connection changes have a record with person, time, old value, new value | Compare records with 20 trial actions | 1 | BO-04 |
| NFR-16 | Installability | Install on a clean environment following the documentation in at most 30 minutes and at most 10 commands; runs on Windows 10 or later, macOS, Linux (pending confirmation, Open item 26) | A person who has never installed it follows the documentation | 0 | BRQ-COR-15 |
| NFR-17 | Supported browsers | The two latest versions of Chrome, Edge, Firefox (pending confirmation, Open item 26) | Run the interface script set on each browser | 0 | BRQ-COR-15 |
| NFR-18 | Accessibility of the SDLC Studio interface | 0 serious violations under WCAG 2.2 level AA on every SCR (decided by the product owner on 29/11/2026) | Automated check tool on each SCR (API-07) | 2 | BRQ-COR-15 |
| NFR-19 | Core separate from the interface | 100 % of Blocking CHKs, traceability check commands and the evaluation suite run from the command line with the web server off | Turn off the web server, run each command | 0 | BRQ-COR-31 |
| NFR-20 | Rebuilding state from the repo | Copy the repo to a clean installation and open the project: 100 % of documents, gate status, sign-off records and CRs display the same as before; only the Claude connection must be re-entered | Trial on the sample project | 1 | BRQ-COR-02 |

## 8. Screen and integration catalogues

### 8.1. Screen catalogue

Each screen is specified in section 7 of the corresponding detailed SRS. Every stage shares the core screens: the stage workspace (SCR-06), document viewing and editing (SCR-07), and the gate (SCR-10, SCR-11).

| Document | Code range | Number of screens | Screens |
|---|---|---|---|
| SRS-00 | SCR-01 to SCR-23 | 23 | First-time setup; project list; create project; project overview; project configuration; stage workspace; view and edit document; version comparison; publishing; CHK results; sign-off; sign-off record history; traceability matrix; lookup by code; CR list; CR details; time and cost report; gate report; users and roles; Claude connection; domain packs; agent progress; evaluation suite |
| SRS-01 | SCR-25 to SCR-29 | 5 | Idea form; clarification Q&A; market report and sources; BO and BRQ table; open items and decisions |
| SRS-02 | SCR-31 to SCR-37 | 7 | BRD assessment and Q&A; scope and function list; FR, BR, NFR tables; screens and wireframes; API and error code tables; diagrams; vague words and numeric examples |
| SRS-03 | SCR-39 to SCR-46 | 8 | Technical constraints; option comparison; ADR; architecture diagram and CMP; FR, NFR to CMP assignment table; data model; API specification and reconciliation; threat model |
| SRS-04 | SCR-47 to SCR-52 | 6 | Interface standards; screen flow; SCR list and design status; prototype and comments; screenshot library; accessibility results |
| SRS-05 | SCR-53 to SCR-56 | 4 | Detailed implementation plan and TSK table; TSK details; FR to source code traceability; check tool configuration |
| SRS-06 | SCR-57 to SCR-64 | 8 | Test plan; test case table; coverage matrix; SIT run; manual result entry; defect log and DEF; UAT session; acceptance record |
| SRS-07 | SCR-65 to SCR-73 | 9 | Environments and infrastructure; deployment process; performance by NFR; pentest authorization letter; security findings; go-live checklist; rollback; evidence pack; releases |
| SRS-08 | SCR-74 to SCR-80 | 7 | Operations documentation; alerts and handling items; runbook trial run; user guide; screenshot library by build; release notes; items to update |

77 screens in total. Version 0.1 specifies field tables and data validation for screens with data entry; version 0.5 adds field tables for the 16 remaining screens per the stage 4 design and closes Open item 48; the prototype in `docs/UIUX/prototype` replaces wireframes.

### 8.2. Integration catalogue

All are new interfaces. There is no existing interface to reuse.

<!-- sdlc:table declares=API -->
| Code | Name | Caller | Provider | Specified in | FR | Phase |
|---|---|---|---|---|---|---|
| API-01 | Claude connection | SDLC Studio | Claude | SRS-00 section 8 | FR-AIC-01 | 0 |
| API-02 | Project git repo | SDLC Studio | Local git | SRS-00 section 8 | FR-PRJ-02 | 0 |
| API-03 | Traceability check command | CI, user | SDLC Studio | SRS-00 section 8 | FR-TRC-04 | 0 |
| API-04 | Gate run command | CI, user | SDLC Studio | SRS-00 section 8 | FR-GAT-15 | 1 |
| API-05 | Evaluation suite run command | CI, user | SDLC Studio | SRS-00 section 8 | FR-EVL-02 | 0 |
| API-06 | Source link check | SDLC Studio | Public websites | SRS-01 section 8 | FR-S1-06 | 1 |
| API-07 | Browser automation | SDLC Studio | Project tool | SRS-04 section 8 | FR-S6-07, FR-S8-08 | 2 |
| API-08 | Coding agent | SDLC Studio | Coding agent on Claude | SRS-05 section 8 | FR-S5-04, FR-S5-19 | 3 |
| API-09 | Project check tools | SDLC Studio | Project tool | SRS-05 section 8 | FR-S5-08, FR-S5-10 | 3 |
| API-10 | System under test | SDLC Studio | SIT environment | SRS-06 section 8 | FR-S6-07 | 3 |
| API-11 | Load testing tool | SDLC Studio | Project tool | SRS-07 section 8 | FR-S7-04 | 4 |
| API-12 | Active security scanning tool | SDLC Studio | Project tool | SRS-07 section 8 | FR-S7-07 | 4 |
| API-13 | Pentest report import | User | SDLC Studio | SRS-07 section 8 | FR-S7-20 | 4 |

## 9. Impact assessment

The banking SRS template has criteria for Core T24, COB and transaction channels. SDLC Studio is a new product that does not touch core banking systems, so those criteria are marked "No impact". The whole table is in the (proposed, pending confirmation) state.

| Group | Criterion | Impact description | BA | DEV | TEST | SA |
|---|---|---|---|---|---|---|
| Business | Business flow change | New build of the whole 8-stage flow and 8 gates | ☑ | ☑ | ☑ | ☑ |
| Business | Customer impact | No impact: no users yet other than the product owner | ☑ | | | |
| Business | Product scope | New product, 16 functions, 77 screens, 13 integrations | ☑ | ☑ | ☑ | ☑ |
| Architecture | Architecture impact | New build; core separate from the interface (NFR-19); stored in the git repo (NFR-20) | | ☑ | | ☑ |
| Core T24 | Module, Function, COB | No impact: no integration with core banking systems | | | | |
| Data | Data model | Entirely new, section 6; source file format pending the TSD (Open item 21) | ☑ | ☑ | | ☑ |
| Data | Historical data | SDLC Studio's existing BRD set and SRS set must be brought into the sample project (section 10) | ☑ | ☑ | | |
| Data | Reports | Time and cost report; gate report; traceability matrix | ☑ | ☑ | ☑ | |
| Integration | Channel type | Self-installed web and command line | | ☑ | ☑ | ☑ |
| Integration | Integration method | 13 interfaces in section 8.2 | | ☑ | ☑ | ☑ |
| Integration | Volume | One user; no TPS requirement. Data volume per NFR-10 | | ☑ | ☑ | |
| Integration | Timeout, retry | Applies to API-01, API-06 (SRS-00, SRS-01) | | ☑ | ☑ | |
| Risk | Security | API keys and login credentials (NFR-13); data sent to models (NFR-01); active security scanning (BR-S7-01 to 03) | ☑ | ☑ | ☑ | ☑ |
| Risk | Performance | NFR-09, NFR-10 | | ☑ | ☑ | ☑ |
| Operations | Parameters | Section 11.2 | ☑ | ☑ | | |
| Operations | Operating processes and tools | Users install and operate it themselves; the installation guide is an output of stage 8 | ☑ | | | ☑ |

## 10. Transition requirements

| Code | Requirement | Phase |
|---|---|---|
| TR-01 | Bring the existing BRD set (the overview BRD and BRD-00 to BRD-08, currently Markdown in `docs/BRD`) into the sample project as stage 1 documents in the decided source file format, keeping every BO, BRQ, BR, CHK code unchanged | 1 |
| TR-02 | Bring this SRS set (`docs/SRS`) into the sample project as stage 2 documents, keeping every FR, BR, NFR, UC, SCR, API, ERR code unchanged | 1 |
| TR-03 | Bring the existing SRS skill set into the repo after replacing the internal banking templates with self-built templates (FR-S2-14, GD-04) | 0 |
| TR-04 | After the transition, the traceability check command on the sample project reports 0 duplicate codes and 0 references to non-existent codes | 1 |

There is no user data or transaction data to migrate.

## 11. Operational readiness and administration checklist

### 11.1. System administration

Yes. Administration of users, system permissions and signing roles is on SCR-19 (FR-PRJ-06, FR-PRJ-07). The permission matrix is in section 4.1 of SRS-00. Domain pack administration is on SCR-21.

### 11.2. System parameters through the interface

Yes. Every parameter below can be changed on the web, without editing files or restarting:

| Parameter | Default (proposed) | Screen | Requirement |
|---|---|---|---|
| Project risk level | One level with all 8 gates (Phase 0 to 3) | SCR-05 | FR-PRJ-10 |
| Signing roles of each gate | Per the table in section 10 of each detailed SRS | SCR-05 | FR-PRJ-10 |
| Claude connection method, model for each agent type | No default, must be configured | SCR-20 | FR-AIC-01, FR-AIC-04 |
| Price table of the API connection | No default | SCR-20 | FR-AIC-08 |
| Maximum data age in days | 90 | SCR-05 | BR-S1-05 |
| Screen sizes for screenshots | 1440 × 900 and 390 × 844 pixels | SCR-05 | FR-S4-07 |
| Check tools and security finding level threshold | The tool's own level scale (Open item 37) | SCR-56 | FR-S5-10 |
| Interface language | Vietnamese | All screens | FR-PUB-09 |

### 11.3. Post-go-live reports and reconciliation

Yes: time and cost report by stage (SCR-17), gate report (SCR-18), traceability matrix (SCR-13), evaluation suite results (SCR-23). There is no reconciliation with other systems.

### 11.4. No manual data updates

Every change to document status, gates, sign-off records and CRs goes through system functions and has an audit trail (NFR-15). Source files in the repo can be edited with other tools; the system does not prevent this but detects it through the commit hash and invalidates the signatures (BR-COR-04, FR-GAT-16).

## 12. Open items

Open items 15 and 16 keep the numbers of the overview BRD. From 21 onward they belong to the SRS set. The "From" column gives the corresponding open item in the BRD set, if any. The value in the "Proposal used in the SRS" column is the default the SRS set was written to; if the product owner chooses otherwise, the items in the "Impact" column are updated.

| No. | Content | From | Proposal used in the SRS | Impact | Decide before |
|---|---|---|---|---|---|
| 15 | Timeline and budget | BRD | None yet | Phase 0, Phase 1 plan | Phase 1 planning |
| 16 | Specific open source license | BRD | Closed on 29/11/2026: Apache-2.0; LICENSE file at the repo root (TSK-001) | NFR-08 | Source code publication |
| 21 | Source file format of documents | 00-1 | Markdown with a structured header; decided in the TSD | FR-DOC-01, TR-01, TR-02 | TSD |
| 22 | Which gates and signing roles the three risk levels map to | 00-2 | Deferred to Phase 4; until then one level with all 8 gates | FR-PRJ-10 | Phase 4 |
| 23 | Multi-user login in Phase 0 | 00-3 | One local user; the data still has users and roles | FR-PRJ-08, SCR-01, NFR-14 | Phase 0 |
| 24 | Whether the Claude subscription plan terms allow running agents from a self-installed web application | GD-06 | Closed on 29/11/2026: both connection methods are supported; the system runs native Claude Code, does not implement its own login and does not store subscription login credentials (ADR-006 of the TSD) | FR-AIC-01, FR-AIC-03, API-01 | Decided |
| 25 | Performance thresholds and reference machine configuration | New | Closed on 30/11/2026: 2 seconds P95; 30 seconds for 5,000 codes; the reference machine is the product owner's Windows machine | NFR-09, NFR-10 | Phase 0 |
| 26 | Supported operating systems and browsers | New | Windows 10 or later, macOS, Linux; Chrome, Edge, Firefox | NFR-16, NFR-17 | TSD |
| 27 | Whether source content is stored in the repo | 01-1 | Store only excerpts of at most 500 characters containing figures | FR-S1-04 | Phase 1 |
| 28 | Whether the business case is mandatory | 01-2 | Not mandatory | FR-S1-13 | Phase 1 |
| 29 | How far wireframes go in stage 2 | 02-1 | Region layout and field list; the complete interface belongs to stage 4 | FR-S2-08 | Phase 1 |
| 30 | Whether the self-built SRS template keeps the section structure of the banking template or is redesigned | 02-2 | Keep the section structure, rewrite the sample content | FR-S2-14 | Phase 0 |
| 31 | Whether stages 3 and 4 run in parallel or in sequence | 03-1 | In parallel after gate 2 | BR-COR-01 | Phase 2 |
| 32 | Whether the threat model is Should have or Mandatory | 03-2 | Should have; Mandatory for High risk level | FR-S3-11 | Phase 2 |
| 33 | Accessibility criteria and the "serious" level | 04-1 | Decided on 29/11/2026: WCAG 2.2 level AA; "serious" is the two highest levels of the check tool | NFR-18, FR-S4-08, CHK-S4-06 | Decided |
| 34 | Default screen sizes | 04-2 | Decided on 29/11/2026: 1440 × 900 and 390 × 844 pixels | FR-S4-07 | Decided |
| 35 | Integration with external design tools | 04-3 | Decided on 29/11/2026: not done in Phase 2 | FR-S4-11 | Decided |
| 36 | Specific coding agent tool on Claude | 05-1 | Decided in the TSD | API-08 | TSD |
| 37 | Security scanning tools and the "high level" threshold | 05-2 | Open source tools; use the tool's level scale | FR-S5-10, API-09 | TSD |
| 38 | Support for pull requests on GitHub or local git only | 05-3 | Local git in Phase 3 | FR-S5-05, FR-S5-06 | Phase 3 |
| 39 | Definition of the four DEF severity levels | 06-1 | Defined in the domain pack; default in SRS-06 section 6 | FR-S6-10 | Phase 3 |
| 40 | Integration with external defect management tools | 06-2 | Not in Phase 3; defect log in the repo | FR-S6-10 | Phase 3 |
| 41 | Whether gate 6 is one gate or split into two | 06-3 | One gate, two signatures | SRS-06 section 10 | Phase 3 |
| 42 | First infrastructure provider and infrastructure description tool | 07-1 | Per the TSD of the sample project | FR-S7-01 | TSD |
| 43 | Whether to drive scanning tools or only aggregate results | 07-2 | Drive open source tools and allow importing external reports | API-12, API-13 | Phase 4 |
| 44 | Who signs instead when the project has no change board | 07-3 | Configured by risk level; the product owner in the sample project | SRS-07 section 10 | Phase 4 |
| 45 | Source of the alert list | 08-1 | Declared by the user on the web | FR-S8-03 | Phase 4 |
| 46 | Embedded help in the product | 08-2 | Not in Phase 4 | SRS-08 section 1 | Phase 4 |
| 47 | "Frequently asked questions" section generated from the defect log and UAT comments | 08-3 | Optional, not yet specified | SRS-08 section 1 | Phase 4 |
| 48 | Wireframes and field tables for view-only screens | New | Closed on 29/11/2026: added field tables for 16 screens (SCR-01, 05, 07, 08, 09, 19, 26, 27, 47, 53, 60, 69, 74, 77, 79, 80) per the stage 4 design; the stage 4 prototype replaces wireframes | Section 7 of SRS-00, 01, 04, 05, 06, 07, 08 | Decided |
| 49 | Signatures for the BRD set and SRS set before the TSD is created | New | Decided on 28/11/2026: the product owner signed off the BRD set and the SRS set, and set the rule that the product owner's signature on the current stage's documents must be obtained before the next stage's documents are created (consistent with BR-COR-01) | TSD may be created | Decided |
| 50 | Order of gate 7, gate 8 and the time REL is created (conflict in the BRD, Appendix A row 3) | New | Decided on 28/11/2026: stage 8 opens after gate 6; gate 8 is signed before gate 7; REL is created in the Planned state when stage 7 opens | BR-COR-25, FR-S7-13, SRS-08 | Decided |
| 51 | The test design part of stage 6 opens before gate 5 (inconsistent with BR-COR-01, Appendix A row 2) | New | Decided on 28/11/2026: opens when gate 2 is Signed | BR-COR-25, SRS-06 | Decided |
| 52 | Recording time and usage from Phase 1 instead of Phase 3 (Appendix A row 4) | New | Decided on 28/11/2026: recorded from Phase 1; cost conversion and reports remain in Phase 3 (reconfirmed by the product owner on the same day) | FR-AIC-07 | Decided |
| 58 | TSK size warning thresholds (number of implementation steps, expected number of files) and whether to only warn or to block plan approval. Numbers 53 to 57 are TSD open items, in section 12.2 of the TSD | 05-4 | Warn only; threshold of more than 10 steps or more than 15 files; re-measure on the sample project | BR-S5-27, SCR-53 | Phase 3 |

## 13. High-level BRQ to FR traceability

The table is generated by a script from the "Source BRQ" column of the FR tables in SRS-00 to SRS-08. Each high-level BRQ is covered through its detailed BRQs.

<!-- TRACE-HIGH:BEGIN -->
| High-level BRQ | Detailed BRQs | Number of FRs | Satisfying FRs |
|---|---|---|---|
| BRQ-COR-01 | BRQ-COR-28 | 2 | FR-DOC-05, FR-DOC-06 |
| BRQ-COR-02 | BRQ-COR-25, BRQ-COR-26, BRQ-COR-29, BRQ-COR-30 | 6 | FR-PRJ-03, FR-DOC-01 to 03, FR-DOC-07, FR-DOC-08 |
| BRQ-COR-03 | BRQ-COR-31, BRQ-COR-32 | 5 | FR-TRC-01 to 05 |
| BRQ-COR-04 | BRQ-COR-33, BRQ-COR-34 | 3 | FR-TRC-06 to 08 |
| BRQ-COR-05 | BRQ-COR-27, BRQ-COR-35, BRQ-COR-36 | 11 | FR-DOC-04, FR-DOC-09, FR-GAT-01 to 05, FR-GAT-13, FR-GAT-15 to 17 |
| BRQ-COR-06 | BRQ-COR-22, BRQ-COR-38 to 41 | 11 | FR-PRJ-06 to 08, FR-GAT-08 to 14, FR-GAT-16 |
| BRQ-COR-07 | BRQ-COR-37 | 2 | FR-GAT-06, FR-GAT-07 |
| BRQ-COR-08 | BRQ-COR-43, BRQ-COR-44 | 5 | FR-PUB-01 to 05 |
| BRQ-COR-09 | BRQ-COR-49 to 51 | 9 | FR-CHG-01 to 09 |
| BRQ-COR-10 | BRQ-COR-42 | 1 | FR-PRJ-10 |
| BRQ-COR-11 | BRQ-COR-47 | 1 | FR-PUB-08 |
| BRQ-COR-12 | BRQ-COR-52 to 54 | 6 | FR-AIC-01 to 04, FR-AIC-10, FR-AIC-11 |
| BRQ-COR-13 | BRQ-COR-56, BRQ-COR-57 | 3 | FR-AIC-07 to 09 |
| BRQ-COR-14 | BRQ-COR-58, BRQ-COR-59 | 4 | FR-EVL-01 to 04 |
| BRQ-COR-15 | BRQ-COR-21, BRQ-COR-23, BRQ-COR-24, BRQ-COR-55 | 7 | FR-PRJ-01, FR-PRJ-02, FR-PRJ-04, FR-PRJ-05, FR-PRJ-09, FR-AIC-05, FR-AIC-06 |
| BRQ-COR-16 | BRQ-COR-45, BRQ-COR-46, BRQ-COR-48 | 4 | FR-PUB-06, FR-PUB-07, FR-PUB-09, FR-PUB-10 |
| BRQ-S1-01 | BRQ-S1-13 to 15, BRQ-S1-17, BRQ-S1-23 | 7 | FR-S1-03 to 05, FR-S1-07, FR-S1-13, FR-S1-15, FR-S1-16 |
| BRQ-S1-02 | BRQ-S1-11, BRQ-S1-12, BRQ-S1-18 to 20, BRQ-S1-24 | 6 | FR-S1-01, FR-S1-02, FR-S1-08 to 10, FR-S1-14 |
| BRQ-S1-03 | BRQ-S1-16, BRQ-S1-21, BRQ-S1-22 | 3 | FR-S1-06, FR-S1-11, FR-S1-12 |
| BRQ-S2-01 | BRQ-S2-11 to 15, BRQ-S2-17 to 22, BRQ-S2-24 | 14 | FR-S2-01 to 05, FR-S2-07 to 12, FR-S2-14 to 16 |
| BRQ-S2-02 | BRQ-S2-16, BRQ-S2-23 | 2 | FR-S2-06, FR-S2-13 |
| BRQ-S3-01 | BRQ-S3-11 to 15, BRQ-S3-17, BRQ-S3-18, BRQ-S3-20, BRQ-S3-22, BRQ-S3-23 | 11 | FR-S3-01 to 05, FR-S3-07, FR-S3-08, FR-S3-10, FR-S3-12 to 14 |
| BRQ-S3-02 | BRQ-S3-21 | 1 | FR-S3-11 |
| BRQ-S3-03 | BRQ-S3-16, BRQ-S3-19 | 2 | FR-S3-06, FR-S3-09 |
| BRQ-S4-01 | BRQ-S4-11 to 13, BRQ-S4-15, BRQ-S4-19 to 21 | 9 | FR-S4-01 to 03, FR-S4-05, FR-S4-09 to 13 |
| BRQ-S4-02 | BRQ-S4-14, BRQ-S4-16 to 18 | 4 | FR-S4-04, FR-S4-06 to 08 |
| BRQ-S5-01 | BRQ-S5-11 to 14, BRQ-S5-21, BRQ-S5-23 to 29 | 14 | FR-S5-01 to 04, FR-S5-11, FR-S5-13, FR-S5-14, FR-S5-17 to 23 |
| BRQ-S5-02 | BRQ-S5-15 to 17, BRQ-S5-22 | 6 | FR-S5-05 to 07, FR-S5-12, FR-S5-15, FR-S5-16 |
| BRQ-S5-03 | BRQ-S5-18 to 20 | 3 | FR-S5-08 to 10 |
| BRQ-S6-01 | BRQ-S6-11 to 15 | 7 | FR-S6-01 to 05, FR-S6-18, FR-S6-19 |
| BRQ-S6-02 | BRQ-S6-17 to 19, BRQ-S6-22, BRQ-S6-27 | 6 | FR-S6-07 to 09, FR-S6-12, FR-S6-17, FR-S6-21 |
| BRQ-S6-03 | BRQ-S6-20, BRQ-S6-21, BRQ-S6-23 to 25 | 6 | FR-S6-10, FR-S6-11, FR-S6-13 to 15, FR-S6-20 |
| BRQ-S6-04 | BRQ-S6-16, BRQ-S6-26 | 2 | FR-S6-06, FR-S6-16 |
| BRQ-S7-01 | BRQ-S7-11 to 13, BRQ-S7-24 | 5 | FR-S7-01 to 03, FR-S7-14, FR-S7-19 |
| BRQ-S7-02 | BRQ-S7-14, BRQ-S7-15 | 3 | FR-S7-04, FR-S7-05, FR-S7-18 |
| BRQ-S7-03 | BRQ-S7-16 to 19 | 8 | FR-S7-06 to 09, FR-S7-15 to 17, FR-S7-20 |
| BRQ-S7-04 | BRQ-S7-20 to 23 | 4 | FR-S7-10 to 13 |
| BRQ-S7-05 | (none, FR traces directly) | 1 | FR-S7-21 |
| BRQ-S8-01 | BRQ-S8-11 to 13, BRQ-S8-20 | 6 | FR-S8-01 to 03, FR-S8-10, FR-S8-14, FR-S8-17 |
| BRQ-S8-02 | BRQ-S8-15 to 19, BRQ-S8-22 | 9 | FR-S8-05 to 09, FR-S8-12, FR-S8-13, FR-S8-16, FR-S8-17 |
| BRQ-S8-03 | BRQ-S8-14, BRQ-S8-21 | 3 | FR-S8-04, FR-S8-11, FR-S8-15 |

41 high-level requirements, 153 detailed requirements, 219 FRs. Every high-level requirement and every detailed requirement has at least one FR.
<!-- TRACE-HIGH:END -->

NFR-01 to NFR-08 of the overview BRD keep their codes in section 7.

## 14. Approval

| Role | Full name | Date | Result |
|---|---|---|---|
| Product owner | Huy | 28/11/2026 | Signed off the whole SRS set (overview SRS, SRS-00 to SRS-08). Open items still open in section 12 use the proposed values until decided individually |

## Appendix A. Assessment of the input BRD set

Conclusion: the BRD set is sufficient to write the SRS. There are no blocking points. The four inconsistencies in rows 1 to 4 were decided by the product owner on 28/11/2026; the BRD must be corrected to match in the next BRD update. The missing traceability in row 6 is handled by FR-S7-21; the product owner decided this approach on 28/11/2026.

| No. | Criterion | Result | Evidence | How the SRS handles it |
|---|---|---|---|---|
| 1 | Input status | Missing | The overview BRD version 0.4 and BRD-00 to 08 version 0.2 are all drafts, section 14 not yet approved. The product's own process requires the BRD to be Signed before the SRS is written | Write the SRS as a draft; Open item 49. The product owner signed off the BRD set on 28/11/2026 and set the rule of obtaining signatures before creating the next stage's documents |
| 2 | Order of stage 6 | Conflict | BRD-06 section 1: test case generation runs right after the SRS is signed. BR-COR-01: a stage opens only when the gates of all immediately preceding stages are Signed, i.e. gate 5 | Split stage 6 into two parts, add BR-COR-25; Open item 51. The product owner decided this approach on 28/11/2026 |
| 3 | Order of gate 7, gate 8 and REL | Conflict | Diagram 6.1 of the overview BRD: gate 7 before stage 8. BRD-08 section 1: stage 8 documents must be Signed before go-live, and the go-live checklist takes its status from gate 8. BRD-07 step 9: REL is created after gate 7 is Signed. Yet CHK-S8-04 and CHK-S8-06 need REL | Stage 8 in parallel with stage 7; gate 8 before gate 7; REL has a Planned state; Open item 50. The product owner decided this approach on 28/11/2026 |
| 4 | Phase for recording time and cost | Conflict | BRQ-COR-13 and BRQ-COR-56 are in Phase 3. Section 5.3 of the overview BRD: Phase 1 measures baseline figures for BO-06 (time, cost) | Record data from Phase 1, report in Phase 3; Open item 52. The product owner decided this approach on 28/11/2026 |
| 5 | Referenced version | Minor inconsistency | BRD-01 section 10 names the overview BRD version 0.3 as the reference answer; the current version is 0.4 | No impact on the SRS; BRD-01 should be corrected |
| 6 | High-level requirement traceability | Missing | BRQ-S7-05 (blocking condition of gate 7) has no detailed requirement in BRD-07 naming it in the "Parent" column; the content is in CHK-S7-02, 04, 05, 07 | FR-S7-21 traces directly to BRQ-S7-05; a detailed BRQ should be added to BRD-07 |
| 7 | Measurable objectives | Passed | BO-01 to BO-08 have indicators; where thresholds are not yet set, the method for setting them is stated | Kept unchanged |
| 8 | In and out of scope | Passed | Section 5 of the overview BRD; section 1 of each detailed BRD | Section 2 |
| 9 | Requirements with code, priority, phase | Passed | 41 high-level BRQs, 153 detailed BRQs, each BRQ has a parent, priority and phase | Each FR records its source BRQ |
| 10 | Business rules | Passed | 61 BRs in WHEN, THEN, EXCEPTION form | Codes kept; formulas and numeric examples added (BR-COR-21 to 24) |
| 11 | Non-functional | Missing figures | Section 8 of the overview BRD states that figures will be decided in the SRS | Section 7; Open items 25, 26, 33 |
| 12 | Data | Missing | The BRD states concepts but not attributes | Section 6 and section 6 of each detailed SRS |
| 13 | Acceptance criteria | Passed | Section 9 of each detailed BRD, in the form of seeded errors and expected violation counts | Turned into acceptance criteria with FR and CHK codes |
