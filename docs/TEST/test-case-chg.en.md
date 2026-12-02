---
sdlc: 1
id: TEST-TC-CHG
type: TEST
stage: 6
title: "CHG test cases: change requests"
language: en
version: "0.1"
template: test-cases@1
translationOf: TEST-TC-CHG
sourceHashes:
  bang-ghi-nhan-thay-doi: edc7a1724c4e1dc7b99003c8ea5c240ad35b13bb9653608296dff3f74a8fe596
---
# CHG test cases: change requests

Scope: FR-CHG-01 to FR-CHG-09 (SRS-00 section 4.6), BR-COR-06, BR-COR-07, SCR-15, SCR-16. Data: the `du-an-mau` data set. Common precondition: the BRD (gate 1) and SRS (gate 2) of DA-MAU are Signed; the trace chain BO-01, `BRQ-01`, FR-S1-01, SCR-25 already exists.

<!-- sdlc:table declares=TC -->
| Code | Source requirement | Precondition | Data | Steps | Expected result | Type | Run mode | Priority |
|---|---|---|---|---|---|---|---|---|
| TC-CHG-001 | FR-CHG-01, SCR-16 | User B (Author); the project has no CR yet | Title = Change the metric of BO-01, Change description = Change the measurement metric of BO-01 to a percentage, Changed code = BO-01 | 1. Open SCR-15, click "Create CR". 2. Enter the data. 3. Click "Submit for approval". | The CR is assigned the code `CR-01`, state New; the CR file and the impact list are in .sdlc/cr | Positive | Automated | Mandatory |
| TC-CHG-002 | FR-CHG-01, SCR-16 | User B on SCR-16 | Title = CR without code, Change description = A description long enough to save, Changed code = (none selected) | 1. Enter the data. 2. Click "Submit for approval". | Reports "At least one valid code must be selected" (ERR-CHG-01); no CR is created | Exception | Automated | Mandatory |
| TC-CHG-003 | FR-CHG-01, SCR-16 | User B on SCR-16 | Title = CR with unknown code, Change description = A description long enough to save, Changed code = `BRQ-99` | 1. Enter the non-existent code `BRQ-99`. 2. Click "Submit for approval". | Reports ERR-CHG-01; no CR is created | Exception | Automated | Mandatory |
| TC-CHG-004 | FR-CHG-01, SCR-16 | User B on SCR-16 | Title = (empty), Change description = A description long enough to save, Changed code = BO-01 | 1. Leave the title empty. 2. Click "Submit for approval". | No CR is created; the Title field reports it is required | UI | Automated | Mandatory |
| TC-CHG-005 | FR-CHG-01, SCR-16 | User B on SCR-16 | Title = a 150-character string, Change description = A description long enough to save, Changed code = BO-01 | 1. Enter the data. 2. Click "Submit for approval". | The CR is created; the title is stored with all 150 characters | UI | Automated | Should have |
| TC-CHG-006 | FR-CHG-01, SCR-16 | User B on SCR-16 | Title = a 151-character string, Change description = A description long enough to save, Changed code = BO-01 | 1. Enter the data. 2. Click "Submit for approval". | No CR is created; the Title field reports an error of 1 to 150 characters, or the input does not accept the 151st character | UI | Automated | Should have |
| TC-CHG-007 | FR-CHG-01, SCR-16 | User B on SCR-16 | Title = Short description, Change description = Chg BO-01, Changed code = BO-01 | 1. Enter a 9-character description. 2. Click "Submit for approval". | No CR is created; the Change description field reports an error of 10 to 5,000 characters | UI | Automated | Should have |
| TC-CHG-008 | FR-CHG-01, SCR-16 | User B on SCR-16 | Title = 10-character description, Change description = Chg BO-01., Changed code = BO-01 | 1. Enter a 10-character description. 2. Click "Submit for approval". | The CR is created | UI | Automated | Should have |
| TC-CHG-009 | FR-CHG-01, SCR-16 | User B on SCR-16 | Title = Long description, Change description = a 5,001-character string, Changed code = BO-01 | 1. Enter the data. 2. Click "Submit for approval". | No CR is created; the Change description field reports an error of 10 to 5,000 characters, or the input does not accept the 5,001st character | UI | Automated | Optional |
| TC-CHG-010 | FR-CHG-02, FR-CHG-03, SCR-16 | The chain BO-01, `BRQ-01`, FR-S1-01, SCR-25 exists; `BRQ-01` is in the BRD (gate 1), FR-S1-01 and SCR-25 are in the SRS (gate 2) | Changed code = `BRQ-01` | 1. Create a CR with the code `BRQ-01`. 2. View the impact list. | The list has BO-01 (upstream), FR-S1-01 and SCR-25 (downstream) with document, section, gate 1 and gate 2; grouped by stage 1 and stage 2; every row has the source "system" | Positive | Automated | Mandatory |
| TC-CHG-011 | FR-CHG-02 | `BRQ-08` is in the BRD but has no links | Changed code = `BRQ-08` | 1. Create a CR with the code `BRQ-08`. 2. View the impact list. | The list has only the BRD (the document containing `BRQ-08`) and gate 1 | Exception | Automated | Should have |
| TC-CHG-012 | FR-CHG-03, SCR-16 | `CR-01` is New with the impact list as in TC-CHG-010 | Added row = SCR-26, Reason for adding = SCR-26 uses the same metric, Removed row = SCR-25, Reason for removing = No UI change | 1. Add the row SCR-26 with a reason. 2. Remove the row SCR-25 with a reason. 3. Save. | The SCR-26 row has the source "manual edit" and the reason; the SCR-25 row is recorded as manually removed with the reason; the list originally produced by the system is still stored | Positive | Automated | Mandatory |
| TC-CHG-013 | FR-CHG-03, SCR-16 | `CR-01` is New | Added row = SCR-26, Reason for adding = (empty) | 1. Add a row without entering a reason. 2. Save. | Reports "A reason is required" (ERR-CHG-02); the row is not saved | Exception | Automated | Mandatory |
| TC-CHG-014 | FR-CHG-03, SCR-16 | `CR-01` is New | Added row = SCR-26, Reason for adding = Lack | 1. Add a row with a 4-character reason. 2. Save. | The row is not saved; reports ERR-CHG-02 or a length error of 5 to 500 characters | UI | Automated | Should have |
| TC-CHG-015 | FR-CHG-03, SCR-16 | `CR-01` is New | Added row = SCR-26, Reason for adding = Lacks | 1. Add a row with a 5-character reason. 2. Save. | The row is saved with the reason "Lacks" | UI | Automated | Should have |
| TC-CHG-016 | FR-CHG-03, SCR-16 | `CR-01` is New | Added row = SCR-26, Reason for adding = a 500-character string | 1. Add a row. 2. Save. | The row is saved, the reason has all 500 characters | UI | Automated | Optional |
| TC-CHG-017 | FR-CHG-03, SCR-16 | `CR-01` is New | Added row = SCR-26, Reason for adding = a 501-character string | 1. Add a row. 2. Save. | The row is not saved; reports an error of 5 to 500 characters, or the input does not accept the 501st character | UI | Automated | Optional |
| TC-CHG-018 | FR-CHG-04, FR-CHG-05, BR-COR-06, BR-COR-07, SCR-16 | `CR-01` is New on `BRQ-01`; user C holds the Product owner sign role of gate 1 | Approver = nd-c | 1. User C opens SCR-16 of `CR-01`, clicks "Approve". 2. Open SCR-04. 3. User B edits `BRQ-01` on SCR-07, saves. | `CR-01` moves to Approved; the BRD and SRS move to Needs update (not back to Draft); gate 1 and gate 2 move to Reopened; step 3 saves, ERR-DOC-03 is not reported; `CR-01` moves to In progress | Positive | Automated | Mandatory |
| TC-CHG-019 | FR-CHG-04, SCR-16 | `CR-02` is New | Rejection reason = (empty) | 1. User C clicks "Reject" without entering a reason. | Reports "A rejection reason is required" (ERR-CHG-03); `CR-02` stays New | Exception | Automated | Mandatory |
| TC-CHG-020 | FR-CHG-04, SCR-16 | `CR-02` is New | Rejection reason = Redundant | 1. Enter a 9-character reason. 2. Click "Reject". | Not saved; the Rejection reason field reports an error of 10 to 2,000 characters | UI | Automated | Should have |
| TC-CHG-021 | FR-CHG-04, SCR-16 | `CR-02` is New | Rejection reason = Redundant. | 1. Enter a 10-character reason. 2. Click "Reject". | `CR-02` moves to Rejected, the reason is stored; documents and gates do not change state | Positive | Automated | Mandatory |
| TC-CHG-022 | FR-CHG-04, SCR-16 | `CR-03` is New on `BRQ-01`; user B (Author, not a Signer) | User = nd-b | 1. Open SCR-16 of `CR-03`. 2. Click "Approve". | There are no "Approve" or "Reject" buttons; a direct call is refused with ERR-PRJ-05; `CR-03` stays New | Exception | Automated | Mandatory |
| TC-CHG-023 | FR-CHG-06, BR-COR-07, SCR-06 | Gate 1 is Reopened by `CR-01`; the stage 2 SRS has content being authored | Gate = 2, CR code = `CR-01` | 1. Click "Submit to gate" for gate 2. 2. Open the SRS on SCR-07. | Reports "An earlier gate is reopened" with gate number 1 and the code `CR-01` (ERR-GAT-06); no submission is created; the SRS content being authored is kept | Positive | Automated | Mandatory |
| TC-CHG-024 | BR-COR-07, FR-CHG-06 | Gate 1 is Reopened by `CR-01`, then the BRD is submitted and signed again, and gate 1 returns to Signed | Gate = 2 | 1. Click "Submit to gate" for gate 2. | The submission is created; ERR-GAT-06 is not reported | Exception | Automated | Mandatory |
| TC-CHG-025 | FR-CHG-07, FR-DOC-07 | The BRD is in Needs update because of `CR-01`; it has been submitted and has all signatures | CR code = `CR-01` | 1. Sign the BRD again. 2. Open the change log. | The new row of the change log records the code `CR-01` | Positive | Automated | Mandatory |
| TC-CHG-026 | FR-CHG-08 | `CR-01` reopened gate 1 and gate 2; gate 1 is back to Signed, gate 2 is still Reopened | CR code = `CR-01` | 1. View the state of `CR-01`. 2. Sign the SRS again so gate 2 returns to Signed. 3. View the state of `CR-01`. | Step 1: `CR-01` is In progress. Step 3: `CR-01` is Closed | Positive | Automated | Mandatory |
| TC-CHG-027 | FR-CHG-09, SCR-15 | The project has CRs in 5 states per the data set: New 2, Approved 1, In progress 1, Closed 3, Rejected 1 | Filter = Closed | 1. Open SCR-15. 2. Filter by Closed. | Unfiltered: 8 rows. Filtered by Closed: exactly 3 rows, every row is Closed | Positive | Automated | Mandatory |
| TC-CHG-028 | FR-CHG-09, SCR-15 | Project DA-MOI has no CR; user D (Viewer) | User = nd-d | 1. Open SCR-15, observe while loading. 2. Look for the "Create CR" button. 3. Stop the server, reload. | Step 1: loading state then empty state. Step 2: there is no "Create CR" button. Step 3: "Cannot load data" (ERR-PRJ-06) | UI | Automated | Optional |
| TC-CHG-029 | FR-CHG-03, SCR-16 | `CR-01` is New; user C (Signer) | User = nd-c, Added row = SCR-27, Reason for adding = Related source | 1. User C adds an impact row with a reason. 2. Save. | The row is saved (a Signer has permission to edit the impact list) | UI | Automated | Should have |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 02/12/2026 | Entire document | Drafted the first version from the signed SRS set | Open the stage 6 test design (BR-COR-25) | 0.1 |
