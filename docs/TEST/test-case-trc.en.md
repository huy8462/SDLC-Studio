---
sdlc: 1
id: TEST-TC-TRC
type: TEST
stage: 6
title: "TRC test cases: traceability"
language: en
version: "0.1"
template: test-cases@1
translationOf: TEST-TC-TRC
sourceHashes:
  bang-ghi-nhan-thay-doi: edc7a1724c4e1dc7b99003c8ea5c240ad35b13bb9653608296dff3f74a8fe596
---
# TRC test cases: traceability

Scope: FR-TRC-01 to FR-TRC-08 (SRS-00 section 4.3), BR-COR-21 and its numeric example, API-03, SCR-13, SCR-14. Data: the `du-an-mau` set and the `vi-du-so` set. A sample project with pre-seeded defects is built with git on repo-da-mau before each TC.

<!-- sdlc:table declares=TC -->
| ID | Source requirement | Preconditions | Data | Steps | Expected result | Type | Execution | Priority |
|---|---|---|---|---|---|---|---|---|
| TC-TRC-001 | FR-TRC-01, FR-TRC-07, SCR-14 | The BRD of DA-MAU declares `BRQ-01` in section 7; the SRS declares FR-S1-01 with source BRQ `BRQ-01` | Lookup ID = `BRQ-01` | 1. Run the traceability check. 2. Open SCR-14 and enter `BRQ-01`. | `BRQ-01` shows its declaration location as BRD section 7; the lower layer contains FR-S1-01 with the SRS document and the section that contains it; the upper layer contains the BO that `BRQ-01` references | Positive | Automated | Mandatory |
| TC-TRC-002 | FR-TRC-02, FR-TRC-03, API-03 | Repo-da-mau is pre-seeded with: 1 malformed ID (`FR-S1-1`), 1 ID declared twice (`BRQ-02`), 1 reference to the non-existent `BRQ-99`, 1 `BRQ-07` with no FR | Command = sdlc check, Repo path = <test directory>/repo-da-mau | 1. Run the command. 2. Read the violation table and the exit code. | Exactly 4 violations: malformed ID `FR-S1-1`, duplicate ID `BRQ-02`, reference to non-existent ID `BRQ-99`, orphan ID `BRQ-07`; each row shows the type, ID, document, section and line number in the source file; exit code 1 | API | Automated | Mandatory |
| TC-TRC-003 | FR-TRC-04, API-03, SCR-07 | Repo-da-mau as in TC-TRC-002, same commit | Command = sdlc check | 1. Run the check on the web (SCR-07). 2. Run the command on the command line. 3. Compare the two lists. | Both lists contain the same 4 violations, with the same type, ID, document and location | Positive | Automated | Mandatory |
| TC-TRC-004 | FR-TRC-04, API-03 | Repo-da-mau is clean, with no violations | Command = sdlc check | 1. Open a command line in the repo-da-mau directory. 2. Run the command without a path. | The check runs on the current directory; the violation table is empty; the coverage ratio of each layer pair is shown as a table and in a structured machine-readable form; exit code 0 | API | Automated | Mandatory |
| TC-TRC-005 | FR-TRC-04, API-03 | The file docs/SRS/vi-du.vi.md has a malformed header and cannot be read | Command = sdlc check, Repo path = <test directory>/repo-da-mau | 1. Run the command. | Reports "Cannot read source file" with the file name docs/SRS/vi-du.vi.md (ERR-TRC-01); the check stops; exit code 2 | API | Automated | Mandatory |
| TC-TRC-006 | FR-TRC-04, API-03 | The SDLC Studio web server is stopped; the test machine is disconnected from the network | Command = sdlc check, Repo path = <test directory>/repo-da-mau | 1. Run the command. | The command completes and returns the same violation list as TC-TRC-002; the model call log contains no AI model calls | API | Automated | Mandatory |
| TC-TRC-007 | FR-TRC-05, SCR-07 | User B opens the sample SRS in Draft | Section = `FR-MAU-02`, Section content = Reference to `BRQ-99` | 1. Edit `FR-MAU-02` to add a reference to `BRQ-99`. 2. Save. | After saving, SCR-07 shows the number of violations by type, where "reference to non-existent ID" increases by 1 | Positive | Automated | Mandatory |
| TC-TRC-008 | FR-TRC-06, SCR-13 | DA-MAU has BO, BRQ, FR, BR, SCR, API, TC; `BRQ-07` has no FR | Filter = Missing links, Stage = 1 | 1. Open SCR-13. 2. View the layer columns. 3. Apply the filter. | The layers BO, BRQ, FR and NFR, BR, SCR, API, TC, DEF, REL, UG are present; after filtering, only rows with missing links in stage 1 remain, including `BRQ-07` | Positive | Automated | Mandatory |
| TC-TRC-009 | FR-TRC-06, SCR-13 | As in TC-TRC-008 | ID filter = `BRQ-01` | 1. Open SCR-13. 2. Filter by ID `BRQ-01`. | Only the trace chain containing `BRQ-01` remains (BO, `BRQ-01`, FR-S1-01 and the IDs in the layers below FR-S1-01) | Positive | Automated | Should have |
| TC-TRC-010 | FR-TRC-08, SCR-13 | SCR-13 is filtered by stage 1 | Format = XLSX and HTML | 1. Click export XLSX. 2. Click export HTML. 3. Open both files. | Both files contain the same rows and columns shown on SCR-13 after filtering; no rows from other stages | Positive | Automated | Mandatory |
| TC-TRC-011 | FR-TRC-06, SCR-13 | Project DA-RONG has just been created and has no IDs yet; the server is then stopped | Project = DA-RONG | 1. Open SCR-13 and observe while loading. 2. Stop the server and reload. | Step 1: loading state, then empty state (table has no rows). Step 2: "Cannot load data" (ERR-PRJ-06) with a "Retry" button | UI | Automated | Should have |
| TC-TRC-012 | FR-TRC-07, SCR-14 | User D (Viewer); user B (Author) | Lookup ID = FR-S1-01 | 1. Log in as D and look up FR-S1-01. 2. Log in as B and look up FR-S1-01. | Step 1: the upper-layer and lower-layer IDs are shown, with no "Create CR" button. Step 2: the "Create CR" button is shown | UI | Automated | Should have |
| TC-TRC-013 | BR-COR-21, FR-TRC-02, FR-PRJ-05 | The sample project has 4 active BRQs, 3 of which have at least one FR | A = 3, B = 4 | 1. Run sdlc check. 2. Read the BRQ-to-FR coverage ratio. 3. Open SCR-04. | The BRQ-to-FR coverage ratio is 75.0% on the command line and on SCR-04 | Positive | Automated | Mandatory |
| TC-TRC-014 | BR-COR-21, FR-TRC-02 | The sample project has 41 active BRQs, 39 of which have an FR (vi-du-so data set) | A = 39, B = 41 | 1. Run sdlc check. 2. Read the BRQ-to-FR coverage ratio. | The coverage ratio shows 95.1% | Numeric example | Automated | Mandatory |
| TC-TRC-015 | BR-COR-21, FR-TRC-02 | The sample project has no active BRQs in the scope under review | A = 0, B = 0 | 1. Run sdlc check. 2. Open SCR-04. | The BRQ-to-FR coverage ratio shows "Not applicable", does not show 0.0% and does not report a division-by-zero error | Boundary | Automated | Mandatory |
| TC-TRC-016 | BR-COR-21, FR-TRC-02 | The sample project has exactly 1 active BRQ, and that BRQ has an FR | A = 1, B = 1 | 1. Run sdlc check. 2. Open SCR-04. | The BRQ-to-FR coverage ratio shows 100.0%, not "Not applicable" | Boundary | Automated | Mandatory |
| TC-TRC-017 | BR-COR-21, FR-TRC-02 | The sample project has 2,000 active BRQs, 1,999 of which have an FR | A = 1999, B = 2000 | 1. Run sdlc check. | The coverage ratio shows 99.9%, not 100.0% (truncated, not rounded up) | Boundary | Automated | Mandatory |
| TC-TRC-018 | BR-COR-21, FR-TRC-02 | The sample project has 5 BRQs, where `BRQ-05` is marked "Not applicable"; the other 4 BRQs all have an FR | A = 4, B = 4 | 1. Run sdlc check. | The coverage ratio shows 100.0%; `BRQ-05` is not reported as an orphan ID | Exception | Automated | Mandatory |

## Change log

<!-- sdlc:changelog -->
| Previous version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 02/12/2026 | Whole document | Drafted the first version from the signed-off SRS set | Opens the test design of stage 6 (BR-COR-25) | 0.1 |
