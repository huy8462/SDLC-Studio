---
sdlc: 1
id: TEST-UAT
type: TEST
stage: 6
title: SDLC Studio UAT scripts, Phase 3
language: en
version: "0.1"
template: uat@1
translationOf: TEST-UAT
sourceHashes:
  "1": 65cfa847da135e3c6791db7c0efc3da8cecf01ac9c7bee7c4e18380c772761c9
  "2": d9f197e3fb2234290c7c316e87d869540b97e56ed2b518cbe7ff29ebe1ae132e
  "3": ccdbc1f627df3a4c5aba0192e581474bda98e2860be08898e3d2527e6dee4384
---
# SDLC Studio UAT scripts, Phase 3

Performed by: a person holding the Business unit role, on the build that passed SIT. Data: the sample project "Sample banking project" (code DA-MAU) built from the `du-an-mau` data set and the stage data sets. For each step, choose Pass or Fail; a Fail step must have a comment. If the build changes during the session, redo the steps recorded on the old build.

## 1. Core: projects and users

### UC-1.1 Create a project

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | The Administrator creates a new project with code DA-MAU, a name, a description, an empty repo folder, the banking pack, Vietnamese | The project appears in the list, stage 1 is in authoring, the other stages are not open | FR-PRJ-01, FR-PRJ-03 |
| 2 | Check the project's repo folder | The repo has all document folders of the 8 stages and the configuration folder, with one new history commit | FR-PRJ-03 |
| 3 | Create another project reusing the exact repo folder of DA-MAU | The system reports that the repo is already linked to another project and does not create the project | FR-PRJ-02 |
| 4 | Create a project with code DA-MAU again | The system reports that the project code is already in use | FR-PRJ-01 |
| 5 | Create a project with a folder that is not a git repo | The system reports that the folder is not a git repo | FR-PRJ-02 |

### UC-1.2 View the project list and overview

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | A Viewer opens the project list | Sees only the projects they have permission for; each row has the code, name, current stage, gate state | FR-PRJ-04 |
| 2 | Open the DA-MAU overview | Sees the 8 stages with gate states, the traceability rate of each layer pair, the number of open change requests by state | FR-PRJ-05 |

### UC-1.3 Assign roles

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | The Administrator grants a person the Author and Signer permissions together with the Tech lead signer role | The permissions and role are saved; the person sees the role when signing gate 5 | FR-PRJ-06 |
| 2 | A person with only the Viewer permission tries to edit a document | The system refuses and reports no permission to perform the action | FR-PRJ-07 |
| 3 | Open a new installation for the first time, enter a display name and choose Vietnamese | The first user is created with all 4 permissions and every signer role | FR-PRJ-08 |

### UC-1.4 Configure the project

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | The Administrator edits the name, the description and sets the maximum data age in days to 60 | The new values are saved and shown again | FR-PRJ-09 |
| 2 | Try to edit the project code, the repo folder, the domain pack | These three items are view-only and cannot be edited | FR-PRJ-09 |
| 3 | Set the maximum data age in days to 0 | The system does not save and reports that the value must be from 1 to 3,650 | FR-PRJ-09 |

## 2. Core: documents and code system

### UC-2.1 View a document

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Open the BRD of the sample project | Sees the table of contents, the content by section with each section's code, diagrams, version number, state, language | FR-DOC-02 |
| 2 | View the confirmed, proposed and pending confirmation passages | The three passage types are distinguished, and the document's list of open items is shown | FR-DOC-09 |

### UC-2.2 Edit a document

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | The Author edits a business requirement and saves | The new content is saved; the history records exactly one change with the editor's name | FR-DOC-03 |
| 2 | Add a new functional requirement | The new requirement receives the next code, not reusing a dropped code | FR-DOC-05 |
| 3 | Two people open the same section; the first saves first, the second saves later | The second person is told the document has changed since it was opened; the content being edited is kept | FR-DOC-03 |
| 4 | Edit a signed document without an approved change request | The system warns that a change request is needed; if saved anyway, the document returns to Draft | FR-DOC-03, FR-GAT-16 |

### UC-2.3 Compare two versions

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Choose BRD versions 0.1 and 0.2 to compare | Sees added sections, dropped sections and edited sections separately, with old and new content | FR-DOC-08 |
| 2 | Choose the same version on both sides | The system reports that the two versions must differ | FR-DOC-08 |

### UC-2.4 Drop a coded section

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Drop a functional requirement, entering the reason "Merged into the previous requirement" | The section remains in the document with a Not applicable note and the reason | FR-DOC-06 |
| 2 | Drop another section without entering a reason | The system reports that a reason is required and does not save | FR-DOC-06 |

## 3. Core: traceability

### UC-3.1 Run the traceability check

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | On the sample project seeded with one duplicate code, one orphan code and one reference to a non-existent code, run the traceability check on the web | Sees exactly 3 violations, each with type, code, document, location | FR-TRC-01, FR-TRC-02, FR-TRC-03 |
| 2 | Run the check from the command line on the same version | The same 3 violations as on the web | FR-TRC-04 |
| 3 | Edit a section and save | The violation count by type is updated immediately on the document page | FR-TRC-05 |

### UC-3.2 View the traceability matrix

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Open the traceability matrix and filter codes missing links in stage 1 | Only the stage 1 rows missing links remain | FR-TRC-06 |
| 2 | Export the filtered matrix to a spreadsheet and a web page | Both files contain exactly the rows being shown | FR-TRC-08 |

### UC-3.3 Look up by code

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Look up a business requirement | Sees the objective in the upper layer and the functional requirements in the lower layer, with the document and section containing each code | FR-TRC-07 |
