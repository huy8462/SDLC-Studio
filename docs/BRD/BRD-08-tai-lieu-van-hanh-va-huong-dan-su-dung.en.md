---
sdlc: 1
id: BRD-08
type: BRD
stage: 1
title: "BRD-08. Stage 8: operations documentation and user guide"
language: en
version: "1.1"
parent: BRD-SDLC-STUDIO
translationOf: BRD-08
sourceHashes:
  "1": 5d022336b6d7cc4d24e4823e11f70d620490655bb92b2c96e8c5d8f2cba2bbfa
  "2": 856f4c603355e61dc09a8ce1649c04c64ab1a0f138a05b806f9d1942943ba0d2
  "3": eb7d73a745a5e5eed182ae3fe88b037a7420633d48c09949a7465b874621ba20
  "4": d304dfdb19aedbf01d42780a05b9122fc9dbc1247235e318ca51435e265d2be6
  "5": 089a676867a69931dc96bc93a781d4ebeb94ac97e47566f099bab4ade05d1ebf
  "6": 03c59fca3a2005e20d39f9f6883ca4047bd9a8946a4b31dee50fef3f97c6f24a
  "7": 6f610419dcda563138dbb0e6ca815621429c0ecd2c8385b3dba0846374d60cff
  "8": efe8c04eb3fe9ad5be59c97562f77b33ca9e811430058edac81c6a182a4ede80
  "9": 0c6907f3ed2a3a5575c1aecfbcc20800fbe55b8584567cadee32ddb8e19aaf8f
  "10": 7c3f897687123717660a3ad46f6391ad5477c2c39ee2b4279aeb7d698d39a99f
  bang-ghi-nhan-thay-doi: 02a83371dcf0651aad32f1a9fa7b00311e396c712c2a329767e4bae6c9b56d5d
---
# BRD-08. Stage 8: operations documentation and user guide

| Attribute | Value |
|---|---|
| Document code | BRD-08 |
| Version | 1.1 |
| Status | Approved. The product owner signed off on 29/11/2026 |
| Date created | 28/11/2026 |
| Parent document | [Overview BRD](BRD-SDLC-Studio-tong-quan.vi.md) version 1.0; [BRD-00](BRD-00-loi-va-nen-tang-web.vi.md) version 1.0 |
| Source requirements | BRQ-S8-01 to BRQ-S8-03 |
| Related objectives | BO-01, BO-02, BO-03, BO-04 |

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

Stage 8 produces two document sets for two groups of readers: operations documentation for the operations team, and a user guide for end users. The survey showed that this is the largest gap in existing tools.

In scope: runbooks, incident handling procedures, release notes, a user guide organized by screen and by task, screenshots from the released build, gate 8.

Out of scope: monitoring and alerting systems; incident management tools; video training materials; in-product embedded help.

Stage 8 documents are written in parallel with stage 7 and must be Signed before go-live is considered complete: the "operations documentation" item in the go-live checklist (BRQ-S7-20) takes its state from gate 8.

## 2. Participants

| Role | Work in the stage |
|---|---|
| Operations | Reviews and signs the operations documentation; trial-runs the runbook steps |
| Training, business unit | Reviews and signs the user guide |
| Documentation writer | Directs the agents, edits |
| Operations documentation agent | Writes runbooks, incident procedures, release notes |
| User guide agent | Writes the user guide, takes screenshots from the build |
| Review agent | Reviews in a separate session |

## 3. Inputs and outputs

| Type | Name | Notes |
|---|---|---|
| Input | SRS in the Signed state | SCR, UC, ERR, permissions |
| Input | TSD, infrastructure description | Components, configuration, dependencies |
| Input | List of alerts and monitoring metrics | Declared by operations, or taken from the monitoring configuration in the repo |
| Input | Build of the release; REL record | For taking screenshots and writing release notes |
| Output | Operations documentation | Generates OPS codes |
| Output | User guide | Generates UG codes; DOCX and HTML |
| Output | Release notes | Per REL |

## 4. Business process

1. The agent writes the operations documentation from the TSD and the infrastructure description: system overview, start and stop, backup and restore, deployment and rollback, periodic jobs, list of alerts with handling steps.
2. Operations trial-runs the steps of each runbook entry on a non-production environment and records the result.
3. The agent writes the user guide per UC and per SCR: purpose, conditions, steps, error messages and how to resolve them.
4. The system opens the build of the release, walks through each screen with sample data and takes a screenshot for each step of the guide.
5. The agent writes the release notes from the list of FRs and DEFs in the REL record, in the users' language.
6. Submission to gate 8 follows process 4.1 of BRD-00.
7. In later releases, the system determines which entries must be updated from the list of changed SCRs, FRs and CMPs, and retakes the screenshots of the changed screens.

## 5. Detailed business requirements

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | Parent | Priority | Phase |
|---|---|---|---|---|
| BRQ-S8-11 | The operations documentation contains the sections: overview and deployment diagram, start and stop, configuration, backup and restore, deployment and rollback, periodic jobs, monitoring and alerting, contacts and escalation | BRQ-S8-01 | Mandatory | 4 |
| BRQ-S8-12 | Each runbook entry has an OPS code, applicability conditions, numbered steps, the expected result of each step, and a fallback step on failure | BRQ-S8-01 | Mandatory | 4 |
| BRQ-S8-13 | Each alert in the alert list has an OPS entry recording: meaning, level, how to check, handling steps, when to escalate | BRQ-S8-01 | Mandatory | 4 |
| BRQ-S8-14 | Users record the trial-run result of each runbook entry: performer, date, environment, pass or fail | BRQ-S8-03 | Mandatory | 4 |
| BRQ-S8-15 | Each ERR error code shown to end users has an entry in the user guide recording the cause and how to resolve it | BRQ-S8-02 | Mandatory | 4 |
| BRQ-S8-16 | The user guide is organized by user task (by UC); each entry has a UG code and links to the related SCRs and FRs | BRQ-S8-02 | Mandatory | 4 |
| BRQ-S8-17 | The user guide is split by the user roles stated in the permissions section of the SRS | BRQ-S8-02 | Should have | 4 |
| BRQ-S8-18 | The system automatically takes screenshots from the build of the release using sample data; each screenshot records the SCR code and the build code | BRQ-S8-02 | Mandatory | 4 |
| BRQ-S8-19 | Screenshots in the user guide have areas of attention highlighted and are numbered by step | BRQ-S8-02 | Should have | 4 |
| BRQ-S8-20 | The system writes release notes for each REL containing: new features by FR, fixed defects by DEF, changes affecting users, known issues | BRQ-S8-01 | Mandatory | 4 |
| BRQ-S8-21 | When there is a new release, the system lists the OPS and UG entries that must be updated according to the list of changed SCRs, FRs and CMPs, and retakes the screenshots of the changed SCRs | BRQ-S8-03 | Mandatory | 4 |
| BRQ-S8-22 | The user guide is exported to HTML for viewing on the web and to DOCX for printing, in two languages; screenshots exist in both interface languages if the product has two languages | BRQ-S8-02 | Mandatory | 4 |

## 6. Business rules

<!-- sdlc:table declares=BR -->
| Code | Rule | Condition, handling | Result, notes |
|---|---|---|---|
| BR-S8-01 | Screen coverage | WHEN an SCR of the release is not linked from any UG entry THEN CHK-S8-01 fails. EXCEPTION: the SCR is marked as an internal screen not intended for end users | |
| BR-S8-02 | Alert coverage | WHEN an alert in the alert list has no OPS entry THEN CHK-S8-03 fails | |
| BR-S8-03 | Screenshot from the right build | WHEN the build code of a screenshot differs from the build code of the release, and the screenshot's SCR is in the list of changed SCRs THEN CHK-S8-04 fails | Screenshots of unchanged SCRs are kept |
| BR-S8-04 | Data in screenshots | WHEN taking screenshots THEN only sample data is used; no screenshots are taken from an environment with real data | Per NFR-02 of the overview BRD |
| BR-S8-05 | Runbook trial-run | WHEN an OPS entry of the operation type has no passed trial-run result on this release, or on an earlier release where the entry is unchanged THEN CHK-S8-05 fails | |
| BR-S8-06 | Guide matches requirements | WHEN a UG entry describes behavior that no FR states THEN the entry is flagged for the signer | Flag type, assessed by the review agent |

## 7. Gate 8

In addition to the shared checks CHK-COR-01 to CHK-COR-11:

<!-- sdlc:table declares=CHK -->
| Code | Check | Type |
|---|---|---|
| CHK-S8-01 | Every SCR intended for end users has at least one UG entry | Blocking |
| CHK-S8-02 | Every ERR shown to end users has an entry in the user guide | Blocking |
| CHK-S8-03 | Every alert has an OPS entry with handling steps | Blocking |
| CHK-S8-04 | Screenshots of every changed SCR are taken from the build of the release | Blocking |
| CHK-S8-05 | Every OPS entry of the operation type has a passed trial-run result | Blocking |
| CHK-S8-06 | The release notes list all FRs and DEFs of the REL record | Blocking |
| CHK-S8-07 | The operations documentation has all the sections in BRQ-S8-11 | Blocking |
| CHK-S8-08 | UG entries describing behavior not in any FR (BR-S8-06) | Flag |
| CHK-S8-09 | Steps in the guide that do not match the accompanying screenshot (the review agent inspects the screenshots) | Flag |
| CHK-S8-10 | Number of OPS and UG entries; number of screenshots; number of entries updated since the previous release | Statistics |

Signers: operations signs the operations documentation; training or the business unit signs the user guide.

## 8. Required screens

Table of contents and editor for the operations documentation; alert list and handling entries; runbook trial-run recording; table of contents and editor for the user guide; screenshot library by SCR and build; release notes by REL; list of entries to update by release; gate 8.

## 9. Acceptance criteria

1. Every SCR intended for end users of the sample project has a UG entry with screenshots from the build of the release.
2. A person who has not used the product completes a UC of the sample project by reading only the user guide.
3. A person follows the OPS entry "deployment and rollback" on a test environment without needing to ask further questions.
4. With 1 SCR missing a UG entry, 1 alert missing handling steps and 1 screenshot of a changed SCR taken from an old build, gate 8 blocks with exactly 3 violations.
5. After a release that changes 1 SCR, the system lists exactly the UG entries that must be updated and retakes exactly the screenshots of that SCR.

## 10. Assumptions, risks and specific open items

| Type | Content |
|---|---|
| Assumption | The build can run in an environment with sample data so that the system can take screenshots automatically |
| Consequence of decision 14 | Because the sample project is SDLC Studio, the installation guide and the user guide of SDLC Studio itself are products of this stage, and also serve as documentation for the open-source community |
| Risk | A runbook written by an agent states commands that do not match the real environment. Mitigation: BR-S8-05 requires a trial run before signing |
| Risk | The user guide describes behavior according to the SRS while the real product differs. Mitigation: screenshots are taken from the build; CHK-S8-09 compares steps with screenshots |
| Open item 08-1 | Where the alert list comes from when the project has no monitoring system yet. Recommendation: users declare it manually on the web |
| Open item 08-2 | Whether the user guide needs an in-product embedded help version. Recommendation: not in phase 4 |
| Open item 08-3 | Whether a "frequently asked questions" section generated from the defect log and UAT comments is needed. Recommendation: Optional |
