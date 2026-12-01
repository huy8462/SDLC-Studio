---
sdlc: 1
id: TSD-SDLC-STUDIO
type: TSD
stage: 3
title: TSD of the SDLC Studio project
language: en
version: "0.8"
translationOf: TSD-SDLC-STUDIO
sourceHashes:
  "1": 146af264b6af64d6b4b99973e9f09608b91fd57c95a6f40eb863b5d19fdd7e39
  "2": 86588dcbded60f24c53ece1e312de5720104dc6cbc0b3ca899d12d39f5d25ca8
  "3": e512b2dc74eb61a60989fb439506a8ee94bb8f88ed5c72f5e61ffc6f04e20ca2
  "4": b36bc2916ee079419a8e5900151bf4737c07348604c2a4ac0c8b433a59c6d68f
  "5": 1d45e79c9fb04754abdcbcb1ecee8aafa123b21d3edabb4bec76d1104bb07405
  "6": 8147ed363f75c9d010cd811f73c2c18affd1569521117aafc738b0e2330f76b6
  "7": c253c1da3e606fb886770e706bc4039fa509943b03cfc7c805f9551bf354f0f4
  "8": eea1455d8f7b0ee8e0cfa9e5b503f3ef35a63c56df83523c6b73e1d620b35ef7
  "9": 6ce79165481b3feb7e1078ffe7782b452f2327e6335d7db912a67240264d2325
  "10": 6e3dd2dc65ffdd5dc5bde8bba146750a499dbb6453eb875f2f7caf63723f82be
  "11": 04c065525204173346cf57858fe555bb4ab687e78f0b5c3caa1dcec969645af3
  "12": 44b6dac581ec796a699cba9a3bb034a70b66c4318c65843e1633eba11a30d43a
  "13": 826ccf144d56de20c119557e6ee2083ce0b2c238cb01ecfdfb9100e47e83d777
  "14": 8efdb65dfbbadfddcc9ba1978118d110a42984d5eed8c45c48c533e3ef4448a3
  bang-ghi-nhan-thay-doi: addd438d2a150d2f6484047023bb2bce3dce58542c8c33f43191a57765a30e05
  cach-doc-tai-lieu: e55b568f5dff362213c698b86bc9ba22cbbe783d4cdac23b2a0d8541f2b9ae5e
---
# TSD of the SDLC Studio project

Technical Specification Document

| Attribute | Value |
|---|---|
| Document code | TSD-SDLC-STUDIO |
| Version | 0.8 |
| Status | Version 0.1 signed on 29/11/2026. Version 0.2 per change request no. 3 (detailed implementation plan in stage 5); the product owner signed the changed part on 29/11/2026. Version 0.3 per change request no. 4 (the five proposals of stage 4); approved by the product owner on 29/11/2026. Version 0.4 records that the product owner settled Open item 33 on 29/11/2026. Version 0.5 per change request no. 5 (license, source package names); approved by the product owner on 29/11/2026. Version 0.6 per change request no. 7 (git commands run with `child_process.execFile`); approved by the product owner on 29/11/2026. Version 0.7 per change request no. 8 (content fixes for traceability violations); approved by the product owner on 29/11/2026 |
| Date created | 29/11/2026 |
| Product owner | Huy |
| Author | Claude, at the request of the product owner |
| Input documents | [SRS overview](../SRS/SRS-SDLC-Studio-tong-quan.vi.md) version 0.2; [SRS-00](../SRS/SRS-00-loi-va-nen-tang-web.vi.md) to [SRS-08](../SRS/SRS-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md), signed 28/11/2026 |
| Child documents | [ADR log](TSD-ADR.vi.md); [Requirement-to-component assignment table](TSD-gan-yeu-cau.vi.md) |
| Next documents | The DDD set in [docs/DDD](../DDD/README.md), prepared in the same batch; UI/UX design (stage 4, not yet prepared) |

## Change log

<!-- sdlc:changelog -->
| Old version | Date of change | Location of change | Description of change | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 29/11/2026 | Whole document | First draft prepared from the signed SRS set | The product owner signed the SRS set and requested the TSD and DDD | 0.1 |
| 0.1 | 29/11/2026 | Section 6 (CMP-25), 8.1, 11, 12.2, 14; ADR log (ADR-023); assignment table | Change request no. 3: CMP-25 also takes the detailed implementation plan, the design coverage table and plan revisions; add ADR-023; assign FR-S5-18 to FR-S5-23 to CMP-25; FR count rises from 213 to 219; record Open item 58. The architecture and the 28 components are unchanged | SRS-05 version 0.2 | 0.2 |
| 0.2 | 29/11/2026 | Section 8 (Mantine), section 11, section 12.2 (Open item 54) | Close Open item 54: the product owner confirmed Mantine; record change request no. 4 on the SRS and DDD | Change request no. 4: the five proposals of stage 4 that the product owner approved when signing stage 4 on 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | Section 12.1 | Open item 33 has been settled by the product owner | The product owner settled Open items 33, 34, 35 on 29/11/2026 | 0.4 |
| 0.4 | 29/11/2026 | Section 2 (row 4), section 6 (CMP-01, CMP-09) | Change request no. 5: settle the Apache-2.0 license (close Open item 16); rename the source package of CMP-01 to `packages/core/docstore` and of CMP-09 to `packages/core/i18n` to match section 4.1 of the DDD overview | The product owner agreed to the proposals in section 12 of the implementation plan when signing on 29/11/2026 | 0.5 |
| 0.5 | 29/11/2026 | Section 7.1, library table (execa row) | State that git commands run with `child_process.execFile` as section 5.2 of DDD-00 specifies; execa is used for Claude Code and tools | Change request no. 7, approved by the product owner on 29/11/2026 | 0.6 |
| 0.6 | 29/11/2026 | Section 6 (component table); section 11 | Add the column "Assigned FRs" copied from section 4 of the assignment table; write "change request no. 4" instead of the CR code | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 0.7 |
| 0.7 | 29/11/2026 | Section 7.1; section 9.2; Open item 55 | Add react-markdown; the install step uses the `sdlc-studio` package; propose closing Open item 55 | Change request no. 12: results of TSK-022 to TSK-033 (Phase 0) | 0.8 |

## How to read this document

The TSD states the architecture, the technologies and the reasons for choosing them. The DDD states the design in enough detail to write code. The TSD structure follows SRS-03: technical constraints, options and comparison table by NFR, ADRs, 3-level architecture diagrams, the CMP list, the technology table, the table assigning FRs and NFRs to CMPs, and the threat model.

Information status follows the convention of the BRD set and the SRS set:

- No note: taken from a decision of the product owner or from the signed SRS set.
- "(proposed)": proposed by the author, not yet confirmed by the product owner. Every technical choice in version 0.1 has this status until the product owner signs.
- "(pending confirmation, Open item n)": depends on an open item in section 12.

The TSD designs the architecture for Phase 0 through Phase 4 and assigns all 219 FRs and 20 NFRs to components, so that the architecture does not have to change in later phases. The level of detail of the DDD by phase is stated in the [README of the DDD set](../DDD/README.md).

---

## 1. General description

### 1.1. Purpose

Settle how SDLC Studio is built: the architecture style, the components and their responsibilities, the technologies with versions and licenses, how each non-functional requirement is met, and the threats with their countermeasures. The document answers the 7 open items that the SRS set assigned to the TSD: Open items 21, 24, 26, 36, 37, 42, 43.

### 1.2. Scope

In scope: the architecture of the self-installed web platform, the command-line interface, the shared core, the 8 stage packages, the domain pack, the evaluation suite; the deployment architecture on the user's machine; the external tools the system calls.

Out of scope: interface design (stage 4); source code (stage 5); the skill and template content of each stage (written in the corresponding Phase); the infrastructure of other projects that use SDLC Studio.

### 1.3. Key conclusions

| Question | Conclusion (proposed) | ADR |
|---|---|---|
| Architecture style | A modular monolith running on the user's machine; the core is a library; web and command line are two shells | ADR-001 |
| Language | TypeScript on Node.js, one repo with many packages | ADR-002 |
| Source file format (Open item 21) | Markdown with YAML front matter and code declaration directives; the system records are YAML in `.sdlc` | ADR-003 |
| Storage | The git repo is the single source; state is computed from the event log; no database | ADR-004 |
| Claude connection by subscription (Open item 24) | Allowed, provided that the unmodified Claude Code runs and the user signs in themselves; SDLC Studio does not perform sign-in and does not hold subscription credentials | ADR-006 |
| Code agent (Open item 36) | Claude Code on a separate branch for each TSK | ADR-007 |
| Operating systems, browsers (Open item 26) | Windows 10 or later, macOS, Linux; Chrome, Edge, Firefox | ADR-018 |
| Security scanning tools (Open item 37) | Semgrep, Gitleaks, OSV-Scanner by default; the "high" threshold is the SARIF error level | ADR-016 |
| Infrastructure of the sample project (Open items 42, 43) | Install package and GitHub Actions, no infrastructure provider; k6 and OWASP ZAP; import external reports as SARIF | ADR-017 |

## 2. Technical constraints

Per FR-S3-01, each constraint belongs to one of three types. The sources are the product owner's decisions in section 13.1 of the BRD overview and the NFRs.

| No. | Type | Technology or infrastructure name | Version | Notes |
|---|---|---|---|---|
| 1 | Mandatory | Claude AI models | The models in the list configured by the user | Decision 9; NFR-01 |
| 2 | Mandatory | Local git | 2.40 or later | Decision 17; GD-07; API-02 |
| 3 | Mandatory | Web interface running in a browser | Chrome, Edge, Firefox, the two latest versions | Decision 2; NFR-17 |
| 4 | Mandatory | Open-source license for the whole product | Apache-2.0 (settled by the product owner on 29/11/2026, Open item 16 closed) | Decision 5; NFR-08 |
| 5 | Prohibited | AI models from providers other than Anthropic | | Decision 9 |
| 6 | Prohibited | Services operated by the SDLC Studio project that an installation must call | | NFR-03; no SaaS is operated |
| 7 | Prohibited | Linked libraries with licenses outside the list in ADR-022 | | NFR-07 |
| 8 | Prohibited | Claude.ai sign-in performed by SDLC Studio itself, or storing subscription credentials or session tokens | | Anthropic's terms, see ADR-006 |
| 9 | Prohibited | Real data in the evaluation suite, examples, documents and screenshots | | NFR-02 |
| 10 | Available | The product owner's personal machine running Windows | Windows 10 or later | Decision 17; reference machine of NFR-09, NFR-10 (Open item 25) |
| 11 | Available | GitHub repo `huy8462/SDLC-Studio` holding the BRD set and the SRS set in Markdown | | TR-01, TR-02 |
| 12 | Available | The product owner's SRS skill set | | TR-03; FR-S2-14 |
| 13 | Available | The product owner's Claude subscription or API key | | Decision 9 |

No name is both "mandatory" and "prohibited".

## 3. Current architecture

The project repo currently holds only documents in `docs/BRD` and `docs/SRS`, with no source code. There is no running system, so there is no current architecture to record (FR-S3-12). The `tools/brd-artifact` folder in the project's shared folder is a script that builds a BRD reading page and is not part of the product.

## 4. Architecture options and comparison table

### 4.1. Three options

| Option | Description | Advantages | Disadvantages |
|---|---|---|---|
| A. TypeScript modular monolith, stored in git | The core is a TypeScript library; the Fastify web server and the command line call the same core; React interface; data are Markdown and YAML files in the git repo; agents run through Claude Code | One language, one process, one install command; web and command line share code; no database to back up | DOCX libraries on Node.js have fewer features than Python's; queries run on an in-memory index, which limits scale |
| B. Python core and React interface, stored in git | Core and server in Python (FastAPI); React interface; data as in option A | Python's DOCX and XLSX libraries are mature; the Python scripts of the SRS skill set are reused directly | Two languages, two toolchains, two runtimes to install; data types between server and interface must be generated through an intermediate step; Playwright and Claude Code still need Node.js |
| C. Multiple services with a database, packaged in containers | Interface service, business service, agent queue, PostgreSQL; the git repo is only a publishing target | Ready for many users and horizontal scaling | The user must install and run containers; state lives in the database and cannot be rebuilt from the repo; the core is hard to run when the server is down; exceeds the needs of a single user |

### 4.2. Fulfilment of each NFR

Per BR-S3-23, each cell takes one of three values: Met, Partly met, Not met, with a reason.

| NFR | Option A | Option B | Option C |
|---|---|---|---|
| NFR-01 | Met: every model call goes through one connector with an allowed model list and a log | Met: as A | Met: as A, placed in the agent service |
| NFR-02 | Met: a CI step scans for data that is not sample data | Met: as A | Met: as A |
| NFR-03 | Met: no component calls back to a project server | Met: as A | Partly met: self-installable but container images must be pulled from the project's registry |
| NFR-04 | Met: the command line calls the core directly and returns an exit code | Met: as A | Partly met: CI must set up the database and load data before running a gate |
| NFR-05 | Met: two files per language, an interface string file | Met: as A | Met: as A |
| NFR-06 | Met: signature records are files in the repo | Met: as A | Partly met: signature records live in the database and must be exported to the repo |
| NFR-07 | Met: the component inventory is generated from one dependency lock file | Partly met: two lock files from two ecosystems must be merged | Partly met: adds the licenses of container images and the database |
| NFR-08 | Met: one LICENSE file | Met: as A | Met: as A |
| NFR-09 | Met: reads from an in-memory index, no network | Met: as A | Met: indexed database queries |
| NFR-10 | Met: line-based parsing, cache keyed by file hash | Partly met: Markdown parsing in Python is slower and needs measuring | Met: index in the database |
| NFR-11 | Met: web and command line call the same function on the same commit | Met: as A | Partly met: results depend on the database state at run time |
| NFR-12 | Met: agents write in a separate working tree, the core commits each unit | Met: as A | Partly met: database transactions must be synchronized with commits |
| NFR-13 | Met: operating system secret store | Met: as A | Partly met: secrets passed through container environment variables |
| NFR-14 | Met: listens on 127.0.0.1 by default | Met: as A | Partly met: ports of several containers must be configured separately |
| NFR-15 | Met: append-only audit trail, in the same commit as the change | Met: as A | Met: audit table in the database |
| NFR-16 | Met: install Node.js, git, Claude Code and one npm package | Partly met: Python and a virtual environment must also be installed, adding commands | Not met: installing container software on Windows and pulling images exceeds 30 minutes on a machine that lacks them |
| NFR-17 | Met: React interface, tested on three browsers | Met: as A | Met: as A |
| NFR-18 | Met: an accessibility-compliant component library, checked with axe-core | Met: as A | Met: as A |
| NFR-19 | Met: the core is a library, the command line needs no server | Met: as A | Not met: CHKs need the database and the business service running |
| NFR-20 | Met: all state is computed from the repo | Met: as A | Not met: state lives in the database |

### 4.3. Proposed option

Option A. Reason: it is the only option that meets all 20 NFRs; option C does not meet NFR-16, NFR-19, NFR-20; option B only partly meets NFR-07, NFR-10, NFR-16 and forces a single maintainer to work in two languages. The weakness of A regarding DOCX libraries is handled in ADR-012. The detailed decisions are recorded in ADR-001 to ADR-022.

## 5. Architecture diagrams

### 5.1. Level 1: system context

<!-- sdlc:diagram type=context ref=SDLC-Studio -->
```mermaid
flowchart LR
    U((User: administrator, author, signer, viewer))
    CI((Project CI))
    S[SDLC Studio on the installation machine]
    R[(Project git repo)]
    CC[Claude Code]
    CL[(Claude service)]
    W[(Public websites)]
    T[Project tools: build, test, scan, load testing]
    E[(SIT environment of the system under test)]
    P[/Pentest report files/]
    U -- browser, HTTP on the installation machine --> S
    CI -- sdlc commands: API-03, 04, 05 --> S
    S -- read, write, commit: API-02 --> R
    S -- run agent sessions: API-01, API-08 --> CC
    CC -- HTTPS --> CL
    S -- check links: API-06 --> W
    S -- run commands, read results: API-09, 11, 12 --> T
    S -- automated browser, API calls: API-07, API-10 --> E
    P -- import files: API-13 --> S
```

### 5.2. Level 2: deployment blocks

<!-- sdlc:diagram type=container ref=SDLC-Studio -->
```mermaid
flowchart TB
    subgraph May[User's installation machine]
        B[K1 Browser: web interface CMP-16]
        subgraph Node[K2 SDLC Studio server process, Node.js]
            SV[Web server CMP-15]
            CO[Core library CMP-01 to CMP-14, CMP-18 to CMP-20]
            ST[Stage packages CMP-21 to CMP-28]
        end
        CLI[K3 sdlc command CMP-17, same core library]
        REPO[(K4 Project git repo: docs, .sdlc)]
        DATA[(K5 Installation data folder: configuration, cache, logs, auxiliary working trees)]
        KEY[(Operating system secret store)]
        CC[K6 Claude Code, child process]
        PW[K7 Playwright browsers and project tools, child processes]
    end
    CL[(Claude service)]
    B -- HTTP and SSE, 127.0.0.1 --> SV
    SV --> CO
    ST --> CO
    CLI --> CO
    CO -- git commands --> REPO
    CO --> DATA
    CO --> KEY
    CO -- JSON stream --> CC
    CO --> PW
    CC -- HTTPS --> CL
```

| Block | Content | Technology | Notes |
|---|---|---|---|
| K1 | Web interface running in the user's browser | React, TypeScript | Static files served by K2 |
| K2 | One Node.js process holding the web server, the core and the stage packages | Node.js, Fastify | Started with `sdlc serve` |
| K3 | The `sdlc` command, running independently of K2 | Node.js | Used in CI; does not need K2 (NFR-19) |
| K4 | The git repo of each project | git | The single data source of the project |
| K5 | The installation data folder, outside the repo | YAML files, JSON Lines | Clearing the cache loses no data |
| K6 | Claude Code, installed by the user | `claude` executable | Not modified, not bundled |
| K7 | Automated browsers and project tools | Playwright and the tools in section 7.3 | Run only when an operation needs them |

### 5.3. Level 3: components

<!-- sdlc:diagram type=component ref=SDLC-Studio -->
```mermaid
flowchart TB
    subgraph Vo[Shell layer]
        C16[CMP-16 Web interface]
        C15[CMP-15 Web server]
        C17[CMP-17 Command-line interface]
    end
    subgraph GD[Stage packages]
        C21[CMP-21 to CMP-28: stages 1 to 8]
    end
    subgraph Loi[Business core]
        C05[CMP-05 Projects and permissions]
        C01[CMP-01 Document store]
        C03[CMP-03 Traceability index and check]
        C04[CMP-04 Gate engine]
        C10[CMP-10 Change management]
        C06[CMP-06 Agent orchestrator]
        C08[CMP-08 Publisher]
        C09[CMP-09 Bilingual support and domain packs]
        C11[CMP-11 Reports]
        C12[CMP-12 Evaluation suite]
    end
    subgraph HT[Shared infrastructure]
        C02[CMP-02 Git gateway]
        C07[CMP-07 Claude connector]
        C13[CMP-13 Secret store and installation configuration]
        C14[CMP-14 Audit trail and logs]
        C18[CMP-18 External tool runner]
        C19[CMP-19 Browser automation]
        C20[CMP-20 Outbound HTTP caller]
    end
    C16 --> C15
    C15 --> Loi
    C15 --> GD
    C17 --> Loi
    GD --> Loi
    GD --> C18
    GD --> C19
    GD --> C20
    C01 --> C02
    C03 --> C01
    C04 --> C03
    C04 --> C06
    C10 --> C03
    C10 --> C04
    C06 --> C07
    C06 --> C02
    C08 --> C01
    C08 --> C19
    C09 --> C06
    C11 --> C04
    C12 --> C03
    C12 --> C04
    C07 --> C13
    Loi --> C14
    C05 --> C13
```

Dependency rule: the shell layer calls the core and the stage packages; stage packages call the core and the infrastructure; the core calls the infrastructure; the infrastructure never calls upward. Stage packages do not call each other: data of other stages is read through CMP-01 and CMP-03. This rule is checked by an ESLint rule on module import boundaries.

## 6. Component list

Types per SRS-03 section 6: business, or shared infrastructure (explained by an ADR). The "Source package" column follows ADR-002.

<!-- sdlc:table declares=CMP -->
| Code | Name | Responsibility | Type | Source package | ADR | First phase | Assigned FRs |
|---|---|---|---|---|---|---|---|
| CMP-01 | Document store | Read, parse and write source files; section-based document model; code allocation; versions and change log; version comparison; recognition of information status and open items | Business | `packages/core/docstore` | ADR-003, ADR-004 | 0 | FR-DOC-01 to 09, FR-CHG-07 |
| CMP-02 | Git gateway | All git commands: repo check, reading files at a commit, commit, history, diff, auxiliary working trees, per-repo write lock | Shared infrastructure | `packages/core/git` | ADR-005 | 0 | FR-PRJ-03, FR-DOC-03, FR-DOC-08, FR-GAT-16, FR-S5-05, FR-S5-06 |
| CMP-03 | Traceability index and check | Index codes, references, links; 4 violation types; coverage rates; matrix; lookup by code; two-way traversal of traceability chains | Business | `packages/core/trace` | ADR-003, ADR-011 | 0 | FR-TRC-01 to 08, FR-CHG-02, FR-S5-20, FR-S5-22 |
| CMP-04 | Gate engine | CHK registry; running CHKs; submissions; gate and document status; flag points; signature records; signature validity; opening stages | Business | `packages/core/gate` | ADR-011 | 1 | FR-DOC-04, FR-DOC-07, FR-GAT-01 to 17, FR-CHG-05, FR-CHG-06 |
| CMP-05 | Projects and permissions | Projects, users, role assignment, project configuration, parameters; permission checks for every operation | Business | `packages/core/project` | ADR-020 | 0 | FR-PRJ-01 to 10, FR-AIC-04 |
| CMP-06 | Agent orchestrator | Prepare session input; the run's working tree; run, monitor, stop; check write scope; commit each unit; run records and usage | Business | `packages/core/agent` | ADR-008 | 0 | FR-GAT-06, FR-GAT-07, FR-PUB-06, FR-PUB-10, FR-AIC-05 to 07, FR-AIC-11, FR-S2-12, FR-S2-15, FR-S3-12, FR-S3-14, FR-S4-10, FR-S5-04, FR-S5-18 |
| CMP-07 | Claude connector | Connection check; allowed model list; running Claude Code; normalizing the event stream; retry on transient errors | Shared infrastructure | `packages/core/claude` | ADR-006, ADR-007 | 0 | FR-AIC-01, FR-AIC-02, FR-AIC-04, FR-AIC-10, FR-S1-15, FR-S5-04 |
| CMP-08 | Publisher | Intermediate document model; generate DOCX, XLSX, HTML; "Draft" label; cover page; archive bundle | Business | `packages/core/publish` | ADR-012 | 1 | FR-TRC-08, FR-PUB-01 to 05, FR-S2-09, FR-S2-11, FR-S6-15, FR-S7-12, FR-S8-12 |
| CMP-09 | Bilingual support and domain packs | Source and translation pairs; "out of date" marking; loading domain packs: templates, glossary, list of ambiguous words, additional CHKs | Business | `packages/core/i18n` | ADR-019 | 1 | FR-PUB-06 to 08, FR-PUB-10 |
| CMP-10 | Change management | CRs; impact list; approve, reject; reopen gates; track and close CRs | Business | `packages/core/change` | ADR-004 | 1 | FR-CHG-01 to 09, FR-S5-22 |
| CMP-11 | Reports | Project overview; first-pass gate rate; time, usage, cost | Business | `packages/core/report` | ADR-004 | 0 | FR-PRJ-05, FR-GAT-17, FR-AIC-08, FR-AIC-09 |
| CMP-12 | Evaluation suite | Load sample projects, answer keys, seeded defects; run; score; store and compare results | Business | `packages/core/eval` | ADR-011 | 0 | FR-EVL-01 to 04 |
| CMP-13 | Secret store and installation configuration | Project registry; local users; Claude connection; secrets; data folder | Shared infrastructure | `packages/core/install` | ADR-013 | 0 | FR-PRJ-08, FR-PUB-09, FR-AIC-01, FR-AIC-03 |
| CMP-14 | Audit trail and logs | Operation audit trail; model call log; operational log; secret masking | Shared infrastructure | `packages/core/audit` | ADR-021 | 0 | FR-AIC-10 |
| CMP-15 | Web server | HTTP endpoints per OpenAPI; SSE; local sessions; serving static files; mapping errors to ERR codes | Shared infrastructure | `packages/server` | ADR-009, ADR-020 | 0 | FR-AIC-06, FR-S4-05 |
| CMP-16 | Web interface | SCR-01 to SCR-80; two interface languages; rendering Markdown and diagrams | Business | `packages/web` | ADR-010 | 0 | FR-DOC-02, FR-TRC-06, FR-PUB-09 |
| CMP-17 | Command-line interface | Commands `sdlc check`, `sdlc gate`, `sdlc eval`, `sdlc serve`, `sdlc collect`; exit codes; table and JSON output | Business | `packages/cli` | ADR-001 | 0 | FR-TRC-04, FR-GAT-15, FR-EVL-02 |
| CMP-18 | External tool runner | Run commands with timeouts; read exit codes, SARIF, JSON; normalize findings | Shared infrastructure | `packages/core/tools` | ADR-016, ADR-017 | 3 | FR-S5-08 to 10, FR-S7-04, FR-S7-05, FR-S7-07, FR-S7-14, FR-S7-16, FR-S7-20, FR-S8-14 |
| CMP-19 | Browser automation | Open pages, run steps, take screenshots, check accessibility, render diagrams to images | Shared infrastructure | `packages/core/browser` | ADR-015 | 1 | FR-S2-11, FR-S4-07, FR-S4-08, FR-S6-07, FR-S6-08, FR-S6-12, FR-S8-08, FR-S8-09, FR-S8-11, FR-S8-13 |
| CMP-20 | Outbound HTTP caller | HTTP calls with an allowed destination list, timeouts, retries; used for link checks and API TCs | Shared infrastructure | `packages/core/http` | ADR-011 | 1 | FR-S1-06, FR-S6-07, FR-S6-08, FR-S6-12 |
| CMP-21 | Stage 1 package | Idea form, Q&A, sources and figures, BOs and BRQs, open items; skills and CHK-S1 | Business | `packages/stages/s1` | ADR-001 | 1 | FR-S1-01 to 16 |
| CMP-22 | Stage 2 package | BRD review, function list, writing by section, rewriting one section, ambiguous words, recomputing numeric examples; skills and CHK-S2 | Business | `packages/stages/s2` | ADR-001 | 0 | FR-S2-01 to 16 |
| CMP-23 | Stage 3 package | Technical constraints, options, ADRs, CMPs, assignment table, API reconciliation; skills and CHK-S3 | Business | `packages/stages/s3` | ADR-001, ADR-014 | 2 | FR-S3-01 to 14 |
| CMP-24 | Stage 4 package | Design standards, screen flows, design and prototype, screenshots, accessibility, comments; skills and CHK-S4 | Business | `packages/stages/s4` | ADR-001, ADR-015 | 2 | FR-S4-01 to 13 |
| CMP-25 | Stage 5 package | Detailed implementation plan and TSKs (implementation steps, design coverage table, revisions, needs-review marks), context bundles, assigning work to the code agent, TSK checks, accepting and merging branches; skills and CHK-S5 | Business | `packages/stages/s5` | ADR-001, ADR-007, ADR-023 | 3 | FR-S5-01 to 23 |
| CMP-26 | Stage 6 package | Test plan, TCs, automated scripts, SIT rounds, DEFs, UAT, acceptance minutes; skills and CHK-S6 | Business | `packages/stages/s6` | ADR-001 | 2 | FR-S6-01 to 21 |
| CMP-27 | Stage 7 package | Environments, infrastructure description, performance, authorization letters and security scanning, checklist, rollback, evidence bundle, REL; skills and CHK-S7 | Business | `packages/stages/s7` | ADR-001, ADR-017 | 4 | FR-S7-01 to 21 |
| CMP-28 | Stage 8 package | OPS sections, alerts, runbook dry runs, UG sections, screenshots per build, release notes, sections needing update; skills and CHK-S8 | Business | `packages/stages/s8` | ADR-001 | 4 | FR-S8-01 to 17 |

Mapping to the 11 logical components in section 3.3 of the SRS overview: the web interface is CMP-16 and CMP-15; the document store is CMP-01 and CMP-02; the traceability checker is CMP-03; the gate engine is CMP-04; the agent orchestrator is CMP-06 and CMP-07; the publisher is CMP-08; the change manager is CMP-10; the domain pack is CMP-09; the stage packages are CMP-21 to CMP-28; the command-line interface is CMP-17; the evaluation suite is CMP-12.

Each stage package registers with the core through a fixed interface of 6 parts: the list of document types and folders; the list of agent skills; the list of CHKs; its own data services; its own HTTP endpoints; its own screens. Specified in section 5 of the [DDD overview](../DDD/DDD-SDLC-Studio-tong-quan.vi.md).

## 7. Technologies

Per FR-S3-05 and BR-S3-04, each technology records its name, version, license, reason for choice and ADR. The "Version" column gives the minimum version line; exact version numbers are pinned in the dependency lock file when the source code is initialized in Phase 0 and recorded in the component inventory (NFR-07). Licenses are rechecked automatically on every build (ADR-022).

### 7.1. Runtime and libraries linked into the product

| Name | Version | License | Reason for choice | ADR |
|---|---|---|---|---|
| Node.js | 24 (long-term support) or later | MIT | Runtime of Claude Code and Playwright; runs on all three operating systems | ADR-002 |
| TypeScript | 5 or later | Apache-2.0 | Static types shared by the core, server and interface | ADR-002 |
| npm workspaces | Per Node.js | Artistic-2.0 | Manages a multi-package repo without extra tools | ADR-002 |
| Fastify | 5 | MIT | HTTP server with JSON schema validation that can load OpenAPI | ADR-009 |
| Ajv | 8 | MIT | Validates data against JSON Schema 2020-12 in the server and in the YAML files of `.sdlc` | ADR-014 |
| React | 19 | MIT | Interface framework with many accessibility-compliant component libraries | ADR-010 |
| Vite | 7 or later | MIT | Builds the interface into static files | ADR-010 |
| Mantine | 8 | MIT | Interface component library with built-in tables, forms, keyboard and screen reader support (confirmed by the product owner on 29/11/2026, Open item 54 closed) | ADR-010 |
| React Router | 7 | MIT | Screen routing by path | ADR-010 |
| TanStack Query | 5 | MIT | Caching and refreshing data from the server | ADR-010 |
| i18next and react-i18next | 25 and 15 or later | MIT | Bilingual interface strings | ADR-010 |
| unified, remark-parse, remark-gfm | 11, 11, 4 | MIT | Markdown parsing in the core and in the interface with the same toolset | ADR-003 |
| react-markdown | 10 | MIT | Renders document Markdown in the interface with remark-gfm, without showing raw HTML (change request no. 12) | ADR-003, ADR-010 |
| Mermaid | 11 | MIT | Draws diagrams from text descriptions | ADR-003, ADR-012 |
| yaml | 2 | ISC | Reads and writes YAML while keeping key order so that diffs between two commits are stable | ADR-003 |
| commander | 14 | MIT | Command-line argument parsing | ADR-001 |
| execa | 9 | MIT | Runs child processes (Claude Code, tools) with timeouts. Git commands run with Node.js's built-in `child_process.execFile` per section 5.2 of DDD-00 | ADR-005 |
| docx | 9 | MIT | Generates DOCX from the document model | ADR-012 |
| exceljs | 4 | MIT | Generates XLSX | ADR-012 |
| yazl | 3 | MIT | Packs evidence into one archive file | ADR-012 |
| diff | 8 | BSD-3-Clause | Compares the content of two versions by section | ADR-004 |
| decimal.js | 10 | MIT | Recomputes numeric examples with exact decimal numbers (FR-S2-06) | ADR-011 |
| @napi-rs/keyring | 1 | MIT | Access to the operating system secret store | ADR-013 |
| pino | 9 or later | MIT | Operational log with secret field masking | ADR-021 |
| Playwright | 1 | Apache-2.0 | Drives Chromium, Firefox, Edge | ADR-015 |
| axe-core and @axe-core/playwright | 4 | MPL-2.0 | Accessibility checks per WCAG | ADR-015 |

### 7.2. Development tools of SDLC Studio itself

| Name | Version | License | Reason for choice | ADR |
|---|---|---|---|---|
| Vitest | 3 or later | MIT | Unit tests for every package | ADR-016 |
| ESLint | 9 or later | MIT | Coding standards and module boundary rules | ADR-016 |
| Prettier | 3 | MIT | Code formatting | ADR-016 |
| Spectral | 6 | Apache-2.0 | API specification format checks for CHK-S3-03 | ADR-014 |
| openapi-typescript | 7 | MIT | Generates TypeScript types from OpenAPI | ADR-014 |
| GitHub Actions | Service | GitHub terms of service | CI on three operating systems for an open-source repo | ADR-017 |

### 7.3. External tools run as separate processes, not bundled with the product

| Name | Version | License | Reason for choice | ADR |
|---|---|---|---|---|
| git | 2.40 or later | GPL-2.0-only | Mandatory constraint; data source of the project | ADR-005 |
| Claude Code | 2 or later | Anthropic's commercial terms and consumer terms | The only way to use both a subscription and an API key in line with the terms | ADR-006, ADR-007 |
| Semgrep (community edition) | 1 | LGPL-2.1 | Static code scanning for security, SARIF output | ADR-016 |
| Gitleaks | 8 | MIT | Scans for secrets in the repo, infrastructure descriptions, operations documents | ADR-016 |
| OSV-Scanner | 2 | Apache-2.0 | Scans dependency libraries for vulnerabilities | ADR-016 |
| k6 | 1 or later | AGPL-3.0 | Load testing for HTTP endpoints | ADR-017 |
| OWASP ZAP | 2 | Apache-2.0 | Active security scanning within the scope of the authorization letter | ADR-017 |

No technology in the three tables has the same name as a "prohibited" row in section 2.

## 8. Assigning requirements to components

### 8.1. Functional requirements

The table assigning each FR to CMPs is in [TSD-gan-yeu-cau.md](TSD-gan-yeu-cau.vi.md), generated by a script from the FR tables of SRS-00 to SRS-08 and the assignment rules in section 2 of that document. Result: 219 of 219 FRs are assigned to at least one CMP; 28 of 28 CMPs have at least one FR or NFR.

Assignment rules by group:

| FR group | Main component | Participating components |
|---|---|---|
| FR-PRJ | CMP-05 | CMP-02 (create repo structure), CMP-11 (project overview), CMP-13 (local users) |
| FR-DOC | CMP-01 | CMP-02 (commit), CMP-04 (document status) |
| FR-TRC | CMP-03 | CMP-17 (command line), CMP-08 (matrix export) |
| FR-GAT | CMP-04 | CMP-06 (review agent), CMP-11 (gate pass rate), CMP-17 (gate run command) |
| FR-PUB | CMP-08 (publishing), CMP-09 (bilingual support, domain packs) | CMP-16 (interface language) |
| FR-CHG | CMP-10 | CMP-03 (traceability chain traversal), CMP-04 (reopen gates) |
| FR-AIC | CMP-06 (runs), CMP-07 (connection) | CMP-13 (secrets), CMP-11 (cost), CMP-14 (model call log) |
| FR-EVL | CMP-12 | CMP-17 (evaluation suite run command) |
| FR-S1 to FR-S8 | CMP-21 to CMP-28 | CMP-18, CMP-19, CMP-20 according to the integrations of each FR |

Every FR with a screen is rendered by CMP-16 and served by CMP-15; these two components are not repeated on each row of the assignment table but are assigned through NFR-09, NFR-14, NFR-17, NFR-18 and the interface FRs.

### 8.2. Non-functional requirements and how they are met

| NFR | CMP | ADR | How it is met |
|---|---|---|---|
| NFR-01 | CMP-07, CMP-14 | ADR-006, ADR-021 | CMP-07 is the only point that runs Claude Code; before running it checks the model against the allowed list and returns ERR-AIC-04 on mismatch; each run writes one line to the model call log |
| NFR-02 | CMP-12, CMP-19 | ADR-015, ADR-022 | The evaluation suite loads only the `evals/` folder; a CI step scans for data that is not sample data before each release; CMP-19 only opens environments marked as using sample data when taking screenshots |
| NFR-03 | CMP-13, CMP-15 | ADR-001, ADR-017 | No project server address in the code; no telemetry, no automatic update check; a verification script records outbound connections while running the sample project |
| NFR-04 | CMP-17, CMP-04, CMP-03 | ADR-011, ADR-017 | `sdlc check` and `sdlc gate` call the core directly and return exit codes 0, 1, 2 per API-03, API-04 |
| NFR-05 | CMP-09, CMP-16, CMP-08 | ADR-019, ADR-010, ADR-012 | Two files per language; CHK-COR-06 compares code sets and versions; the interface string files are checked for missing keys in CI |
| NFR-06 | CMP-04, CMP-14 | ADR-021, ADR-012 | Signature records are separate files per gate, submission and signing role; retrieved through the CMP-04 index by project code, gate code and document version |
| NFR-07 | CMP-17 | ADR-022, ADR-016, ADR-002 | The component inventory is generated from the dependency lock file on every build; CI stops when a license is outside the list |
| NFR-08 | CMP-17 | ADR-022 | LICENSE and NOTICE files at the repo root; the install package includes both files |
| NFR-09 | CMP-15, CMP-16, CMP-03, CMP-01 | ADR-009, ADR-010, ADR-017 | View screens read from an in-memory index built per commit; documents are parsed once and cached by file hash; the interface loads content by section |
| NFR-10 | CMP-03, CMP-01 | ADR-004, ADR-017 | The line-based parser reads only directives, tables and YAML front matter; only files whose hash changed are reparsed; content is read through a single `git cat-file --batch` process |
| NFR-11 | CMP-04, CMP-03, CMP-17 | ADR-011, ADR-003, ADR-014 | CHKs are pure functions on a commit snapshot; violation lists are sorted in a fixed order; web and command line call the same function |
| NFR-12 | CMP-02, CMP-06, CMP-01 | ADR-008, ADR-004, ADR-005, ADR-007 | Each save operation makes one commit with an explicit path list; agents write in an auxiliary working tree; stopping an agent removes the auxiliary working tree |
| NFR-13 | CMP-13, CMP-14 | ADR-013, ADR-006, ADR-016 | Secrets are in the operating system secret store; the logger masks registered values; Gitleaks runs on the repo in CI |
| NFR-14 | CMP-15 | ADR-009, ADR-020, ADR-001 | Listens on 127.0.0.1 by default; checks the Host and Origin headers; session cookie |
| NFR-15 | CMP-14, CMP-05, CMP-04, CMP-10 | ADR-021, ADR-020 | Each operation in the NFR-15 list calls CMP-14 in the same write transaction; the record contains the person, time, old value and new value |
| NFR-16 | CMP-17, CMP-13 | ADR-001, ADR-002, ADR-018 | Installed as one npm package; the `sdlc doctor` command checks git, Node.js and Claude Code and reports what is missing; see section 9.2 |
| NFR-17 | CMP-16 | ADR-010, ADR-015, ADR-018 | The interface script suite runs on Chromium, Firefox and Edge in CI |
| NFR-18 | CMP-16, CMP-19 | ADR-010, ADR-015 | Accessibility-compliant component library; axe-core runs on each SCR in CI; 0 critical and serious violations |
| NFR-19 | CMP-17, CMP-03, CMP-04, CMP-12 | ADR-001, ADR-011 | The core imports no web server module; the ESLint module boundary rule checks this |
| NFR-20 | CMP-05, CMP-01, CMP-04, CMP-10 | ADR-004, ADR-003, ADR-005 | Open a project from a repo that already has the `.sdlc` structure (UC-1.1 flow 4a); state is recomputed from the event log; only the Claude connection must be entered again |

Each NFR has at least one related ADR and a way of being met (CHK-S3-06).

## 9. Deployment architecture

### 9.1. Layout on the installation machine

| Location | Content | Notes |
|---|---|---|
| Install folder of the npm package | Built code of the core, server, command line and interface; bundled domain packs and evaluation suite | Read-only at run time |
| Project repo (chosen by the user) | `docs/` and `.sdlc/` per section 2 of the DDD overview | The user pushes to a remote git server if they wish |
| Installation data folder | `config.yaml` (local users, project registry, Claude connection without secrets), `cache/`, `logs/`, `worktrees/`, `exports/` | Windows: `%APPDATA%\sdlc-studio`; macOS: `~/Library/Application Support/sdlc-studio`; Linux: `~/.config/sdlc-studio` |
| Operating system secret store | API keys, environment credentials, sample accounts | ADR-013 |

The default web server port is 4680 on 127.0.0.1; it can be changed with a parameter of `sdlc serve`.

### 9.2. Installation

Sequence on a clean machine, counted per NFR-16:

| Step | Command or action | Number of commands |
|---|---|---|
| 1 | Install git following the operating system's instructions | 1 |
| 2 | Install the long-term support version of Node.js | 1 |
| 3 | Install Claude Code following Anthropic's instructions | 1 |
| 4 | Sign in to Claude Code with a subscription (skip if using an API key) | 1 |
| 5 | `npm install -g sdlc-studio` (Phase 0 installs from the `sdlc-studio-0.1.0.tgz` file created by `npm run package`; change request no. 12) | 1 |
| 6 | `sdlc doctor` to check the prerequisites | 1 |
| 7 | `sdlc serve`, the browser opens SCR-01 | 1 |
| 8 | From Phase 2: `sdlc setup browsers` to download the Playwright browsers | 1 |

8 commands in total, under the limit of 10 commands.

### 9.3. Environments of the sample project

| Environment | Type | How it is set up | Uses sample data | Used for |
|---|---|---|---|---|
| Development | Development | Run from source code on the developer's machine | Yes | Stage 5 |
| SIT | SIT | Build installed into a temporary folder, sample repo of the evaluation suite; in CI it runs in a container | Yes | Stage 6; active security scanning |
| Performance | Performance | As SIT, with a pre-generated data set of 5,000 codes and 20,000 links, on the reference machine | Yes | NFR-09, NFR-10 |
| Rehearsal | Rehearsal | A second installation on the same machine, with a separate data folder | Yes | Rollback rehearsal; user guide screenshots |
| Production | Production | The product owner's main installation | No | Daily use |

### 9.4. Release and rollback

A release is a git tag on the source repo, an npm package with the same version number, and a GitHub release with the component inventory. A person runs the release command after gate 7 is Signed (BR-S7-06); the CI workflow has an approval wait step before the package publishing step. Rollback means reinstalling the previous version number. The `.sdlc` format has a schema version number; a new version can read data of an old version; an old version that meets a newer schema refuses to write and reports an error, so rollback does not damage the repo.

## 10. Threat model

Per FR-S3-11. Each countermeasure records the code of a security NFR or of a CMP.

### 10.1. Assets and trust boundaries

| Asset | Description |
|---|---|
| TS-1 API keys and environment credentials | Stored in the operating system secret store |
| TS-2 Project document content | In the repo; sent to Claude when agents run |
| TS-3 Signature records and gate results | In the repo; serve as control evidence |
| TS-4 The user's machine | Agents and tools run commands on this machine |
| TS-5 Target systems of security scanning | The project's environments |

| Boundary | Between | And |
|---|---|---|
| RG-1 | The browser and other websites | The local web server |
| RG-2 | The SDLC Studio core | The Claude Code process and model-generated content |
| RG-3 | The installation machine | The Claude service and public websites |
| RG-4 | The SDLC Studio core | Repo files edited by people or other tools |
| RG-5 | The SDLC Studio core | External tools and target systems |

### 10.2. Threats and countermeasures

| No. | Asset | Boundary | Threat | Countermeasure | NFR or CMP |
|---|---|---|---|---|---|
| 1 | TS-1 | RG-4 | An API key is written into the repo, logs or exports | Secrets live only in the secret store; the logger masks values; Gitleaks in CI; screens show only the last 4 characters | NFR-13, CMP-13, CMP-14 |
| 2 | TS-1 | RG-2 | An agent reads the API key or environment secrets through environment variables | The agent process only receives environment variables on an allowed list; the API key is passed only to the Claude Code process and never written to a file in the working tree | NFR-13, CMP-07 |
| 3 | TS-2 | RG-3 | Project content is sent to a model outside the allowed list | Model check before running; model call log; no connector to other providers | NFR-01, CMP-07 |
| 4 | TS-2 | RG-3 | Link check or search requests leak project content | CMP-20 only sends requests with no body and no parameters other than the source URL; the research agent receives only the idea form, no other documents | NFR-01, CMP-20 |
| 5 | TS-4 | RG-1 | A malicious website in the browser calls the local server, or a DNS rebinding attack | Listen only on 127.0.0.1; check the Host and Origin headers; SameSite=Strict session cookie; random session token | NFR-14, CMP-15 |
| 6 | TS-4 | RG-1 | Another machine on the same network accesses the interface | Does not listen on external network addresses by default; changing the listen address logs a warning | NFR-14, CMP-15 |
| 7 | TS-4 | RG-2 | Malicious content in reference documents or websites injects instructions that make an agent run dangerous commands or write outside its scope | Document-writing agents have no command-running tool; they write only in an auxiliary working tree; the core checks the diff against the allowed scope before committing; the code agent runs commands only in the TSK working tree | NFR-12, CMP-06 |
| 8 | TS-3 | RG-2 | An agent signs off by itself or merges into the main branch by itself | Signing and accepting TSKs exist only on endpoints that need a user session and the Signer or Author permission; agents have no session token; only the core commits to the main branch | NFR-15, CMP-04, CMP-05 |
| 9 | TS-3 | RG-4 | Signature records or CHK results are edited by hand in the repo | The system has no edit or delete operation; CHK-COR checks the git history of the signature record folder and reports files changed after creation; the document's commit hash is recorded in the record | NFR-06, CMP-04 |
| 10 | TS-3 | RG-4 | A signed document is edited while its signature stays valid | Compare the latest commit hash touching the source file with the commit hash in the signature record on every status read | NFR-11, CMP-04 |
| 11 | TS-2 | RG-4 | A Markdown file contains HTML or scripts that run in the interface | The Markdown renderer allows no raw HTML except directive comments; the page's content security policy forbids inline scripts | NFR-14, CMP-16 |
| 12 | TS-4 | RG-5 | Malicious arguments are injected into a tool command configured by the project | Commands run as argument lists, not through a shell; only the Project administrator edits the configuration; every change has an audit trail | NFR-15, CMP-18 |
| 13 | TS-5 | RG-5 | Active security scanning hits an unauthorized system or production | The three checks of BR-S7-01 to 03 before issuing the command; stop the tool when the letter expires; every run and every refusal has an unmodifiable record | CMP-27, CMP-18 |
| 14 | TS-4 | RG-5 | An automated browser opens an unintended address | CMP-19 only opens addresses on the installation machine or in the project's environment list | NFR-02, CMP-19 |
| 15 | TS-2 | RG-3 | A dependency library has a vulnerability or is injected with malicious code | Dependency lock file; OSV-Scanner in CI; component inventory with each release | NFR-07, CMP-17 |
| 16 | TS-1 | RG-2 | SDLC Studio collects or leaks Claude subscription credentials | Does not read the Claude Code configuration folder; has no sign-in flow of its own; only calls the status check command | NFR-13, CMP-07 |

Every threat has at least one countermeasure (CHK-S3-10). Per Open item 32, the threat model is a Should-have section; for the sample project this document treats it as mandatory because the product runs commands on the user's machine.

## 11. Deviations from the SRS, proposed change requests

While preparing the TSD and DDD, 2 places in the SRS were found not feasible as written. Per FR-S3-13, each place is a CR on the SRS. The TSD and DDD set version 0.1 is written following the proposal in the last column. The product owner agreed to both proposals on 29/11/2026; SRS-00 and the SRS overview have been updated to version 0.3 exactly according to these two proposals.

| No. | Affected codes | Content in the SRS | Problem | Proposal |
|---|---|---|---|---|
| 1 | FR-AIC-03, SCR-20 field 3, API-01 row "Input" | The system stores subscription credentials outside the repo; SCR-20 has a "Subscription sign-in" button | Anthropic's terms do not allow third-party applications to perform Claude.ai sign-in themselves or to store subscription credentials or session tokens (ADR-006) | Amend FR-AIC-03: with the subscription method, the system stores no credentials; sign-in is done by the user in Claude Code. Change field 3 of SCR-20 to "Claude Code sign-in status" with a "Check" button and sign-in instructions |
| 2 | FR-DOC-07 | When a document moves to Signed, the system increments the version number and adds a row to the change log | Writing to the source file after the automated checks run makes the document's commit hash differ from the checked commit hash, contrary to BR-COR-04, and prevents CHK-COR-08 from being checked before signing | Increment the version number and add the row to the table at the gate submission step, in one commit before running the CHKs; that version number takes effect when all signatures are in. A returned and resubmitted document is not incremented again |

Change request no. 3 is not a deviation found by the TSD but was requested by the product owner on 29/11/2026: add a detailed implementation plan to stage 5. The change flows down from the BRD: BRD-05 version 1.1, SRS-05 version 0.2, SRS overview version 0.4, TSD version 0.2 and DDD-05 version 0.2; the product owner signed the changed parts of these versions on 29/11/2026.

| No. | Affected codes | Content before the change | Problem | Change |
|---|---|---|---|---|
| 3 | Add BRQ-S5-25 to 29, BR-S5-08, BR-S5-09, CHK-S5-13, CHK-S5-14, FR-S5-18 to 23, UC-15.5, BR-S5-25 to 27, ERR-S5-08 to 10. Amend UC-15.1, UC-15.2, SCR-53, SCR-54, API-08, CHK-S5-12 | The work plan is only a list of TSKs; each TSK has a description and a completion condition in plain text; approval only checks that each FR has at least one TSK; it cannot be edited after approval | There is no detailed implementation planning step before coding: how each TSK is done is decided by the code agent during the session and is not reviewed beforehand; an FR can have a backend TSK but lack TSKs for its screen or endpoint and the plan can still be approved; there is no way to revise an approved plan; when the design changes through a CR, unfinished TSKs are not flagged | The work plan becomes a detailed implementation plan: an overview, layers and implementation steps for each TSK, a design coverage table that must reach 100.0 % at approval, revisions with re-approval, and needs-review marks when the design changes (ADR-023) |

Change request no. 4 comes from stage 4: building the UI/UX design produced 5 proposals, and the product owner approved all 5 when signing stage 4 on 29/11/2026. The changes are in SRS-00 version 0.4 (ERR-PRJ-06, field tables), SRS-04 version 0.2 (regenerable screenshots, CHK-S4-10), the field tables in SRS-01, 05, 06, 07, 08, DDD-04 version 0.2, DDD-00 version 0.2 and the DDD overview version 0.3. The architecture, the CMP list, the ADRs and the API contracts are unchanged. The change form is at [change request no. 4](../CR/yêu cầu thay đổi số 4-nam-de-xuat-cua-giai-doan-4.md).

## 12. Open item

### 12.1. SRS open items answered by the TSD

| No. | Content | Conclusion (proposed) | Recorded in |
|---|---|---|---|
| 21 | Source file format | Markdown with YAML front matter and code declaration directives; the `.sdlc` folder keeps the 5 subfolders of SRS-00 section 6.2 and adds `stages`, `audit` and the `counters.yaml` file; evaluation suite results are stored next to the suite, outside `.sdlc` | ADR-003, ADR-004; DDD overview sections 2, 3 |
| 24 | Claude subscription terms | Both connection methods can be used when running the unmodified Claude Code; CR no. 1 in section 11 has been approved and included in SRS-00 version 0.3 | ADR-006 |
| 26 | Operating systems and browsers | Keep the SRS proposal | ADR-018 |
| 36 | Code agent tool | Claude Code | ADR-007 |
| 37 | Security scanning tools and the "high level" threshold | Semgrep, Gitleaks, OSV-Scanner; the SARIF error level | ADR-016 |
| 42 | Infrastructure provider and infrastructure description tools | The sample project uses no infrastructure provider; described with GitHub Actions, package.json, Compose | ADR-017 |
| 43 | Drive scanning tools or only aggregate | Drive OWASP ZAP and import external reports as SARIF or as JSON with a mapping | ADR-017 |

Open items 23 (a single local user in Phase 0), 33 (accessibility criteria) and 16 (license) are used by the TSD at the values proposed by the SRS, and their implementation is recorded in ADR-020, ADR-015, ADR-022. The product owner settled Open item 33 at this value on 29/11/2026; items 23 and 16 are still to be settled by the product owner.

### 12.2. New open items of the TSD

Numbered after the SRS list.

| No. | Content | Proposal in use | Impact | Settle before |
|---|---|---|---|---|
| 53 | Whether publishing SDLC Studio as a product that runs Claude Code needs a separate agreement with Anthropic | Use on the product owner's machine follows ADR-006; before wide publication, the product owner asks Anthropic through the contact route on the "Legal and compliance" page | ADR-006; installation documents | Source code publication |
| 54 | Interface component library | Closed on 29/11/2026: the product owner confirmed Mantine when stage 4 prepared the interface design standards | CMP-16; ADR-010 | Settled |
| 55 | npm package name and command name | Command `sdlc`; package name `sdlc-studio`, available on the npm registry on 29/11/2026 (change request no. 12, approved by the product owner on 30/11/2026; closed). Not yet published to the npm registry | Section 9.2; installation documents | Phase 0 |
| 56 | Python scripts of the SRS skill set | Keep Python as an optional dependency of the stage 2 package; the parts the core needs (recomputing numeric examples, ambiguous word scanning, DOCX generation) are rewritten in TypeScript | CMP-22; TR-03; NFR-16 | Phase 0 |
| 57 | Default Claude model for each agent type | No default set in code (FR-AIC-11); the installation documents suggest the plan's strongest model for writing and review agents and a smaller model for translation agents | SCR-20 | Phase 1 |
| 58 | TSK size warning thresholds and whether to only warn or to block plan approval (recorded in section 12 of the SRS overview) | Warn only; more than 10 steps or more than 15 planned files | BR-S5-27; CMP-25 | Phase 3 |

## 13. Technical risks

| No. | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| 1 | Claude Code command-line parameters or JSON stream format change between versions | Medium | Agents cannot run | Isolate behind the CMP-07 interface; check the version at startup; a contract test suite runs against the real Claude Code in CI weekly |
| 2 | Anthropic's subscription terms change | Medium | Loss of the subscription connection method | The connection method is a parameter; the API key method is not affected; monitor the terms page before each release |
| 3 | DOCX quality does not reach the level of enterprise templates | Medium | Exports must be fixed by hand, contrary to FR-PUB-05 | Produce the SRS export of the sample project already in Phase 1 and compare it with the output of the SRS skill set; if it falls short, open an ADR replacing ADR-012 |
| 4 | The in-memory index does not meet NFR-10 on the reference machine | Low | Slow traceability checks | Measure in Phase 0 on a data set of 5,000 codes; cache by file hash; if it falls short, open an ADR replacing ADR-004 |
| 5 | Long paths and case differences on Windows | Medium | Errors when creating auxiliary working trees | Conventions in ADR-018; CI runs on Windows |
| 6 | An agent writes outside its scope or produces wrongly structured content | High | The run is rejected and usage is wasted | Check diffs in small units (section, CMP) so that only the faulty unit is rejected; error messages name the violating file so the run can be repeated |
| 7 | One maintainer for 28 components | High | Schedule delays | Build order by phase; stage packages share the core framework so their own parts are small; the evaluation suite detects regressions |

## 14. Approval

| Role | Full name | Date | Result |
|---|---|---|---|
| Product owner (also acting as Architect and Information Security in the sample project) | Huy | 29/11/2026 | Signed the TSD and DDD set version 0.1 |
| Product owner | Huy | 29/11/2026 | Signed the changed parts of TSD version 0.2 and DDD-05 version 0.2 (change request no. 3) |
