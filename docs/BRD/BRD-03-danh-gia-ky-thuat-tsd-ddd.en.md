---
sdlc: 1
id: BRD-03
type: BRD
stage: 1
title: "BRD-03. Stage 3: technical assessment, TSD and DDD"
language: en
version: "1.1"
parent: BRD-SDLC-STUDIO
translationOf: BRD-03
sourceHashes:
  "1": c9e1f5880f245811f05c130133fd575de91244766bdc19f539b330746b0891ed
  "2": 849fc55e86cd3d09f123f28363b869edb289c57347e7853f7596c486d6bd2c31
  "3": d9cc622af14f1f92da21141db7f823cfa2e0b1641fa584c920608ac4122285f1
  "4": 3f3dcb31c4ebcb1628e7cbe8c87acfee25211b190c413fb67ebd3358dfa7ba21
  "5": bbf9d6bcc917c7bc4a751e6fc810f6acbee2ac6490333d9a48d5f7872e5e433c
  "6": 2cb50d211eaaa202c2fa334f5eed4fc0a4a746b57f008809dfbcd3e02cdc7bed
  "7": 4886cb335b790b8ed3a4e920cb4701a6345b61609a83a3b6fa0f563dbad4e099
  "8": 04ea0d62007a72119da79e6936ccaa88316d7a8cbce58dacb7ce009d031de91d
  "9": 346abaeadad050a6cf8e9c59a0c621222310b8d2294ac72ac7f25c93a73d49fd
  "10": efd80f35d407e607628f4aecd2cbb154fe5e9533563f70c1e2b714106129e70b
  bang-ghi-nhan-thay-doi: 02a83371dcf0651aad32f1a9fa7b00311e396c712c2a329767e4bae6c9b56d5d
---
# BRD-03. Stage 3: technical assessment, TSD and DDD

| Attribute | Value |
|---|---|
| Document code | BRD-03 |
| Version | 1.1 |
| Status | Approved. Signed off by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview BRD](BRD-SDLC-Studio-tong-quan.vi.md) version 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) version 1.0 |
| Source requirements | BRQ-S3-01 to BRQ-S3-03 |
| Related objectives | BO-01, BO-02, BO-03, BO-04 |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version | Detailing the overview BRD | 0.1 |
| 0.1 | 28/11/2026 | Document header, section 10 | Turned two assumptions (the sample project is SDLC Studio itself; the web platform is self-installed on the product owner's machine) into confirmed decisions | The product owner confirmed decisions 14 and 17 of the overview BRD | 0.2 |
| 0.2 | 29/11/2026 | Document header | Recorded the product owner's approval of the document. Content unchanged from version 0.2 | The product owner signed off the BRD set | 1.0 |
| 1.0 | 30/11/2026 | Document header | Added parent document BRD-SDLC-STUDIO so that CHK-S1-07 reads the scope from the overview BRD | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 1.1 |

The product owner approved this document at version 1.0. The specific open items in section 10 have not been decided one by one; the accompanying recommendation is the default option until another decision is made. Shared capabilities follow BRD-00. Detailed requirement codes start from number 11; the "Parent" column holds the code in the overview BRD.

---

## 1. Purpose and scope

Stage 3 turns a signed SRS into two technical documents. The TSD (Techspec document) answers which architecture and technologies the system is built with, and why. The DDD (Detail design document) describes the design in enough detail for programming: data, APIs, processing flows, states.

In scope: assessment of technical options, architecture, architecture decisions, technology selection, data model, detailed API specification, sequence and state diagrams, threat model, gate 3.

Out of scope: writing source code; building real infrastructure (stage 7); UI design (stage 4).

## 2. Participants

| Role | Work in this stage |
|---|---|
| Architect | Drives the agents, chooses options, signs off the TSD and DDD |
| Information security | Reviews the threat model, signs off the TSD |
| Technical team lead | Reviews the feasibility of the DDD |
| Architecture agent | Proposes options, drafts the TSD |
| Detailed design agent | Drafts the DDD |
| Review agent | Reviews in a separate session |

## 3. Inputs and outputs

| Type | Name | Notes |
|---|---|---|
| Input | SRS in Signed status | Mandatory |
| Input | Technical constraints of the organisation | Entered by the user: mandatory technologies, prohibited technologies, available infrastructure |
| Input | Existing source code | For systems already in operation; optional |
| Output | TSD | Generates CMP and ADR codes |
| Output | DDD | Data model, machine-readable API specification, diagrams |
| Output | Threat model | Section of the TSD |
| Output | Table assigning FRs and NFRs to components | Part of the traceability matrix |

## 4. Business process

1. The user enters the technical constraints.
2. The architecture agent presents 2 to 3 architecture options, each with its advantages, disadvantages and level of compliance with each NFR.
3. The architect chooses an option. Each choice is recorded as an ADR containing context, decision, rejected options and consequences.
4. The agent drafts the TSD: architecture diagrams at the context, deployment block and component levels; the CMP list; technologies; threat model.
5. The agent assigns each FR and NFR to a CMP.
6. The agent drafts the DDD per CMP: data model, detailed API specification, a sequence diagram for each use case, a state diagram for each object with a lifecycle.
7. Submit the TSD and DDD to gate 3 following process 4.1 of BRD-00.

## 5. Detailed business requirements

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-S3-11 | The user enters technical constraints as a structured list: must use, must not use, available | BRQ-S3-01 | Mandatory | 2 |
| BRQ-S3-12 | The system presents at least 2 architecture options and a table comparing their level of compliance with each NFR of the SRS | BRQ-S3-01 | Mandatory | 2 |
| BRQ-S3-13 | Each architecture decision is recorded as an ADR with a code, a status (Proposed, Chosen, Superseded), context, decision, rejected options, consequences, related NFRs | BRQ-S3-01 | Mandatory | 2 |
| BRQ-S3-14 | The TSD has architecture diagrams at 3 levels: system context, deployment block, component. Each component has a CMP code and responsibilities | BRQ-S3-01 | Mandatory | 2 |
| BRQ-S3-15 | Each chosen technology records: name, version, licence, reason for selection, related ADR | BRQ-S3-01 | Mandatory | 2 |
| BRQ-S3-16 | The system prepares a table assigning each FR and NFR to at least one CMP | BRQ-S3-03 | Mandatory | 2 |
| BRQ-S3-17 | The DDD has a data model including entities, attributes, types, constraints, relationships, and an entity relationship diagram | BRQ-S3-01 | Mandatory | 2 |
| BRQ-S3-18 | The DDD has a detailed API specification in a machine-readable format. Each API of the SRS corresponds to at least one endpoint in the specification | BRQ-S3-01 | Mandatory | 2 |
| BRQ-S3-19 | The system compares the detailed API specification with the API specification of the SRS for field names, types, mandatoriness and error codes | BRQ-S3-03 | Mandatory | 2 |
| BRQ-S3-20 | The DDD has a sequence diagram for each UC and a state diagram for each object with states described in the SRS | BRQ-S3-01 | Mandatory | 2 |
| BRQ-S3-21 | The threat model lists assets, trust boundaries, threats and mitigations. Each mitigation leads back to a security NFR or a CMP | BRQ-S3-02 | Should have | 2 |
| BRQ-S3-22 | For a system already in operation, the agent reads the existing source code and records the current-state architecture before proposing changes | BRQ-S3-01 | Should have | 2 |
| BRQ-S3-23 | When the SRS is found incomplete or technically infeasible, the user creates a CR on the SRS from the stage 3 screen | BRQ-S3-01 | Mandatory | 2 |

## 6. Business rules

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S3-01 | Requirement coverage | WHEN an FR or NFR of the current deployment phase is not assigned to any CMP THEN CHK-S3-01 fails | |
| BR-S3-02 | Components have a reason to exist | WHEN a CMP has no FR or NFR assigned to it THEN CHK-S3-02 fails. EXCEPTION: a shared infrastructure CMP that is clearly marked and has an ADR explaining it | |
| BR-S3-03 | API match | WHEN the detailed API specification differs from the API specification of the SRS in field names, types, mandatoriness or error codes THEN CHK-S3-04 fails | Any difference requires changing the SRS through a CR |
| BR-S3-04 | Decisions are recorded | WHEN the TSD names a technology without a related ADR THEN CHK-S3-05 fails | |
| BR-S3-05 | NFRs have a solution | WHEN no ADR or CMP states how an NFR is met THEN CHK-S3-06 fails | |
| BR-S3-06 | Technical constraints | WHEN the TSD uses a technology on the "must not use" list THEN CHK-S3-07 fails | |

## 7. Gate 3

In addition to the shared checks CHK-COR-01 to CHK-COR-11:

<!-- sdlc:table declares=CHK -->
| Code | Check | Type |
|---|---|---|
| CHK-S3-01 | Every FR, NFR of the current deployment phase is assigned to at least one CMP | Blocking |
| CHK-S3-02 | Every CMP has an FR or NFR, or is an infrastructure CMP with an ADR | Blocking |
| CHK-S3-03 | The detailed API specification is valid against the format validation rule set | Blocking |
| CHK-S3-04 | The detailed API specification matches the API specification of the SRS | Blocking |
| CHK-S3-05 | Every technology has an ADR, a version and a licence | Blocking |
| CHK-S3-06 | Every NFR has an ADR or CMP stating how it is met | Blocking |
| CHK-S3-07 | No technology on the must-not-use list is used | Blocking |
| CHK-S3-08 | Every UC has a sequence diagram; every object with states in the SRS has a state diagram | Blocking |
| CHK-S3-09 | Every data entity is used by at least one API or CMP | Blocking |
| CHK-S3-10 | Threat without a mitigation | Flag |
| CHK-S3-11 | Option does not meet an NFR threshold (assessed by the review agent) | Flag |
| CHK-S3-12 | Number of CMPs, ADRs, entities, API endpoints | Statistics |

Signers: the architect signs off the TSD and DDD; information security signs off the TSD.

## 8. Required screens

Technical constraints; architecture option comparison; ADR list and details; architecture diagram viewer; table assigning FRs, NFRs to CMPs; data model viewer; API specification viewer and results of comparison with the SRS; threat model; gate 3.

## 9. Acceptance criteria

1. From the signed SRS of the sample project, the system creates a TSD and DDD containing all the content in BRQ-S3-13 to BRQ-S3-20.
2. 100 % of the FRs and NFRs of the sample project are assigned to a CMP.
3. A DDD seeded with 1 API field whose type differs from the SRS, 1 FR not assigned to a CMP and 1 technology without an ADR is blocked by gate 3 with exactly 3 violations.
4. A CR changing an API in the SRS reopens gate 3 and lists exactly the affected endpoints and sequence diagrams.

## 10. Specific assumptions, risks and open items

| Type | Content |
|---|---|
| Consequence of decision 14 | Because the sample project is SDLC Studio, the TSD of SDLC Studio will decide the technical open items raised in BRD-00: source file format, how to connect to Claude via subscription and API |
| Risk | The agent proposes technologies out of the model's habits rather than according to the NFRs. Handling: BRQ-S3-12 requires a comparison per NFR; BR-S3-04 requires an ADR |
| Risk | The DDD is too detailed, duplicates the source code and diverges when the code changes. Handling: the API specification and data model are in machine-readable formats so that stage 5 checks them automatically |
| Open item 03-1 | Whether stage 3 and stage 4 run in parallel after gate 2 or sequentially. The overview BRD shows them in parallel. Recommendation: in parallel, because a one-person team still benefits when agents run concurrently |
| Open item 03-2 | Whether the threat model is Should have or Mandatory. Recommendation: Mandatory for projects with a High risk level |
