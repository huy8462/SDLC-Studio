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
  "4": a3f822036dee5fee84bc650387778c1a946a5af447fd945bf32663ac60964f91
  "5": 9a4acfa746918f40a43683aed17362168b9fca2de7765d34bc2edab05468685d
  "6": 6ecfae303b63b7123378f8ba99029441feaf416da345f660123c5466b0a2a59e
  "7": 1e87ada3776f92824d43474a99e02facbc9399d99c71977dc9e25acb555ef523
  "8": 8b3c70e3083a453e873a99b9f9ebff4d51c3f20e367904360ecaeca11eff87bf
  "9": 5c828e33876b6bcc23998aeaa30e06857a9b0be43ca296151c2988816c9ba8a7
  "10": 57fec3de11c990c0b577d997f94003978a2a211c91084d13010a520ecf15535b
  "11": 408acd2176551eb213829cab73a6a6827f43dc0026fcf0cb7966c304c111daaf
  "12": e6d4a202de873c7a0973755c6eb8a4d201a2243ea3acd2d79a5787f60b6d5367
  "13": a88ae2e51b5bd7819da4f191b45f1b5f20130cb35cd5a7005410ae5bed5e94a8
  "14": 3afc075d5a105e5261fbc9c441b8f4478fc5ce354edad138f2ba5c557fed4f0c
  bang-ghi-nhan-thay-doi: edc7a1724c4e1dc7b99003c8ea5c240ad35b13bb9653608296dff3f74a8fe596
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

## 4. Core: gates and sign-off

### UC-4.1 Submit to a gate

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Submit a BRD with a data point that has no source | The gate is in the machine check failed state, the violation is shown with its location, and it cannot be sent for signing | FR-GAT-04, FR-GAT-05 |
| 2 | Add the source and submit again | The machine check passes, the review agent runs separately, the gate moves to Awaiting signature with the list of flagged items | FR-GAT-06, FR-GAT-07 |
| 3 | While an earlier gate is reopened by a change request, submit to a later gate | The system reports that an earlier gate is reopened, with the gate number and change request code | FR-CHG-06 |
| 4 | View the result of each check of the submission | Each check has a code, description, type and result | FR-GAT-03 |

### UC-4.2 Approve or return

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | The Signer clicks approve while some flagged items have no handling chosen | The system reports that flagged items without handling remain | FR-GAT-09 |
| 2 | Choose handling for every item and approve with the Product owner role | The sign-off record is written with the signer, role, time, version, check results, handling; the document moves to Signed when all signatures are present | FR-GAT-10, FR-GAT-11, FR-GAT-13 |
| 3 | At a gate requiring two roles, one person holding both roles signs once | The gate is still awaiting signature and shows the missing role | FR-GAT-13 |
| 4 | Return a document without entering a reason | The system reports that a return reason is required | FR-GAT-08 |
| 5 | A person authors and then signs their own document | The sign-off record notes "the author and the signer are the same person" | FR-GAT-12 |
| 6 | The document is edited after submission, then the Signer clicks approve | The system reports that the document has changed since submission and does not write a sign-off record | FR-GAT-16 |

### UC-4.3 View the sign-off record history

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Open the sign-off record history, filter by gate 1 and version 0.3 | Sees only the sign-off records of BRD version 0.3 with their validity | FR-GAT-14 |
| 2 | Try to edit or delete a sign-off record | No edit or delete function exists | FR-GAT-11 |

### UC-4.4 Run a gate in CI

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Run the gate 1 command on a sample project that passes the machine check | Results of the Blocking and Statistics checks are shown, exit code 0, review does not run | FR-GAT-15 |
| 2 | Run the gate 1 command when an objective lacks a metric | Exit code 1; the violation names the objective code | FR-GAT-15 |
| 3 | View the gate report | Sees the first-pass gate rate by gate and for the whole project | FR-GAT-17 |

## 5. Core: publishing and bilingual documents

### UC-5.1 Publish a document

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Export the signed BRD to DOCX and HTML in both languages | There are 4 files; the first page shows the version, state, language, source version code | FR-PUB-01, FR-PUB-03 |
| 2 | Export an unsigned SRS | Every page carries the "Draft" label | FR-PUB-04 |
| 3 | Export the functional requirement table to a spreadsheet | The spreadsheet file contains all rows | FR-PUB-02 |
| 4 | Manually edit an exported file and then export again | There is no function to import a manually edited file; the re-exported file is generated from the source | FR-PUB-05 |

### UC-5.2 Translate and synchronize translations

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Choose Vietnamese as the source and run translation | An English version marked as a translation exists; codes, figures, proper names are kept unchanged; terms follow the glossary | FR-PUB-06, FR-PUB-10 |
| 2 | Edit a section in the source | The corresponding section of the translation carries the "outdated" mark | FR-PUB-07 |
| 3 | Confirm that the section needs no change | The "outdated" mark is removed | FR-PUB-07 |

### UC-5.3 Choose the domain pack and interface language

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | View the project's domain pack | Sees the templates, glossary, list of ambiguous words, additional checks of the banking pack | FR-PUB-08 |
| 2 | Switch the interface to English, log out and log in again | The interface is still in English | FR-PUB-09 |

## 6. Core: change requests

### UC-6.1 Create a change request

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Create a change request on a signed business requirement | The change request is assigned a code and is in the New state | FR-CHG-01 |
| 2 | View the impact list | Shows documents, sections, codes, gates in both the upper and lower layers, grouped by stage | FR-CHG-02 |
| 3 | Add an impact row with a reason | The row is marked as manually edited, with the reason | FR-CHG-03 |
| 4 | Submit a change request without choosing any code | The system reports that at least one valid code must be chosen | FR-CHG-01 |

### UC-6.2 Approve a change request

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | The Signer of the source document approves the change request | Signed documents in the impact list move to Needs update; the gates containing them move to Reopened | FR-CHG-04, FR-CHG-05 |
| 2 | Reject another change request without entering a reason | The system reports that a rejection reason is required | FR-CHG-04 |
| 3 | Submit to a gate after the reopened gate | Refused; the content being authored is kept | FR-CHG-06 |

### UC-6.3 Track and close a change request

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Edit and re-sign the impacted document | The change log has a new row recording the change request code | FR-CHG-07 |
| 2 | Re-sign every reopened gate | The change request moves to Closed | FR-CHG-08 |
| 3 | Filter the change request list by the Closed state | Only closed requests remain | FR-CHG-09 |

## 7. Core: Claude connection and agents

### UC-7.1 Configure the Claude connection

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | The Administrator chooses API key, enters a test key, chooses a model, clicks check | Reports a successful connection; the screen shows only the last 4 characters of the key | FR-AIC-01, FR-AIC-02, FR-AIC-03 |
| 2 | Switch to the subscription account and click check | Sees whether Claude Code is logged in; the system does not ask for login credentials | FR-AIC-01, FR-AIC-03 |
| 3 | Choose a separate model for the stage 1 review agent | The next review uses the chosen model | FR-AIC-04 |
| 4 | Enter a wrong key and click check | Reports that authentication with Claude failed | FR-AIC-02 |

### UC-7.2 Run an agent

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Run the stage 1 authoring agent | The run uses the stage's skill and the required documents, and calls only the configured model | FR-AIC-05, FR-AIC-10 |
| 2 | While the agent is running, run another authoring agent on the same stage | The system reports that an agent is already running in this stage | FR-AIC-05 |
| 3 | View the model call log | Each call has the time, model, stage, run; no document content | FR-AIC-10 |

### UC-7.3 Monitor and stop an agent

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Monitor the running agent | Sees the current step, files written, elapsed time | FR-AIC-06 |
| 2 | Stop the agent | The run has a stopped result; no partial files remain in the document folder | FR-AIC-06 |

### UC-7.4 View the time and cost report

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Open the project's time and cost report | Has totals by stage and agent type: time, usage, cost | FR-AIC-07, FR-AIC-09 |
| 2 | For an API connection run using 120,000 input tokens and 30,000 output tokens, unit prices 3.00 and 15.00 | The run cost is 0.81 | FR-AIC-08 |
| 3 | For a run using a model without a unit price | The cost is left empty; the run records "no unit price" | FR-AIC-08 |

## 8. Core: evaluation suite

### UC-8.1 Run the evaluation suite

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | View the suite | Each sample project has inputs, an answer key, a list of seeded errors, and contains only sample data | FR-EVL-01, FR-EVL-04 |
| 2 | Run the suite | Shows the rate of seeded errors detected, the change request impact rate and the number of extra rows by stage | FR-EVL-02 |
| 3 | Compare two runs | Sees the skill version, model and rates of each run side by side | FR-EVL-03 |

## 9. Stage 1: market research and BRD

### UC-11.1 Enter the idea form and answer clarifying questions

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | The Product owner fills in all 4 fields of the idea form and attaches a reference document | The form is saved | FR-S1-01 |
| 2 | Save the form with the problem field missing | The system reports that all 4 fields are required | FR-S1-01 |
| 3 | Answer one clarifying question and mark another as undecided | The undecided question becomes an open item | FR-S1-02 |

### UC-11.2 Prepare and review the market report

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Run the research | The report has all 7 sections; each data point has a source, retrieval date, excerpt; the content is split into data, assessments, unverified parts | FR-S1-03, FR-S1-04, FR-S1-05, FR-S1-15 |
| 2 | Mark a source as not used | The data points and assessments based on that source move to needs fixing; the screen shows the number of sections needing fixes | FR-S1-07 |
| 3 | Send a request to search further | The research agent runs again; old sources that were not excluded remain | FR-S1-15 |
| 4 | Submit a BRD with a data point retrieved 91 days ago | The data point is flagged for the Signer | FR-S1-16 |
| 5 | Submit a BRD with a URL source that returns error 404 | The URL check of the submission fails | FR-S1-06 |

### UC-11.3 Author the BRD and business case

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Author the BRD while the market report review is not complete | The system reports that the review is not complete | FR-S1-08 |
| 2 | Complete the review and then author the BRD | The BRD has all 14 sections; each objective has a metric and a threshold or a way to set the threshold; each requirement has an objective, priority, phase | FR-S1-08, FR-S1-09, FR-S1-10 |
| 3 | View the business case | Each figure records a source or "user's estimate" | FR-S1-13 |
| 4 | View the pending confirmation content | Each pending confirmation item points to an open item in the BRD | FR-S1-11 |

### UC-11.4 Decide an open item

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Choose an option for an open item | The BRD is updated, its version increases, and a new row appears in the change log | FR-S1-12 |
| 2 | Choose a different option for the same open item | The later decision takes effect; the change log records the old and new values | FR-S1-12 |
| 3 | Choose an option when the BRD is already signed | The system reports that a change request is needed and leads to creating a change request | FR-S1-12 |

### UC-11.5 Split into a summary BRD and detailed BRDs

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Split the BRD into one summary BRD and two detailed BRDs | Each detailed requirement records its parent requirement in the summary BRD | FR-S1-14 |

## 10. Stage 2: business analysis and SRS

### UC-12.1 Assess the BRD and Q&A

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Run the assessment of the signed BRD | Has a list of requirements missing information, contradictions, questions; each row records the business requirement code | FR-S2-01 |
| 2 | From a question that points out a BRD error, click create change request | The change request form is prefilled with the code and the question content | FR-S2-02 |

### UC-12.2 Prepare and approve the scope and function list

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Prepare the scope and function list | Has a scope table by phase and a function list | FR-S2-03 |
| 2 | Author the SRS before the function list is approved | The system reports that the list must be approved first | FR-S2-16 |
| 3 | Approve the function list | The list is in the approved state; SRS authoring can run | FR-S2-16 |

### UC-12.3 Author the SRS section by section

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Author the SRS | The SRS has all functional requirements, business rules, non-functional requirements, screens, integrations, error codes, diagrams; each section has a code | FR-S2-04, FR-S2-05, FR-S2-07, FR-S2-08, FR-S2-09, FR-S2-10, FR-S2-11 |
| 2 | Stop after 3 sections have been authored, then author again | The 3 earlier sections are not re-authored; the agent continues from section 4 | FR-S2-15 |
| 3 | Export the integration specification file | An integration specification spreadsheet file exists | FR-S2-09 |
| 4 | View the SRS document template of the stage 2 pack | The template keeps the section structure of the SRS skill set and no old internal template remains | FR-S2-14 |

### UC-12.4 Rewrite a section

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Request a rewrite of a functional requirement | Only that section and the sections directly referencing it change; the code does not change | FR-S2-12 |
| 2 | The agent also edits a section outside the scope | The out-of-scope edits are discarded, with a list of discarded sections | FR-S2-12 |

### UC-12.5 Scan for ambiguous words and recompute numeric examples

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | View the ambiguous word scan results | Each ambiguous word in a requirement statement has a location and a rewrite suggestion | FR-S2-13 |
| 2 | View the example 39 divided by 41 times 100, truncated to 1 digit, declared 95.1 | The recomputed result is 95.1, reported as a match | FR-S2-06 |
| 3 | Change the declared result to 95.2 | Reported as a mismatch | FR-S2-06 |

## 11. Stage 3: TSD and DDD

### UC-13.1 Enter technical constraints

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | The Architect enters one mandatory technology, one prohibited technology, one existing infrastructure item | The three constraints are saved in three groups | FR-S3-01 |
| 2 | Enter the same technology in both the mandatory group and the prohibited group | The system reports conflicting constraints | FR-S3-01 |

### UC-13.2 Compare and choose an architecture option

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Request option proposals | There are 2 to 3 options, compared against each non-functional requirement with the level of fulfilment and the reason | FR-S3-02 |
| 2 | Choose an option and enter a reason | A new architecture decision exists in the Chosen state with the full context, rejected options, consequences | FR-S3-03 |
| 3 | For a project with existing source code, propose options | The TSD has a current-state architecture section before the options part | FR-S3-12 |
| 4 | Choose an option when only one option exists | The system reports that at least 2 options are required | FR-S3-02 |

### UC-13.3 Author the TSD and assign requirements to components

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Author the TSD | Has 3-level diagrams, a component table, a technology table with version, license, reason, related decision, a threat model | FR-S3-04, FR-S3-05, FR-S3-11 |
| 2 | View the requirement-to-component assignment table | Sees the number of unassigned requirements and the number of components without requirements | FR-S3-06 |

### UC-13.4 Author the DDD and reconcile the API with the SRS

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Author the DDD | Has the data model, detailed integration specification, a sequence diagram for each use case and state diagrams | FR-S3-07, FR-S3-08, FR-S3-10 |
| 2 | Stop after 2 components, then continue authoring | Authoring continues from component 3 | FR-S3-14 |
| 3 | View the reconciliation result when a field has a different type from the SRS | There is one difference naming the field, its value in the SRS and in the DDD | FR-S3-09 |

### UC-13.5 Create a CR on the SRS from stage 3

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | From a difference, click create change request on the SRS | The form is prefilled with the related integration code | FR-S3-13 |

## 12. Stage 4: UI/UX design and prototype

### UC-14.1 Author and approve the design system

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Upload the existing brand identity and author the design system | Has colors, typography, spacing, reusable components; each value has a name | FR-S4-01 |
| 2 | Run design while the design system is not approved | The system reports that the design system has not been approved | FR-S4-12 |
| 3 | The Design lead approves the design system | Design can run | FR-S4-12 |

### UC-14.2 Design screens and build the prototype

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Run design | Has a screen flow diagram for each use case and a design of each screen with all states | FR-S4-02, FR-S4-03 |
| 2 | View the screen list | Sees the missing fields and extra fields compared with the SRS for each screen | FR-S4-04 |
| 3 | Check where the prototype is stored | The prototype is in a dedicated folder of the design documents, separate from the source code | FR-S4-13 |

### UC-14.3 Take screenshots and check accessibility

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Take screenshots of the screens | The repo has default-state screenshots at each size; screenshots of the other states can be viewed in the image gallery | FR-S4-07 |
| 2 | Run the accessibility check | Each violation has a rule, level, element | FR-S4-08 |

### UC-14.4 Try the prototype and record comments

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | The Business unit clicks through a whole flow on the prototype | Each screen shows its screen code and a link to the specification; the data is sample data | FR-S4-05, FR-S4-06 |
| 2 | Record the comment "The save button should be on the right" | The comment is saved in the New state, linked to the screen being viewed | FR-S4-09 |
| 3 | Submit an empty comment | The system reports that comment content is required | FR-S4-09 |
| 4 | The Designer chooses "Won't fix" without entering a reason | The system reports that a reason for not fixing is required | FR-S4-09 |
| 5 | Convert a comment asking for an extra field into a change request | The comment moves to Converted to CR, with the change request code | FR-S4-09 |
| 6 | Look for a function to import from or export to external design tools | This function does not exist in the current phase | FR-S4-11 |

### UC-14.5 Request changes to a screen

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Request changes to a screen in plain words | Only that screen changes; the design system and the other screens stay unchanged | FR-S4-10 |

## 13. Stage 5: programming

### UC-15.1 Prepare, approve and track the detailed implementation plan

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | The Tech lead chooses the requirements of the iteration and prepares the plan | Has an overview and a task list with layer, implementation steps, dependencies, definition of done | FR-S5-01, FR-S5-18, FR-S5-19 |
| 2 | Merge two tasks and split one task | The code of the merged task is not reassigned | FR-S5-02 |
| 3 | Approve while one endpoint and one screen still have no task | Cannot be approved; reports exactly 2 uncovered items | FR-S5-20 |
| 4 | Add a task and record one deferred item with a reason, then approve | The plan is approved; the tasks move to Ready | FR-S5-17, FR-S5-20 |
| 5 | View the iteration progress | Sees the number of tasks by state, by layer, by milestone, and the number of tasks needing re-review | FR-S5-23 |

### UC-15.2 Assign a TSK to the code agent

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | The Developer opens a Ready task | Sees the implementation steps and the related document package, including the design system if the task has a UI | FR-S5-03, FR-S5-14 |
| 2 | Assign the task to the code agent | The task is worked on a separate branch; progress is visible; it can be stopped | FR-S5-04, FR-S5-05 |
| 3 | Assign a task that still has dependencies not yet accepted | The system reports that dependent tasks are not yet done | FR-S5-04 |
| 4 | Assign a defect-fix task | The definition of done includes a test reproducing the defect that records the defect code | FR-S5-16 |
| 5 | View the agent's changes | Each commit has the task code and requirement code; there are unit tests recording the business rule code | FR-S5-06, FR-S5-07 |

### UC-15.3 Accept or return a TSK

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | View the task's check results | Sees the results of build, unit tests, integration contract, data structure, security scan, flagged items | FR-S5-08, FR-S5-09, FR-S5-10, FR-S5-11 |
| 2 | Accept the task while a unit test fails | Cannot be accepted; the main branch is unchanged | FR-S5-15 |
| 3 | Return the task with a reason | The task returns to In progress; the next run receives the reason | FR-S5-15 |
| 4 | Accept the task when all checks pass | The changes are merged into the main branch; the task moves to Accepted | FR-S5-15 |

### UC-15.4 Trace an FR to source code and create a CR from a TSK

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | From a functional requirement, open the list of source files and unit tests | Opens within at most 2 clicks | FR-S5-12 |
| 2 | From a task, create a change request on the DDD | The form is prefilled with the related code | FR-S5-13 |

### UC-15.5 Revise the plan after approval and re-review affected TSKs

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Open a revision with a reason, add a task, approve | The plan version number increases by 1; the new task is Ready; accepted tasks are unchanged | FR-S5-21 |
| 2 | Open a revision while an unapproved revision already exists | The system refuses | FR-S5-21 |
| 3 | Approve a change request on a requirement of the iteration | Related tasks not yet accepted carry the needs re-review mark and cannot be assigned | FR-S5-22 |
| 4 | Confirm the re-review | The mark is removed; the task can be assigned | FR-S5-22 |

## 14. Stage 6: test cases, SIT and UAT

### UC-16.1 Generate and approve test cases

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Generate test cases from the signed SRS | Each test case has complete information; rules with thresholds have test cases at the threshold and next to the threshold; each numeric example has a test case using exactly its values | FR-S6-01, FR-S6-02, FR-S6-03 |
| 2 | View the test cases of integrations and screens | Test cases exist for inputs, error codes, validation rules, permissions, states | FR-S6-04 |
| 3 | View the test data | The data is marked as sample data; there is no real data | FR-S6-05 |
| 4 | View the coverage matrix | Each requirement has its test case count; codes without test cases are marked | FR-S6-06 |
| 5 | View the test plan | Has the scope, environment, entry and exit criteria of SIT and UAT | FR-S6-18 |
| 6 | The Test lead approves the test case set, then edits the expected result of one test case | The edit is recorded and flagged, with a comparison against the source rule | FR-S6-19 |

### UC-16.2 Write automated scripts

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Run automated script writing when gate 5 is signed | Each automated test case has one script recording exactly its test case code | FR-S6-07 |

### UC-16.3 Run a SIT round and enter manual results

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Run a SIT round before choosing a build | The system reports that a build and environment must be chosen | FR-S6-08 |
| 2 | Choose a build and environment, run the SIT round | Each test case has a result linked to the build, with a screenshot or the request and response content; the pass rate is shown | FR-S6-08, FR-S6-21 |
| 3 | Enter a manual test case result, marking a step as failed without a comment | The system reports that a comment is required | FR-S6-09 |
| 4 | View a test case that gives different results between two runs on the same build | The test case is marked as flaky | FR-S6-17 |

### UC-16.4 Manage defects

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Create a defect from a failed test case | The defect is prefilled with the test case, requirement code, build, reproduction steps, evidence | FR-S6-10 |
| 2 | Move a defect to Deferred with a decision maker holding the gate 6 signer role and a reason | The defect moves to Deferred, with the reason and decision maker | FR-S6-11 |
| 3 | Move a defect to Awaiting retest | The test case that found the defect and the test cases with the same requirement are rerun on the build containing the fix | FR-S6-12 |
| 4 | Close a defect while the test case has not passed on the build containing the fix | The system reports that there is no passing retest result yet | FR-S6-12 |
| 5 | View the number of defects leaked from SIT to UAT | The leaked defect count matches the UAT defects whose test cases passed in SIT on the same build | FR-S6-16 |

### UC-16.5 Perform UAT

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Start a UAT session while a High severity defect is still being fixed | The system refuses, with the code of the open defect | FR-S6-20 |
| 2 | Start a UAT session when no Critical or High defect remains unclosed | Sees the list of scripts by use case written in business language; each step has an expected result and a requirement code | FR-S6-13, FR-S6-20 |
| 3 | Record Pass for every step of a script | The use case has a Pass result linked to the build | FR-S6-14, FR-S6-21 |
| 4 | Record Fail for a step with a comment | A new defect is created, prefilled with the use case, step, requirement code, build, comment | FR-S6-14 |

### UC-16.6 Prepare the acceptance record

| No. | Description | Expected result | FR |
|---|---|---|---|
| 1 | Prepare the acceptance record | The record has 5 sections: scope, build, results by use case, open defects and decisions, conclusion | FR-S6-15 |
| 2 | Export the record to DOCX in both languages | There are 2 DOCX files | FR-S6-15 |

## Change log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 02/12/2026 | Entire document | Drafted the first version from the signed SRS set | Opening the test design part of stage 6 (BR-COR-25) | 0.1 |
