---
sdlc: 1
id: SRS-04
type: SRS
stage: 2
title: "SRS-04. Stage 4: UI/UX design and prototype"
language: en
version: "0.5"
translationOf: SRS-04
sourceHashes:
  "1": 8ede4329dde98ceb1eba931e6fe37a1126b5c2cfd5b46132fa9480d654a0dbd8
  "2": 41d2b8a7aa833bbfa2da23e1b328eee85112bd3b1f8d353c7e3292babb4159bf
  "3": ca561fec036601742cc9f3606ec34fd5bdb74817d061452eb3930f4760592290
  "4": a49e3c521427492d709ec48924268be643e1cec15d1d89a1889e70d7b8cfb1c0
  "5": 415e52f236479e3bb0b6594644f942956fd4ec42c2638443a275cccc6282df2a
  "6": 1d737077bd013be0021859cc2859de5fb3f0acadcf3707f89af4cd8e4e43898c
  "7": 584568d10b69fa58ed9efcc4b3578aee79492e150b6a13b4a7b6b45f586a91b4
  "8": 255f3f3dcad8605bf593f63a4e484b205f9ba6fa4571af6b655ef389c20be612
  "9": 326befb04375785fadad57c49b31cbe8ad550b438b107265dd1db3a29987572d
  "10": fd2d1efd8ab473ccd29cc420ae414d7e8dc393f337599416cd8b04f5133f8bb1
  "11": 4ddc73bede9a219a92e9099686de9d4a63a7f67eb9e9635d407e28ecbd01c7d0
  "12": 3959744ae2a8a3a70f40a078e04cd98fce781494032c54b54cacf87b9328c86d
  "13": 74023fc9490d470ff195d97183845752b687fdb186e4249373dc6c40b5558f99
  bang-ghi-nhan-thay-doi: e03d93954c59d81c4b81dad90ffdc4746eac65aa8a0b722cf2a983204c43ab65
---
# SRS-04. Stage 4: UI/UX design and prototype

| Attribute | Value |
|---|---|
| Document code | SRS-04 |
| Version | 0.5 |
| Status | Signed: signed off by the product owner on 28/11/2026; version 0.2 per change request no. 4 (the five proposals of stage 4), approved by the product owner on 29/11/2026; version 0.3 records the product owner's decisions of 29/11/2026 on Open item 33, 34, 35; version 0.4 per change request no. 8 (content fixes for traceability violations), approved by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview SRS](SRS-SDLC-Studio-tong-quan.vi.md) version 0.1; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) version 0.1 |
| Source BRD | [BRD-04](../BRD/BRD-04-thiet-ke-ui-ux-va-prototype.vi.md) version 0.2: BRQ-S4-11 to BRQ-S4-21, BR-S4-01 to 06, CHK-S4-01 to 11 |
| Function | 14 |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version from BRD-04 | The product owner requested the SRS set | 0.1 |
| 0.1 | 29/11/2026 | FR-S4-07, BR-S4-22, section 6, section 7.2, CHK-S4-08, CHK-S4-10, acceptance criterion 5, section 13 | Screenshots are regenerable evidence: the repo stores only the screenshot index and the screenshots of the default state; screenshots of other states are retaken when needed; CHK-S4-10 compares error messages after removing the trailing ", with …" part; added the field table of SCR-47 (1 field); closed Open item 48 | Change request no. 4: the five proposals of stage 4 approved by the product owner when signing stage 4 on 29/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | Section 1.2, FR-S4-07, FR-S4-08, FR-S4-11, BR-S4-24, section 13 | Removed the pending confirmation notes: WCAG 2.2 level AA, and the two highest levels are "critical"; default sizes 1440 × 900 and 390 × 844; no integration of an external design tool in Phase 2 | The product owner decided Open item 33, 34, 35 on 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | FR-S4-01, FR-S4-04, FR-S4-06, FR-S4-08, FR-S4-09 | FRs now refer to BR-S4-01 to 06, BR-S4-23, BR-S4-24 | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 0.4 |
| 0.4 | 30/11/2026 | BR-S4-21 to 24 | Added the Scope, WHEN and THEN labels; the rule content is unchanged | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 0.5 |

The product owner signed off this document on 28/11/2026; content still marked "(pending confirmation, Open item n)" uses the proposed value until it is decided separately. Shared functions follow SRS-00. Codes FR-S4-01 to FR-S4-11 correspond to BRQ-S4-11 to BRQ-S4-21 respectively.

In this document, "SCR" refers to a screen of the project being designed, taken from that project's SRS. The screens of SDLC Studio itself used for stage 4 are SCR-47 to SCR-52.

---

## 1. General description

### 1.1. Purpose

This document specifies the functions that turn the SCR screens of the SRS into a UI design and a clickable prototype, so that the business can approve them before programming.

### 1.2. Scope

In scope: the UI design system, screen flow diagrams, the design of each SCR by state, the prototype, screenshots, accessibility checks, business comments, gate 4. Screens SCR-47 to SCR-52. Integration API-07.

Out of scope: UI source code of the real product (stage 5); user research through interviews; brand identity design; integration of an external design tool in Phase 2 (decided by the product owner on 29/11/2026).

### 1.3. Actors

| Actor | System role | Tasks |
|---|---|---|
| UI/UX designer | Author | Controls agents, adjusts the design, handles comments |
| Business unit | Signer | Tries out the prototype, records comments, signs |
| Design lead | Signer | Approves the design system, signs the design |
| Design agent | (agent) | Drafts the design system, designs screens, builds the prototype |
| Review agent | (agent) | Reviews in a separate session, including viewing screenshots |

### 1.4. Inputs and outputs

| Type | Name | Storage location |
|---|---|---|
| Input | SRS in the Signed state: SCR specifications, UCs, ERRs, permissions | `docs/SRS` |
| Input | Existing identity of the organisation: colours, fonts, logo (optional) | `docs/UIUX` |
| Output | UI design system in a machine-readable format | `docs/UIUX` |
| Output | Screen flow diagrams per UC; design of each SCR by state | `docs/UIUX` |
| Output | Prototype running in a browser | `docs/UIUX`, a separate folder apart from the product source code |
| Output | Screenshots; accessibility check results; comment record per SCR | `docs/UIUX` |

## 2. Business process

```mermaid
flowchart TD
    A[Signed SRS] --> B[Agent drafts the design system: SCR-47]
    B --> C{Design lead approves the design system?}
    C -- Not yet --> B
    C -- Approve --> D[Agent creates screen flow diagrams per UC: SCR-48]
    D --> E[Agent designs each SCR by state: SCR-49]
    E --> F[Agent builds the prototype linked by flow]
    F --> G[System takes screenshots and runs accessibility checks: SCR-51, SCR-52]
    G --> H[Business tries out the prototype, records comments: SCR-50]
    H --> I{Comment type}
    I -- Change of field, flow, rule --> J[Create a CR on the SRS: BR-S4-05]
    I -- Design adjustment --> K[Ask the agent to change one screen]
    K --> G
    I -- No New comments left --> L[Submit to gate 4]
```

| Step | Actor | Action | Screen | System processing | Next step | Notes |
|---|---|---|---|---|---|---|
| 1 | UI/UX designer | Uploads the existing identity (if any); clicks draft design system | SCR-47 | Runs the design agent; saves the design system | 2 | FR-S4-01 |
| 2 | Design lead | Approves the design system | SCR-47 | Records the approved state, the approver and the time | 3 | FR-S4-12 |
| 3 | UI/UX designer | Clicks design | SCR-06 | Runs the agent: flow diagrams, design of each SCR, prototype | 4 | Design system not approved: ERR-S4-01 |
| 4 | System | (none) | SCR-51, SCR-52 | Takes screenshots of each screen in each state and at each size; runs accessibility checks (API-07) | 5 | FR-S4-07, FR-S4-08 |
| 5 | Business unit | Clicks through the prototype; records comments on each screen | SCR-50 | Saves the comments in the New state, tagged with the SCR code | 6 | FR-S4-09 |
| 6 | UI/UX designer | Handles each comment: requests a change, turns it into a CR, or won't fix with a reason | SCR-50 | Runs the agent to change one screen; or opens SCR-16; updates the comment state | 4 or 7 | FR-S4-10, BR-S4-05 |
| 7 | UI/UX designer | Submits to gate 4 | SCR-06 | Per SRS-00 section 2.1 | End | |

## 3. Use cases

### 3.1. Use case list

<!-- sdlc:table declares=UC -->
| Code | Name | Actor | Priority | Main FRs |
|---|---|---|---|---|
| UC-14.1 | Draft and approve the UI design system | UI/UX designer, Design lead | Must Have | FR-S4-01, FR-S4-12 |
| UC-14.2 | Design screens and build the prototype | UI/UX designer, design agent | Must Have | FR-S4-02 to 06, FR-S4-13 |
| UC-14.3 | Take screenshots and run accessibility checks | System | Must Have | FR-S4-07, FR-S4-08 |
| UC-14.4 | Try out the prototype and record comments | Business unit | Must Have | FR-S4-09 |
| UC-14.5 | Request a change to one screen | UI/UX designer, design agent | Must Have | FR-S4-10 |

### 3.2. Main use case specifications

| Attribute | Content |
|---|---|
| Use Case ID | UC-14.4 |
| Name | Try out the prototype and record comments |
| Description | As a business unit, I want to click through the prototype and record comments directly on each screen, so that the design is adjusted before programming |
| Actor(s) | Business unit; UI/UX designer |
| Priority | Must Have |
| Trigger | The user opens SCR-50 |
| Pre-Condition(s) | The prototype has been built; each prototype screen carries an SCR code |
| Post-Condition(s) | Each comment is saved with the SCR code, the author, the time and the state; no comment remains in the New state on submission to the gate |
| Basic Flow | 1. The system opens the prototype in SCR-50, displaying the SCR code and links to the SCR specification and the related FRs of the screen being viewed. 2. The user clicks to move between screens along the flow. 3. The user enters a comment for the screen being viewed and clicks "Send". 4. The system saves the comment in the New state. 5. The UI/UX designer opens the comment list and chooses how to handle each comment |
| Alternative Flow | 5a. "Request a change": the system runs UC-14.5; when the author accepts the result, the comment moves to Fixed. 5b. "Turn into CR": the system opens SCR-16 prefilled with the SCR code and the comment content; when the CR is saved, the comment moves to Turned into CR and records the CR code. 5c. "Won't fix": a reason is mandatory; the comment moves to Won't fix |
| Exception Flow | 3a. Empty comment: ERR-S4-02. 5d. "Won't fix" without a reason: ERR-S4-03. 5e. A comment asks to add, remove or change a field, flow or rule, and the author chooses "Request a change": the system cannot classify it automatically; the review agent flags the design when it deviates from the field table, and CHK-S4-03 blocks it |
| Business Rules | BR-S4-05, BR-S4-06, BR-S4-23 |
| Non-Functional Requirement | NFR-15 |

## 4. Functional requirements

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-S4-01 | The UI design system defines colours, typography, spacing and a list of reusable components; each value has a name; it is stored in a machine-readable format so that stage 5 can reuse it (BR-S4-04) | BRQ-S4-11 | Mandatory | 2 |
| FR-S4-02 | The system creates one screen flow diagram for each UC; each node is an SCR, each edge is an action that moves from one screen to another | BRQ-S4-12 | Mandatory | 2 |
| FR-S4-03 | Each SCR has a design for the states: default, loading, empty, error, and one state for each permission level stated in the SRS (BR-S4-21) | BRQ-S4-13 | Mandatory | 2 |
| FR-S4-04 | The system compares the set of fields in the design of each SCR with the field table of the SRS by field name and reports missing fields and extra fields (BR-S4-03) | BRQ-S4-14 | Mandatory | 2 |
| FR-S4-05 | The prototype runs in a browser, opens from the SDLC Studio web platform, switches screens by clicking according to the flow diagrams, and uses only sample data | BRQ-S4-15 | Mandatory | 2 |
| FR-S4-06 | Each screen in the prototype carries an SCR code; the prototype viewer displays that code with links to the SCR specification and the related FRs (BR-S4-01, BR-S4-02) | BRQ-S4-16 | Mandatory | 2 |
| FR-S4-07 | The system takes screenshots of each prototype screen in each state and at each size configured by the project, and records the SCR code, state, size and prototype commit hash for each screenshot. The repo stores the screenshot index and the screenshots of the default state; screenshots of other states are regenerable evidence, which the system retakes from the prototype when they need to be viewed and on submission to the gate, and are not stored in the repo (BR-S4-22) (default sizes: 1440 × 900 and 390 × 844 pixels, decided by the product owner on 29/11/2026) | BRQ-S4-17 | Mandatory | 2 |
| FR-S4-08 | The system runs automated accessibility checks on each screen and reports each violation with its rule, level and element (criteria set: WCAG 2.2 level AA, decided by the product owner on 29/11/2026) (BR-S4-24) | BRQ-S4-18 | Mandatory | 2 |
| FR-S4-09 | The user records comments on each prototype screen. Each comment has a state: New, Fixed, Turned into CR, Won't fix (BR-S4-05, BR-S4-06, BR-S4-23) | BRQ-S4-19 | Mandatory | 2 |
| FR-S4-10 | The user asks the agent in words to change one screen. The system accepts only changes to that screen and discards every change to the design system | BRQ-S4-20 | Mandatory | 2 |
| FR-S4-11 | The system imports designs from an external design tool or exports to that tool (not done in Phase 2, decided by the product owner on 29/11/2026) | BRQ-S4-21 | Optional | 2 |
| FR-S4-12 | The system runs the screen design agent only after the Design lead approves the design system; editing the design system after approval returns it to the pending approval state | BRQ-S4-11 | Mandatory | 2 |
| FR-S4-13 | The system stores the prototype in a separate folder in `docs/UIUX`, apart from the product source code folder | BRQ-S4-15 | Mandatory | 2 |

## 5. Business rules

BR-S4-01 to BR-S4-06 keep the codes and content of section 6 of BRD-04. Additional rules:

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S4-21 | Mandatory states of an SCR | Scope: every SCR with a phase less than or equal to the current phase. WHEN the prototype of an SCR is checked THEN the set of mandatory states = 4 common states (default, loading, empty, error) + one state for each permission level of the SCR in the SRS. EXCEPTION: an SCR marked "loads no data" with a reason does not need "loading" and "empty" | Example: an SCR with 2 permission levels needs 4 + 2 = 6 states |
| BR-S4-22 | Required number of screenshots | Scope: every SCR in the prototype. The number of screenshots required in the repo for an SCR = the number of configured sizes, being the screenshots of the default state at each size, with the corresponding row in the screenshot index. WHEN a screenshot has a commit hash different from the latest commit hash touching that screen's files THEN the screenshot is not counted. Screenshots of the other states (number of mandatory states × number of sizes, excluding the default state) are regenerable evidence: the system retakes them from the prototype at the commit hash of the submission when the review agent needs to view them (CHK-S4-09) and when the user opens SCR-51, and they are not stored in the repo | Example: an SCR with 6 states in a project configured with 2 sizes: the repo needs 2 screenshots; the full set of 12 screenshots is retaken when needed. Missing 1 of the 2 repo screenshots makes CHK-S4-08 fail |
| BR-S4-23 | Reason for won't fix | Scope: comments on the prototype. WHEN a comment moves to Won't fix THEN a reason of 5 to 1,000 characters is mandatory | The reason appears in the comment record |
| BR-S4-24 | Severity of accessibility violations | Scope: CHK-S4-06. WHEN the checking tool places a violation in one of the two highest levels of its scale THEN the violation is at the "critical level" and makes CHK-S4-06 fail | Decided by the product owner on 29/11/2026 |

## 6. Data

| Object | Attributes | Constraints |
|---|---|---|
| UI design system | Colours (name, value); typography (name, font, size, weight); spacing (name, value); reusable components (name, description); approval state; approver; approval time | Names are unique within each group |
| Screen flow | UC code; nodes (SCR code); edges (action, from node, to node) | Each node is an existing SCR |
| Screen design | SCR code; state; set of displayed fields; design file in the prototype; "loads no data" marker and reason | Each (SCR, state) pair has at most 1 design |
| Screenshot | SCR code; state; size; prototype commit hash; image file; capture time | The repo stores the screenshot index and the image files of the default state (BR-S4-22) |
| Accessibility violation | SCR code; state; rule; level; element; commit hash | |
| Comment | SCR code; content; author; time; state; CR code; won't fix reason | State per FR-S4-09 |
| Size configuration | Name; width; height (pixels) | At least 1 size; width from 320 to 3,840 |

## 7. Screens

### 7.1. Screen list

Stage 4 shares SCR-06, SCR-10, SCR-11 of SRS-00.

<!-- sdlc:table declares=SCR -->
| Code | Name | Purpose and main content | FR | Permission |
|---|---|---|---|---|
| SCR-47 | UI design system | Colour palette, typography, spacing, reusable components with illustrations; upload of the existing identity; approval state; approve button | FR-S4-01, FR-S4-12 | Edit: Author; approve: Design lead |
| SCR-48 | Screen flows | Diagram per UC; click a node to open the design of that SCR | FR-S4-02 | All permissions |
| SCR-49 | SCR list and design status | One row per SCR: number of states present out of the number required; missing fields, extra fields; number of screenshots; number of accessibility violations; number of New comments | FR-S4-03, FR-S4-04 | All permissions |
| SCR-50 | Prototype and comments | Prototype frame; SCR code and links to the specification and FRs; comment box; comment list and handling; screen change request box | FR-S4-05, FR-S4-06, FR-S4-09, FR-S4-10 | Comment: Signer, Author; handle: Author |
| SCR-51 | Screenshot gallery | Screenshots by SCR, state, size; screenshots of non-default states are retaken on opening; marks screenshots that are no longer current; retake button | FR-S4-07 | Retake: Author |
| SCR-52 | Accessibility results | Violations by SCR and by level; rule; element; recheck button | FR-S4-08 | Recheck: Author |

### 7.2. Field tables of data entry screens

SCR-47 UI design system, existing identity part:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Identity files | File, multiple selection | O | (empty) | PNG, JPG, SVG or PDF image files containing the organisation's colours, fonts, logo; at most 20 MB per file; read by the design agent when drafting the design system (FR-S4-01) |

SCR-50 Prototype and comments:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Comment content | Multi-line text | M | (empty) | 5 to 2,000 characters: ERR-S4-02; the system automatically tags the SCR code of the screen being viewed |
| 2 | Handling | Single choice | M when handling | (empty) | Request a change; Turn into CR; Won't fix |
| 3 | Won't fix reason | Multi-line text | M when "Won't fix" is chosen | (empty) | 5 to 1,000 characters: ERR-S4-03 |
| 4 | Screen change request | Multi-line text | M when "Request a change" is chosen | Comment content | 5 to 2,000 characters |

SCR-05 Project configuration, screenshot size part:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Size name | Text | M | Desktop; Phone | 1 to 30 characters; no duplicates |
| 2 | Width | Integer | M | 1440; 390 | From 320 to 3,840 pixels |
| 3 | Height | Integer | M | 900; 844 | From 320 to 2,160 pixels |

## 8. Integrations

### 8.1. API-07 Browser automation

| Item | Content |
|---|---|
| Purpose | Opens a page in a machine-controlled browser to take screenshots, run accessibility checks and click through flows. Used in stage 4 (prototype), stage 6 (UI scripts) and stage 8 (user guide screenshots) |
| Related FRs | FR-S4-07, FR-S4-08; FR-S6-07; FR-S8-08 |
| Input | Page address; window size; list of steps (open, click, type, wait); job type (screenshot, accessibility check, script run) |
| Output | Image files; list of accessibility violations (rule, level, element); result of each step (pass, fail, error message) |
| Timeout | 30 seconds for each page load; 10 seconds for each step |
| Retry | No automatic retry when a step fails; the result is recorded as failed |
| Constraints | Opens only pages on the installation machine or at environment addresses declared by the project; opened pages contain only sample data (NFR-02) |
| Error codes | ERR-S4-04 |

The specific tool is chosen by the TSD.

## 9. Error codes

<!-- sdlc:table declares=ERR -->
| Code | Trigger condition | Message to the user | System response | Recommended action | Screen |
|---|---|---|---|---|---|
| ERR-S4-01 | Running screen design when the design system has not been approved | The UI design system has not been approved | The agent is not run | Submit it to the Design lead for approval on SCR-47 | SCR-06 |
| ERR-S4-02 | The comment is empty or under 5 characters | Comment content is required | Not saved | Enter the content | SCR-50 |
| ERR-S4-03 | "Won't fix" is chosen without a reason | A won't fix reason is required | The state is not changed | Enter a reason | SCR-50 |
| ERR-S4-04 | The prototype page cannot be opened within the timeout | Cannot open the screen, with the SCR code | Skips that screen; records a failed result; continues with the next screen | Check the prototype, run again | SCR-51, SCR-52 |
| ERR-S4-05 | The agent changes the design system or another screen when asked to change one screen | Some out-of-scope changes were discarded | Discards the out-of-scope changes | Edit the design system on SCR-47 if needed | SCR-50 |

## 10. Gate 4

Default signing roles: Business unit, Design lead. The layer gate 4 is responsible for under CHK-COR-04: prototype screens (linking up to SCRs of the SRS).

In addition to CHK-COR-01 to CHK-COR-11:

| Code | Type | Data checked | Pass condition | Content of one violation |
|---|---|---|---|---|
| CHK-S4-01 | Blocking | Every SCR with a phase less than or equal to the current phase | Each SCR has a screen in the prototype with the full set of states of BR-S4-21 (BR-S4-01) | SCR code, missing state |
| CHK-S4-02 | Blocking | Every prototype screen | Each screen carries an SCR code that exists in the SRS, and that SCR records at least one FR (BR-S4-02) | Screen file name, SCR code |
| CHK-S4-03 | Blocking | Set of fields of each design in the default state | Equal to the set of fields in the field table of the SCR, compared by name (BR-S4-03) | SCR code, missing fields, extra fields |
| CHK-S4-04 | Blocking | Every flow in the screen flow diagrams | A machine-controlled browser can click from the first node to the last node of each flow through API-07 | UC code, edge that cannot be clicked |
| CHK-S4-05 | Blocking | Every colour, font size and spacing value used in each screen | Each value is in the approved design system (BR-S4-04) | SCR code, value, location |
| CHK-S4-06 | Blocking | Accessibility check results on the current commit | No critical-level violation per BR-S4-24 | SCR code, rule, element |
| CHK-S4-07 | Blocking | Every comment | No comment in the New state (BR-S4-06) | SCR code, comment content |
| CHK-S4-08 | Blocking | Screenshot index and default-state image files of each SCR in the repo | The number of counted default-state screenshots equals the number required in the repo per BR-S4-22 | SCR code, missing size |
| CHK-S4-09 | Flag | Each screenshot, including those in the repo and the retaken screenshots of the other states at the commit hash of the submission | The review agent views the screenshots and finds no overflowing text, overlapping elements or clipped content | SCR code, state, size, defect description |
| CHK-S4-10 | Flag | Error messages on screens in the error state | Match the message column of the ERR table in the SRS after removing the trailing part starting with ", with" (the trailing part describes accompanying data; the UI shows that data as a separate line) | SCR code, ERR code, on-screen message |
| CHK-S4-11 | Statistics | Stage 4 | (no pass condition) | Number of screens, number of states, number of comments by state |

## 11. Acceptance criteria

| No. | Criterion | Requirement checked |
|---|---|---|
| 1 | Every SCR of the sample project in the current phase has a screen in the prototype with the full set of states of BR-S4-21 | FR-S4-03, CHK-S4-01 |
| 2 | A prototype seeded with 1 SCR missing a screen, 1 screen with an extra field and 1 colour outside the design system is blocked by gate 4 with exactly 3 violations under CHK-S4-01, CHK-S4-03, CHK-S4-05 | Gate 4 |
| 3 | A person not involved in the design completes one UC flow in the prototype without guidance outside the screens | FR-S4-05 |
| 4 | A comment asking to add a field is turned into a CR on the SRS; when the CR is approved, gate 2 moves to Reopened | FR-S4-09, FR-CHG-05 |
| 5 | An SCR with 2 permission levels and 2 configured sizes needs 2 default-state screenshots in the repo, and the system can retake the full set of 12 screenshots from the prototype; deleting 1 screenshot in the repo makes CHK-S4-08 fail | BR-S4-21, BR-S4-22 |
| 6 | A request to change one screen does not change the files of the design system or of other screens | FR-S4-10 |
| 7 | Running the design when the design system is not approved is rejected with ERR-S4-01 | FR-S4-12 |

The prototype of the SDLC Studio web platform itself, with the 77 screens in section 8.1 of the overview SRS, is the product of this stage on the sample project.

## 12. BRQ to FR traceability

<!-- TRACE:BEGIN -->
| Detailed BRQ | Parent BRQ | Satisfying FR |
|---|---|---|
| BRQ-S4-11 | BRQ-S4-01 | FR-S4-01, FR-S4-12 |
| BRQ-S4-12 | BRQ-S4-01 | FR-S4-02 |
| BRQ-S4-13 | BRQ-S4-01 | FR-S4-03 |
| BRQ-S4-14 | BRQ-S4-02 | FR-S4-04 |
| BRQ-S4-15 | BRQ-S4-01 | FR-S4-05, FR-S4-13 |
| BRQ-S4-16 | BRQ-S4-02 | FR-S4-06 |
| BRQ-S4-17 | BRQ-S4-02 | FR-S4-07 |
| BRQ-S4-18 | BRQ-S4-02 | FR-S4-08 |
| BRQ-S4-19 | BRQ-S4-01 | FR-S4-09 |
| BRQ-S4-20 | BRQ-S4-01 | FR-S4-10 |
| BRQ-S4-21 | BRQ-S4-01 | FR-S4-11 |

11 of 11 detailed requirements of BRD-04 have a satisfying FR.
<!-- TRACE:END -->

## 13. Related open items

See section 12 of the overview SRS: Open item 31. Open item 48 was closed in version 0.2; Open item 33, 34, 35 were decided in version 0.3.
