---
sdlc: 1
id: TEST-TC-EVL
type: TEST
stage: 6
title: "EVL test cases: evaluation suite"
language: en
version: "0.1"
template: test-cases@1
translationOf: TEST-TC-EVL
sourceHashes:
  bang-ghi-nhan-thay-doi: edc7a1724c4e1dc7b99003c8ea5c240ad35b13bb9653608296dff3f74a8fe596
---
# EVL test cases: evaluation suite

Scope: FR-EVL-01 to FR-EVL-04 (SRS-00 section 4.8), BR-COR-24 and its numeric example, API-05, SCR-23. Data: the `vi-du-so` dataset and the `ket-noi-claude` dataset; the sample suite is in the suite folder of the installation.

<!-- sdlc:table declares=TC -->
| ID | Source requirement | Precondition | Data | Steps | Expected result | Type | Execution | Priority |
|---|---|---|---|---|---|---|---|---|
| TC-EVL-001 | FR-EVL-01 | Evaluation suite of the installation | Suite folder = default folder | 1. List the sample projects in the suite. 2. Open each sample project. | Each sample project has inputs, an answer key and a list of seeded defects; the defect list covers all 4 kinds: orphan ID, duplicate ID, reference to a non-existent ID, requirement without a test case | Positive | Manual | Must have |
| TC-EVL-002 | FR-EVL-02, API-05, SCR-23 | Claude connection configured; the suite has 2 sample projects | Command = sdlc eval, Suite path = default folder | 1. Run the command without a stage. 2. Read the results and the exit code. | Results exist for every stage of every sample project: rate of seeded defects detected, rate per BR-COR-24, number of extra rows; exit code 0 | API | Automated | Must have |
| TC-EVL-003 | BR-COR-24, FR-EVL-02, API-05 | A task has a CR whose answer key has 12 impact rows; the system lists 13 rows, 11 of which match the answer key (vi-du-so dataset) | E = 11, F = 12 | 1. Run sdlc eval for that task. 2. Read the CR impact rate and the number of extra rows. | The displayed rate is 91.6 %; the number of extra rows is 2 | Numeric example | Automated | Must have |
| TC-EVL-004 | BR-COR-24, FR-EVL-02 | A task has a CR whose answer key has 12 rows; the system lists exactly the 12 rows of the answer key | E = 12, F = 12 | 1. Run sdlc eval. | Rate 100.0 %; extra rows 0 | Positive | Automated | Must have |
| TC-EVL-005 | BR-COR-24, FR-EVL-02, FR-CHG-03 | A task has a CR whose answer key has 12 rows; the system produces 10 rows that match the answer key; the user then manually adds the 2 missing rows | E = 10, F = 12 | 1. Run sdlc eval. | Rate 83.3 % (computed on the list before manual edits, 83.33 truncated); the 2 manually added rows are not counted | Exception | Automated | Must have |
| TC-EVL-006 | FR-EVL-02, API-05 | Claude connection configured | Command = sdlc eval, Stage = 1 | 1. Run the command for stage 1 only. | Only stage 1 results are shown; exit code 0 | API | Automated | Should have |
| TC-EVL-007 | FR-EVL-02, API-05 | The installation has no Claude connection configured | Command = sdlc eval | 1. Run the command. | Reports "Claude connection is not configured" (ERR-AIC-01) for the parts that need an agent; exit code 2 | API | Automated | Must have |
| TC-EVL-008 | FR-EVL-02, API-05 | Claude connection not configured; the suite selects only the traceability defect part | Command = sdlc eval, Part = traceability defects | 1. Run the command for the traceability defect part. | The traceability defect part completes without a Claude connection; the rate of seeded defects detected is reported; exit code 0 | API | Automated | Should have |
| TC-EVL-009 | FR-EVL-03, SCR-23 | The suite has been run twice: run 1 with skill version 1.0 and claude-sonnet-5-5, run 2 with skill version 1.1 and claude-haiku-5-5 | Number of runs = 2 | 1. Open SCR-23. 2. Choose to compare the two runs. | Each run shows its skill version and model; the comparison table shows the rate of each stage for the two runs side by side | Positive | Automated | Must have |
| TC-EVL-010 | FR-EVL-03, SCR-23 | No suite run exists yet; the server is then stopped | Number of runs = 0 | 1. Open SCR-23 and observe while it loads. 2. Stop the server and reload. | Step 1: loading state, then empty state. Step 2: "Could not load data" (ERR-PRJ-06) | UI | Automated | Could have |
| TC-EVL-011 | FR-EVL-04 | Evaluation suite of the installation | Suite folder = default folder | 1. Run the secret scanner and the personal data scanner on the suite folder. | 0 findings; every email address uses a domain reserved for examples; no valid personal ID numbers, phone numbers or card numbers | Positive | Automated | Must have |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 02/12/2026 | Whole document | Drafted the first version from the signed-off SRS set | Opens the stage 6 test design (BR-COR-25) | 0.1 |
