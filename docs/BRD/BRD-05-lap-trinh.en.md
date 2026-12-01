---
sdlc: 1
id: BRD-05
type: BRD
stage: 1
title: "BRD-05. Stage 5: backend, frontend, integration, API and database programming"
language: en
version: "1.2"
parent: BRD-SDLC-STUDIO
translationOf: BRD-05
sourceHashes:
  "1": d034eb4c0a62c53edc7f0725816f797392d5d7946c31634417a68d8f65d61c34
  "2": 80b080d2a95fca8c9d54d5760ab41c0dec77207d3be28d7abb532ea53e7891f6
  "3": 012888487596582920201f60fdb818148f2b746e59c430971b3838b2529c3448
  "4": 73b7c909c42b1127df4bebc827f4e37b44936f20171e1d3243e2cf1bde9058aa
  "5": e1ab0d2f83faa811152a59270da65ef9f5756da2b59af75fef5d1096e40154b0
  "6": 11bb485ec1a8c2d453a399f32582ade824fb2f2dd956ea31b117fc4b12fb8680
  "7": b376239313ec97b7b0623f2e8b725e7366119e5c9f1183479d73e594832136cb
  "8": e65b49fdb32b55a4bd6ee06d3d42252a35f6d6b064cf1d576438476a77844c79
  "9": 2ffd167b6652850315168152902d8b0d75c48093909ba19e0d18c87f6e8e9980
  "10": ce3718baaef304377cd3dd67d0fcd9b399efbdfca9383fe4bf531fdb3f666e60
  bang-ghi-nhan-thay-doi: 82c02cf2c9181bc96db24480acfc7e58971467fd79479391fd805481a2e8b848
---
# BRD-05. Stage 5: backend, frontend, integration, API and database programming

| Attribute | Value |
|---|---|
| Document code | BRD-05 |
| Version | 1.2 |
| Status | Version 1.0 approved on 29/11/2026. Version 1.1 adds the detailed implementation plan under change request no. 3; the product owner approved the change on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview BRD](BRD-SDLC-Studio-tong-quan.vi.md) version 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) version 1.0 |
| Source requirements | BRQ-S5-01 to BRQ-S5-03 |
| Related objectives | BO-01, BO-03, BO-04 |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Entire document | Drafted the first version | Detailing the overview BRD | 0.1 |
| 0.1 | 28/11/2026 | Document header, section 10 | Turned two assumptions (the sample project is SDLC Studio itself; the web platform is self-installed on the product owner's machine) into confirmed decisions | The product owner confirmed decisions 14 and 17 of the overview BRD | 0.2 |
| 0.2 | 29/11/2026 | Document header | Recorded the product owner's approval of the document. Content unchanged from version 0.2 | The product owner signed off the BRD set | 1.0 |
| 1.0 | 29/11/2026 | Sections 1 to 10 | Change request no. 3: raised the work plan of the iteration to a detailed implementation plan. Added BRQ-S5-25 to BRQ-S5-29, BR-S5-08, BR-S5-09, CHK-S5-13, CHK-S5-14, open item 05-4; changed CHK-S5-12 (added some statistics), process steps 1 to 3, outputs, screens, acceptance criteria 5 and 6. Existing codes keep their content | The product owner asked to add a detailed implementation plan to stage 5 | 1.1 |
| 1.1 | 30/11/2026 | Document header | Added parent document BRD-SDLC-STUDIO so that CHK-S1-07 reads the scope from the overview BRD | Change request no. 13: result of TSK-089, running gates 1 and 2 on SDLC Studio's own documents | 1.2 |

The product owner approved this document at version 1.0; the additions of version 1.1 were approved on 29/11/2026. The specific open items in section 10 have not been decided one by one; the accompanying recommendation is the default option until another decision is made. Shared capabilities follow BRD-00. Detailed requirement codes start from number 11; the "Parent" column holds the code in the overview BRD.

---

## 1. Purpose and scope

Stage 5 turns the signed design into source code that runs. SDLC Studio does not build its own programming agent. This stage orchestrates a code agent running on Claude, gives it exactly the right documents, and keeps the link between source code and requirements.

In scope: detailed implementation planning (the work plan of the iteration), assigning work to the code agent, tracking source code changes by requirement code, code review, automated checks, gate 5.

Out of scope: building its own programming agent; replacing source control and CI tools; integration and acceptance testing (stage 6); deployment to real environments (stage 7).

The detailed implementation plan is the work plan of one programming iteration: it states what to do, in what order, at which layer (database, backend, API, frontend, integration), and through which steps each task is done, before the code agent writes the first line of code. In this document set, "implementation" in the plan's name means realising the design as source code, which differs from deploying to environments in stage 7. "Work plan" and "plan" in the sections below refer to this same plan.

## 2. Participants

| Role | Work in this stage |
|---|---|
| Technical lead | Reviews and approves the detailed implementation plan and its revisions, reviews changes, signs gate 5 |
| Developer | Assigns work to the agent, fixes code, handles failed checks |
| Planning agent | Drafts the detailed implementation plan: approach, build order by layer, the TSKs and the implementation steps of each TSK |
| Code agent | Writes code, migrations and unit tests for each TSK |
| Review agent | Reviews code changes in a separate session |

## 3. Inputs and outputs

| Type | Name | Notes |
|---|---|---|
| Input | TSD, DDD in Signed status | Mandatory |
| Input | UI design and design system in Signed status | Mandatory when the project has a UI |
| Input | SRS in Signed status | To look up FRs, BRs, ERRs |
| Input | DEF defects from stage 6 | When fixing defects |
| Output | Detailed implementation plan (work plan of the iteration) | Generates TSK codes. Includes: scope of the iteration, approach, build order by layer, milestones, TSK table, implementation steps of each TSK, design coverage table, risks and assumptions |
| Output | Source code, database migrations, unit tests | In the project repo |
| Output | Source code change records by TSK | Each change records a TSK code and an FR or DEF code |
| Output | Check report | Build, unit tests, coding standards, security scan, API contract |

## 4. Business process

1. The planning agent drafts the detailed implementation plan of the iteration from the DDD: approach, build order by layer, milestones, risks, and the TSKs. Each TSK has a scope, layer, CMP, related FRs, design items to realise, prerequisite TSKs, implementation steps and a completion condition.
2. The technical lead reviews the design coverage table, adjusts order, scope and implementation steps, then approves the plan. After approval, changing the plan requires a revision with a reason, approved again.
3. For each TSK, the system gives the code agent the implementation steps of the TSK and a context pack containing exactly the relevant sections of the SRS, DDD and UI design.
4. The code agent works on a separate branch for the TSK: writes tests first, writes code, runs local checks.
5. The system runs the checks of the TSK. The review agent reviews the changes in a separate session.
6. The developer views the changes, check results and flagged points, then accepts or returns the TSK.
7. When every TSK of the iteration has been accepted, submit to gate 5 following process 4.1 of BRD-00.

## 5. Detailed business requirements

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-S5-11 | The system splits the DDD into a list of TSKs. Each TSK has: code, description, CMP, related FRs, prerequisite TSKs, completion condition | BRQ-S5-01 | Mandatory | 3 |
| BRQ-S5-12 | The user edits, merges, splits and reorders TSKs on the web before approving the plan | BRQ-S5-01 | Mandatory | 3 |
| BRQ-S5-13 | For each TSK, the system builds a context pack containing the sections of the SRS, DDD and UI design that the TSK references, and shows this pack to the user | BRQ-S5-01 | Mandatory | 3 |
| BRQ-S5-14 | The system assigns the TSK to a code agent running on Claude and shows progress. The user can stop the agent | BRQ-S5-01 | Mandatory | 3 |
| BRQ-S5-15 | Each TSK is worked on a separate branch. Changes of the TSK enter the main branch only after the developer accepts them | BRQ-S5-02 | Mandatory | 3 |
| BRQ-S5-16 | Each commit and each merge request records the TSK code and at least one FR or DEF code | BRQ-S5-02 | Mandatory | 3 |
| BRQ-S5-17 | The code agent writes unit tests for each BR that the TSK implements; the test name or comment records the BR code | BRQ-S5-02 | Mandatory | 3 |
| BRQ-S5-18 | The system runs API contract checks: compares the actual API of the source code with the API specification in the DDD | BRQ-S5-03 | Mandatory | 3 |
| BRQ-S5-19 | The system compares database migrations with the data model in the DDD | BRQ-S5-03 | Mandatory | 3 |
| BRQ-S5-20 | The system runs static security scanning of the code, secret scanning and dependency vulnerability scanning with tools configured by the project | BRQ-S5-03 | Mandatory | 3 |
| BRQ-S5-21 | The TSK screen shows: status, code changes, the result of each check, review flags | BRQ-S5-01 | Mandatory | 3 |
| BRQ-S5-22 | The traceability screen shows for each FR: the TSKs, the changed source files, the unit tests | BRQ-S5-02 | Mandatory | 3 |
| BRQ-S5-23 | When programming reveals a wrong or missing design, the user creates a CR on the DDD or SRS from the TSK screen | BRQ-S5-01 | Mandatory | 3 |
| BRQ-S5-24 | The product UI reuses the UI design system of stage 4 | BRQ-S5-01 | Should have | 3 |
| BRQ-S5-25 | The work plan of the iteration is a detailed implementation plan. Besides the TSK list, the plan has: the scope of the iteration (FRs, DEFs), the approach, the build order by layer (database, backend, API, frontend, integration), milestones, risks and assumptions, and the versions of the design documents the plan is based on | BRQ-S5-01 | Mandatory | 3 |
| BRQ-S5-26 | Each TSK also records: layer, milestone, the design items to realise (data entities, API endpoints, screens, integrations) and the implementation steps. Each step states the work, the files expected to be created or changed, the tests to write and how to verify that the step is done. The code agent receives these steps when assigned the TSK | BRQ-S5-01 | Mandatory | 3 |
| BRQ-S5-27 | Before approval, the system compares the plan with the design and shows the design items of the iteration (data entities, API endpoints, screens, integrations) that no TSK realises | BRQ-S5-01 | Mandatory | 3 |
| BRQ-S5-28 | After the plan is approved, the user changes the plan through a revision with a reason that is approved again; accepted TSKs are not changed. When a design document the plan is based on changes through a CR, the system marks the affected unaccepted TSKs for review before assignment | BRQ-S5-01 | Mandatory | 3 |
| BRQ-S5-29 | The plan screen shows the progress of the iteration by layer and by milestone: number of TSKs by status, TSKs waiting for prerequisite TSKs, TSKs needing review | BRQ-S5-01 | Should have | 3 |

## 6. Business rules

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S5-01 | Changes must have a source | WHEN a commit on the main branch does not record a TSK code and an FR or DEF code THEN CHK-S5-01 fails. EXCEPTION: commits that only change SDLC Studio documents in the repo | |
| BR-S5-02 | Requirement coverage by tasks | WHEN an FR of the current iteration has no TSK in accepted status THEN CHK-S5-02 fails | |
| BR-S5-03 | No unilateral contract changes | WHEN the actual API differs from the API specification in the DDD THEN CHK-S5-05 fails | A difference requires changing the DDD through a CR |
| BR-S5-04 | No unilateral data model changes | WHEN a migration produces a structure different from the data model in the DDD THEN CHK-S5-06 fails | |
| BR-S5-05 | The acceptor is a human | WHEN a TSK has not been accepted by a developer THEN the changes of the TSK do not enter the main branch | Agents do not merge branches themselves |
| BR-S5-06 | No disabling of checks | WHEN a change skips, disables or deletes an existing test to pass checks THEN the change is flagged for the acceptor | Flag type because human judgement is needed |
| BR-S5-07 | Defect fixes | WHEN a TSK fixes a DEF THEN the change must include a test that reproduces that defect | The test records the DEF code |
| BR-S5-08 | Detailed planning before writing code | WHEN a TSK has no implementation steps, or the plan or revision containing that TSK has not been approved THEN the TSK cannot be assigned to the code agent | Implementation steps are guidance for the agent; the measure for accepting a TSK remains the completion condition and the checks |
| BR-S5-09 | Plan covers the design | WHEN a design item of the iteration (data entity, API endpoint, screen, integration) has no TSK realising it THEN the plan cannot be approved and CHK-S5-13 fails. EXCEPTION: items the technical lead records as deferred to a later iteration with a reason | Deferred items are counted in CHK-S5-12 |

## 7. Gate 5

In addition to the shared checks CHK-COR-01 to CHK-COR-11:

<!-- sdlc:table declares=CHK -->
| Code | Check | Type |
|---|---|---|
| CHK-S5-01 | Every commit on the main branch records a TSK code and an FR or DEF code | Blocking |
| CHK-S5-02 | Every FR of the iteration has at least one accepted TSK | Blocking |
| CHK-S5-03 | Build passes | Blocking |
| CHK-S5-04 | All unit tests pass; coding standards checks pass | Blocking |
| CHK-S5-05 | API contract checks match the specification in the DDD | Blocking |
| CHK-S5-06 | Migrations match the data model in the DDD | Blocking |
| CHK-S5-07 | Security scan has no findings at high level or above | Blocking |
| CHK-S5-08 | Secret scan has no findings | Blocking |
| CHK-S5-09 | Every BR of the iteration has at least one unit test recording the BR code | Blocking |
| CHK-S5-10 | Changes that skip or delete tests (BR-S5-06) | Flag |
| CHK-S5-11 | Changes outside the scope of the TSK (assessed by the review agent) | Flag |
| CHK-S5-12 | Unit test code coverage; number of TSKs; number of returns; number of plan revisions; number of design items deferred to a later iteration | Statistics |
| CHK-S5-13 | Every design item of the iteration is realised by at least one accepted TSK, except items deferred with a reason (BR-S5-09) | Blocking |
| CHK-S5-14 | Code changes of a TSK touch files outside the list of expected files in the implementation steps of the TSK | Flag |

Signer: the technical lead.

## 8. Required screens

Detailed implementation plan with overview, TSK table, design coverage table, progress and revisions; TSK detail with implementation steps, context pack, agent progress, code changes, check results; traceability from FR to TSK, source code, unit tests; check tool configuration; gate 5.

## 9. Acceptance criteria

1. From the signed DDD of the sample project, the system creates a TSK plan covering 100 % of the FRs of the iteration.
2. A TSK of the sample project is carried out by the code agent and passes all checks, without the user pasting documents by hand.
3. Source code seeded with 1 commit without an FR code, 1 API deviating from the specification and 1 secret key in the code is blocked by gate 5 with exactly 3 violations.
4. From an FR, the user opens the list of related source files and unit tests in at most 2 clicks.
5. A plan of the sample project seeded with 1 API endpoint and 1 screen that no TSK realises is refused approval, with exactly 2 uncovered items.
6. A TSK without implementation steps cannot be assigned to the code agent.

## 10. Specific assumptions, risks and open items

| Type | Content |
|---|---|
| Assumption | The code agent runs on Claude by subscription or API, according to decision 9 of the overview BRD |
| Assumption | The project uses git and has one main branch |
| Consequence of decision 14 | Because the sample project is SDLC Studio, the source code of SDLC Studio itself is written through this stage once this stage is usable |
| Consequence of decision 14 | Stage 5 exists only in Phase 3, so the detailed implementation plan for Phase 0 to Phase 2 of SDLC Studio itself is made outside the product, following the structure of BRQ-S5-25 and BRQ-S5-26, after gate 4 is signed |
| Risk | Tool sets wrapping code agents do not increase the fix rate (the gstack test). Handling: stage 5 adds no personas to the agent; it only supplies the right context and checks the output |
| Risk | The subscription plan's quota is not enough for the programming workload. Handling: allow switching to an API connection per BRQ-COR-52; record usage per BRQ-COR-56 |
| Risk | The code agent also edits design documents to match the code. Handling: BR-COR-04 invalidates the signature when a signed document is edited outside a CR |
| Risk | A detailed plan made in advance becomes outdated while writing code, or planning costs more effort than it saves. Handling: revisions per BRQ-S5-28; implementation steps are only guidance, output checks remain the measure; the agent drafts, people only review and approve |
| Open item 05-1 | The specific code agent tool on Claude. Decided in the TSD |
| Open item 05-2 | The security scanning tool and the "high level" threshold. Recommendation: use an open-source tool and adopt the tool's own severity scale |
| Open item 05-3 | Whether to support a specific source control platform (merge requests on GitHub) in phase 3 or only local git. Recommendation: local git first, GitHub later |
| Open item 05-4 | The size limit of a TSK (number of steps, number of expected files). Recommendation: warn only, do not block approval; measure thresholds on the sample project, then set them |
