---
sdlc: 1
id: TEST-KH
type: TEST
stage: 6
title: SDLC Studio test plan, Phase 3
language: en
version: "0.1"
template: test-plan@1
translationOf: TEST-KH
sourceHashes:
  "1": 2721b26b269669eaf7c34d6c73e8c135ab304e55d5adb3418099fbb1b062d64d
  "2": 579c4b5bbc32f54fa6228a171257a02afe1738b0d3e0bf5f633437aaf52826e7
  "3": 69e166c6d9bdc5e820d4e9b1ffb5e2bde2002c317b9583800d88b52aafa166ac
  "4": 54c078401a074f6ad8bd5e120fa9fb45f1fdfd52c90433f6dc0ccc7217bb3c04
  "5": 09e6ef9d3056f5860a225cb188cabf302d8d362bdb93cc08ae33e8dd4f127135
  "6": 6d1800336170da7b3e72ddea772275a274136f985aff6059c9c4bc2a9efd2819
  bang-ghi-nhan-thay-doi: edc7a1724c4e1dc7b99003c8ea5c240ad35b13bb9653608296dff3f74a8fe596
---
# SDLC Studio test plan, Phase 3

| Attribute | Value |
|---|---|
| Document code | TEST-KH |
| Version | 0.1 |
| Status | Draft |
| Date created | 02/12/2026 |
| Input | The SRS set in `docs/SRS` at commit f2502f0; the precomputed test design table of the run |
| Iteration | Phase 3 of the project (all requirements with phase 0 to 3) |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 02/12/2026 | Entire document | Drafted the first version from the signed SRS set | Opening the test design part of stage 6 (BR-COR-25) | 0.1 |

## 1. Scope

### 1.1. In scope

| Type | Codes tested | Test case file |
|---|---|---|
| Core FR | FR-PRJ-01 to 09; FR-DOC-01 to 09; FR-TRC-01 to 08; FR-GAT-01 to 17; FR-PUB-01 to 10; FR-CHG-01 to 09; FR-AIC-01 to 11; FR-EVL-01 to 04 | `test-case-prj`, `test-case-doc`, `test-case-trc`, `test-case-gat`, `test-case-pub`, `test-case-chg`, `test-case-aic`, `test-case-evl` |
| Stage FR | FR-S1-01 to 16; FR-S2-01 to 16; FR-S3-01 to 14; FR-S4-01 to 13; FR-S5-01 to 23; FR-S6-01 to 21 | `test-case-s1` to `test-case-s6` |
| BR | The 81 BRs of the precomputed table: BR-COR-01 to 09 and 21 to 27; BR-S1-01 to 05 and 21 to 23; BR-S2-01 to 06 and 21 to 23; BR-S3-01 to 06 and 21 to 24; BR-S4-01 to 06 and 21 to 24; BR-S5-01 to 09 and 21 to 27; BR-S6-01 to 07 and 21 to 25 | The file of the FR group that implements the BR |
| Numeric example | The 4 example blocks of BR-COR-21, BR-COR-23, BR-COR-24, BR-S6-21 | `test-case-trc`, `test-case-gat`, `test-case-evl`, `test-case-s6` |
| SCR | SCR-01 to 23; SCR-25 to 29; SCR-31 to 37; SCR-39 to 56; SCR-57 to 64 | The file of the FR group the SCR serves |
| API | API-01 to API-10 | API-01, 02 in `test-case-aic` and `test-case-prj`; API-03 in `test-case-trc`; API-04 in `test-case-gat`; API-05 in `test-case-evl`; API-06 in `test-case-s1`; API-07 in `test-case-s4`; API-08, 09 in `test-case-s5`; API-10 in `test-case-s6` |
| UC | Every UC of SRS-00 to SRS-06 | `kich-ban-uat.vi.md` |

Each TC records the source requirement code in the "Source requirement" column; coverage by code is shown on SCR-59.

### 1.2. Out of scope

| Content | Reason |
|---|---|
| FR-PRJ-10 (risk level determines mandatory gates) | Phase 4; before Phase 4 the system uses a single level with all 8 gates |
| FR-S7-01 to 21, FR-S8-01 to 17; BR, SCR, API-11 to API-13 of stages 7 and 8 | Phase 4 |
| Performance and security testing per the NFRs | Stage 7 (SRS-06 section 1.2) |
| Unit tests | Stage 5 (CHK-S5-04, CHK-S5-09) |
| Integration with an external defect management tool | Pending confirmation, Open item 40 |
| FR-S4-11 import and export with external design tools | The product owner decided not to build it in Phase 2; only a TC confirming the function does not appear (see section 6) |

## 2. Environment

### 2.1. SIT and UAT environments

| Item | SIT | UAT |
|---|---|---|
| Where it runs | An SDLC Studio installation on a dedicated test machine, running locally | An installation on the business unit's machine, running locally |
| Build | The main-branch commit submitted to gate 5 in Signed state; recorded on SCR-60 | The same build that passed SIT; if the build changes, redo the steps per BR-S6-04 |
| Sample project repo | A local git repo created fresh for each run from the `du-an-mau` data set | The sample project repo after SIT |
| Claude connection | A test API key of the test environment, read from the `SDLC_TEST_API_KEY` environment variable, never written to the repo or evidence; a test subscription account for subscription TCs | Same as SIT |
| Data | Only fake data in `docs/TEST/_data/test-data` | Same as SIT |
| External websites | A local mock web server returning configurable response codes (instead of real public sites) for API-06 | Not used |

### 2.2. Test data

| Data set | Description | Used by TC |
|---|---|---|
| `du-an-mau` | Sample project DA-MAU, 6 fake users with permissions and signer roles, default signer role configuration of the 8 gates, data age parameters | Every TC that needs a project; TC-PRJ, TC-GAT, TC-CHG |
| `ket-noi-claude` | Model list, assumed price table, simulated Claude error situations | TC-AIC, TC-EVL |
| `vi-du-so` | Variable values and results of the 4 numeric examples and the text examples of BR-COR-21, 22, BR-S5-26, BR-S6-24 | Numeric example TCs and boundary TCs of BRs with formulas |
| `giai-doan-1` | Idea form, data with retrieval date, URL sources on the mock server, open items | TC-S1 |
| `giai-doan-2-3-4` | Sample signed BRD, sample SRS with seeded errors, technical constraints, options, ADRs, mismatched APIs, SCRs and comments | TC-S2, TC-S3, TC-S4 |
| `giai-doan-5` | Sample TSK plan, design sections of the iteration, sample commits, checking tool configuration | TC-S5 |
| `giai-doan-6` | Builds, TC runs, DEFs, sample UAT scripts | TC-S6 |

### 2.3. Tools

| Tool | Used for |
|---|---|
| Machine-driven browser (API-07) | Automated UI TCs, evidence screenshots |
| Command line `sdlc check`, `sdlc gate`, `sdlc eval` | TCs of API-03, API-04, API-05 |
| Git | Setting up the sample repo, creating commits that change source files, checking the commit count |
| Local mock web server | API-06, API-10 (the SIT environment cannot reach the internet) |
| Local Claude simulator | Situations ERR-AIC-02 to ERR-AIC-05 that cannot be produced with the real service |

## 3. Entry criteria

### 3.1. SIT

| No. | Criterion | How to check |
|---|---|---|
| 1 | Gate 5 is Signed for the build entering SIT | Gate state on SCR-04 |
| 2 | The test case set has been approved by the Test lead (BR-S6-05) | Approval state on SCR-58 |
| 3 | SCR-59 shows no FR or BR of the iteration with 0 TCs; each BR has at least the minimum number of TCs per BR-S6-21 | Coverage matrix; CHK-S6-01 |
| 4 | The build and SIT environment are declared; the environment is reachable | SCR-60 does not report ERR-S6-01, ERR-S6-07 |
| 5 | An automated script exists for every TC with the "Automated" run mode | Script list by TC code |

### 3.2. UAT

| No. | Criterion | How to check |
|---|---|---|
| 1 | No DEF of Critical or High severity remains in a state other than Closed and Not a defect (BR-S6-03) | SCR-62 filtered by severity; starting a UAT session does not raise ERR-S6-02 |
| 2 | The SIT pass rate per BR-S6-24 on the build entering UAT is 95.0 % or higher | SCR-60 |
| 3 | A UAT script exists for every UC of the iteration | `kich-ban-uat.vi.md`; SCR-63 |
| 4 | A person holding the Business unit role has been assigned on the project | SCR-19 |

## 4. Exit criteria

### 4.1. SIT

| No. | Criterion | Threshold |
|---|---|---|
| 1 | Mandatory-priority TCs have a Pass or Fail result on the build submitted to the gate (CHK-S6-03) | 100 % |
| 2 | Pass rate per BR-S6-24 on the build submitted to the gate | 95.0 % or higher |
| 3 | Mandatory-priority TCs with a Pass result | 100 %, except TCs linked to a Deferred DEF decided by the gate 6 signer |
| 4 | Open DEFs of Critical or High severity | 0 |
| 5 | TCs currently carrying the "flaky" mark (CHK-S6-09) | 0 |
| 6 | Every DEF has a requirement code or the "out of requirements" classification with a CR (CHK-S6-04) | 100 % |

### 4.2. UAT

| No. | Criterion | Threshold |
|---|---|---|
| 1 | UAT steps with a result on the build submitted to the gate, for every UC of the iteration (CHK-S6-07) | 100 % |
| 2 | UCs with a Pass result | 100 %, except UCs with a Deferred DEF recorded in the acceptance record |
| 3 | Open DEFs of Critical or High severity | 0 |
| 4 | The acceptance record has all 5 sections and the Business unit's signature | All 5 sections, 1 signature |

## 5. Strategy

### 5.1. TC types by requirement type

| Requirement type | TC types generated | Rule |
|---|---|---|
| FR | Positive; Exception for the UC exception flows and related ERR codes | At least 1 TC per FR |
| BR | Positive; Boundary (at the threshold and next to the threshold); Exception | At least 1 + 2 × G + N TCs per BR-S6-21; G, N taken from the precomputed table, proposed corrections in section 6 |
| Numeric example | Numeric example | Copy the variable values and result exactly |
| API | API (happy flow, each error code, timeout, retry) | All `cases` of the precomputed table |
| SCR | UI (validation rules of each field, maximum length and 1 character over, permissions, default state, empty, loading, error) | Per the field table in section 7.2 of each SRS |

### 5.2. Run modes

| Run mode | Applies to | Notes |
|---|---|---|
| Automated | API TCs; UI TCs with repeatable actions; command-line TCs | Each script records exactly 1 TC code (SRS-06 section 6.1) |
| Manual | TCs that require judging agent-written content; TCs that require simulating infrastructure (network loss, quota exhaustion) when no simulator is available; TCs that read exported DOCX files | Record the result of each step on SCR-61 with evidence |

### 5.3. Priority order

1. Mandatory-priority TCs of the core: project, document, traceability, gate (the authoring and signing flow is a prerequisite for every stage).
2. Boundary and Exception TCs of BRs, Numeric example TCs.
3. Mandatory TCs of stages 1 to 6, in stage order.
4. API TCs.
5. Should have and Optional TCs.

Whenever a DEF is fixed, rerun the TC that found the defect and every TC with the same requirement code (FR-S6-12).

## 6. Open items

| No. | Related code | Content to clarify | Proposal |
|---|---|---|---|
| 1 | BR-COR-01 to 09, BR-S1-01 to 05, BR-S2-01 to 06, BR-S3-01 to 06, BR-S4-01 to 06, BR-S5-01 to 09, BR-S6-01 to 07 | The precomputed table records an empty `rule`, `G = 0`, `N = 0` for the BRs kept unchanged from the BRD (the content is in section 6 of the BRD and is not copied into the SRS). The TC set is generated from the content in the BRD | The author corrects `br-thresholds.yaml`: BR-COR-01 N = 2 (stage 1 always open; gate not mandatory); BR-COR-04 N = 1; BR-S1-01 N = 1; BR-S1-05 G = 1 (exceeding the configured number of days); BR-S2-01 N = 1; BR-S3-02 N = 1; BR-S5-01 N = 1; BR-S5-09 N = 1; BR-S6-02 N = 1. The TC set already has enough TCs for the proposed values |
| 2 | BR-S5-27 | The WHEN condition has 2 thresholds ("more than 10 steps", "more than 15 files") but the precomputed table counts G = 0 | Correct to G = 2, minimum = 5; the TC set already has 5 TCs (TC-S5) |
| 3 | BR-S6-23 | The mark removal condition has the threshold "3 consecutive passing runs" but the precomputed table counts G = 0 | Correct to G = 1; the TC set already has TCs at 3 runs and 2 runs |
| 4 | BR-S3-23, BR-S4-23, BR-S5-26 | The reason length ranges (1 to 500; 5 to 1,000; "at least 10 characters") are thresholds but are not part of the WHEN comparison, so they are not counted | Correct BR-S3-23 G = 2, BR-S4-23 G = 2, BR-S5-26 G = 2; the TC set already has boundary TCs for each end of the range |
| 5 | BR-S1-21 | The threshold's right-hand side is the parameter N; the precomputed table has no `at`, `beside` | Use the default value N = 90 (SCR-05 field 12): at the threshold 90 days, next to the threshold 91 days, matching the example of BR-S6-21 |
| 6 | BR-S5-26 | The BR says "rounded to 1 decimal place" while the other rates are "truncated". With 1,999 covered items out of 2,000 items, rounding gives 100.0 %, so the WHEN "less than 100.0 %" is not met, yet FR-S5-20 and CHK-S5-13 do not allow approval while uncovered items remain | Change to "truncated to 1 decimal place" or state the approval condition as "no uncovered items remain". The TC-S5 for this case takes its expected result from FR-S5-20 (cannot be approved) |
| 7 | BR-COR-01, BR-COR-25 | The EXCEPTION "gate not mandatory by risk level" needs FR-PRJ-10 (Phase 4); before Phase 4 every gate is mandatory | Make the exception TC Manual, setting up a non-mandatory gate configuration directly in `.sdlc/project`; if this cannot be set up in Phase 3, the author records the result Not run with a reason |
| 8 | FR-S4-11 | The FR belongs to phase 2 but the product owner decided not to build it in Phase 2 | Mark the FR as "Not applicable" in Phase 2 or change its phase; the current TC only confirms the function is absent from SCR-47, SCR-49 |
| 9 | SCR-01, SCR-03, SCR-05, SCR-16, SCR-19, SCR-29, SCR-31, SCR-32, SCR-39, SCR-40, SCR-50, SCR-53, SCR-56 | Many field validation rules (length, format) have no dedicated ERR code | The TCs record the result "not saved, error shown at the field"; propose adding ERR codes or standard messages so TCs can compare the message content |
| 10 | BR-COR-22, BR-S1-21, BR-S5-26, BR-S6-24 | They have formulas and examples in the text but no `sdlc-example` block, so CHK-S2-05 and CHK-S6-02 do not check them | Add numeric example blocks; the TC set already has TCs using the values of the text examples |
| 11 | SRS-00 | The file header records `version: "0.8"`, while the attribute table and README record 0.7 | Align the version number (CHK-COR-06, CHK-COR-08) |
| 12 | API-01 to API-10 | The SRS has no input table with the mandatory status of each field, so the precomputed table has an empty `requiredInputs` | Missing-input TCs are written from the "Input" line of each API (for example a URL not starting with http in API-06, gate number 9 in API-04); propose adding input tables in the DDD |
| 13 | BR-S6-25 | The severity definitions are still pending confirmation (Open item 39) | TCs use the current 4 levels; update the TCs when Open item 39 is decided |
