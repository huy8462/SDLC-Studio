---
sdlc: 1
id: BRD-SDLC-STUDIO
type: BRD
stage: 1
title: SDLC Studio project overview BRD
language: en
version: "1.2"
translationOf: BRD-SDLC-STUDIO
sourceHashes:
  "1": c4835882d14b1d85bb8e6b738e9bd9a662d6943fc2049f0f5ed5faaef76776c1
  "2": 210536cff2d523a89add36014a2e39ab3d4a40dee955c47ca493f2bbc38dfd94
  "3": 07a7a76990b1b175197c76bec26a241b5e92a5964f5ce3cf2abacc607903d04d
  "4": 8754f269b8d76ded6efffa6a36cd2d52bb8ecd57f1d9fccf844f2cf19d5fe54b
  "5": e435b899de5ca0ca5dee66922dcb2af7501f3260aabaef20d2a47375f0dcad06
  "6": f663af804e9f40bcb574667af8d3e9c4d1f2602ada665ee82c44502491343479
  "7": 389a697144501ea7f22e101045c5a38c4e34cdaa5b8dfaa7e51bc9995baa0428
  "8": 4d4fdd109da9b014f72af87949e8d07911cd76246e33550e9aa6b33397df8c23
  "9": 8ed997cbd8b6bd846ae57a88a7df628c187d08d402428c35897c5dd864974dc1
  "10": 9209b9acf1f4d7ec12d44a61f8fa2d03d10a72165af709bfdae40add96fd2875
  "11": 0f4459bdf09ffb34c539df8618857d30654e29bfeea326ed80b20d6ca170233e
  "12": 4014db533d641fb2847b21e596020e680e33caba6d681b82f8a8295ef66aec39
  "13": 0275cd03e3a04468e4d1862dfe375ca568ca9bc44540e0e2c3acec0be3a676ca
  "14": 475f12b7bb87b8e827103dfdbe8729b013faa80238df12ce1eacd9042387fd3b
  bang-ghi-nhan-thay-doi: 229679fb3a82699f00cf993db3c323a47012988394d9577d56c1c931cb73e0f1
  cach-doc-tai-lieu: 1f7dfe701a19a131bb9784040e96d2aaf135da39341cb21040882b01a3d62e77
  phu-luc-a.-ma-tran-do-phu-8-giai-doan-cua-cac-du-an-tham-chieu: a06ee414fa6332d0ba960a1319fbbc62e6f1e3604f0acf6433f349f0f8680402
  phu-luc-b.-nguon-tham-khao: 487644ecacf9c79f3de3d7f52aeb95d6ae46a501bc6ee0d661d7ff65408828f0
---
# SDLC Studio project overview BRD

Business Requirement Document

| Attribute | Value |
|---|---|
| Document code | BRD-SDLC-STUDIO |
| Version | 1.2 |
| Status | Approved. Signed off by the product owner on 29/11/2026. Version 1.1 per change request no. 8 (content fixes for traceability violations), approved by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Product owner | Huy |
| Author | Claude, at the request of the product owner |
| Input documents | The product owner's project initiation request of 28/11/2026; [Research and advice on building SDLC Studio](https://claude.ai/artifact/L1hGz7LAPoUc4Rm9uPnM2t) (GitHub survey of 28/11/2026) |
| Next document | SDLC Studio SRS (not yet created) |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version | Project initiation | 0.1 |
| 0.1 | 28/11/2026 | Sections 1, 3, 4.2, 5, 7.1, 8, 9, 10, 11, 13 | Brought the product owner's 13 decisions into the document. Major changes: the web platform is built from the start instead of in phase 4 (BRQ-COR-15, NFR-03, section 5.3); the first phase supports only Claude models (BO-08, BRQ-COR-12); generated documents are bilingual Vietnamese and English (added BRQ-COR-16, revised NFR-05); fully open source (added NFR-08); the template set is built in-house; a one-person team. Added RR-09, RR-10, GD-06 and Open items 14 to 18 | The product owner answered the 13 open items of version 0.1 | 0.2 |
| 0.2 | 28/11/2026 | Sections 1, 4.2, 8, 9, 10, 13 | Changed the first target user from bank project teams to the product owner themself (section 4.2, decisions 1, 13); stated that only Claude is used, by subscription or API (BRQ-COR-12, NFR-01, decision 9); changed GD-06 to cover subscription plan terms; closed Open item 18; revised the recommendation of Open item 17 | The product owner re-answered 4 points; the later answer replaces the earlier one on point 1 | 0.3 |
| 0.3 | 28/11/2026 | Sections 1, 5.2, 5.3, 8, 9.2, 13 | Turned Open items 14 and 17 into decisions: the sample project is SDLC Studio itself; the web platform is self-installed by the user and runs first on the product owner's machine. Removed the pending-confirmation notes in NFR-03 and section 5.2 | The product owner confirmed two assumptions of the detailed BRD set | 0.4 |
| 0.4 | 29/11/2026 | Front page, reading guide, section 14 | Recorded the product owner's approval of the document. Content unchanged from version 0.4 | The product owner signed off the BRD set | 1.0 |
| 1.0 | 29/11/2026 | Non-functional requirements section (table NFR-01 to 08) | Added a "Source" column linking NFR-01 to 08 to a BRQ or BO | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 1.1 |
| 1.1 | 30/11/2026 | BRQ-COR-09, BRQ-COR-14, BRQ-COR-15 | The Phase column is now a single number (1, 0, 0); the phase note moved into the statement | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 1.2 |

## How to read this document

The document uses three information states, following the convention of the SRS skill set in use:

- No note: content taken directly from the product owner's request, treated as confirmed.
- "(proposed)": content proposed by the author based on research findings, not yet confirmed by the product owner.
- "(pending confirmation, Open item n)": content that depends on a decision still open, listed in section 13.

From version 1.0, the product owner has approved the entire document, so content marked "(proposed)" is accepted as input to the SRS. The "(proposed)" note is kept to show which content was proposed by the author and which came from the product owner. The two remaining open items in section 13.2 (Open items 15 and 16) do not block the SRS. Every change after version 1.0 must be recorded in the change log.

---

## 1. Executive summary

SDLC Studio is a toolset that uses AI agents to carry out the full software development life cycle across 8 stages, from market research and the BRD to operations documents and the user guide. The product owner's goal is to build a complete SDLC Studio system that ranks number 1 in the world.

A survey of more than 40 GitHub projects on 28/11/2026 shows that no open-source project yet covers all 8 stages with output that is a document set fit for enterprise sign-off. The market focuses on the segment from requirements to code (stages 2 to 5). Market research and the BRD, UI/UX, UAT, go-live and operations documents are almost untouched. The gap lies in documents, traceability and control, not in the ability to write code.

Product direction after the product owner settled the 13 open items of version 0.1:

1. The first target user is the product owner themself. Software project teams in banks and tightly controlled organisations are the next user group and the positioning category.
2. The product is a web platform from the start, not a skill set and CLI first.
3. Keep the name SDLC Studio. Fully open source.
4. "Number 1 in the world" means number 1 in the category of full-lifecycle SDLC with enterprise-grade documents for tightly controlled industries; measured by the coverage matrix and the evaluation suite.
5. Use only the Claude AI model, by subscription or API. Generated documents are bilingual Vietnamese and English from the start. The template set is built by the project.
6. The delivery team is one person.

Direction still in the (proposed) state: do not build a coding agent, but focus on four capabilities no one yet delivers in full: a document graph with traceability from the BRD to the release, a skill set covering all 8 stages, quality gates checked by machine with human sign-off, and Word, Excel and HTML exports based on templates.

The document sets out 8 business objectives (BO-01 to BO-08), 41 high-level business requirements, a scope in 5 phases, 15 settled decisions and 2 remaining open items (Open items 15 and 16). The point the product owner should note most is risk RR-09: a scope of 8 stages plus a web platform from the start, with a one-person team.

## 2. Context and opportunity

### 2.1. The product owner's initiation request

The product owner requested a complete SDLC Studio with 8 stages:

| Stage | Content | Main documents and deliverables |
|---|---|---|
| 1 | Market and product research | BRD |
| 2 | Business analysis | SRS |
| 3 | Technical assessment | TSD (Techspec document), DDD (Detail design document) |
| 4 | UI/UX design | UI design, prototype |
| 5 | Programming | Backend, frontend, integration, API, database |
| 6 | Testing | Test cases, SIT and UAT results |
| 7 | Infrastructure preparation and production release | Infrastructure, performance test results, pentest, release |
| 8 | Post-deployment documents | Operations documents, user guide |

### 2.2. Business problems to solve

The problems below are drawn from the market survey and from the characteristics of software projects in tightly controlled organisations (proposed; the product owner needs to confirm whether they match the reality of the target team):

| Code | Problem | Consequence |
|---|---|---|
| VD-01 | Each stage uses its own tool and format, with no shared document model | Output of an earlier stage does not constrain the next one; information has to be re-entered by hand |
| VD-02 | No chain of codes links business objectives, requirements, screens, APIs, test cases, defects, releases and user guide sections | No way to answer which requirement is untested or which defect belongs to which requirement |
| VD-03 | When the BRD or SRS changes, there is no way to determine which documents, test cases and user guide sections must be updated | Documents drift apart and drift away from the code |
| VD-04 | Current AI tools generate Markdown for agents to read; they do not generate BRD, SRS, TSD, DDD in Word or Excel templates for the business to sign | The organisation still has to rewrite the official documents by hand |
| VD-05 | Current AI tools lack control gates and sign-off records in the stages outside programming | Not enough evidence for audit and the change board |
| VD-06 | The start of the life cycle (market, business case) and its end (go-live, operations, user guide) have almost no supporting tools | Both ends of the life cycle are done fully by hand |

### 2.3. Market research findings

Figures are taken from GitHub on 28/11/2026; details and sources are in the input research document. Coverage is assessed from each project's README and documentation; the tools have not been trial-run.

| Group | Representatives (stars) | Strengths | Limits against the 8-stage goal |
|---|---|---|---|
| Spec-driven | spec-kit (152,562), OpenSpec (75,939), BMAD-METHOD (55,856), AWS AI-DLC (6,289) | Lightweight, installed into the repo, large community, runs on many tools | Specs written for agents to read; no identifiers or cross-document traceability; stops at code and unit tests |
| Skill and role libraries | superpowers (328,787), gstack (142,851), agency-agents (170,824) | Broad role coverage, easy to install | Skills do not share a document model; gstack itself reports a test of 58/100 bugs fixed with gstack versus 61/99 without it |
| Autonomous agents | OpenHands (94,492), cline (71,966), MetaGPT (71,508), ChatDev (34,894) | Strong code execution layer | Documents are a by-product, no approval gates; MetaGPT has had no commits since 01/2026, ChatDev has changed direction |
| Governance and evidence | chainloop (618), apexyard (553), ai-sdlc (457), DarrenBenson/sdlc-studio (28) | Control gates, reviewers, records in git | Focused on the code and release loop; BRD, SRS, UI/UX, UAT and operations are thin; small community |
| Single-stage specialists | penpot (62,860), playwright-mcp (40,239), agentic-qe (537) | Deep within their own scope, ready to integrate | Unaware of the source requirements; results are not linked back to requirements |

Conclusions used for the BRD:

- Of the 11 projects scored for coverage, only stage 5 is fully covered by every project. The other seven stages are only partly touched or left empty.
- The "one prompt produces the whole software" model has stalled. The growing direction is humans approving at gates while agents do the work in between.
- Adding roles for agents does not raise the code fix rate. The value lies in process and evidence.
- A project with the same name already exists: DarrenBenson/sdlc-studio (version 6.5.0, with the site sdlc-studio.com).

### 2.4. Current state and existing assets

- The huy8462/SDLC-Studio repo has no source code yet. This document is the first content of the repo. There are no technical constraints from legacy code.
- The existing asset is the product owner's skill set for writing SRS to a bank template: code conventions for FR, BR, NFR, UC, SCR, API, ERR; screen specifications; API specifications; traceability; test case generation; change management; DOCX and HTML export. This set covers nearly all of stage 2 and part of stage 6.

## 3. Vision and business objectives

### 3.1. Vision

In the product owner's words: build a complete SDLC Studio system, number 1 in the world, covering all 8 stages of the software development life cycle.

Positioning statement (the product owner chose option A of point 4): SDLC Studio is the leading toolset in the category of full-lifecycle SDLC carried out by AI agents, with enterprise-grade documents that are traceable and signed off, serving first and foremost tightly controlled organisations such as banks. Surpassing projects with more than 100,000 stars in popularity is not a goal of the first stage.

### 3.2. Business objectives

All objectives and metrics below are in the (proposed) state. Where there is no basis yet for a threshold, it is stated as pending; no number is invented.

<!-- sdlc:table declares=BO -->
| Code | Objective | Metric | Threshold |
|---|---|---|---|
| BO-01 | Cover all 8 SDLC stages in one toolset | Number of stages in which a sample project passes that stage's gate | 8 out of 8 |
| BO-02 | Each stage's documents are fit for human sign-off and exported in the organisation's templates | Number of document types in section 2.1 that can be exported to DOCX, XLSX or HTML from templates; rate of documents passing the gate on first submission | All document types in section 2.1; first-pass gate rate: measured on the sample project in phase 1, then the threshold is set |
| BO-03 | Traceability across the life cycle from business objectives to the release and the user guide | Rate of BOs with an FR, FRs with a test case, SCRs with a user guide section; number of orphan codes | 100 % at each gate; 0 orphan codes |
| BO-04 | Every stage transition is controlled and has auditable evidence | Rate of gates with machine-check results and sign-off records stored in the repo; number of gate passes while machine checks have not passed | 100 %; 0 times |
| BO-05 | Requirement changes are impact-analysed across all documents | Rate of affected documents, test cases and user guide sections correctly listed, measured on the evaluation suite | Measured on the sample project in phase 1, then the threshold is set |
| BO-06 | Shorten time and reduce escaped defects compared with the target team's current way of working | Time and cost from approved BRD to approved SRS, then to the release; number of defects escaping from SIT to UAT and from UAT to production | Measured on the sample project in phase 1, then the threshold is set |
| BO-07 | Lead the category positioned in section 3.1 | 8-stage coverage matrix compared with the projects in section 2.3; results on a fixed evaluation suite, published with the repo | Full coverage in all 8 stages; evaluation suite results published with the repo |
| BO-08 | Run on the Claude AI model by subscription or API; the model is a configuration parameter so skills need not be rewritten if support is extended later | Number of stages that run on Claude; the model and the agent tool are configuration parameters, not part of the skill content | 8 out of 8 stages run on Claude; no plan yet to support a second provider |

## 4. Stakeholders and users

### 4.1. Stakeholders

| Stakeholder | Role with SDLC Studio | Main concerns |
|---|---|---|
| Product owner | Decides scope and priorities, signs the BRD | Vision, roadmap, differentiation from competitors |
| Business unit | Signs the BRD, SRS and UAT of projects that use SDLC Studio | Readable documents, correct templates, correct terminology |
| Business analyst (BA) | Uses stages 1, 2 | SRS quality, traceability, change management |
| Architect | Uses stage 3, signs the TSD and DDD | Requirements can be mapped to components; consistent API specifications |
| UI/UX designer | Uses stage 4 | Screens linked back to requirements; clickable prototypes |
| Technical lead, developers | Use stage 5 | Keep the coding agent already in use; PRs linked back to requirements |
| Test lead | Uses stage 6 | Test coverage by requirement; defect log tied to requirements |
| Operations, DevOps | Use stages 7, 8 | Go-live checklist, rollback, runbook |
| Information security | Signs at stages 3, 7 | Data sent to the model; security review results; pentest authorisation letter |
| Change board, internal audit | Receive the evidence package | Who approved, what was approved, where the evidence is |
| Open-source community | Users and contributors; the project is fully open source | Easy installation, clear documentation, licence |

### 4.2. First target user

The product owner has chosen: the first target user is the product owner themself. This decision replaces the "bank project team" choice in version 0.2.

Consequences for the document:

- In the early phases, one person holds every using and signing role in section 4.1. The system still records sign-offs per role so nothing has to be redone when there are multiple users.
- The product must first run for one person on that person's machine, without requiring an organisation's approval process.
- Project teams in banks and tightly controlled organisations are the next user group (proposed), matching the positioning category in section 3.1. The open-source community is reached by making the source fully open.

## 5. Scope

### 5.1. In scope

1. Eight stage packs according to section 2.1. Each pack contains agent skills, document templates, check gates and examples.
2. Shared core: a unified identifier system, a document model stored in git, a traceability check command, and DOCX, XLSX, HTML exporters.
3. Stage transition gates: automated machine checks, review by an independent agent, human sign-off records.
4. Change request management with impact analysis.
5. Add-on business domain packs, the first being the banking pack, bilingual Vietnamese and English, using the template set built by the project.
6. An evaluation suite of sample projects to measure quality between versions.
7. The web platform is the main product interface from the first phase: project management, document authoring and viewing, gate status, sign-off, traceability matrix, change requests.

### 5.2. Out of scope

| Item | Reason |
|---|---|
| Building our own coding agent or AI model | The market already has strong agents; the gstack test shows that wrapping extra roles does not improve code results (proposed) |
| Replacing project management, source control, CI/CD, design, load testing or security scanning tools | SDLC Studio integrates and orchestrates these tools; it does not rewrite them |
| Pentesting systems that do not belong to the user's organisation or without an authorisation letter | Legal and ethical requirement; the authorisation letter is an entry condition of stage 7 |
| A centrally hosted service (SaaS) operated by the project for multiple organisations | The project is fully open source with a one-person team; users install the platform themselves per decision 17 |
| Automatic sign-off on behalf of humans | Contrary to objective BO-04 |

### 5.3. Scope by phase

The phase order is in the (proposed) state, reordered after the decision to build the web platform from the start: each phase delivers both the processing and the web screens of the stages in that phase. The delivery team is one person; there is no timeline or budget yet (pending confirmation, Open item 15). Each phase ends when the sample project runs through to that phase's gate on the web platform.

| Phase | Content | Phase exit condition |
|---|---|---|
| Phase 0. Foundation | Settle Open item 16; core code system, document model, traceability check command; web platform skeleton (sign-in, project management, document viewing); in-house templates for BRD and SRS; bring the existing SRS skill set into the repo | A sample project can be created on the web; the traceability check command correctly reports the seeded orphan codes |
| Phase 1. Requirements | Stage 1 (market, BRD) and stage 2 (SRS) on the web; bilingual document generation; DOCX, XLSX, HTML exporters; gates and sign-off on the web; baseline measurements for BO-02, BO-05, BO-06 | The sample project has a BRD and SRS that pass their gates, BO-to-FR traceability reaches 100 %; baseline data exists to set thresholds |
| Phase 2. Design | Stage 3 (TSD, DDD) and stage 4 (UI/UX, prototype); test case generation from the SRS | Every FR and NFR is mapped to a component; every SCR has a prototype |
| Phase 3. Build and test | Stage 5 (integration with existing coding agents) and stage 6 (SIT, UAT, defect log, acceptance record) | The sample project passes UAT, every defect carries a requirement code |
| Phase 4. Release and operations | Stages 7 and 8; full change management; risk-based control | The sample project has a go-live evidence package, runbook and user guide; one change request runs through the full chain |

## 6. Business process overview

### 6.1. The 8-stage flow and gates

Each stage has three fixed steps (proposed): the agent drafts, the machine checks, a person signs. The review agent is a different session from the drafting agent. Only deterministic checks may block; AI model comments only flag items for the reviewer.

```mermaid
flowchart LR
    G1[S1 Market, BRD] --> C1{Gate 1}
    C1 --> G2[S2 SRS] --> C2{Gate 2}
    C2 --> G3[S3 TSD, DDD] --> C3{Gate 3}
    C2 --> G4[S4 UI/UX, prototype] --> C4{Gate 4}
    C3 --> G5[S5 Programming]
    C4 --> G5
    G5 --> C5{Gate 5}
    C5 --> G6[S6 Test cases, SIT, UAT] --> C6{Gate 6}
    C6 --> G7[S7 Infrastructure, performance, pentest, go-live] --> C7{Gate 7}
    C7 --> G8[S8 Operations, user guide] --> C8{Gate 8}
```

Inside each gate:

```mermaid
flowchart LR
    A[Agent drafts the document] --> B[Machine check: traceability, format, rules]
    B -- Fail --> A
    B -- Pass --> C[Independent review agent flags items]
    C --> D[Authorised person signs off]
    D -- Return --> A
    D -- Approve --> E[Store sign-off record, open next stage]
```

### 6.2. Traceability chain

```mermaid
flowchart LR
    BO[BO business objective] --> BRQ[BRQ business requirement] --> FR[FR, NFR]
    FR --> BR[BR business rule]
    FR --> SCR[SCR screen]
    FR --> API[API]
    BR --> TC[TC test case]
    SCR --> TC
    API --> TC
    TC --> DEF[DEF defect]
    TC --> REL[REL release]
    SCR --> HD[User guide section]
    REL --> OPS[Runbook, release notes]
```

### 6.3. Change request flow

1. The user records a change request (CR) pointing to the changed code, for example a BO or an FR.
2. SDLC Studio walks the traceability chain and lists every document, test case and user guide section linked to that code.
3. An authorised person approves the impact scope.
4. The agent updates the listed documents. The related gates are reopened and signed again.
5. Each document's change log is updated with the CR code.

## 7. High-level business requirements

Business requirement codes use the form BRQ-<GROUP>-nn (agreed by the product owner). The COR group is cross-cutting capabilities; S1 to S8 are the 8 stages. Priority uses three values: Mandatory, Should have, Optional. The entire table is in the (proposed) state.

### 7.1. Cross-cutting capabilities

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | BO | Priority | Phase |
|---|---|---|---|---|
| BRQ-COR-01 | The system uses one unified identifier system for all documents of the 8 stages: BO, BRQ, FR, BR, NFR, UC, SCR, API, ERR, TC, DEF, REL, CR. Codes are unique, never reused, and do not change when content is edited | BO-03 | Mandatory | 0 |
| BRQ-COR-02 | The system stores document content as structured text files in the project's git repo. The commit history is the change history of the documents | BO-03, BO-04 | Mandatory | 0 |
| BRQ-COR-03 | The system has a traceability check command that reads the whole repo and reports: duplicate codes, orphan codes, codes referenced but not defined, coverage rates between the layers in section 6.2. The command returns a non-zero exit code when there are violations | BO-03 | Mandatory | 0 |
| BRQ-COR-04 | The system generates a traceability matrix from BO to REL and user guide sections, exported to XLSX and HTML | BO-03 | Mandatory | 1 |
| BRQ-COR-05 | Each stage has a gate made of a machine-run checklist. The next stage may be opened only when every check of the previous gate passes and a sign-off record exists | BO-04 | Mandatory | 1 |
| BRQ-COR-06 | The system records a sign-off record for each gate containing: signer, role, time, signed document version, machine-check result at the time of signing. The record is stored in the repo | BO-04 | Mandatory | 1 |
| BRQ-COR-07 | Documents drafted by an agent are reviewed by a different agent session before being submitted to the signer. Review results only flag items; they neither block nor approve on their own | BO-04 | Mandatory | 1 |
| BRQ-COR-08 | The system exports documents to DOCX, XLSX, HTML in the organisation's templates from a single content source. Exports must not be edited by hand; to change them, edit the source and export again | BO-02 | Mandatory | 1 |
| BRQ-COR-09 | The system manages change requests according to the flow in section 6.3, including impact analysis on the traceability chain and reopening related gates; phase 1 has a minimal version for the SRS, phase 4 covers all 8 stages | BO-05 | Mandatory | 1 |
| BRQ-COR-10 | The system allows the control level to be configured by the project's risk level: the number of mandatory gates and the number of signers vary with the risk level | BO-04 | Should have | 4 |
| BRQ-COR-11 | Templates, terminology and compliance checklists of each industry are packaged as add-on domain packs, separate from the core. The first pack is the banking pack, using the template set built by the project, not the internal templates of any specific organisation | BO-02, BO-07 | Mandatory | 1 |
| BRQ-COR-12 | The system runs all 8 stages on the Claude AI model and uses only Claude. The user chooses one of two connection methods: a Claude subscription account or a Claude API key. The model and connection method are configuration parameters, separate from skill content | BO-08 | Mandatory | 1 |
| BRQ-COR-13 | The system records AI model usage time and cost per stage of each project, and includes them in reports | BO-06 | Should have | 3 |
| BRQ-COR-14 | The system has a fixed evaluation suite of sample projects with answer keys, used to compare skill versions and AI models; it starts in phase 0 and expands in every phase | BO-07 | Mandatory | 0 |
| BRQ-COR-15 | The system is a web platform. On the web, users: create and manage projects, run each stage's agents, author and view documents, view gate results, sign off, view the traceability matrix, record and track change requests; skeleton in phase 0, expanded in every phase | BO-01, BO-04 | Mandatory | 0 |
| BRQ-COR-16 | The system generates each document in two languages, Vietnamese and English. Both versions share identifiers and the same version number; the gate blocks when the two versions differ in codes or versions | BO-02, BO-07 | Mandatory | 1 |

### 7.2. Stage 1: market research, BRD

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | BO | Priority | Phase |
|---|---|---|---|---|
| BRQ-S1-01 | The system supports producing market research and competitor analysis reports, in which every figure has an accessible source and a retrieval date | BO-01, BO-02 | Mandatory | 1 |
| BRQ-S1-02 | The system supports drafting the BRD from a template, including business objectives coded BO, each with a metric | BO-01, BO-02, BO-03 | Mandatory | 1 |
| BRQ-S1-03 | Gate 1 blocks when: there is a figure without a source, a BO without a metric, or a section left empty. Unconfirmed content must carry a state and appear in the open item list | BO-04 | Mandatory | 1 |

### 7.3. Stage 2: business analysis, SRS

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | BO | Priority | Phase |
|---|---|---|---|---|
| BRQ-S2-01 | The system supports drafting the SRS from a template based on the approved BRD, including processes, use cases, functional requirements, business rules, non-functional requirements, screen specifications and API specifications. Reuses the existing SRS skill set | BO-01, BO-02 | Mandatory | 1 |
| BRQ-S2-02 | Gate 2 blocks when: there is a BO without an FR, duplicate or missing codes, words from the vague-word list, an NFR without a measurable target, or a numeric example that does not recompute correctly | BO-03, BO-04 | Mandatory | 1 |

### 7.4. Stage 3: technical assessment, TSD, DDD

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | BO | Priority | Phase |
|---|---|---|---|---|
| BRQ-S3-01 | The system supports drafting the TSD (architecture, architecture decisions, technology choices) and the DDD (data model, detailed API specifications, sequence diagrams, state diagrams) from the approved SRS | BO-01, BO-02 | Mandatory | 2 |
| BRQ-S3-02 | The system supports building a threat model for the proposed architecture | BO-04 | Should have | 2 |
| BRQ-S3-03 | Gate 3 blocks when: there is an FR or NFR not mapped to a component, or the detailed API specification does not match the SRS API specification | BO-03, BO-04 | Mandatory | 2 |

### 7.5. Stage 4: UI/UX design, prototype

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | BO | Priority | Phase |
|---|---|---|---|---|
| BRQ-S4-01 | The system supports creating a UI style guide, wireframes and clickable prototypes for each SCR screen of the SRS | BO-01, BO-02 | Mandatory | 2 |
| BRQ-S4-02 | Gate 4 blocks when: there is an SCR without a prototype, a prototype not linked back to an FR, or an accessibility check failure against the chosen criteria set | BO-03, BO-04 | Mandatory | 2 |

### 7.6. Stage 5: programming

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | BO | Priority | Phase |
|---|---|---|---|---|
| BRQ-S5-01 | The system turns approved design documents into a work plan for an existing coding agent, each task carrying the related FR code | BO-01, BO-03 | Mandatory | 3 |
| BRQ-S5-02 | Every source code change (backend, frontend, integration, API, database) traces back to at least one FR or DEF code | BO-03 | Mandatory | 3 |
| BRQ-S5-03 | Gate 5 blocks when: build, unit tests or coding standard checks fail; code scanning finds high-severity vulnerabilities or secrets; API contract checks do not match the DDD specification | BO-04 | Mandatory | 3 |

### 7.7. Stage 6: test cases, SIT, UAT

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | BO | Priority | Phase |
|---|---|---|---|---|
| BRQ-S6-01 | The system generates test cases from the business rules, screens and APIs of the SRS, each test case carrying the source requirement code | BO-01, BO-03 | Mandatory | 2 |
| BRQ-S6-02 | The system supports automating and running SIT for the UI and APIs, recording results per test case | BO-01 | Mandatory | 3 |
| BRQ-S6-03 | The system supports UAT: UAT scenarios, a defect log in which each defect carries a DEF code and a requirement code, and an acceptance record for the business to sign | BO-01, BO-02, BO-04 | Mandatory | 3 |
| BRQ-S6-04 | Gate 6 blocks when: there is an FR or BR without a test case, SIT still has open critical defects, or a defect is not tied to a requirement code | BO-03, BO-04 | Mandatory | 3 |

### 7.8. Stage 7: infrastructure, performance test, pentest, go-live

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | BO | Priority | Phase |
|---|---|---|---|---|
| BRQ-S7-01 | The system supports writing infrastructure as code and CI/CD pipelines for the project's environments | BO-01 | Mandatory | 4 |
| BRQ-S7-02 | The system supports performance testing and checks the results against each performance NFR of the SRS | BO-01, BO-03 | Mandatory | 4 |
| BRQ-S7-03 | The system supports security review and pentesting, performed only after an authorisation letter from the organisation that owns the system has been recorded | BO-01, BO-04 | Mandatory | 4 |
| BRQ-S7-04 | The system produces the go-live checklist, the rollback plan and the evidence package for the change board | BO-02, BO-04 | Mandatory | 4 |
| BRQ-S7-05 | Gate 7 blocks when: a performance NFR misses its threshold, high-severity vulnerabilities remain unresolved, there is no rollback rehearsal record, or the evidence package is missing items | BO-04 | Mandatory | 4 |

### 7.9. Stage 8: operations documents, user guide

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | BO | Priority | Phase |
|---|---|---|---|---|
| BRQ-S8-01 | The system supports drafting operations documents: runbook, incident handling procedure, release notes | BO-01, BO-02 | Mandatory | 4 |
| BRQ-S8-02 | The system supports drafting the user guide per SCR screen, with screenshots taken from the released build | BO-01, BO-02, BO-03 | Mandatory | 4 |
| BRQ-S8-03 | Gate 8 blocks when: there is an SCR without a user guide section, an operations alert without handling steps, or a screenshot not from the released build | BO-03, BO-04 | Mandatory | 4 |

## 8. Non-functional requirements and business-level constraints

All in the (proposed) state. Specific figures will be settled in the SRS.

<!-- sdlc:table declares=NFR -->
| Code | Requirement | Verification method | Source |
|---|---|---|---|
| NFR-01 | Project data is sent only to AI models approved by the using organisation. The model list is a configuration parameter and contains only Claude models, connected by subscription or API. Credentials and API keys are not stored in the repo | Configuration review; inspection of model call logs | BRQ-COR-12 |
| NFR-02 | The evaluation suite, examples and guidance documents use only sample data and contain no real customer or internal data | Repo review before each release | BRQ-COR-14 |
| NFR-03 | The web platform can be installed in the using organisation's infrastructure and does not depend on any service operated by the SDLC Studio project. The first installation runs on the product owner's machine | Install on a clean environment following the installation guide and run the sample project | BRQ-COR-15 |
| NFR-04 | Every gate can run in CI and returns exit code 0 on pass and non-zero on fail | Run the gates in CI on the sample project | BRQ-COR-05 |
| NFR-05 | Generated documents are bilingual Vietnamese and English from phase 1. Each language consistently uses the domain pack's glossary; the glossary has a Vietnamese and English pair for each term. The web interface is available in two languages | Review against the glossary; check code and version mismatches between the two versions | BRQ-COR-16 |
| NFR-06 | Every sign-off record and gate result can be retrieved from the repo history by project code, gate code and document version | Trial retrieval on the sample project | BRQ-COR-06 |
| NFR-07 | Third-party source code and components are reused only when their licence permits; for projects whose licence is not on the standard list, the LICENSE file must be read before use | Component inventory with licences in the repo | BO-07 |
| NFR-08 | All source code, skills, templates and the evaluation suite of SDLC Studio are released under an open-source licence (specific licence pending confirmation, Open item 16) | LICENSE file in the repo; repo review confirms it contains no internal documents of any organisation | BO-07 |

## 9. Assumptions, constraints and dependencies

### 9.1. Assumptions

| Code | Assumption | If false |
|---|---|---|
| GD-02 | The target team already uses, or is allowed to use, at least one coding agent and has a git repo | An item to roll out the base tools is needed, or the product form must change |
| GD-03 | The target organisation accepts sign-off records stored in git as valid evidence | Integration with the organisation's sign-off or document management system is needed |
| GD-04 | The existing SRS skill set may be released as open source in this repo after the bank templates are replaced with in-house templates | Stage 2 must be rebuilt from scratch |
| GD-05 | The survey results of 28/11/2026 still hold when the project starts; competitor coverage was scored from READMEs, without trial runs | The closest projects must be re-surveyed and trial-run before the positioning is announced |
| GD-06 | The Claude subscription plan terms permit the usage the web platform needs (running agents from a self-installed web application) | Only the API can be used for the web platform; the terms must be checked when drafting the TSD |

### 9.2. Constraints

- The delivery team is one person. Budget and timeline are not yet defined (Open item 15).
- Fully open source; the specific licence has not been chosen (Open item 16).
- Keep the name "SDLC Studio" despite the clash with the DarrenBenson/sdlc-studio project and the sdlc-studio.com domain.
- Use only the Claude AI model, by subscription or API.
- The first user and the implementer are the same person.
- The sample project is SDLC Studio itself; the web platform is self-installed and runs first on the product owner's machine.

### 9.3. Dependencies

- Third-party coding agents for stage 5.
- Third-party specialist tools for UI design, browser automation, load testing and security scanning.
- The Claude AI model and agent tools running on Claude.
- The template set built by the project for BRD, SRS, TSD, DDD, test cases, UAT records, go-live checklist, runbook and user guide. This is a work item of the project, no longer an external dependency.

## 10. Risks

| Code | Risk | Consequence | Mitigation (proposed) |
|---|---|---|---|
| RR-01 | The 8-stage scope is too broad for a one-person team | No stage is deep enough to use on a real project | Work in vertical slices: one small sample project goes through the whole chain of each phase before expanding |
| RR-02 | The AI model fabricates market figures or regulations | The BRD is wrong at the root, dragging the whole chain with it | Gate 1 requires cited sources; the signer checks the sources |
| RR-03 | Documents drift from the code over time | Traceability loses its value | The traceability check command runs in CI on every source code change |
| RR-04 | The organisation's sensitive data goes into an external AI model | Breach of internal policy | NFR-01, NFR-02; the model is a configuration parameter (BRQ-COR-12) |
| RR-05 | Large projects add similar features | Loss of first-mover advantage | Be compatible with large ecosystems (for example package stage 5 as a spec-kit extension) instead of competing head-on |
| RR-06 | Name clash with an existing project (the product owner decided to keep the name) | Confusion in search; the sdlc-studio.com domain is already taken | Choose a distinct domain and release package name; state the difference clearly in the README |
| RR-07 | AI model cost for all 8 stages exceeds the value delivered | Hard to persuade organisations to adopt | BRQ-COR-13: record cost per stage to have comparison data |
| RR-08 | Signers sign as a formality without reading; in the early phases the author and the signer are the same person | Gates lose their effect despite having all signatures | Machine checks block before reaching the signer; the independent review agent flags the points that need reading |
| RR-09 | Building the web platform from the start while the document model is not yet stable, with a one-person team | Effort goes into the web UI and infrastructure; the differentiating part (traceability, gates, the 7 stages outside programming) slows down; screens must be redone when the document model changes | Keep the core separate from the UI; phase 0 builds only a minimal web skeleton; each phase builds only the screens for its own stages |
| RR-10 | Dependence on a single AI model provider | Organisations not allowed to use Claude cannot use the product; changes to price, limits or terms of the subscription plan and API have a direct impact | BRQ-COR-12: the model and connection method are configuration parameters; support both subscription and API; monitor GD-06 |
| RR-11 | Maintaining two language versions of every document | The two versions drift apart; AI model cost and review effort increase | BRQ-COR-16: the gate blocks on code or version mismatch; the signer chooses one version as the original when the meanings differ (proposed) |

## 11. Success and acceptance criteria

The project is considered to meet the BRD's objectives when (proposed):

1. A sample project with screens, APIs and calculation rules goes through all 8 stages on the web platform, passes all 8 gates and has all sign-off records (BO-01, BO-04).
2. The traceability check command on the sample project reports 100 % of BOs with an FR, FRs with a test case, SCRs with a user guide section, and 0 orphan codes (BO-03).
3. Every document type in section 2.1 can be exported using the banking pack's in-house template set, in both Vietnamese and English (BO-02).
4. A change request on the sample project's BRD runs through the full flow in section 6.3 and correctly lists the affected documents according to the evaluation suite's answer key (BO-05).
5. All 8 stages run on the Claude model; the model is changed through configuration without editing skill content (BO-08).
6. The thresholds of BO-02, BO-05, BO-06 are set after measurement on the sample project in phase 1, and are met in later phases.
7. The source code is published under the chosen open-source licence (NFR-08).

## 12. Terms and abbreviations

| Term | Explanation |
|---|---|
| SDLC | Software Development Life Cycle |
| BRD | Business Requirement Document |
| SRS | Software Requirement Specification |
| TSD | Techspec document, technical specification document |
| DDD | Detail design document |
| SIT | System Integration Test |
| UAT | User Acceptance Test |
| HDSD | User guide (Vietnamese abbreviation of "hướng dẫn sử dụng") |
| Agent | An AI program that carries out a sequence of tasks on its own according to instructions |
| Skill | A package of instructions, templates and scripts that lets an agent perform one type of work |
| Gate | A control point between two stages, consisting of machine checks and a signer |
| Machine check | A deterministic check run by script, giving a pass or fail result |
| Traceability | Code-based links between the documents of the stages |
| Orphan code | A code not referenced by any document in the layer above or below |
| Domain pack | A set of templates, terminology and checklists specific to one industry, added on top of the core |
| CR | Change Request |
| BO, BRQ, FR, BR, NFR, UC, SCR, API, ERR, TC, DEF, REL | Codes for business objective, business requirement, functional requirement, business rule, non-functional requirement, use case, screen, API, error code, test case, defect, release |

## 13. Settled decisions and open items

### 13.1. Product owner decisions of 28/11/2026

Numbers 14 and 17 keep the numbers of the corresponding open items in version 0.3.

| No. | Point | Decision | Impact on the document |
|---|---|---|---|
| 1 | First target user | The product owner themself (later answer, replacing the earlier "bank project team" choice) | Sections 4.2, 9.2, RR-08 |
| 2 | Product form | Web platform from the start (differs from the recommendation in version 0.1) | Sections 5.1, 5.3, BRQ-COR-15, NFR-03, RR-09 |
| 3 | Project name | Keep "SDLC Studio" | Section 9.2, RR-06 |
| 4 | Definition of "number 1 in the world" | Number 1 in the positioning category in section 3.1, measured by the coverage matrix and the evaluation suite | Section 3.1, BO-07 |
| 5 | Business model and licence | Fully open source | NFR-08, section 5.2, Open item 16 |
| 6 | Team size | One person | Sections 5.3, 9.2, RR-01, RR-09, Open item 15 |
| 7 | Sample project | Choose a software problem | Decision 14 |
| 8 | Template set | The project builds its own template set | BRQ-COR-11, section 9.3, GD-04 |
| 9 | Agent tool and AI model | Use only Claude, by subscription or API | BO-08, BRQ-COR-12, NFR-01, GD-06, RR-10 |
| 10 | Thresholds and baseline data | Measured on the sample project in phase 1, then the threshold is set | BO-02, BO-05, BO-06, section 5.3 |
| 11 | Language of generated documents | Bilingual Vietnamese and English from the start (differs from the recommendation in version 0.1) | BRQ-COR-16, NFR-05, RR-11 |
| 12 | BRQ codes | Use BRQ-<GROUP>-nn | Section 7 |
| 13 | Signer at each gate | Follows the first target user, so the product owner signs every gate in the early phases; the role list in section 4.1 is the default and is configurable | Section 4.1, BRQ-COR-10 |
| 14 | Specific problem of the sample project | SDLC Studio itself: using the product to build the product | Evaluation suite (BRQ-COR-14), section 5.3, detailed BRD set |
| 17 | Web platform deployment form | Self-installed by the user; runs first on the product owner's machine; documents stored in each project's git repo | NFR-03, section 5.2, BRD-00 |

### 13.2. Remaining open items

These items arise from the decisions above. The level "Blocks SRS" means the SRS cannot be created until the item is settled.

| No. | Open item | Options | Recommendation | Level |
|---|---|---|---|---|
| 15 | Timeline and budget (from point 6) | The product owner provides hours per week and the desired deadline for phase 0 and phase 1 | None | Before planning phase 1 |
| 16 | Specific open-source licence (from point 5) | MIT; Apache-2.0; a copyleft licence such as AGPL-3.0 | Apache-2.0, because it has a patent clause that large organisations usually require; the two closest governance projects (chainloop, ai-sdlc) also use this licence | Before publishing the source code |

## 14. Approval

| Role | Full name | Date | Result |
|---|---|---|---|
| Product owner | Huy | 29/11/2026 | Approved version 1.0 |

## Appendix A. 8-stage coverage matrix of the reference projects

Legend: ● full; ◐ touched but does not produce standard documents for sign-off; ○ none. Assessed from each project's README and documentation on 28/11/2026, without trial runs.

| Project | 1. Market, BRD | 2. SRS | 3. TSD, DDD | 4. UI/UX | 5. Programming | 6. Test, SIT, UAT | 7. Infrastructure, go-live | 8. Operations, user guide |
|---|---|---|---|---|---|---|---|---|
| spec-kit | ◐ | ◐ | ◐ | ○ | ● | ◐ | ○ | ○ |
| OpenSpec | ○ | ◐ | ◐ | ○ | ● | ○ | ○ | ○ |
| BMAD-METHOD | ◐ | ◐ | ◐ | ◐ | ● | ◐ | ○ | ○ |
| AI-DLC | ○ | ◐ | ◐ | ○ | ● | ◐ | ◐ | ○ |
| MetaGPT | ◐ | ◐ | ◐ | ○ | ● | ◐ | ○ | ○ |
| superpowers | ○ | ◐ | ◐ | ○ | ● | ◐ | ○ | ○ |
| gstack | ◐ | ○ | ◐ | ◐ | ● | ◐ | ◐ | ○ |
| konductor | ◐ | ◐ | ◐ | ◐ | ● | ◐ | ◐ | ◐ |
| sdlc-studio (DarrenBenson) | ○ | ◐ | ◐ | ○ | ● | ◐ | ◐ | ○ |
| apexyard | ○ | ◐ | ◐ | ◐ | ● | ◐ | ◐ | ○ |
| pangon/ai-sdlc-framework | ○ | ◐ | ◐ | ○ | ● | ◐ | ◐ | ◐ |
| SDLC Studio (target) | ● | ● | ● | ● | ● | ● | ● | ● |

## Appendix B. References

- The product owner's project initiation request, 28/11/2026.
- [Research and advice on building SDLC Studio](https://claude.ai/artifact/L1hGz7LAPoUc4Rm9uPnM2t): star counts, update dates and licences taken from the GitHub Search API on 28/11/2026; architecture assessments based on the repos' READMEs, read the same day. The list of repos and links is in that document.
- The 58/100 versus 61/99 test: self-reported by the [garrytan/gstack](https://github.com/garrytan/gstack) project in 11/2026.
- Project with the same name: [DarrenBenson/sdlc-studio](https://github.com/DarrenBenson/sdlc-studio).
