---
sdlc: 1
id: SRS-08
type: SRS
stage: 2
title: "SRS-08. Stage 8: operations documentation and user guide"
language: en
version: "0.5"
translationOf: SRS-08
sourceHashes:
  "1": 7ce977a67a2b7c9263fa257d116545487784aaf96acc143ed569e532163b5ccf
  "2": 53c80354bc16ee25d82e91d89265704a77cde79237b8df2ffcbf5150fa7a0617
  "3": e2d6c17016142bb7d387c4e5c6e050531798a85871c1090243b574c751ef4f98
  "4": 0761cf91f52b42f62cdcb9509fe99c782308d9ed3284cf78fffcc789c8406b11
  "5": f40b548746f9011ec13b1a1d7cdc2e88d04865f068215e860ba7b029271ce221
  "6": 04f97bc62bc8569cf6d085ab1e1c641fddc541dff6dc74a1f0d02cffcce2a316
  "7": 40055d017662043fbc7c99e137103e13866241f6db682c06f22a25e1afb789b2
  "8": 86de7705b360dac7a070270e8b5c9b25caede1a34d4451fe93ff07c7ef16e21d
  "9": 7ee98fe83fe1e2a677f7474a1c44427c38f13e2da2d497527c1284572996261e
  "10": 539dd4bf1e754d3655d43c620e8fc7a875551484ac305ab4189f6d7a930f30de
  "11": 6da87e73a466c9eedf2271bd6692452a659509b81f2ff71fbf04d64fc37b3d73
  "12": 6b8f90d9eb0a4ed0bdd6bf4885910aca9a4a4a0e392ff11c9744b56b7aa32e0c
  "13": 003b8f80197d288b8321e9e4b126c6a8d5448e9c6a670024864fcb4df9039f92
  bang-ghi-nhan-thay-doi: 482e850decbb5cf3fd42fa381a548163aed7d8cb194c44862bd4e65f98e4a438
---
# SRS-08. Stage 8: operations documentation and user guide

| Attribute | Value |
|---|---|
| Document code | SRS-08 |
| Version | 0.5 |
| Status | Signed: the product owner signed off on 28/11/2026; version 0.3 per change request no. 4 (the five proposals of stage 4), approved by the product owner on 29/11/2026; version 0.4 per change request no. 8 (content fixes for traceability violations), approved by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview SRS](SRS-SDLC-Studio-tong-quan.vi.md) version 0.2; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) version 0.2 |
| Source BRD | [BRD-08](../BRD/BRD-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md) version 0.2: BRQ-S8-11 to BRQ-S8-22, BR-S8-01 to 06, CHK-S8-01 to 10 |
| Function | 18 |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version from BRD-08 | The product owner requested the SRS set | 0.1 |
| 0.1 | 28/11/2026 | Section 1.2 | Removed the pending-confirmation note on stage 8 running in parallel with stage 7 and gate 8 being signed before gate 7 | Decided by the product owner on 28/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | Section 7.2, section 13 | Added the field tables of SCR-74, SCR-77, SCR-79, SCR-80 (7 fields); closed Open item 48 | Change request no. 4: the five proposals of stage 4 approved by the product owner when signing stage 4 on 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | FR-S8-03 to 06, FR-S8-08, FR-S8-10, FR-S8-12, FR-S8-16; BR-S8-21 to 26 | FRs now refer to BR-S8-01 to 03, BR-S8-05, BR-S8-06, BR-S8-24 to 26; example codes placed in backticks | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 0.4 |
| 0.4 | 30/11/2026 | BR-S8-21 to 26, field table of SCR-76 | Added the Scope, WHEN, THEN labels; filled in the Validation column of the "Run by" field | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 0.5 |

The product owner signed off this document on 28/11/2026; content still marked "(pending confirmation, Open item n)" uses the proposed value until it is decided separately. Shared functions follow SRS-00. Codes FR-S8-01 to FR-S8-12 correspond to BRQ-S8-11 to BRQ-S8-22 respectively.

---

## 1. General description

### 1.1. Purpose

This document specifies the functions that produce two document sets for two groups of readers: the operations documentation for the operations team, and the user guide for end users. Both follow the build of the release: runbooks are rehearsed, and the images in the guide are captured from that same build.

### 1.2. Scope

In scope: the operations documentation and its OPS sections, the list of alerts, runbook rehearsal results, the user guide and its UG sections, automatic screenshots from the build, release notes per REL, the list of sections to update per release, gate 8. Screens SCR-74 to SCR-80. Reuses API-07; there is no dedicated API.

Out of scope: monitoring and alerting systems; incident management tools; video training materials; in-product embedded help (Open item 46); a "frequently asked questions" section generated from the defect log and UAT comments (Open item 47).

Stage 8 opens together with stage 7 when gate 6 is Signed and uses the REL record in the Planned state. Gate 8 must be Signed before submitting to gate 7 (BR-COR-25; decided by the product owner on 28/11/2026). On the sample project, the installation guide and the user guide of SDLC Studio itself are the products of this stage.

### 1.3. Actors

| Actor | System role | Tasks |
|---|---|---|
| Operations | Author, Signer | Declares alerts, rehearses runbooks and records the results, reviews and signs the operations documentation |
| Training, Business unit | Signer | Reviews and signs the user guide |
| Documentation author | Author | Drives the agents, edits content, starts screenshot capture |
| Operations documentation agent | (agent) | Writes runbooks, alert handling sections, release notes |
| User guide agent | (agent) | Writes UG sections, writes capture scripts |
| Review agent | (agent) | Reviews in a separate session, looks at images to compare them with the steps |

### 1.4. Inputs and outputs

| Type | Name | Storage location |
|---|---|---|
| Input | SRS in Signed: SCRs, UCs, ERRs, permissions (mandatory) | `docs/SRS` |
| Input | TSD in Signed; infrastructure description of stage 7 | `docs/TSD`, infrastructure folder of the repo |
| Input | List of alerts declared by operations | `docs/OPS` |
| Input | Build with gate 6 Signed; REL record in Planned | `docs/RELEASE` |
| Output | Operations documentation, generating OPS codes (Markdown, DOCX, HTML) | `docs/OPS` |
| Output | User guide, generating UG codes (Markdown, DOCX, HTML; two languages) | `docs/UG` |
| Output | Screenshots by SCR, build, language | `docs/UG/images` |
| Output | Release notes per REL | `docs/RELEASE` |

## 2. Business process

```mermaid
flowchart TD
    A[Gate 6 Signed; REL in Planned] --> B[Operations documentation agent writes: SCR-74]
    A --> C[Operations declares alerts: SCR-75]
    C --> D[Agent writes an OPS section for each alert]
    B --> E[Operations rehearses each OPS section of type procedure: SCR-76]
    D --> E
    E --> F{Rehearsal passed?}
    F -- No --> G[Fix the OPS section] --> E
    F -- Yes --> K
    A --> H[Agent writes UG sections by UC and SCR: SCR-77]
    H --> I[System captures screenshots from the build with sample data: SCR-78]
    I --> K[Agent writes release notes from the REL: SCR-79]
    K --> L[Submit to gate 8]
    L --> M[Gate 8 Signed: the operations documentation item of the go-live checklist is Done]
    M --> N[Next release: list sections to update, recapture screenshots: SCR-80]
```

| Step | Actor | Action | Screen | System processing | Next step | Notes |
|---|---|---|---|---|---|---|
| 1 | Documentation author | Clicks write operations documentation | SCR-74 | Runs the operations documentation agent from the TSD and the infrastructure description; creates the 8 sections and the OPS sections | 3 | FR-S8-01, FR-S8-02, FR-S8-14 |
| 2 | Operations | Declares each alert; clicks write handling section | SCR-75 | Saves the alerts; runs the agent to write an OPS section for each alert | 3 | FR-S8-03 |
| 3 | Operations | Rehearses each OPS section of type procedure on a non-production environment; records the result | SCR-76 | Saves the result together with the content hash of the section at the time of the run | 4, or fix then 3 | FR-S8-04, FR-S8-15 |
| 4 | Documentation author | Clicks write user guide | SCR-77 | Runs the agent: one UG section per UC; a separate section for the ERRs shown to end users; split by role | 5 | FR-S8-05 to 07 |
| 5 | Documentation author | Selects the build and the environment; clicks capture screenshots | SCR-78 | Checks BR-S8-23; runs the capture script through API-07 in each interface language; numbers and highlights areas by step | 6 | FR-S8-08, FR-S8-09, FR-S8-13 |
| 6 | Documentation author | Clicks write release notes | SCR-79 | Runs the agent on the list of FRs and DEFs of the REL | 7 | FR-S8-10 |
| 7 | Documentation author | Submits to gate 8 | SCR-06 | Per SRS-00 section 2.1; two signing groups per section 10 | 8 | FR-S8-17 |
| 8 | System | (none) | SCR-80 | When there is a new REL: computes the list of sections to update per BR-S8-22; recaptures screenshots of changed SCRs | 1 to 7 for the changed sections | FR-S8-11 |

## 3. Use cases

### 3.1. Use case list

<!-- sdlc:table declares=UC -->
| Code | Name | Actor | Priority | Main FRs |
|---|---|---|---|---|
| UC-18.1 | Write the operations documentation and the alert handling sections | Operations, operations documentation agent | Must Have | FR-S8-01 to 03, FR-S8-14 |
| UC-18.2 | Rehearse runbooks and record the results | Operations | Must Have | FR-S8-04, FR-S8-15 |
| UC-18.3 | Write the user guide and capture screenshots from the build | Documentation author, user guide agent | Must Have | FR-S8-05 to 09, FR-S8-12, FR-S8-13, FR-S8-16 |
| UC-18.4 | Write release notes | Documentation author, operations documentation agent | Must Have | FR-S8-10 |
| UC-18.5 | Update the documentation for a new release | Documentation author | Must Have | FR-S8-11 |

### 3.2. Main use case specifications

| Attribute | Content |
|---|---|
| Use Case ID | UC-18.3 |
| Name | Write the user guide and capture screenshots from the build |
| Description | As a documentation author, I want the user guide to be written around the users' tasks and to have screenshots captured from exactly the build to be released, so that readers see exactly what they will encounter |
| Actor(s) | Documentation author |
| Priority | Must Have |
| Trigger | The user clicks "Capture screenshots" on SCR-78 after the UG sections have been written |
| Pre-Condition(s) | SRS in Signed; gate 6 Signed; there is a REL in Planned; there is an environment marked as using sample data that runs the build of the REL |
| Post-Condition(s) | Each step with an image of each UG section has one image per interface language; each image records the SCR code, the build code and the language |
| Basic Flow | 1. The user selects the build and the environment. 2. The system checks the environment per BR-S8-23. 3. The system checks that the build running on the environment matches the build of the REL. 4. For each UG section, the system runs the capture script through API-07: signs in with the sample account of the corresponding role, goes through each step, captures a screenshot. 5. The system repeats step 4 for the second interface language if the product has two languages. 6. The system highlights the areas of interest and numbers them by step on each image. 7. The system attaches the images to the corresponding steps of the UG section and displays them on SCR-78 |
| Alternative Flow | 1a. The user selects only some SCRs: the system runs only the steps leading to those SCRs. 4a. An SCR is marked "internal screen": the system skips it. 6a. The user manually edits the highlighted area on SCR-78: the system saves the new position and reuses it at the next capture if the SCR has not changed |
| Exception Flow | 2a. The environment is production or is not marked as using sample data: ERR-S8-03, no capture. 3a. The build on the environment differs from the build of the REL: ERR-S8-04, no capture. 4b. A step cannot be performed on the build: the system records that step as "could not capture" with the reason, continues with the other UG sections and reports ERR-S8-05 |
| Business Rules | BR-S8-01, BR-S8-03, BR-S8-04, BR-S8-23, BR-S8-26 |
| Non-Functional Requirement | NFR-02 |

## 4. Functional requirements

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-S8-01 | The operations documentation has 8 fixed sections: overview and deployment diagram; startup and shutdown; configuration; backup and restore; deployment and rollback (including first-time installation); routine tasks; monitoring and alerting; contacts and escalation | BRQ-S8-11 | Mandatory | 4 |
| FR-S8-02 | Each runbook section has an OPS code, a type (procedure or reference), applicability conditions, numbered steps, the expected result of each step, and fallback steps on failure | BRQ-S8-12 | Mandatory | 4 |
| FR-S8-03 | A person holding the Operations role declares the list of alerts on the web. Each alert has an OPS section recording: meaning, level, how to check, handling steps, when to escalate (source of the alert list: pending confirmation, Open item 45) (BR-S8-02) | BRQ-S8-13 | Mandatory | 4 |
| FR-S8-04 | The user records the rehearsal result of each runbook section: run by, date, environment, build, pass or fail (BR-S8-05) | BRQ-S8-14 | Mandatory | 4 |
| FR-S8-05 | Each ERR code marked "shown to end users" in the SRS has a section in the user guide recording the message, the cause and the resolution (BR-S8-24) | BRQ-S8-15 | Mandatory | 4 |
| FR-S8-06 | The user guide is organized by UC; each section has a UG code, purpose, conditions, numbered steps, and links to the related SCRs and FRs (BR-S8-06) | BRQ-S8-16 | Mandatory | 4 |
| FR-S8-07 | The user guide is split into parts by the user roles stated in the permissions part of the SRS; each UG section records the roles it applies to | BRQ-S8-17 | Should have | 4 |
| FR-S8-08 | The system automatically captures screenshots from the build of the release with sample data through API-07; each image records the SCR code, the build code and the interface language (BR-S8-03) | BRQ-S8-18 | Mandatory | 4 |
| FR-S8-09 | Images in the user guide have the areas of interest highlighted and numbered by the steps of the UG section | BRQ-S8-19 | Should have | 4 |
| FR-S8-10 | The system writes release notes for each REL with 4 parts: new features by FR, fixed defects by DEF, changes affecting users, known issues (open DEFs) (BR-S8-25) | BRQ-S8-20 | Mandatory | 4 |
| FR-S8-11 | When there is a new REL, the system lists the OPS and UG sections that must be updated per BR-S8-22, and recaptures screenshots of the changed SCRs | BRQ-S8-21 | Mandatory | 4 |
| FR-S8-12 | The user guide is exported to HTML and DOCX in two languages; screenshots exist in both interface languages when the product has two interface languages (BR-S8-26) | BRQ-S8-22 | Mandatory | 4 |
| FR-S8-13 | The system captures screenshots only on an environment marked as using sample data and not marked as production (BR-S8-04, BR-S8-23) | BRQ-S8-18 | Mandatory | 4 |
| FR-S8-14 | Each OPS section of type procedure records the concrete command or action of each step; OPS sections contain no environment secrets; the system scans the operations documentation for secrets on every save | BRQ-S8-12 | Mandatory | 4 |
| FR-S8-15 | The system stores the content hash of the OPS section with each rehearsal result and determines whether a result is still valid per BR-S8-21 | BRQ-S8-14 | Mandatory | 4 |
| FR-S8-16 | The system reports the SCRs intended for end users that no UG section leads to, and the UG sections that link to SCRs or FRs that no longer exist (BR-S8-01, BR-S8-24) | BRQ-S8-16 | Mandatory | 4 |
| FR-S8-17 | Gate 8 has two signing groups: a person holding the Operations role signs the operations documentation and the release notes; a person holding the Training or Business unit role signs the user guide. Gate 8 is Signed when both groups have signed | BRQ-S8-11, BRQ-S8-16 | Mandatory | 4 |

## 5. Business rules

BR-S8-01 to BR-S8-06 keep the codes and content of section 6 of BRD-08. Additional rules:

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S8-21 | Validity of a rehearsal result | Scope: OPS sections of type procedure. WHEN the latest rehearsal result of the section is Pass and the content hash stored with that result matches the current content hash of the section THEN the section has a valid passed rehearsal result. OPS sections of type reference do not need rehearsal | Example: `OPS-05` is rehearsed with a Pass on 01/12/2026. On 03/12/2026 step 4 of `OPS-05` is edited: the result becomes invalid, and CHK-S8-05 fails until it is rehearsed again. `OPS-06` is not edited: the Pass result of the previous release can still be used |
| BR-S8-22 | Sections to update per release | Scope: UG and OPS sections when there is a new REL. The changed list of a REL consists of: the FRs in the REL; the SCRs linked to those FRs or whose specification changed since the previous REL; the CMPs linked to those FRs. WHEN a UG section links to at least one SCR or FR in the list THEN the section must be updated. WHEN an OPS section links to at least one CMP in the list, or its alert has changed, THEN the section must be updated. In the first REL, every SCR is considered changed | Example: `REL-1.1`.0 has `FR-ORD-03`, linked to SCR-12. `UG-03` and `UG-07` link to SCR-12, `UG-05` links to SCR-14: the list to update has 2 sections `UG-03`, `UG-07`, and the screenshots of SCR-12 are recaptured |
| BR-S8-23 | Screenshot capture environment | Scope: capturing screenshots for the guide. WHEN the selected environment is marked as production, or is not marked "uses sample data" THEN the system does not capture (ERR-S8-03). No exceptions | Enforces BR-S8-04 and NFR-02 |
| BR-S8-24 | Items intended for end users | Scope: SCRs and ERRs of the SRS version in Signed. WHEN an SCR is not marked "internal screen" in the SRS THEN the SCR is intended for end users. WHEN an ERR is marked "shown to end users" in the SRS THEN the ERR is shown to end users. Only SCRs and ERRs of the SRS version in Signed are counted | Data checked by CHK-S8-01 and CHK-S8-02 |
| BR-S8-25 | Coverage of release notes | Scope: the release notes of one REL. WHEN each FR code and each DEF code in the list of the REL appears at least once in the release notes THEN the release notes are complete | Example: a REL has 5 FRs and 3 DEFs; the release notes mention 5 FRs and 2 DEFs: CHK-S8-06 fails with 1 violation recording the missing DEF code |
| BR-S8-26 | Number of images per language | Scope: steps with images of UG sections. WHEN the product has n interface languages (n equal to 1 or 2) THEN each step with an image of a UG section needs exactly n images, one per language, with the same build code | Example: a 2-language product, section `UG-03` has 4 steps with images: 8 images are needed; with 7 images, CHK-S8-04 records 1 violation for the SCR of the step that is missing an image |

## 6. Data

| Object | Attributes | Constraints |
|---|---|---|
| OPS section | Code (OPS-nn); title; parent section (1 of the 8 sections of FR-S8-01); type (procedure, reference); applicability conditions; steps (sequence number, action, expected result); fallback steps; related CMPs; related alerts; content hash | Unique code; type procedure has at least 1 step and has fallback steps |
| Alert | Name; meaning; level (information, warning, critical); emitting source; related CMPs; handling OPS section | Unique name within the project |
| Rehearsal result | OPS section; content hash of the section; run by; date; environment; build; result (Pass, Fail); notes | The environment is not production; cannot be edited or deleted |
| UG section | Code (UG-nn); title; UC; applicable roles; purpose; conditions; steps (sequence number, action, SCR, image); related SCRs and FRs; content language | Unique code; records at least 1 SCR and 1 FR |
| Error handling section | ERR code; message; cause; resolution; containing UG section | Each ERR shown to end users has exactly 1 section |
| Screenshot | SCR code; build code; interface language; UG section and step; image file; highlighted area (coordinates, step number); capture time; environment | The environment uses sample data |
| Release notes | REL; the 4 parts of FR-S8-10; list of FR and DEF codes mentioned; language | 1 version per language for each REL |
| Section to update | REL; OPS or UG section; reason (changed SCR, FR, CMP code or alert); state (Not updated, Updated, No change needed with a reason) | |

The Environment object of SRS-07 section 6 has an additional attribute "uses sample data" (yes or no; default no).

## 7. Screens

### 7.1. Screen list

Stage 8 shares SCR-06, SCR-07, SCR-09, SCR-10, SCR-11 of SRS-00.

<!-- sdlc:table declares=SCR -->
| Code | Name | Purpose and main content | FR | Permission |
|---|---|---|---|---|
| SCR-74 | Operations documentation | Table of contents of the 8 sections and the OPS sections; editor for each section; type and rehearsal state of each section | FR-S8-01, FR-S8-02, FR-S8-14 | Edit: Author |
| SCR-75 | Alerts and handling sections | List of alerts; the form in section 7.2; the handling OPS section of each alert; alerts without handling steps | FR-S8-03 | Declare: a person holding the Operations role |
| SCR-76 | Runbook rehearsal results | List of OPS sections of type procedure and the validity of their results per BR-S8-21; the form in section 7.2; rehearsal history | FR-S8-04, FR-S8-15 | Record result: a person holding the Operations role |
| SCR-77 | User guide | Table of contents by role and UC; UG section editor; error handling sections by ERR; SCRs without a UG section; HTML and DOCX export buttons | FR-S8-05 to 07, FR-S8-12, FR-S8-16 | Edit: Author |
| SCR-78 | Screenshot library | Images by SCR, build, language; capture button; editing highlighted areas; steps that could not be captured | FR-S8-08, FR-S8-09, FR-S8-13 | Capture, edit: Author |
| SCR-79 | Release notes | List of RELs; release notes of each REL; FRs and DEFs not yet mentioned | FR-S8-10 | Edit: Author |
| SCR-80 | Sections to update | By REL: list of changed SCRs, FRs, CMPs; OPS and UG sections to update with reason and state; screenshots to recapture | FR-S8-11 | Change state: Author |

### 7.2. Field tables of data entry screens

SCR-74 Operations documentation, editor of one OPS section:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Section type | Single choice | M | Procedure | Procedure, Reference (FR-S8-02); sections of type Reference do not need rehearsal (BR-S8-21) |
| 2 | Related CMPs | Multiple choice, search by code | O | (empty) | Only CMP codes in the TSD; used for BR-S8-22 |
| 3 | Steps | Multi-line text, one numbered step per line | M for sections of type Procedure | Written by the agent | At least 1 step; editing the content invalidates the rehearsal result (BR-S8-21) |
| 4 | Fallback steps | Multi-line text | M for sections of type Procedure | Written by the agent | 1 to 5,000 characters (FR-S8-02) |

SCR-77 User guide, editor of one UG section:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Steps | Multi-line text, one numbered step per line | M | Written by the agent | At least 1 step; each step at most 1,000 characters |

SCR-79 Release notes:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Content | Multi-line text (Markdown) | M | Written by the agent per the 4 parts of FR-S8-10 | FR or DEF codes of the REL not yet mentioned are flagged (BR-S8-25) |

SCR-80 Sections to update (repeated for each OPS and UG section):

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | State | Drop-down list | M | Needs update | Needs update, Updated, Not needed (FR-S8-11) |

SCR-75 Alert:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Alert name | Text | M | (empty) | 3 to 150 characters; unique within the project: ERR-S8-01 |
| 2 | Meaning | Multi-line text | M | (empty) | 10 to 2,000 characters |
| 3 | Level | Single choice | M | Warning | Information; Warning; Critical |
| 4 | Emitting source | Text | O | (empty) | Name of the tool or component that emits the alert; at most 150 characters |
| 5 | Related CMPs | Multiple choice | O | (empty) | Only CMPs of the TSD in Signed can be selected |

SCR-76 Rehearsal result:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | OPS section | Drop-down list | M | The open section | Only sections of type procedure |
| 2 | Run by | Single user choice | M | The signed-in user | Must be an active user of the project |
| 3 | Run date | Date | M | Current date | Format dd/mm/yyyy; not after the current date |
| 4 | Environment | Drop-down list | M | (empty) | The production environment cannot be selected: ERR-S8-02 |
| 5 | Build | Text | M | Build of the REL | An existing commit hash or build number |
| 6 | Result | Single choice | M | (empty) | Pass; Fail |
| 7 | Notes | Multi-line text | M when Fail | (empty) | Records the failed step and the symptom; at most 5,000 characters |

SCR-78 Screenshot capture:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Build | Text | M | Build of the REL | Must match the build running on the environment: ERR-S8-04 |
| 2 | Environment | Drop-down list | M | (empty) | Per BR-S8-23: ERR-S8-03 |
| 3 | Scope | Single choice | M | Changed SCRs | All SCRs; Changed SCRs; Selected SCRs |
| 4 | SCR list | Multiple choice | M when "Selected SCRs" | (empty) | Only SCRs intended for end users |
| 5 | Interface languages | Multiple choice | M | All languages of the product | Vietnamese; English |

## 8. Integrations

Stage 8 has no dedicated API. Screenshot capture uses API-07 Browser automation (SRS-04 section 8.1) with the following specific points:

| Item | Content |
|---|---|
| Purpose | Opens the build of the release, goes through each step of the UG section and captures screenshots |
| Related FRs | FR-S8-08, FR-S8-09, FR-S8-13 |
| Input | Address of the environment using sample data; capture script of the UG section; sample account by role; interface language; window size 1440 x 900 pixels |
| Output | PNG image file for each step; coordinates of the element acted on in that step (used as the highlighted area) |
| Timeout | 30 seconds per step; when exceeded, the step is recorded as "could not capture" |
| Retry | 1 retry for each step that could not be captured; if it still fails, ERR-S8-05 is recorded |
| Constraints | Opens only the address of an environment that has passed the BR-S8-23 check. Sample accounts are stored outside the repo (NFR-13) |
| Error codes | ERR-S8-03, ERR-S8-04, ERR-S8-05 |

## 9. Error codes

<!-- sdlc:table declares=ERR -->
| Code | Trigger condition | Message to the user | System response | Recommended action | Screen |
|---|---|---|---|---|---|
| ERR-S8-01 | Declaring an alert with the same name as an existing alert | The alert name already exists | Not saved | Rename it or edit the existing alert | SCR-75 |
| ERR-S8-02 | Recording a rehearsal result on the production environment | Rehearsal results cannot be recorded on production | Not saved | Select another environment | SCR-76 |
| ERR-S8-03 | Capturing screenshots on the production environment or on an environment not marked as using sample data | Screenshots are captured only on an environment using sample data | No capture | Select an environment using sample data or mark the environment on SCR-65 | SCR-78 |
| ERR-S8-04 | The build running on the environment differs from the selected build | The environment is running a different build, with both build codes | No capture | Deploy the correct build to the environment | SCR-78 |
| ERR-S8-05 | A step of the capture script cannot be performed after 1 retry | Could not capture, with the UG code and the step number | Records the step as "could not capture"; continues with the other sections | Fix the step of the UG section, or record a DEF if the product is wrong | SCR-78 |
| ERR-S8-06 | The operations documentation has a string matching a secret pattern | The documentation may contain secrets, with the location | Not saved | Replace it with a reference to the secret store | SCR-74 |
| ERR-S8-07 | Writing release notes when the project has no REL yet | No release yet | The agent is not run | Wait for stage 7 to open and create the REL | SCR-79 |
| ERR-S8-08 | Saving an OPS section of type procedure without any steps or without fallback steps | A procedure section needs steps and fallback steps | Not saved | Add the missing part, or change the type to reference | SCR-74 |

## 10. Gate 8

Default signing roles: Operations signs the operations documentation and the release notes; Training or Business unit signs the user guide (FR-S8-17). On the sample project, the product owner holds both role groups. The layers gate 8 is responsible for under CHK-COR-04: OPS (linking up to CMPs or alerts) and UG (linking up to SCRs, FRs). The build used for all checks is the build of the REL in Planned.

In addition to CHK-COR-01 to CHK-COR-11:

| Code | Type | Data checked | Pass condition | Content of one violation |
|---|---|---|---|---|
| CHK-S8-01 | Blocking | Every SCR intended for end users per BR-S8-24 | Each SCR is linked to by at least one UG section (BR-S8-01) | SCR code |
| CHK-S8-02 | Blocking | Every ERR shown to end users per BR-S8-24 | Each ERR has an error handling section recording the cause and the resolution | ERR code |
| CHK-S8-03 | Blocking | Every declared alert | Each alert has an OPS section with at least one handling step (BR-S8-02) | Alert name |
| CHK-S8-04 | Blocking | Screenshots of every SCR in the changed list of the REL | Each step with an image linking to those SCRs has enough images per BR-S8-26, carrying the build code of the REL (BR-S8-03) | SCR code, language, build code of the image or "missing image" |
| CHK-S8-05 | Blocking | Every OPS section of type procedure | Each section has a valid passed rehearsal result per BR-S8-21 (BR-S8-05) | OPS code, reason: not run, failed, or edited after the run |
| CHK-S8-06 | Blocking | Release notes of the REL | Complete per BR-S8-25 | Missing FR or DEF code |
| CHK-S8-07 | Blocking | Operations documentation | All 8 sections of FR-S8-01 are present, each with content | Name of the missing or empty section |
| CHK-S8-08 | Flag | Each UG section, assessed by the review agent | No section describes behavior that no FR states (BR-S8-06) | UG code, description passage |
| CHK-S8-09 | Flag | Each step with an image, the review agent looks at the image | The step content matches the attached image | UG code, step number, mismatch |
| CHK-S8-10 | Statistics | Stage 8 | (no pass condition) | Number of OPS and UG sections; number of images; number of sections updated compared with the previous version |

## 11. Acceptance criteria

| No. | Criterion | Requirement checked |
|---|---|---|
| 1 | Every SCR intended for end users of the sample project has a UG section with screenshots captured from the build of the release | FR-S8-06, FR-S8-08 |
| 2 | A person who has not used the product completes one UC of the sample project by reading only the user guide | FR-S8-06 |
| 3 | A person follows the "deployment and rollback" OPS section on a test environment without needing to ask further questions | FR-S8-02, FR-S8-14 |
| 4 | With 1 SCR missing a UG section, 1 alert missing handling steps and 1 screenshot from an old build of a changed SCR, gate 8 blocks with exactly 3 violations under CHK-S8-01, CHK-S8-03, CHK-S8-04 | Gate 8 |
| 5 | After a release that changes 1 SCR, the system lists exactly the UG sections that must be updated and recaptures exactly the screenshots of that SCR; the example of BR-S8-22 gives exactly 2 sections | FR-S8-11, BR-S8-22 |
| 6 | Editing a step of an OPS section that was rehearsed with a Pass makes CHK-S8-05 fail for that section; a section that was not edited still passes | BR-S8-21 |
| 7 | A request to capture screenshots on the production environment is rejected with ERR-S8-03 | BR-S8-23 |
| 8 | Release notes missing 1 DEF of the REL make CHK-S8-06 fail with exactly 1 violation | BR-S8-25 |
| 9 | The user guide of the sample project can be exported to HTML and DOCX in Vietnamese and English, with the images in each version in the correct interface language | FR-S8-12, BR-S8-26 |
| 10 | When gate 8 becomes Signed, the "operations documentation" item on SCR-70 becomes Done | BR-S7-25 |

## 12. BRQ to FR traceability

<!-- TRACE:BEGIN -->
| Detailed BRQ | Parent BRQ | Satisfying FR |
|---|---|---|
| BRQ-S8-11 | BRQ-S8-01 | FR-S8-01, FR-S8-17 |
| BRQ-S8-12 | BRQ-S8-01 | FR-S8-02, FR-S8-14 |
| BRQ-S8-13 | BRQ-S8-01 | FR-S8-03 |
| BRQ-S8-14 | BRQ-S8-03 | FR-S8-04, FR-S8-15 |
| BRQ-S8-15 | BRQ-S8-02 | FR-S8-05 |
| BRQ-S8-16 | BRQ-S8-02 | FR-S8-06, FR-S8-16, FR-S8-17 |
| BRQ-S8-17 | BRQ-S8-02 | FR-S8-07 |
| BRQ-S8-18 | BRQ-S8-02 | FR-S8-08, FR-S8-13 |
| BRQ-S8-19 | BRQ-S8-02 | FR-S8-09 |
| BRQ-S8-20 | BRQ-S8-01 | FR-S8-10 |
| BRQ-S8-21 | BRQ-S8-03 | FR-S8-11 |
| BRQ-S8-22 | BRQ-S8-02 | FR-S8-12 |

12 of 12 detailed requirements of BRD-08 have a satisfying FR.
<!-- TRACE:END -->

## 13. Related open items

See section 12 of the overview SRS: Open item 45, 46, 47, 50. Open item 48 was closed in version 0.3.
