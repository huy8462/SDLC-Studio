---
sdlc: 1
id: TEST-TC-DOC
type: TEST
stage: 6
title: "DOC test cases: documents and the code system"
language: en
version: "0.1"
template: test-cases@1
translationOf: TEST-TC-DOC
sourceHashes:
  bang-ghi-nhan-thay-doi: edc7a1724c4e1dc7b99003c8ea5c240ad35b13bb9653608296dff3f74a8fe596
---
# DOC test cases: documents and the code system

Scope: FR-DOC-01 to FR-DOC-09 (SRS-00 section 4.2), BR-COR-05, API-02 (error code ERR-DOC-02), SCR-07, SCR-08. Common data: the `du-an-mau` data set; user B is an Author, user D is a Viewer.

<!-- sdlc:table declares=TC -->
| Code | Source requirement | Precondition | Data | Steps | Expected result | Type | Run mode | Priority |
|---|---|---|---|---|---|---|---|---|
| TC-DOC-001 | FR-DOC-01, API-02 | DA-MAU has stage 1 open; the Claude connection is configured | Project = DA-MAU, Source language = Vietnamese | 1. Run the BRD authoring agent on SCR-06. 2. Wait for the run to complete. 3. List the new files in the repo. | The BRD source files are in docs/BRD; the Vietnamese and English versions are in the same folder, distinguished by the .vi and .en suffixes; there are no document files outside docs/BRD | Positive | Automated | Mandatory |
| TC-DOC-002 | FR-DOC-02, SCR-07 | The DA-MAU BRD is version 0.1, state Draft, with 1 process diagram | Document = the DA-MAU BRD | 1. Open SCR-07 of the BRD. | The table of contents is shown; the content is shown by section, each section has an identifier code (BO-xx, BRQ-xx); the diagram is rendered as a picture; version 0.1; state Draft; language Vietnamese | Positive | Automated | Mandatory |
| TC-DOC-003 | FR-DOC-03, SCR-07, API-02 | User B opens SCR-07 of the BRD in Draft | Section = `BRQ-01`, Section content = The system logs each submission | 1. Click edit on section `BRQ-01`. 2. Enter the content. 3. Save. 4. View the git history of the repo. | The section shows the new content; the repo has exactly 1 new commit, author "Sample user B", commit time matches the save time (within 1 minute) | Positive | Automated | Mandatory |
| TC-DOC-004 | FR-DOC-03, API-02, SCR-07 | User B opens section `BRQ-01` for editing; then the BRD source file is changed by another commit (second tab) | Section content = Content edited in the first tab | 1. In the second tab, edit and save `BRQ-01`. 2. In the first tab, enter content and save. | The first tab reports "The document has changed since you opened it" (ERR-DOC-02); the content being edited stays on the screen; there is no new commit from the first tab | API | Automated | Mandatory |
| TC-DOC-005 | FR-DOC-04 | The BRD is in Draft; gate 1 is Authoring | Target state = Signed | 1. Send a request to move the BRD from Draft to Signed (without submitting and signing). | Refused with "Cannot change the document state" (ERR-DOC-01); the BRD stays Draft | Exception | Automated | Mandatory |
| TC-DOC-006 | FR-DOC-04, FR-GAT-04, FR-GAT-06 | The BRD is in Draft; every Blocking CHK of gate 1 passes with the sample data | Document = the DA-MAU BRD | 1. Submit the BRD to gate 1. 2. Wait for the review agent to finish. | The BRD moves from Draft to Awaiting signature; gate 1 moves to Awaiting signature | Positive | Automated | Mandatory |
| TC-DOC-007 | FR-DOC-05, SCR-07 | The sample SRS has `FR-MAU-01` to `FR-MAU-05`; `FR-MAU-06` has been dropped, marked "Not applicable" | New section = New functional requirement of the MAU group | 1. Add a new FR in the MAU group on SCR-07. 2. Save. | The new section is assigned the code `FR-MAU-07` | Positive | Automated | Mandatory |
| TC-DOC-008 | FR-DOC-06, BR-COR-05, SCR-07 | The sample SRS in Draft has `FR-MAU-05` | Section = `FR-MAU-05`, Not-applicable reason = Merged into `FR-MAU-04` | 1. Choose to drop `FR-MAU-05`. 2. Enter the reason. 3. Save. | `FR-MAU-05` is still in the document with the note "Not applicable" and the reason "Merged into `FR-MAU-04`"; the code `FR-MAU-05` is still in the code index with the not-applicable state | Positive | Automated | Mandatory |
| TC-DOC-009 | BR-COR-05, FR-DOC-05 | TC-DOC-008 has been run; `FR-MAU-05` is "Not applicable"; the highest number ever assigned is 05 | New section = Additional requirement | 1. Add a new FR in the MAU group. 2. Save. | The new section is assigned the code `FR-MAU-06`; no section is assigned the code `FR-MAU-05` again | Exception | Automated | Mandatory |
| TC-DOC-010 | FR-DOC-06, SCR-07 | The sample SRS in Draft has `FR-MAU-04` | Section = `FR-MAU-04`, Not-applicable reason = (empty) | 1. Choose to drop `FR-MAU-04`. 2. Leave the reason empty. 3. Save. | Reports "A not-applicable reason is required" (ERR-DOC-04); not saved; `FR-MAU-04` is unchanged | UI | Automated | Mandatory |
| TC-DOC-011 | FR-DOC-06, SCR-07 | The sample SRS in Draft has `FR-MAU-04` | Section = `FR-MAU-04`, Not-applicable reason = Dup. | 1. Choose to drop `FR-MAU-04`. 2. Enter a 4-character reason. 3. Save. | Not saved; the Reason field reports an error of 5 to 500 characters | UI | Automated | Should have |
| TC-DOC-012 | FR-DOC-06, SCR-07 | The sample SRS in Draft has `FR-MAU-04` | Section = `FR-MAU-04`, Not-applicable reason = Dup 4 | 1. Choose to drop `FR-MAU-04`. 2. Enter a 5-character reason. 3. Save. | Saved; `FR-MAU-04` is marked "Not applicable" with the reason "Dup 4" | UI | Automated | Should have |
| TC-DOC-013 | FR-DOC-06, SCR-07 | The sample SRS in Draft has `FR-MAU-03` | Section = `FR-MAU-03`, Not-applicable reason = a 500-character string | 1. Choose to drop `FR-MAU-03`. 2. Enter the reason. 3. Save. | Saved; the reason is stored with all 500 characters | UI | Automated | Should have |
| TC-DOC-014 | FR-DOC-06, SCR-07 | The sample SRS in Draft has `FR-MAU-03` | Section = `FR-MAU-03`, Not-applicable reason = a 501-character string | 1. Choose to drop `FR-MAU-03`. 2. Enter the reason. 3. Save. | Not saved; the Reason field reports an error of 5 to 500 characters, or the input does not accept the 501st character | UI | Automated | Should have |
| TC-DOC-015 | FR-DOC-03, SCR-07, BR-COR-06 | The BRD is Signed; no Approved CR points to the BRD | Section = `BRQ-01`, Section content = Edit without a CR | 1. Edit `BRQ-01` and save. 2. When the system asks for confirmation, choose to save anyway. | Step 1: reports "The document is signed; an approved change request is required" (ERR-DOC-03) and asks for confirmation. Step 2: there is 1 new commit; the BRD returns to Draft; gate 1 returns to Authoring; the gate 1 sign-off record is marked invalidated on SCR-12 | Exception | Automated | Mandatory |
| TC-DOC-016 | FR-DOC-07, BR-S2-06 | The BRD is in Draft, version 0.1, the change log has 1 row | Document = the DA-MAU BRD | 1. Submit the BRD to gate 1. 2. View the git history and the change log. | The version becomes 0.2; the log has exactly 1 more row with the "New version" column set to 0.2; this row is in 1 commit created before the CHK results of the submission | Positive | Automated | Mandatory |
| TC-DOC-017 | FR-DOC-07 | TC-DOC-016 has been run; the signer returned the BRD with a reason | Document = the DA-MAU BRD | 1. Edit a section. 2. Submit to gate 1 again. | The version stays 0.2; the change log has no new row | Exception | Automated | Mandatory |
| TC-DOC-018 | FR-DOC-07, FR-CHG-07 | The BRD is in Needs update because of the Approved `CR-01` | CR code = `CR-01` | 1. Edit the BRD per `CR-01`. 2. Submit to gate 1. | The new row of the change log records the code `CR-01` | Positive | Automated | Mandatory |
| TC-DOC-019 | FR-DOC-08, SCR-08 | The BRD has versions 0.1 and 0.2; version 0.2 adds section `BRQ-05`, drops section `BRQ-04` (Not applicable), edits the content of `BRQ-02` | Document = BRD, Old version = 0.1, New version = 0.2 | 1. Open SCR-08. 2. Select the data. 3. Click compare. | `BRQ-05` is in the added group; `BRQ-04` is in the dropped group; `BRQ-02` is in the edited group with the old and new content; other sections do not appear | Positive | Automated | Should have |
| TC-DOC-020 | FR-DOC-08, SCR-08 | The BRD has versions 0.1 and 0.2 | Document = BRD, Old version = 0.2, New version = 0.2 | 1. Open SCR-08. 2. Select the same version in both fields. 3. Click compare. | No comparison; the Old version field reports it must differ from the new version | UI | Automated | Should have |
| TC-DOC-021 | FR-DOC-08, SCR-08, SCR-07 | Viewing the BRD draft being authored on SCR-07; the latest recorded version is 0.2 | Document = the DA-MAU BRD | 1. Open SCR-08 from SCR-07. 2. Read the default values. 3. Open the Document list. | Document = BRD; New version = the draft being authored; Old version = 0.2; the Document list has only DA-MAU documents | UI | Automated | Should have |
| TC-DOC-022 | FR-DOC-09, SCR-07 | The BRD has 1 confirmed paragraph, 1 paragraph marked "(proposed)", 1 paragraph marked "(pending confirmation, `Open item 1`)"; open items 1 and 2 are in the BRD | Document = the DA-MAU BRD | 1. Open SCR-07 of the BRD. 2. Open the document's open item list. | The three paragraphs are shown with three different states; the open item list has exactly item 1 and item 2 | Positive | Automated | Mandatory |
| TC-DOC-023 | FR-DOC-02, FR-DOC-03, SCR-07 | User D (Viewer) opens the BRD; then the SDLC Studio server is stopped | User = nd-d | 1. Open SCR-07, observe while loading. 2. Look for the section edit button. 3. Stop the server, reload. | Step 1: loading state, then the content. Step 2: there is no edit button. Step 3: "Cannot load data" (ERR-PRJ-06) with a "Retry" button | UI | Automated | Should have |
| TC-DOC-024 | FR-DOC-08, SCR-08 | The SDLC Studio server is stopped after SCR-08 is opened | Document = BRD, Old version = 0.1, New version = 0.2 | 1. Select the data. 2. Stop the server. 3. Click compare. | "Cannot load data" (ERR-PRJ-06) with a "Retry" button; the selected document and versions are kept | UI | Automated | Optional |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 02/12/2026 | Entire document | Drafted the first version from the signed SRS set | Open the stage 6 test design (BR-COR-25) | 0.1 |
