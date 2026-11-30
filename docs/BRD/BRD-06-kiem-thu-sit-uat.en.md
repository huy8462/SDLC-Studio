---
sdlc: 1
id: BRD-06
type: BRD
stage: 1
title: "BRD-06. Stage 6: test cases, SIT and UAT"
language: en
version: "1.1"
parent: BRD-SDLC-STUDIO
translationOf: BRD-06
sourceHashes:
  "1": f69abeabe42edbae3890c02a9e3f7db8112589f8a7c84ce3c071c634cd2dd633
  "2": e0506acbf772bcf427c83a25b690f0f455c563ed61c6777b9754bc67966866fd
  "3": 53d0b2cf187303c8f5666ad5ca3d6e382f92f3d476121a95e7835fcb63cec387
  "4": d1a9a8192e60fdc080313066953966cbd46c571094669fe786abf6351f5b8084
  "5": 7964cc6f3f18c92addab1d898ca3b81dc68472278e625a119663637b8274ee3b
  "6": db6c32949a685d8b18e8f0c6e36f253c5fba282553d0e27c8c425957450cefb1
  "7": c8ec655221fb346f8312444243b018c67adafe05acc98284ac3398ff9a63d8a5
  "8": f965bf929a14d493c283f9b9874498a566e36b34241dd8d44b78092e3e99c259
  "9": ce6f2c247ab64e4200008a64159a08835b60b02ba698752ec0bc8eaac114a0b1
  "10": 1baf786961af53edf514daedc58d521608b7b2896307ec44f00a7d2de17b1dec
  bang-ghi-nhan-thay-doi: 02a83371dcf0651aad32f1a9fa7b00311e396c712c2a329767e4bae6c9b56d5d
---
# BRD-06. Stage 6: test cases, SIT and UAT

| Attribute | Value |
|---|---|
| Document code | BRD-06 |
| Version | 1.1 |
| Status | Approved. The product owner signed off on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview BRD](BRD-SDLC-Studio-tong-quan.vi.md) version 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) version 1.0 |
| Source requirements | BRQ-S6-01 to BRQ-S6-04 |
| Related objectives | BO-01, BO-02, BO-03, BO-04, BO-06 |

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

Stage 6 demonstrates that the software meets the requirements, through two rounds: SIT performed by the test team and UAT performed by the business. The survey showed that existing tools can generate tests but do not manage SIT and UAT as a process with an acceptance record.

In scope: test plan, test cases, test data, automated scripts, SIT execution, UAT scripts, defect log, acceptance record, gate 6.

Out of scope: unit tests (stage 5); performance and security testing (stage 7).

Test case generation can run as soon as the SRS is signed (phase 2), without waiting for source code. SIT and UAT execution requires gate 5 to be Signed.

## 2. Participants

| Role | Work in this stage |
|---|---|
| Test lead | Approves the plan and test cases, signs the SIT results |
| Tester | Drives the agents, runs manual tests, logs defects |
| Business unit | Performs UAT, signs the acceptance record |
| Developer | Fixes defects through stage 5 |
| Test design agent | Generates test cases and test data |
| Automation agent | Writes and runs automated scripts for the UI and APIs |
| Review agent | Reviews coverage in a separate session |

## 3. Inputs and outputs

| Type | Name | Notes |
|---|---|---|
| Input | SRS in the Signed state | FR, BR, SCR, API, ERR, numeric examples |
| Input | DDD in the Signed state | Detailed API specification |
| Input | Build that has passed gate 5 | For SIT and UAT |
| Output | Test plan | Scope, environment, entry and exit criteria |
| Output | Test case set | Generates TC codes; XLSX and HTML |
| Output | Automated scripts | In the repo |
| Output | SIT report | Results by TC and by FR |
| Output | Defect log | Generates DEF codes |
| Output | UAT scripts and acceptance record | For the business to sign |

## 4. Business process

```mermaid
flowchart LR
    A[Signed SRS] --> B[Generate test cases and data]
    B --> C[Approve test cases]
    C --> D[Write automated scripts]
    E[Build passed gate 5] --> F[Run SIT]
    D --> F
    F --> G{Defects?}
    G -- Yes --> H[Log DEF, fix through stage 5] --> F
    G -- No blocking defects left --> I[UAT]
    I --> J{Business accepts?}
    J -- Not yet --> H
    J -- Yes --> K[Acceptance record, gate 6]
```

1. The agent generates test cases from the BR, SCR and API of the SRS, covering positive cases, boundary cases and error cases. Each numeric example of a BR becomes a test case with an expected result.
2. The test lead approves the test case set.
3. The automation agent writes scripts for the TCs that can be automated. The remaining TCs are manual tests with execution steps.
4. When a build has passed gate 5, the system runs the automated scripts in the SIT environment. Testers run the manual tests and enter the results.
5. Each failed TC creates a DEF, or is attached to an open DEF. Defects are fixed through stage 5 and then retested.
6. When SIT meets the exit criteria, the business performs UAT following the scripts and records the result of each step.
7. The business signs the acceptance record. It is submitted to gate 6 following process 4.1 of BRD-00.

## 5. Detailed business requirements

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-S6-11 | Each TC has: code, source requirement code (FR, BR, SCR or API), precondition, data, steps, expected result, type (positive, boundary, error), execution method (automated, manual), priority | BRQ-S6-01 | Mandatory | 2 |
| BRQ-S6-12 | For each BR the system generates at least: one positive TC, one TC for each boundary value of the condition, one TC for each exception | BRQ-S6-01 | Mandatory | 2 |
| BRQ-S6-13 | Each numeric example of a BR in the SRS becomes one TC with exactly the data and result of the example | BRQ-S6-01 | Mandatory | 2 |
| BRQ-S6-14 | For each API the system generates TCs from the input table and the error code table; for each SCR, TCs from the field validation rules, permissions and states | BRQ-S6-01 | Mandatory | 2 |
| BRQ-S6-15 | The system generates test data as synthetic data, not taken from real data | BRQ-S6-01 | Mandatory | 2 |
| BRQ-S6-16 | The system displays a coverage matrix: how many TCs each FR, BR, SCR, API has and the result of the latest run | BRQ-S6-04 | Mandatory | 2 |
| BRQ-S6-17 | The agent writes browser-driving automated scripts for UI TCs and API-calling scripts for API TCs; each script records the TC code | BRQ-S6-02 | Mandatory | 3 |
| BRQ-S6-18 | The system runs a SIT round on a specific build and stores the result of each TC with evidence: screenshots, request and response content | BRQ-S6-02 | Mandatory | 3 |
| BRQ-S6-19 | Users enter manual test results on the web step by step, with attached evidence | BRQ-S6-02 | Mandatory | 3 |
| BRQ-S6-20 | Each DEF has: code, detecting TC, requirement code, build, severity, reproduction steps, evidence, state | BRQ-S6-03 | Mandatory | 3 |
| BRQ-S6-21 | DEF states: New, In fix, Awaiting retest, Closed, Not a defect, Deferred. Moving to Deferred and Not a defect requires a reason and a decision maker | BRQ-S6-03 | Mandatory | 3 |
| BRQ-S6-22 | When a DEF moves to Awaiting retest, the system reruns the TC that detected the defect and the TCs with the same requirement code | BRQ-S6-02 | Mandatory | 3 |
| BRQ-S6-23 | The system prepares UAT scripts by UC, written in business language, with each step tracing to an FR | BRQ-S6-03 | Mandatory | 3 |
| BRQ-S6-24 | The business records UAT results step by step on the web: Pass, Fail, with comments. A Fail step creates a DEF | BRQ-S6-03 | Mandatory | 3 |
| BRQ-S6-25 | The system prepares the acceptance record with: scope, build, results by UC, the list of open DEFs and the decision on each DEF, conclusion. Exported to DOCX | BRQ-S6-03 | Mandatory | 3 |
| BRQ-S6-26 | The system reports the number of escaped defects: the number of DEFs found in UAT that SIT TCs should have detected | BRQ-S6-04 | Should have | 3 |
| BRQ-S6-27 | The system detects TCs whose results are unstable between runs on the same build and flags them | BRQ-S6-02 | Should have | 3 |

## 6. Business rules

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S6-01 | Requirement coverage | WHEN an FR or BR of the iteration has no TC THEN CHK-S6-01 fails | |
| BR-S6-02 | Defects have a source | WHEN a DEF does not record a requirement code THEN CHK-S6-04 fails. EXCEPTION: a DEF classified as "outside requirements" must lead to a CR proposing an additional requirement | |
| BR-S6-03 | SIT exit criteria | WHEN a DEF of severity Critical or High remains in a state other than Closed and Not a defect THEN UAT cannot start | Severity scale: Critical, High, Medium, Low |
| BR-S6-04 | Results tied to the build | WHEN the build changes THEN TC results of the old build do not count toward gate 6 | Must be rerun on the build submitted to the gate |
| BR-S6-05 | Do not change expected results to match the software | WHEN the expected result of an approved TC is changed THEN the change is flagged to the test lead, with a comparison against the source BR | Prevents changing tests to match defects |
| BR-S6-06 | Deferring defects | WHEN a DEF moves to Deferred THEN the gate 6 signer must decide and the DEF appears in the acceptance record | |
| BR-S6-07 | Closing defects | WHEN the TC that detected the defect has not passed on a build containing the fix THEN the DEF cannot move to Closed | |

## 7. Gate 6

In addition to the shared checks CHK-COR-01 to CHK-COR-11:

<!-- sdlc:table declares=CHK -->
| Code | Check | Type |
|---|---|---|
| CHK-S6-01 | Every FR and BR of the iteration has at least one TC | Blocking |
| CHK-S6-02 | Every numeric example of the SRS has a corresponding TC | Blocking |
| CHK-S6-03 | Every TC with Mandatory priority has run on the build submitted to the gate | Blocking |
| CHK-S6-04 | Every DEF records a requirement code or leads to a CR | Blocking |
| CHK-S6-05 | No unclosed DEF of severity Critical or High remains | Blocking |
| CHK-S6-06 | Every DEF in the Deferred state has a reason and a decision maker | Blocking |
| CHK-S6-07 | Every UC of the iteration has a UAT result; the acceptance record has all sections | Blocking |
| CHK-S6-08 | Expected results of TCs changed after approval (BR-S6-05) | Flag |
| CHK-S6-09 | Unstable TCs | Flag |
| CHK-S6-10 | Boundary cases without TCs as assessed by the review agent | Flag |
| CHK-S6-11 | Number of TCs by type and execution method; pass rate; number of DEFs by severity; number of defects escaped from SIT to UAT | Statistics |

Signers: the test lead signs the SIT results; the business unit signs the acceptance record.

## 8. Required screens

Test plan; test case table; coverage matrix; SIT runs and results; manual test result entry; defect log and DEF details; UAT scripts and sessions; acceptance record; gate 6.

## 9. Acceptance criteria

1. From the signed SRS of the sample project, the system generates a TC set covering 100 % of FRs and BRs, and every numeric example has a TC.
2. Automated scripts run on the build of the sample project and store evidence for each TC.
3. With a build seeded with 1 defect that violates a BR, SIT detects the defect and creates a DEF carrying the correct BR code.
4. With 1 FR without a TC, 1 DEF without a requirement code and 1 unclosed DEF of severity High, gate 6 blocks with exactly 3 violations.
5. The acceptance record can be exported to DOCX in both languages.

## 10. Assumptions, risks and specific open items

| Type | Content |
|---|---|
| Assumption | The project has a SIT environment that the system can access. For an installation on a personal machine, the SIT environment runs locally |
| Assumption | In the early phases, the product owner plays the business role in UAT |
| Risk | Tests generated by an agent only repeat the understanding of the agent that wrote the code. Mitigation: TCs are generated from the SRS, not from source code; the test design agent runs in a session separate from the coding agent |
| Risk | Automated UI scripts are unstable. Mitigation: BRQ-S6-27 flags them; unstable TCs do not count as passed until they become stable |
| Open item 06-1 | Definition of the four DEF severity levels. Recommendation: define them in the domain pack, by default based on business impact |
| Open item 06-2 | Whether to integrate an external defect management tool. Recommendation: not in phase 3; the defect log lives in the repo |
| Open item 06-3 | Whether gate 6 is one gate or split into a SIT gate and a UAT gate. Recommendation: one gate with two signatures, BR-S6-03 keeps the order of SIT before UAT |
