---
sdlc: 1
id: BRD-04
type: BRD
stage: 1
title: "BRD-04. Stage 4: UI/UX design and prototype"
language: en
version: "1.1"
parent: BRD-SDLC-STUDIO
translationOf: BRD-04
sourceHashes:
  "1": d98ff313dca026564a7215251e3db8bf211d5c92a7d80ce61ddb959c1e94bc3e
  "2": 8fedbb90a4ea25a4eb0448b4e236ea30aa3a3cafd4b2cda0062655db7900d08c
  "3": b11f27a4a75fe1f293871fa8061be503dbe7e2ad3306e37f1a77a71687c2eb26
  "4": 253417be7297f3a48c7739d2c290922679df185a8b74d4610bd11b34a4471f88
  "5": 2999ad735883a80a93906ede232bfc662e09db1a40cebb1ff832cbffac2a8227
  "6": 8c2b6750a156f389c390d11667ed26a5a7fb3b2c4cc0b45d5d4cef7100809c27
  "7": ac9c8c3e20cc945d6ac598289da388956c72630f517ad72f54145469a9fbbdec
  "8": d46e69913c98e3cd5a3ff761f5def28d0d4f117f7618debf817bb9936f422e06
  "9": 2f6154439ac245321a9b2dc60f56d22d5a5c231801a2ce54315e6d169dce858e
  "10": 4eab03b7c1a40c73f03aef389979badb3b68bdc85e1b38c598faa237c59002b3
  bang-ghi-nhan-thay-doi: 02a83371dcf0651aad32f1a9fa7b00311e396c712c2a329767e4bae6c9b56d5d
---
# BRD-04. Stage 4: UI/UX design and prototype

| Attribute | Value |
|---|---|
| Document code | BRD-04 |
| Version | 1.1 |
| Status | Approved. Signed off by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview BRD](BRD-SDLC-Studio-tong-quan.vi.md) version 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) version 1.0 |
| Source requirements | BRQ-S4-01, BRQ-S4-02 |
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

Stage 4 turns the SCR screens of the SRS into a UI design and a clickable prototype, so that the business can approve them before programming.

In scope: UI design system, screen flows, design of each screen, prototype, accessibility checks, gate 4.

Out of scope: UI source code of the real product (stage 5); user research through interviews; brand identity design.

## 2. Participants

| Role | Work in this stage |
|---|---|
| UI/UX designer | Drives the agents, adjusts the design |
| Business unit | Tries out the prototype, comments, signs off |
| Design lead | Signs off the design system and the design |
| Design agent | Drafts the design system, designs screens, builds the prototype |
| Review agent | Reviews in a separate session, including viewing screenshots |

## 3. Inputs and outputs

| Type | Name | Notes |
|---|---|---|
| Input | SRS in Signed status | SCR specifications, UCs, error codes, permissions |
| Input | Existing identity of the organisation | Colours, fonts, logo; optional |
| Output | UI design system | Colours, typography, spacing, reusable components |
| Output | Screen flow diagram | Per UC |
| Output | Design of each SCR | Including the states of the screen |
| Output | Clickable prototype | Runs in a browser |
| Output | Business review record | Per SCR |

## 4. Business process

1. The agent drafts the UI design system from the existing identity, or proposes a new one if none exists. The design lead approves the design system before screens are designed.
2. The agent creates a screen flow diagram for each UC.
3. The agent designs each SCR according to the field table, permissions and states in the SRS.
4. The agent builds the prototype, linking the screens according to the flows, using sample data.
5. The system takes screenshots of each screen at the configured sizes and runs accessibility checks.
6. The business tries out the prototype on the web and records comments per SCR. Comments that change requirements are turned into CRs on the SRS.
7. Submit to gate 4 following process 4.1 of BRD-00.

## 5. Detailed business requirements

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-S4-11 | The UI design system defines colours, typography, spacing and a list of reusable components, stored in a format that stage 5 can reuse | BRQ-S4-01 | Mandatory | 2 |
| BRQ-S4-12 | The system creates a screen flow diagram for each UC; each node is an SCR | BRQ-S4-01 | Mandatory | 2 |
| BRQ-S4-13 | Each SCR has a design for the states: default, loading, empty, error, and the permission-based states described in the SRS | BRQ-S4-01 | Mandatory | 2 |
| BRQ-S4-14 | The design of an SCR shows every field in the field table of the SRS and no field outside the table | BRQ-S4-02 | Mandatory | 2 |
| BRQ-S4-15 | The prototype runs in a browser, opens from the SDLC Studio web platform, switches screens by clicking according to the flows, and uses sample data | BRQ-S4-01 | Mandatory | 2 |
| BRQ-S4-16 | Each screen in the prototype shows its SCR code and links to the SCR specification and the related FRs | BRQ-S4-02 | Mandatory | 2 |
| BRQ-S4-17 | The system takes screenshots of each prototype screen at the sizes configured by the project and stores them in the repo | BRQ-S4-02 | Mandatory | 2 |
| BRQ-S4-18 | The system runs automated accessibility checks on each screen and reports violations by level | BRQ-S4-02 | Mandatory | 2 |
| BRQ-S4-19 | The user records comments on each prototype screen. Each comment has a status: New, Fixed, Turned into CR, Won't fix | BRQ-S4-01 | Mandatory | 2 |
| BRQ-S4-20 | The user asks the agent in words to change a screen. The agent changes only that screen and keeps to the design system | BRQ-S4-01 | Mandatory | 2 |
| BRQ-S4-21 | The system imports designs from an external design tool or exports to that tool | BRQ-S4-01 | Optional | 2 |

## 6. Business rules

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S4-01 | Screen coverage | WHEN an SCR of the current deployment phase has no screen in the prototype THEN CHK-S4-01 fails | |
| BR-S4-02 | No screens outside the SRS | WHEN the prototype has a screen that does not carry an SCR code of the SRS THEN CHK-S4-02 fails | Adding a screen requires adding an SCR to the SRS through a CR |
| BR-S4-03 | Field table match | WHEN the set of fields in the design differs from the set of fields in the field table of the SCR THEN CHK-S4-03 fails | Compared by field name |
| BR-S4-04 | Use of the design system | WHEN a screen uses a colour, font size or spacing value that is not in the design system THEN CHK-S4-05 fails | |
| BR-S4-05 | Comments that change requirements | WHEN a business comment asks to add, remove or change a field, flow or rule THEN the design is not changed directly; a CR is created on the SRS | Keeps the SRS and the design consistent |
| BR-S4-06 | Closing comments | WHEN comments remain in New status THEN CHK-S4-07 fails | |

## 7. Gate 4

In addition to the shared checks CHK-COR-01 to CHK-COR-11:

<!-- sdlc:table declares=CHK -->
| Code | Check | Type |
|---|---|---|
| CHK-S4-01 | Every SCR of the current deployment phase has a screen in the prototype | Blocking |
| CHK-S4-02 | Every prototype screen carries an existing SCR code and leads back to at least one FR | Blocking |
| CHK-S4-03 | The set of fields of each screen matches the field table of the SCR | Blocking |
| CHK-S4-04 | Every flow in the screen flow diagram can be clicked through from start to end in the prototype | Blocking |
| CHK-S4-05 | Every screen uses only values from the design system | Blocking |
| CHK-S4-06 | No accessibility violation at the critical level according to the chosen criteria set | Blocking |
| CHK-S4-07 | No comments remain in New status | Blocking |
| CHK-S4-08 | Each SCR has screenshots at all configured sizes, taken from the current prototype version | Blocking |
| CHK-S4-09 | Layout defects in screenshots: overflowing text, overlapping elements, clipped content (assessed by the review agent viewing the images) | Flag |
| CHK-S4-10 | Error messages on screen do not match the ERR table of the SRS | Flag |
| CHK-S4-11 | Number of screens, number of states, number of comments by status | Statistics |

Signers: the business unit and the design lead.

## 8. Required screens

UI design system; screen flow diagram; SCR list and design status; prototype viewer with commenting; screenshot gallery; accessibility check results; gate 4.

## 9. Acceptance criteria

1. Every SCR of the sample project has a screen in the prototype, with all the states in BRQ-S4-13.
2. A prototype seeded with 1 SCR missing a screen, 1 screen with an extra field and 1 colour outside the design system is blocked by gate 4 with exactly 3 violations.
3. A person not involved in the design completes one UC flow in the prototype without guidance outside the screens.
4. A comment asking to add a field is turned into a CR on the SRS, and gate 2 is reopened.

## 10. Specific assumptions, risks and open items

| Type | Content |
|---|---|
| Assumption | The prototype is a static website generated by the agent; no paid design tool is needed |
| Consequence of decision 14 | Because the sample project is SDLC Studio, the prototype of the SDLC Studio web platform itself is the product of this stage |
| Risk | The aesthetic quality of agent-generated designs is uneven. Handling: approve the design system first (step 1); BR-S4-04 enforces use of the design system; the review agent views the screenshots |
| Risk | The prototype is used directly as product source code, skipping stage 5. Handling: the prototype is stored in a separate folder; stage 5 reuses only the design system |
| Open item 04-1 | The accessibility criteria set and which level counts as "critical". Recommendation: follow a public standard, chosen in the SRS |
| Open item 04-2 | The default screen sizes. Recommendation: one desktop size and one phone size; the project configures more |
| Open item 04-3 | Whether to integrate an external design tool in phase 2 (BRQ-S4-21). Recommendation: no, to reduce the scope for a one-person team |
