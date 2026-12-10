---
sdlc: 1
id: TEST-TC-PUB
type: TEST
stage: 6
title: "PUB test cases: publishing, bilingual support and domain packs"
language: en
version: "0.1"
template: test-cases@1
translationOf: TEST-TC-PUB
sourceHashes:
  bang-ghi-nhan-thay-doi: edc7a1724c4e1dc7b99003c8ea5c240ad35b13bb9653608296dff3f74a8fe596
---
# PUB test cases: publishing, bilingual support and domain packs

Scope: FR-PUB-01 to FR-PUB-10 (SRS-00 section 4.5), BR-COR-08, SCR-09, SCR-21 and the translation part of SCR-07. Data: the `du-an-mau` data set; the BRD of DA-MAU has a Vietnamese version as the source and an English version as the translation.

<!-- sdlc:table declares=TC -->
| Code | Source requirement | Precondition | Data | Steps | Expected result | Type | Run mode | Priority |
|---|---|---|---|---|---|---|---|---|
| TC-PUB-001 | FR-PUB-01, SCR-09 | The BRD of DA-MAU is Signed, version 0.2; the banking pack has DOCX and HTML templates for the BRD | Document = BRD, Language = Vietnamese and English, Format = DOCX | 1. Open SCR-09. 2. Select the data, click export. 3. Repeat with Format = HTML. | 2 DOCX files and 2 HTML files are downloaded (one file per language); the layout follows the banking pack template; the content matches the source file | Positive | Automated | Mandatory |
| TC-PUB-002 | FR-PUB-01, FR-PUB-03 | The BRD has commit X (version 0.1) and commit Y (version 0.2) | Document = BRD, Commit hash = X, Format = HTML | 1. Export the BRD at commit X. | The exported file has the content of version 0.1 and records commit hash X | Positive | Automated | Mandatory |
| TC-PUB-003 | FR-PUB-02, SCR-09 | The sample SRS has FR, BR, API tables; the sample test case set has a TC table | Document = sample SRS and sample test case set, Format = XLSX | 1. Open SCR-09. 2. Select the data, click export. 3. Export the traceability matrix to XLSX from SCR-13. | The XLSX file has worksheets for the FR, BR, API, TC tables with the same number of rows as the source files; the matrix file has the same layers as SCR-13 | Positive | Automated | Mandatory |
| TC-PUB-004 | FR-PUB-02, SCR-09 | The BRD of DA-MAU | Document = BRD, Format = XLSX | 1. Open SCR-09. 2. Select the BRD and the XLSX format. | The BRD cannot be exported to XLSX: the XLSX option is disabled for the BRD, or a message says XLSX is only for specification tables and matrices | UI | Automated | Should have |
| TC-PUB-005 | FR-PUB-03 | The BRD is Signed, version 0.2, commit hash Y | Document = BRD, Language = Vietnamese, Format = DOCX and XLSX | 1. Export the BRD to DOCX. 2. Export the BRQ table to XLSX. 3. Open the first page and the first worksheet. | The first DOCX page and the first XLSX worksheet record version 0.2, state Signed, language Vietnamese, commit hash Y | Positive | Automated | Mandatory |
| TC-PUB-006 | FR-PUB-04 | The sample SRS is in Draft | Document = sample SRS, Format = DOCX, XLSX, HTML | 1. Export the sample SRS to the three formats. 2. Open each file. | The "Draft" label is on every DOCX page, every XLSX worksheet and at the top of the HTML page | Positive | Automated | Mandatory |
| TC-PUB-007 | FR-PUB-04 | The BRD is Signed | Document = BRD, Format = DOCX | 1. Export the BRD. 2. Search the file for the word "Draft". | There is no "Draft" label | Exception | Automated | Mandatory |
| TC-PUB-008 | FR-PUB-05, SCR-09 | The BRD has been exported to DOCX; one sentence of the DOCX file is edited by hand | Hand-edited file = exported BRD | 1. Look on SCR-07, SCR-09 for a function to import an exported file. 2. Export the BRD again. | There is no function to import an export back into the source; the re-exported file is generated from the source, without the hand-edited sentence | Positive | Manual | Mandatory |
| TC-PUB-009 | FR-PUB-01, SCR-09 | The sample domain pack has no HTML template for the BRD document type | Document = BRD, Format = HTML | 1. Open SCR-09. 2. Select the data, click export. | Message "No template is available for this format" (ERR-PUB-01); no exported file | Exception | Automated | Mandatory |
| TC-PUB-010 | FR-PUB-01, SCR-09 | The temporary folder used to generate exported files is set to read-only to cause an error while generating the file | Document = BRD, Format = DOCX | 1. Click export. 2. Check the export folder. | Message "Publishing failed" (ERR-PUB-02); there is no partial DOCX file | Exception | Manual | Should have |
| TC-PUB-011 | FR-PUB-01, SCR-09 | SCR-09 is opened from SCR-02 (not from a document) | Document = (none selected), Language = Vietnamese, Format = DOCX | 1. Click export before selecting a document. | Not exported; the Document field reports that at least 1 document is required | UI | Automated | Should have |
| TC-PUB-012 | FR-PUB-01, SCR-09 | The BRD is being viewed on SCR-07 | Document = BRD, Language = (all deselected), Format = DOCX | 1. Deselect every language. 2. Click export. | Not exported; the Language field reports that at least 1 language is required | UI | Automated | Should have |
| TC-PUB-013 | FR-PUB-01, SCR-09 | The BRD is being viewed on SCR-07; the source language of the project is Vietnamese | Screen = SCR-09 | 1. Open SCR-09 from SCR-07. 2. Read the default values. 3. Stop the server, click export. | Document = BRD; Language = Vietnamese; Format = DOCX. Step 3: "Cannot load data" (ERR-PRJ-06), the selections are kept | UI | Automated | Should have |
| TC-PUB-014 | FR-PUB-06, API-01, SCR-07 | The BRD has only a Vietnamese version; the author has chosen Vietnamese as the source | Source = Vietnamese | 1. Click run translation agent on SCR-07. 2. Wait until it finishes. 3. Switch the language to English. | There is an English version file in the same folder with the suffix .en; the English version is marked as the translation; the Vietnamese version is the source | Positive | Automated | Mandatory |
| TC-PUB-015 | FR-PUB-07, BR-COR-08, SCR-07 | The BRD has two versions in sync | Section = `BRQ-02` of the source, New content = A new sentence for `BRQ-02` | 1. Edit `BRQ-02` in the source, save. 2. Open the English version. 3. Retranslate section `BRQ-02`. | Step 2: `BRQ-02` in the English version has the "not updated" marker, the other sections do not. Step 3: the marker is removed | Positive | Automated | Mandatory |
| TC-PUB-016 | FR-PUB-07, SCR-07 | `BRQ-02` in the English version has the "not updated" marker | Section = `BRQ-02` | 1. The author clicks to confirm that the section needs no change. | The "not updated" marker is removed; the content of the English version does not change | Positive | Automated | Should have |
| TC-PUB-017 | BR-COR-08, FR-PUB-07 | The Vietnamese version of the sample SRS declares `FR-MAU-08`, the English version does not; both versions are at version 0.2 | Mismatched code = `FR-MAU-08` | 1. Run sdlc gate 2. | CHK-COR-06 fails; the violation names exactly the code `FR-MAU-08` as present only in the Vietnamese version | Positive | Automated | Mandatory |
| TC-PUB-018 | BR-COR-08 | The two versions of the sample SRS have the same set of codes; the Vietnamese version is at version 0.3, the English version at 0.2 | Vietnamese version number = 0.3, English version number = 0.2 | 1. Run sdlc gate 2. | CHK-COR-06 fails; the violation states the two version numbers 0.3 and 0.2 | Positive | Automated | Mandatory |
| TC-PUB-019 | BR-COR-08 | The two versions of the sample SRS have the same set of codes and the same version 0.2 | Version = 0.2 | 1. Run sdlc gate 2. | CHK-COR-06 passes | Exception | Automated | Mandatory |
| TC-PUB-020 | FR-PUB-08, SCR-21 | DA-MAU uses the banking pack | Domain pack = banking pack | 1. Open SCR-21. | The pack in use is shown as the banking pack; there is a list of templates by document type, a glossary with Vietnamese and English pairs, a list of ambiguous words, a list of additional CHKs | Positive | Automated | Mandatory |
| TC-PUB-021 | FR-PUB-08, SCR-21 | User D (Viewer); the server is then stopped | User = nd-d | 1. Open SCR-21. 2. Look for an edit button. 3. Stop the server, reload. | Step 1: the pack content can be viewed. Step 2: there is no edit button. Step 3: "Cannot load data" (ERR-PRJ-06) | UI | Automated | Could have |
| TC-PUB-022 | FR-PUB-09 | User A chooses English, user B chooses Vietnamese | User 1 = nd-a, Language 1 = English, User 2 = nd-b, Language 2 = Vietnamese | 1. A switches the interface language to English on any screen. 2. A logs out and logs in again. 3. B logs in. | A sees the English interface on the next use; B sees the Vietnamese interface | Positive | Automated | Mandatory |
| TC-PUB-023 | FR-PUB-10, API-01 | The banking pack glossary has the pair "cổng" and "gate"; the source BRD has the code `BRQ-01`, the figure 35 percent, the proper name "SDLC Studio" | Source = Vietnamese | 1. Run the translation agent. 2. Open the run record. 3. Compare the translation with the source. | The list of input files of the run includes the glossary; the translation uses "gate" for "cổng"; `BRQ-01`, the number 35 and "SDLC Studio" are kept unchanged | Positive | Manual | Mandatory |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 02/12/2026 | Entire document | Drafted the first version from the signed SRS set | Open the stage 6 test design (BR-COR-25) | 0.1 |
