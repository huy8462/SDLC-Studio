---
sdlc: 1
id: BRD-01
type: BRD
stage: 1
title: "BRD-01. Stage 1: market research, product and BRD"
language: en
version: "1.1"
parent: BRD-SDLC-STUDIO
translationOf: BRD-01
sourceHashes:
  "1": b7c220ecdf6efea9838911fc56b95b0c2b9f9620a99c082fbfdb3a170804085c
  "2": 07fa94348a47a0594e696e1a6668eb363247676bbd0991ae1fdc5a4465545b3b
  "3": d97815a33ffabf3025b984ebbdd7da0ab2db631bfb07f55c66773c54a5807566
  "4": 1810088356405054c230467807da0c1eaf6022888c2904f4cf7ed282fc32f708
  "5": c1a79b00dea7a193c5e0d79eb636edc1cc1cf46c926954b3602615147591710a
  "6": cfdc97b18cfe26c7d4532733c60af4e05fb5b5cc5f266be13b10c139bb2f1f8b
  "7": 76e188c766663d8f5f7eb1d80791f0c6eb7c8d3311fa8652ba08b9c98589751b
  "8": 65c9a9d06a22daaaf40c28100b1f4bade8d72453addd6356de843abe609eb6c1
  "9": c11f9c563a963374569713be852f779f18da961e50a08d27cb7409758cb64a6a
  "10": bda4b14c075dbee5d1a060a93997225857dac28c3e86678355408fb36b352927
  bang-ghi-nhan-thay-doi: e4bbaabd4ffad90f589812bf630c799a95f4cdcac09c8087144906b341c5d1bf
---
# BRD-01. Stage 1: market research, product and BRD

| Attribute | Value |
|---|---|
| Document code | BRD-01 |
| Version | 1.1 |
| Status | Approved. Signed off by the product owner on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview BRD](BRD-SDLC-Studio-tong-quan.vi.md) version 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) version 1.0 |
| Source requirements | BRQ-S1-01 to BRQ-S1-03 |
| Related objectives | BO-01, BO-02, BO-03, BO-04 |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version | Detailing the overview BRD | 0.1 |
| 0.1 | 28/11/2026 | Document header, section 10 | Turned two assumptions (the sample project is SDLC Studio itself; the web platform is self-installed on the product owner's machine) into confirmed decisions | The product owner confirmed decisions 14 and 17 of the overview BRD | 0.2 |
| 0.2 | 29/11/2026 | Document header | Recorded the product owner's approval of the document. Content unchanged from version 0.2 | The product owner signed off the BRD set | 1.0 |
| 1.0 | 30/11/2026 | Document header | Added parent document BRD-SDLC-STUDIO so that CHK-S1-07 reads the scope from the overview BRD | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 1.1 |

The product owner approved this document at version 1.0. The specific open items in section 10 have not been decided one by one; the accompanying recommendation is the default option until another decision is made. Projects, documents, gates, sign-off, publishing, bilingual support and change requests follow BRD-00 and are not repeated here. Detailed requirement codes start from number 11; the "Parent" column holds the code in the overview BRD.

---

## 1. Purpose and scope

Stage 1 turns a product idea into a signed BRD with verifiable market evidence. This is the stage that the survey showed existing tools leave almost entirely uncovered.

In scope: idea intake, market research, competitor analysis, business case, BRD drafting, gate 1.

Out of scope: user surveys through interviews or questionnaires sent automatically by the system; purchasing paid market data; detailed functional requirements (part of stage 2).

## 2. Participants

| Role | Work in this stage |
|---|---|
| Product owner | States the idea, answers clarifying questions, decides open items, signs off the BRD |
| Business unit | Confirms the business problem, signs off the BRD |
| Research agent | Finds and reads public sources, prepares the market report |
| BRD drafting agent | Drafts the BRD from the idea and the market report |
| Review agent | Reviews the BRD in a separate session |

## 3. Inputs and outputs

| Type | Name | Notes |
|---|---|---|
| Input | Idea form | Entered by the product owner: problem, intended users, desired outcome, known constraints |
| Input | Reference documents uploaded by the user | Optional |
| Output | Market research report | Includes a source list |
| Output | Business case | Optional for projects with Low risk level |
| Output | BRD | Generates BO and BRQ codes |
| Output | Open item list | Contained in the BRD |

## 4. Business process

```mermaid
flowchart LR
    A[Enter idea form] --> B[Agent asks clarifying questions]
    B --> C[Market and competitor research]
    C --> D[User reviews sources]
    D --> E[Draft BRD and business case]
    E --> F[User answers open items]
    F --> G{Gate 1}
    G -- Failed or returned --> E
    G -- Signed off --> H[Open stage 2]
```

1. The product owner enters the idea form.
2. The agent asks clarifying questions. Unanswered questions become open items.
3. The research agent prepares the market report: size and trends, competitor groups, feature comparison, gaps.
4. The user reviews the source list, removes unreliable sources and requests further searches.
5. The agent drafts the BRD from the template. Each statement refers to figures in the market report or to the product owner's own words.
6. The product owner answers the open items. Each answer creates a new BRD version and is recorded in the change log.
7. Submit to gate 1 following process 4.1 of BRD-00.

## 5. Detailed business requirements

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-S1-11 | The user enters the idea form on the web with 4 mandatory fields: problem, intended users, desired outcome, constraints | BRQ-S1-02 | Mandatory | 1 |
| BRQ-S1-12 | The agent asks clarifying questions; the user answers or marks them "undecided". Questions marked "undecided" are recorded as open items | BRQ-S1-02 | Mandatory | 1 |
| BRQ-S1-13 | The market report contains the sections: survey scope, method, competitor groups, comparison table, gaps, survey limitations, source list | BRQ-S1-01 | Mandatory | 1 |
| BRQ-S1-14 | Each figure in the report records: value, source (link or document name), date the figure was retrieved | BRQ-S1-01 | Mandatory | 1 |
| BRQ-S1-15 | The report distinguishes three types of content: figures from sources, statements inferred by the agent from sources, and unverified content. Each statement lists the sources it is based on | BRQ-S1-01 | Mandatory | 1 |
| BRQ-S1-16 | The system checks that each source link is still accessible at the time of submission to the gate and stores the check result | BRQ-S1-03 | Mandatory | 1 |
| BRQ-S1-17 | The user marks a source as "not used". Every figure and statement based on that source is marked as needing correction | BRQ-S1-01 | Should have | 1 |
| BRQ-S1-18 | The BRD contains the sections: executive summary, context and problem, vision and BO objectives, stakeholders, in and out of scope, process overview, BRQ business requirements, constraints, assumptions, risks, success criteria, glossary, open items, approval | BRQ-S1-02 | Mandatory | 1 |
| BRQ-S1-19 | Each BO has a metric and a threshold, or states clearly how and when the threshold will be set | BRQ-S1-02 | Mandatory | 1 |
| BRQ-S1-20 | Each BRQ refers to at least one BO and has a priority and a phase | BRQ-S1-02 | Mandatory | 1 |
| BRQ-S1-21 | Each item of content in the BRD has one of three statuses: confirmed, proposed, awaiting confirmation with the open item number | BRQ-S1-03 | Mandatory | 1 |
| BRQ-S1-22 | The open items screen lists each item with its options, recommendation and blocking level. The product owner chooses an option on the screen; the system updates the BRD and the change log | BRQ-S1-03 | Mandatory | 1 |
| BRQ-S1-23 | The business case contains: expected cost, expected benefit, calculation assumptions. Each figure records its source or is recorded as the user's estimate | BRQ-S1-01 | Should have | 1 |
| BRQ-S1-24 | For a large BRD, the system allows splitting it into an overview BRD and detailed BRDs; detailed BRQ codes refer to the parent BRQ | BRQ-S1-02 | Should have | 1 |

## 6. Business rules

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S1-01 | Figures must have a source | WHEN a figure in the market report or the BRD has no source and retrieval date THEN CHK-S1-01 fails. EXCEPTION: a figure stated by the product owner, recorded with the source "product owner" and a date | The agent must not make up figures |
| BR-S1-02 | No self-set thresholds | WHEN there is no baseline data for a metric THEN the threshold records how and when it will be set, not a number | Applies to the BO table |
| BR-S1-03 | Blocking open items | WHEN an open item at the "Blocks SRS" level remains undecided THEN CHK-S1-06 fails | Open items at other levels do not block gate 1 |
| BR-S1-04 | A later decision replaces an earlier one | WHEN the product owner answers an already decided item again THEN the later answer takes effect, and the change log records both the old and the new value | If the BRD is already signed off, a CR per BR-COR-06 is required |
| BR-S1-05 | Age of figures | WHEN the retrieval date of a figure is more than the configured number of days before the gate submission date THEN the figure is flagged for the signers | Default 90 days (proposed); type Flag, not blocking |

## 7. Gate 1

In addition to the shared checks CHK-COR-01 to CHK-COR-11:

<!-- sdlc:table declares=CHK -->
| Code | Check | Type |
|---|---|---|
| CHK-S1-01 | Every figure has a source and a retrieval date | Blocking |
| CHK-S1-02 | Every source link was accessible at the most recent check | Blocking |
| CHK-S1-03 | Every BO has a metric, and a threshold or a way of setting the threshold | Blocking |
| CHK-S1-04 | Every BRQ refers to at least one BO; every BO has at least one BRQ | Blocking |
| CHK-S1-05 | Every BRQ has a priority and a phase | Blocking |
| CHK-S1-06 | No undecided open items at the "Blocks SRS" level remain | Blocking |
| CHK-S1-07 | The scope section has both an in-scope part and an out-of-scope part | Blocking |
| CHK-S1-08 | Figures over age per BR-S1-05 | Flag |
| CHK-S1-09 | Statements in the BRD do not match the cited figures (assessed by the review agent) | Flag |
| CHK-S1-10 | Number of sources, number of statements, number of remaining open items | Statistics |

Signers: the product owner and the business unit. The signers check the sources of the figures that serve as the basis for the BOs.

## 8. Required screens

Idea form; clarifying Q&A; market report with the source list and the status of each source; BRD editor; BO and BRQ table; open items and decisions list; gate 1.

## 9. Acceptance criteria

1. From an idea form of the sample project, the system produces a market report and a BRD containing all the sections in BRQ-S1-13 and BRQ-S1-18.
2. A BRD seeded with 1 figure without a source, 1 BO without a metric and 1 BRQ not referring to a BO is blocked by gate 1 with exactly 3 violations.
3. A source link that is not accessible makes CHK-S1-02 fail.
4. Choosing an option for an open item on the web increases the BRD version and adds a new row to the change log.
5. The BRD can be exported to DOCX and HTML in both languages per BRD-00.

## 10. Specific assumptions, risks and open items

| Type | Content |
|---|---|
| Assumption | The agent has tools to search and read public web pages through the Claude connection |
| Consequence of decision 14 | Because the sample project is SDLC Studio, the research of 28/11/2026 and the overview BRD version 0.3 are the reference answer for stage 1 |
| Risk | The model fabricates sources or cites sources that do not contain the stated figures. Handling: CHK-S1-02 checks links; CHK-S1-09 flags; the signers check the sources of the BOs |
| Risk | A source is accessible but its content has changed since the retrieval date. Handling: store a snapshot of the source content at the retrieval date (Open item 01-1) |
| Open item 01-1 | Whether to store snapshots of source content in the repo. The copyright of the source content needs to be considered. Recommendation: store only short excerpts containing the figures |
| Open item 01-2 | Whether the business case is mandatory. Recommendation: not mandatory in phase 1 |
