---
sdlc: 1
id: SRS-01
type: SRS
stage: 2
title: "SRS-01. Stage 1: market research, product and BRD"
language: en
version: "0.4"
translationOf: SRS-01
sourceHashes:
  "1": 00635d87aa916e4a27af5bd481d7c53e1e037abb34196ae1cb288ad3a94d9ed0
  "2": 98ef4885b1393ed67bde45ce0564d8800755320a90f16b6ce6b1c860efc60f74
  "3": b95333537fadda72752d7d7910f99eeb154e835a690cb28fdecf4ac5b8b8db4f
  "4": e6ee707f6d8b2b8c39bae1556e9269b43542b6752f4946dcf4895813ea51231f
  "5": f4857421aa5efcd118f8bde722f0550e7be62772c2e72254a7cd72adb67ba483
  "6": 27ecc069e00114677b3cad360372eeec92b15432c8d445233f3b1e6fc4f00e47
  "7": 3c6679ce8ffc36d7dd5701265f34885150c29c630cee65370c96d904299c71b8
  "8": c7dd7bfae320da8a5c196d363f673b73c8b7b442499fbc254a99c915d2716116
  "9": 8ed852241f8f35fdbc0f27db8e227371abadff4f08f1d3b8a34d3edf84c74fb3
  "10": c74e8794fa3ebd61b4a43416bf0c3a641d0d9228f48a19236153cda6b101018d
  "11": bb83fc041ff155d0f9addde6d9a62766ef976e07ee04a7fa88df1583d6e16214
  "12": 3eb3b8004e3ad5999fe1fb585e2cfc85b67625ef91ad001583f7b084a00e6dc4
  "13": c55e434c7b44256cb61414d2dfee5ad990dcd3ec32be5037e0486cb98a772fb0
  bang-ghi-nhan-thay-doi: 503f881a043eaea4bf30c223528b1a922f232f2cde64245110c55a435eb4f40a
---
# SRS-01. Stage 1: market research, product and BRD

| Attribute | Value |
|---|---|
| Document code | SRS-01 |
| Version | 0.4 |
| Status | Signed: signed off by the product owner on 28/11/2026; version 0.2 per change request no. 4 (five proposals from stage 4), approved by the product owner on 29/11/2026; version 0.3 per change request no. 8 (content fixes for traceability violations), approved by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview SRS](SRS-SDLC-Studio-tong-quan.vi.md) version 0.1; [SRS-00](SRS-00-loi-va-nen-tang-web.vi.md) version 0.1 |
| Source BRD | [BRD-01](../BRD/BRD-01-nghien-cuu-thi-truong-va-brd.vi.md) version 0.2: BRQ-S1-11 to BRQ-S1-24, BR-S1-01 to 05, CHK-S1-01 to 10 |
| Function | 11 |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version from BRD-01 | The product owner requested the SRS set | 0.1 |
| 0.1 | 29/11/2026 | Section 7.2, section 13 | Added field tables for SCR-26 and SCR-27 (2 fields); closed Open item 48 | Change request no. 4: five proposals from stage 4 approved by the product owner when signing stage 4 on 29/11/2026 | 0.2 |
| 0.2 | 29/11/2026 | FR-S1-04, FR-S1-06, FR-S1-12, FR-S1-16 | FRs now refer to BR-S1-01, BR-S1-03 to 05, BR-S1-22, BR-S1-23 | Change request no. 8: content fixes for 142 traceability violations, approved by the product owner on 29/11/2026 | 0.3 |
| 0.3 | 30/11/2026 | BR-S1-22, BR-S1-23 | Removed the vague word "some" from BR-S1-22; added the Scope label | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 0.4 |

The product owner signed off this document on 28/11/2026; content still marked "(pending confirmation, Open item n)" uses the proposed value until it is decided separately. Projects, documents, gates, sign-off, publishing, bilingual support, change requests and agent runs follow SRS-00. Codes FR-S1-01 to FR-S1-14 correspond to BRQ-S1-11 to BRQ-S1-24 respectively.

---

## 1. General description

### 1.1. Purpose

This document specifies the functions that turn a product idea into a signed BRD in which every figure has a verifiable source.

### 1.2. Scope

In scope: the idea form, clarifying questions and answers, the market research report, the source list, the business case, the BRD, open items and decisions, gate 1. Screens SCR-25 to SCR-29. Integration API-06.

Out of scope: user surveys by interviews or questionnaires sent by the system; purchasing paid market data; detailed functional requirements (stage 2).

### 1.3. Actors

| Actor | System role | Tasks |
|---|---|---|
| Product owner | Author, Signer | Enters the idea form, answers questions, reviews sources, decides open items, signs the BRD |
| Business unit | Signer | Confirms the business problem, signs the BRD |
| Research agent | (agent) | Finds and reads public sources, prepares the market report |
| BRD drafting agent | (agent) | Asks clarifying questions; drafts the BRD and the business case |
| Review agent | (agent) | Reviews the BRD in a separate session |

### 1.4. Inputs and outputs

| Type | Name | Storage location |
|---|---|---|
| Input | Idea form | `docs/BRD` |
| Input | Reference documents uploaded by the user (optional) | `docs/BRD` |
| Output | Market research report with the source list | `docs/BRD` |
| Output | Business case (optional) | `docs/BRD` |
| Output | BRD, with generated BO and BRQ codes; the open item list is contained in the BRD | `docs/BRD` |

## 2. Business process

```mermaid
flowchart TD
    A[Enter idea form: SCR-25] --> B[Agent asks clarifying questions]
    B --> C[Answer or mark as undecided: SCR-26]
    C --> D[Research agent prepares the market report]
    D --> E[Review sources, mark unused sources: SCR-27]
    E -- Request more research --> D
    E --> F[BRD drafting agent drafts the BRD and business case]
    F --> G[View BO, BRQ tables: SCR-28; edit on SCR-07]
    G --> H[Decide open items: SCR-29]
    H --> I[Submit to gate 1: check source links, run CHKs]
    I -- Failed or returned --> G
    I -- Signed --> K[Open stage 2]
```

| Step | Actor | Action | Screen | System processing | Next step | Notes |
|---|---|---|---|---|---|---|
| 1 | Product owner | Enters the 4 fields of the idea form, saves | SCR-25 | Checks mandatory fields; saves the form to the repo | 2 | ERR-S1-01 |
| 2 | System | (none) | SCR-26 | Runs the BRD drafting agent in clarifying-question mode; saves the question list | 3 | FR-S1-02 |
| 3 | Product owner | Answers each question or marks it "undecided" | SCR-26 | Each "undecided" question is recorded as an open item | 4 | ERR-S1-02 if questions remain unhandled |
| 4 | Product owner | Clicks run research | SCR-06 | Runs the research agent; saves the report and the source list | 5 | FR-S1-15 |
| 5 | Product owner | Reviews sources; marks "not used"; requests more research | SCR-27 | Marks figures and statements based on excluded sources as "needs correction" | 4 or 6 | FR-S1-07 |
| 6 | Product owner | Clicks draft BRD | SCR-06 | Runs the BRD drafting agent; assigns BO and BRQ codes | 7 | FR-S1-08 |
| 7 | Product owner | Reviews and edits the BRD | SCR-07, SCR-28 | Saves, runs the traceability check | 8 | |
| 8 | Product owner | Chooses an option for each open item | SCR-29 | Updates the BRD, increments the version, adds a row to the change log | 9 | FR-S1-12 |
| 9 | Product owner | Submits to gate 1 | SCR-06 | Checks each source link (API-06); runs CHKs | Per section 2.1 of SRS-00 | FR-S1-06 |

## 3. Use cases

### 3.1. Use case list

<!-- sdlc:table declares=UC -->
| Code | Name | Actor | Priority | Main FRs |
|---|---|---|---|---|
| UC-11.1 | Enter the idea form and answer clarifying questions | Product owner | Must Have | FR-S1-01, FR-S1-02 |
| UC-11.2 | Prepare and review the market report | Product owner, research agent | Must Have | FR-S1-03 to 07, FR-S1-15, FR-S1-16 |
| UC-11.3 | Draft the BRD and business case | Product owner, BRD drafting agent | Must Have | FR-S1-08 to 11, FR-S1-13 |
| UC-11.4 | Decide open items | Product owner | Must Have | FR-S1-12 |
| UC-11.5 | Split the BRD into an overview BRD and detailed BRDs | Product owner | Should Have | FR-S1-14 |

### 3.2. Main use case specifications

| Attribute | Content |
|---|---|
| Use Case ID | UC-11.2 |
| Name | Prepare and review the market report |
| Description | As the product owner, I want a market report in which every figure has a source and a retrieval date, so that the BRD has a verifiable basis |
| Actor(s) | Product owner; research agent |
| Priority | Must Have |
| Trigger | The user clicks "Run research" on SCR-06 |
| Pre-Condition(s) | The idea form is saved; every clarifying question is answered or marked "undecided"; the Claude connection is configured |
| Post-Condition(s) | The market report contains all 7 sections in FR-S1-03; every figure has a source and a retrieval date; every source has a status |
| Basic Flow | 1. The system runs the research agent with the idea form, the answers and the reference documents. 2. The agent writes the report and the source list to the repo. 3. The system displays the report and the source list on SCR-27. 4. The user opens each source and compares the excerpt with the figure. 5. The user clicks "Complete review" |
| Alternative Flow | 4a. The user marks a source as "not used": the system marks every figure and statement based on that source as "needs correction" (FR-S1-07). 4b. The user enters a request for more research and clicks "Find more": the system reruns the research agent with that request, keeping the sources that were not excluded |
| Exception Flow | 1a. The connection is not configured: ERR-AIC-01. 2a. The agent writes a figure without a source: the figure is still saved and CHK-S1-01 will fail at submission |
| Business Rules | BR-S1-01, BR-S1-05, BR-S1-21 |
| Non-Functional Requirement | NFR-01, NFR-02 |

| Attribute | Content |
|---|---|
| Use Case ID | UC-11.4 |
| Name | Decide open items |
| Description | As the product owner, I want to choose an option for each open item directly on the web, so that the BRD is updated and has a decision history |
| Actor(s) | Product owner |
| Priority | Must Have |
| Trigger | The user opens SCR-29 |
| Pre-Condition(s) | The BRD has at least one open item; the BRD is in Draft or Needs update |
| Post-Condition(s) | The open item has a decision and a decision date; the second number of the BRD version is incremented and the change log has a new row |
| Basic Flow | 1. The system lists each open item with its options, recommendation and blocking level. 2. The user chooses an option or enters a different decision. 3. The user clicks "Save decision". 4. The system runs the BRD drafting agent to update the sections marked "(pending confirmation, Open item n)" for that open item. 5. The system increments the version, adds a row to the change log, commits |
| Alternative Flow | 2a. The user answers an already decided item again: the system records both the old and the new value in the change log (BR-S1-04) |
| Exception Flow | 1a. The BRD is in Signed: ERR-S1-03, the user is directed to create a CR (BR-COR-06). 4a. The agent fails: the decision is still saved; the sections not yet updated are marked for the user to edit manually |
| Business Rules | BR-S1-03, BR-S1-04, BR-COR-06 |
| Non-Functional Requirement | NFR-15 |

## 4. Functional requirements

<!-- sdlc:table declares=FR -->
| Code | Requirement | Source BRQ | Priority | Phase |
|---|---|---|---|---|
| FR-S1-01 | The system lets the user enter the idea form with 4 mandatory fields: problem, intended users, desired outcome, known constraints; and attach reference documents | BRQ-S1-11 | Mandatory | 1 |
| FR-S1-02 | The system runs an agent to ask clarifying questions from the idea form. The user answers each question or marks it "undecided"; the system records each "undecided" question as an open item | BRQ-S1-12 | Mandatory | 1 |
| FR-S1-03 | The market report contains 7 sections: survey scope, method, competitor groups, comparison table, gaps, limitations of the survey, source list | BRQ-S1-13 | Mandatory | 1 |
| FR-S1-04 | Each figure in the report and in the BRD is recorded with: the value, the source (link or document name), the retrieval date, and an excerpt of at most 500 characters from the source containing the figure (pending confirmation, Open item 27) (BR-S1-01, BR-S1-22) | BRQ-S1-14 | Mandatory | 1 |
| FR-S1-05 | The report marks each content passage as one of three types: figure from a source, statement inferred by the agent from sources, unverified content. Each statement records the numbers of the sources it is based on | BRQ-S1-15 | Mandatory | 1 |
| FR-S1-06 | On submission to gate 1, the system checks each source link through API-06 and saves the result, including the check time and the response code (BR-S1-23) | BRQ-S1-16 | Mandatory | 1 |
| FR-S1-07 | The user marks a source as "not used". The system marks every figure and statement based on that source as "needs correction" and displays the number of items needing correction | BRQ-S1-17 | Should have | 1 |
| FR-S1-08 | The system drafts the BRD from the domain pack template with 14 sections: executive summary, context and problem, vision and BO objectives, stakeholders, in-scope and out-of-scope, process overview, BRQ business requirements, constraints, assumptions, risks, success criteria, glossary, open items, approval | BRQ-S1-18 | Mandatory | 1 |
| FR-S1-09 | Each BO in the BRD has a metric, and has a numeric threshold or records how and when the threshold will be set (BR-S1-02) | BRQ-S1-19 | Mandatory | 1 |
| FR-S1-10 | Each BRQ in the BRD records at least one BO code, one priority (Mandatory, Should have, Optional) and one phase | BRQ-S1-20 | Mandatory | 1 |
| FR-S1-11 | Each piece of content in the BRD has one of three states: confirmed, "(proposed)", "(pending confirmation, Open item n)" where n is the number of an open item in the BRD | BRQ-S1-21 | Mandatory | 1 |
| FR-S1-12 | The open items screen lists each item with its options, recommendation and blocking level. When the user chooses an option, the system updates the BRD, increments the version and adds a row to the change log (BR-S1-03, BR-S1-04) | BRQ-S1-22 | Mandatory | 1 |
| FR-S1-13 | The system drafts the business case with expected cost, expected benefit and calculation assumptions. Each number records its source or is recorded as "user's estimate". The business case is optional (pending confirmation, Open item 28) | BRQ-S1-23 | Should have | 1 |
| FR-S1-14 | The system allows splitting the BRD into one overview BRD and several detailed BRDs. Each detailed BRQ records the code of its parent BRQ in the overview BRD | BRQ-S1-24 | Should have | 1 |
| FR-S1-15 | The system runs the research agent with tools to search and read public web pages through the Claude connection; the agent records only figures it has read in the source | BRQ-S1-13 | Mandatory | 1 |
| FR-S1-16 | The system calculates the age of each figure per BR-S1-21 and flags overage figures for the signers (BR-S1-05) | BRQ-S1-14 | Mandatory | 1 |

## 5. Business rules

BR-S1-01 to BR-S1-05 keep the codes and content in section 6 of BRD-01. Additional rules:

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S1-21 | Age of a figure | Scope: every figure with a retrieval date. Age = number of calendar days from the retrieval date to the gate submission date. WHEN the age is greater than N THEN the figure is flagged (CHK-S1-08), where N is a project parameter, default 90 | Example with N = 90: a figure retrieved on 28/11/2026 and submitted on 26/02/2027 has an age of 30 + 31 + 29 = 90 days, not flagged; submitted on 27/02/2027 it has an age of 91 days, flagged |
| BR-S1-22 | Source that is not a link | Scope: sources of figures in stage 1 documents. WHEN the source of a figure is a document name THEN that document must be among the reference documents uploaded by the user; sources of this type do not go through API-06. EXCEPTION: a source recorded as "product owner" with a date (BR-S1-01) | A source that is a document name without a matching file makes CHK-S1-01 fail |
| BR-S1-23 | Validity of link check results | Scope: CHK-S1-02 at gate 1. WHEN submitting to the gate THEN CHK-S1-02 uses the check results of that same submission, not those of a previous submission | |

## 6. Data

| Object | Attributes | Constraints |
|---|---|---|
| Idea form | Problem; intended users; desired outcome; known constraints; reference documents | The first 4 fields are mandatory, each 10 to 5,000 characters |
| Clarifying question | Content; status (unanswered, answered, undecided); answer; related open item | |
| Source | Number; type (link, uploaded document, product owner); link or name; status (used, not used); latest check result (time, response code, passed or not) | Number is unique within the report |
| Figure | Value; unit; source; retrieval date; excerpt; status (normal, needs correction) | Retrieval date is not after the current date |
| Statement | Content; type (inferred from sources, unverified); supporting sources; status (normal, needs correction) | Type "inferred from sources" has at least 1 source |
| Open item | Number; content; options; recommendation; level (Blocks SRS, before a milestone, non-blocking); decision; decision date; previous decision | Numbers are not reused |
| BO | Code; objective; metric; threshold or how the threshold is set | |
| BRQ | Code; requirement; related BOs; parent BRQ; priority; phase | At least 1 BO |

## 7. Screens

### 7.1. Screen list

Stage 1 shares SCR-06, SCR-07 (BRD and business case editor), SCR-10 and SCR-11 of SRS-00.

<!-- sdlc:table declares=SCR -->
| Code | Name | Purpose and main content | FR | Permission |
|---|---|---|---|---|
| SCR-25 | Idea form | The form in section 7.2 | FR-S1-01 | Author |
| SCR-26 | Clarifying questions | Question list; answer box; "undecided" button | FR-S1-02 | Author |
| SCR-27 | Market report and sources | Report with the three content types highlighted distinctly; source list with status and check result; "not used" button; box for requesting more research; number of items needing correction | FR-S1-03 to 07, FR-S1-15, FR-S1-16 | Edit: Author |
| SCR-28 | BO and BRQ tables | BO table with metrics and thresholds; BRQ table with BOs, priority, phase, parent BRQ; marks rows with missing information | FR-S1-09, FR-S1-10, FR-S1-14 | All roles |
| SCR-29 | Open items and decisions | Open item table; option selection; decision history | FR-S1-11, FR-S1-12 | Decide: Author |

### 7.2. Field tables of data entry screens

SCR-25 Idea form:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Problem | Multi-line text | M | (empty) | 10 to 5,000 characters: ERR-S1-01 |
| 2 | Intended users | Multi-line text | M | (empty) | 10 to 5,000 characters: ERR-S1-01 |
| 3 | Desired outcome | Multi-line text | M | (empty) | 10 to 5,000 characters: ERR-S1-01 |
| 4 | Known constraints | Multi-line text | M | (empty) | 10 to 5,000 characters; if there are no constraints, enter "None": ERR-S1-01 |
| 5 | Reference documents | File attachment, multiple files | O | (empty) | Each file at most 20 MB; formats PDF, DOCX, XLSX, MD, TXT: ERR-S1-04 |

SCR-29 Open items and decisions:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Chosen option | Single choice | M | The recommended option | Contains the options of the open item and "Other decision" |
| 2 | Other decision content | Multi-line text | M when "Other decision" is chosen | (empty) | 5 to 2,000 characters |
| 3 | Notes | Text | O | (empty) | At most 500 characters |

SCR-26 Clarifying questions (repeated for each question):

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Answer | Multi-line text | M, unless marked "undecided" | (empty) | 1 to 5,000 characters; a question marked "undecided" is recorded as an open item (FR-S1-02) |

SCR-27 Market report and sources, the request for more research part:

| No. | Field | Type | Mandatory | Default | Validation and notes |
|---|---|---|---|---|---|
| 1 | Content to research further | Multi-line text | M when sending the request | (empty) | 10 to 2,000 characters; sent to the research agent (FR-S1-15) |

## 8. Integrations

### 8.1. API-06 Source link check

| Item | Content |
|---|---|
| Purpose | Determines whether a source link is still accessible at the time of submission to the gate |
| Related FR | FR-S1-06 |
| Input | Link (starting with http or https) |
| Output | Check time; final response code; result passed or failed |
| Pass condition | Final response code from 200 to 299, after at most 5 redirects |
| Timeout | 15 seconds per call |
| Retry | At most 2 retries on timeout or a response code from 500 to 599, 5 seconds apart |
| Constraints | Outgoing requests contain no project content. The result confirms only accessibility, not that the source contains the figure; that falls under CHK-S1-09 and the signers |

The research agent's web search and page reading tools go through API-01.

## 9. Error codes

<!-- sdlc:table declares=ERR -->
| Code | Trigger condition | Message to the user | System response | Recommended action | Screen |
|---|---|---|---|---|---|
| ERR-S1-01 | The idea form is missing a mandatory field or has an invalid length | All 4 fields of the idea form must be entered | Does not save | Enter the missing field | SCR-25 |
| ERR-S1-02 | Running research or drafting the BRD while clarifying questions remain unanswered | There are unanswered questions, with the count | Does not run the agent | Answer or mark as "undecided" | SCR-06, SCR-26 |
| ERR-S1-03 | Choosing an option for an open item while the BRD is in Signed | The BRD is signed; a change request is required | Does not save the decision; opens SCR-16 with the related code | Create a CR | SCR-29 |
| ERR-S1-04 | Attached file exceeds 20 MB or has an invalid format | Invalid file, with the limits | Does not accept the file | Choose another file | SCR-25 |
| ERR-S1-05 | Drafting the BRD before a market report has completed review | The market report review is not complete | Does not run the agent | Complete the review on SCR-27 | SCR-06 |

## 10. Gate 1

Default signing roles: Product owner, Business unit. The layer gate 1 is responsible for under CHK-COR-04: BRQ (each BRQ links up to a BO).

In addition to CHK-COR-01 to CHK-COR-11:

| Code | Type | Data checked | Pass condition | Content of one violation |
|---|---|---|---|---|
| CHK-S1-01 | Blocking | Every figure in the market report, business case and BRD | Each figure has a source and a retrieval date; a source that is a document name has a matching file (BR-S1-01, BR-S1-22) | Figure, location, missing part |
| CHK-S1-02 | Blocking | Every link-type source in the "used" status | The API-06 result of this submission is passed (BR-S1-23) | Link, response code |
| CHK-S1-03 | Blocking | BO table | Each BO has a metric, and has a threshold or how the threshold is set | BO code, missing part |
| CHK-S1-04 | Blocking | BO table and BRQ table | Each BRQ records at least one existing BO; each BO is recorded by at least one BRQ | BRQ code or BO code |
| CHK-S1-05 | Blocking | BRQ table | Each BRQ has a priority among the 3 values and has a phase | BRQ code, missing column |
| CHK-S1-06 | Blocking | Open item list | No open item at the "Blocks SRS" level remains undecided (BR-S1-03) | Open item number |
| CHK-S1-07 | Blocking | Scope section of the BRD | Has both an in-scope part and an out-of-scope part, each with at least 1 row | Missing part |
| CHK-S1-08 | Flag | Every figure | Age is not greater than N per BR-S1-21 | Figure, retrieval date, age |
| CHK-S1-09 | Flag | Each statement in the BRD and the cited figures | The review agent judges that the statement matches the figures | Statement, figure, reason for mismatch |
| CHK-S1-10 | Statistics | Report and BRD | (no pass condition) | Number of sources, number of statements, number of remaining open items |

The signers check the sources of the figures that serve as the basis for the BOs; SCR-11 displays the list of these figures with their links and excerpts.

## 11. Acceptance criteria

| No. | Criterion | Requirement checked |
|---|---|---|
| 1 | From an idea form of the sample project, the system produces a market report with all 7 sections and a BRD with all 14 sections | FR-S1-03, FR-S1-08 |
| 2 | A BRD seeded with 1 figure without a source, 1 BO without a metric and 1 BRQ without a BO is blocked by gate 1 with exactly 3 violations under CHK-S1-01, CHK-S1-03, CHK-S1-04 | CHK-S1-01, 03, 04 |
| 3 | A source link returning response code 404 makes CHK-S1-02 fail | FR-S1-06, CHK-S1-02 |
| 4 | Choosing an option for an open item on the web increments the second number of the BRD version by 1 and adds exactly 1 new row to the change log | FR-S1-12 |
| 5 | Marking as "not used" a source on which 2 figures and 1 statement are based makes the screen report 3 items needing correction | FR-S1-07 |
| 6 | The two examples of BR-S1-21 give the correct results: 90 days not flagged, 91 days flagged | BR-S1-21, CHK-S1-08 |
| 7 | The BRD can be exported to DOCX and HTML in both languages | FR-PUB-01, FR-PUB-06 |

The reference answer of the sample project for this stage is the research document dated 28/11/2026 and SDLC Studio's existing BRD set.

## 12. BRQ to FR traceability

<!-- TRACE:BEGIN -->
| Detailed BRQ | Parent BRQ | Satisfying FR |
|---|---|---|
| BRQ-S1-11 | BRQ-S1-02 | FR-S1-01 |
| BRQ-S1-12 | BRQ-S1-02 | FR-S1-02 |
| BRQ-S1-13 | BRQ-S1-01 | FR-S1-03, FR-S1-15 |
| BRQ-S1-14 | BRQ-S1-01 | FR-S1-04, FR-S1-16 |
| BRQ-S1-15 | BRQ-S1-01 | FR-S1-05 |
| BRQ-S1-16 | BRQ-S1-03 | FR-S1-06 |
| BRQ-S1-17 | BRQ-S1-01 | FR-S1-07 |
| BRQ-S1-18 | BRQ-S1-02 | FR-S1-08 |
| BRQ-S1-19 | BRQ-S1-02 | FR-S1-09 |
| BRQ-S1-20 | BRQ-S1-02 | FR-S1-10 |
| BRQ-S1-21 | BRQ-S1-03 | FR-S1-11 |
| BRQ-S1-22 | BRQ-S1-03 | FR-S1-12 |
| BRQ-S1-23 | BRQ-S1-01 | FR-S1-13 |
| BRQ-S1-24 | BRQ-S1-02 | FR-S1-14 |

14 of 14 detailed requirements of BRD-01 have a satisfying FR.
<!-- TRACE:END -->

## 13. Related open items

See section 12 of the overview SRS: Open item 27, 28, 49. Open item 48 was closed in version 0.2.
