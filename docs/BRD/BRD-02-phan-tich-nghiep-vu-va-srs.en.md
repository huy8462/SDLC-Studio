---
sdlc: 1
id: BRD-02
type: BRD
stage: 1
title: "BRD-02. Stage 2: business analysis and SRS"
language: en
version: "1.1"
parent: BRD-SDLC-STUDIO
translationOf: BRD-02
sourceHashes:
  "1": 033b4af3f6a52e4203515976c3efddea514c728c84a6fdef4f9a5acef2670318
  "2": fad55e37c52f0934869138da778341785298833c484069c26d5265dad618d659
  "3": 4bcb449cb8bc1b7fcc8c7b1adae34938c32ce022c22eaaba03cdd95453bbc607
  "4": 62000ceeb795dadfa8825ab518eea92ec73d26a03e58bd5c8508aba954bbcd8a
  "5": 242f7218d6741ac6def5639005747e5cbb6ea49649eb58e9b769857ff8f60071
  "6": e310e9143673aec8c5173ecb32e0c95c55f184985d1bc97fc67b0c677968854b
  "7": 8d10ab56890916bf9d5f9a3be2b8baa4b2868cf739c9ea70828d2bfc1e269f60
  "8": f0544921ab42ddda3bbc36b445e4a061253aebe5eef88bd915740ec2aaee8f80
  "9": 5f9d3b7a99294ed0efe93f706b97a8fd06d7d6c9240c8d985b53972c7d8fbe7a
  "10": 648b03c863001c5f6f0f9455b47d04b95e72ae2d54284c06bd26b13e72f34242
  bang-ghi-nhan-thay-doi: 02a83371dcf0651aad32f1a9fa7b00311e396c712c2a329767e4bae6c9b56d5d
---
# BRD-02. Stage 2: business analysis and SRS

| Attribute | Value |
|---|---|
| Document code | BRD-02 |
| Version | 1.1 |
| Status | Approved. Signed off by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview BRD](BRD-SDLC-Studio-tong-quan.vi.md) version 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) version 1.0 |
| Source requirements | BRQ-S2-01, BRQ-S2-02 |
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

Stage 2 turns a signed BRD into an SRS detailed enough for design, programming and testing. This stage has existing assets: the product owner's SRS skill set (conventions, section-by-section writing, business rules, screens, APIs, diagrams, traceability, change management, publishing).

In scope: BRD analysis, process description, use cases, functional requirements, business rules, non-functional requirements, screen specifications and wireframes, API specifications, error codes, traceability matrix, gate 2.

Out of scope: architecture and data design (stage 3); complete UI design and prototypes (stage 4); the full test case set (stage 6).

## 2. Participants

| Role | Work in this stage |
|---|---|
| Business analyst (BA) | Drives the agents, reviews and edits the SRS |
| Business unit | Answers business questions, signs off the SRS |
| BA team lead | Signs off the SRS |
| Analysis agent | Assesses the BRD, drafts the SRS section by section |
| Review agent | Reviews the SRS in a separate session |

## 3. Inputs and outputs

| Type | Name | Notes |
|---|---|---|
| Input | BRD in Signed status | Mandatory |
| Input | Current-state documents uploaded by the user | Optional |
| Output | BRD assessment report | List of gaps, contradictions and questions for the business |
| Output | SRS | Generates FR, BR, NFR, UC, SCR, API, EVT and ERR codes |
| Output | API specification file | XLSX |
| Output | Traceability matrix from BO and BRQ to FR, BR, SCR, API | XLSX and HTML |

## 4. Business process

1. The agent assesses the BRD and prepares a report: BRQs without enough information to write FRs, contradictions, questions for the business.
2. The BA answers the questions or records them as open items of the SRS. Questions that reveal an error in the BRD become a CR on the BRD.
3. The agent prepares the scope table by phase and the function list. The BA approves the list before detailed writing.
4. The agent drafts the SRS section by section: process and diagrams, use cases, FRs, BRs with numeric examples, NFRs, screens, APIs, error codes.
5. The BA reviews each section on the web. The system runs traceability checks after each save.
6. Submit to gate 2 following process 4.1 of BRD-00.

## 5. Detailed business requirements

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-S2-11 | The system prepares a BRD assessment report before the SRS is written, including the list of BRQs lacking information, contradictions and questions for the business | BRQ-S2-01 | Mandatory | 1 |
| BRQ-S2-12 | From a question that reveals an error in the BRD, the user creates a CR on the BRD in one action | BRQ-S2-01 | Should have | 1 |
| BRQ-S2-13 | The SRS has a scope table by deployment phase and a function list; every FR and UC refers to this table | BRQ-S2-01 | Mandatory | 1 |
| BRQ-S2-14 | Each FR has: a code, a single-point statement with a clear subject and verb, a source BRQ, a deployment phase, a priority | BRQ-S2-01 | Mandatory | 1 |
| BRQ-S2-15 | Each BR has all of: scope of application, WHEN condition, THEN behaviour, EXCEPTION. A BR with a formula must have a numeric example | BRQ-S2-01 | Mandatory | 1 |
| BRQ-S2-16 | The system recalculates the numeric example of each BR with a formula and compares it with the result stated in the SRS | BRQ-S2-02 | Mandatory | 1 |
| BRQ-S2-17 | Each NFR has a measurable target and a verification method. Figures not yet confirmed are marked "(proposed)" and are listed in the open items | BRQ-S2-01 | Mandatory | 1 |
| BRQ-S2-18 | Each SCR screen has: purpose, related FRs, wireframe, field table (name, type, mandatory, validation rule), permissions, states, messages | BRQ-S2-01 | Mandatory | 1 |
| BRQ-S2-19 | Each API has: purpose, related FRs, input and output tables, error codes, idempotency rules, timeout and retry, sample data. The system exports the API specification file to XLSX | BRQ-S2-01 | Mandatory | 1 |
| BRQ-S2-20 | Each ERR error code has: triggering condition, message to the user, system response, recommended action | BRQ-S2-01 | Mandatory | 1 |
| BRQ-S2-21 | The system draws process, sequence, state and use case diagrams from the descriptions in the SRS, displays them on the web and inserts them into exports | BRQ-S2-01 | Mandatory | 1 |
| BRQ-S2-22 | The user asks the agent to rewrite a section. The agent edits only that section and the sections whose codes refer directly to it | BRQ-S2-01 | Mandatory | 1 |
| BRQ-S2-23 | The system scans for vague words using the domain pack's list and points out each location with a suggestion to rewrite it using a measurable target | BRQ-S2-02 | Mandatory | 1 |
| BRQ-S2-24 | The stage 2 pack reuses the existing SRS skill set, after replacing the internal bank template with a self-built template | BRQ-S2-01 | Mandatory | 0 |

## 6. Business rules

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S2-01 | BRQ coverage | WHEN a Mandatory BRQ within the scope of the SRS has no FR referring to it THEN CHK-S2-01 fails. EXCEPTION: the BRQ is recorded as "Not applicable" with a reason in the SRS | Through BRQs, every BO has FRs |
| BR-S2-02 | Numeric examples | WHEN the recalculated result of a numeric example differs from the result stated in the SRS THEN CHK-S2-05 fails | Allowed difference is 0 |
| BR-S2-03 | Measurable NFRs | WHEN an NFR has no target with a number and a unit, and is not listed in the open items either, THEN CHK-S2-04 fails | |
| BR-S2-04 | Screens and APIs link to FRs | WHEN an SCR, API or EVT does not refer to any FR THEN CHK-S2-03 fails | |
| BR-S2-05 | Correcting the BRD from stage 2 | WHEN analysis finds the BRD wrong or incomplete THEN the BRD is not edited directly; a CR is created per BR-COR-06 | Keeps the BRD sign-off valid |
| BR-S2-06 | Versions | WHEN content is added, edited or removed THEN the second number of the version is increased. WHEN an approved change to the architecture or a major change to the scope is made THEN the first number is increased | Per the conventions of the SRS skill set |

## 7. Gate 2

In addition to the shared checks CHK-COR-01 to CHK-COR-11 (CHK-COR-09 is of type Blocking at this gate):

<!-- sdlc:table declares=CHK -->
| Code | Check | Type |
|---|---|---|
| CHK-S2-01 | Every Mandatory BRQ in scope has at least one FR | Blocking |
| CHK-S2-02 | Every FR has a source BRQ, a deployment phase and a priority | Blocking |
| CHK-S2-03 | Every SCR, API, EVT refers to at least one FR | Blocking |
| CHK-S2-04 | Every NFR has a measurable target or is listed in the open items | Blocking |
| CHK-S2-05 | Every numeric example matches when recalculated | Blocking |
| CHK-S2-06 | Every BR has scope, WHEN and THEN | Blocking |
| CHK-S2-07 | Every error code referenced by an SCR or API is in the ERR table | Blocking |
| CHK-S2-08 | Every SCR field has a type and a validation rule | Blocking |
| CHK-S2-09 | FR contains more than one point or cannot be verified (assessed by the review agent) | Flag |
| CHK-S2-10 | Edge cases of a BR are not described (assessed by the review agent) | Flag |
| CHK-S2-11 | Number of FRs, BRs, NFRs, SCRs, APIs; number of open items | Statistics |

Signers: the BA team lead and the business unit.

## 8. Required screens

BRD assessment report and Q&A; scope table and function list; section-by-section SRS editor; FR, BR, NFR tables; screen and wireframe viewer; API table; diagram viewer; vague word scan and numeric example results; gate 2.

## 9. Acceptance criteria

1. From the signed BRD of the sample project, the system creates an SRS containing all the section types in BRQ-S2-13 to BRQ-S2-21.
2. Traceability from BO through BRQ to FR of the sample project reaches 100 %.
3. An SRS seeded with 1 BRQ without an FR, 1 NFR without a target, 1 wrong numeric example and 1 vague word is blocked by gate 2 with exactly 4 violations.
4. A request to rewrite an FR does not change the content of sections that do not refer to that FR.
5. The SRS can be exported to DOCX and HTML in both languages; the API specification file can be exported to XLSX.

## 10. Specific assumptions, risks and open items

| Type | Content |
|---|---|
| Assumption | The existing SRS skill set may be released as open source after the template is replaced (GD-04 of the overview BRD) |
| Consequence of decision 14 | Because the sample project is SDLC Studio, the SRS of SDLC Studio itself is the first product of this stage |
| Risk | A long SRS exceeds the model's context limit, causing the agent to miss items or produce contradictions between sections. Handling: draft section by section (step 4), run traceability checks after each save |
| Risk | The self-built template diverges from the habits of the next target organisation. Handling: the template lives in the domain pack and can be replaced without changing the core |
| Open item 02-1 | How far stage 2 wireframes should go so as not to overlap with stage 4. Recommendation: stage 2 has only the layout and the field list; stage 4 produces the complete UI and prototypes |
| Open item 02-2 | Whether the self-built SRS template set keeps the section structure of the bank template currently in use or is redesigned. Recommendation: keep the section structure, rewrite the sample content |
