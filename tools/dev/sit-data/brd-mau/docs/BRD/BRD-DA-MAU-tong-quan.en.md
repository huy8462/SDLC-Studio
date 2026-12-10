---
sdlc: 1
id: BRD-DA-MAU
type: BRD
stage: 1
title: Overview BRD of the sample banking project
language: en
version: "0.2"
translationOf: BRD-DA-MAU
---
# Overview BRD of the sample banking project

## Change log

<!-- sdlc:changelog -->
| Old version | Date | Location | Description | Reason | New version |
|---|---|---|---|---|---|
| (none) | 28/11/2026 | Whole document | First draft | Project start | 0.1 |
| 0.1 | 29/11/2026 | Sections 2, 4 | Added BO-02 and BRQ-03 | Product owner added an objective | 0.2 |

## 1. Executive summary

The sample bank needs a tool that helps project teams reconcile documents across stages. According to the survey, project teams spend [[SL-1]] of their time reconciling documents.

## 2. Business objectives

<!-- sdlc:table declares=BO -->
| Code | Objective | Metric | Baseline | Threshold |
|---|---|---|---|---|
| BO-01 | Reduce document reconciliation time | Share of time spent reconciling | 35 percent | 30 percent lower after 6 months |
| BO-02 | Every requirement traces to a test case | Share of requirements with a test case | Not available | Set after 3 months of operation from first-month data |

## 3. Scope

### 3.1. In scope

- Managing BRD and SRS documents of the project.
- Traceability matrix from requirements to test cases.

### 3.2. Out of scope

- Integration with the core banking system.

## 4. High-level business requirements

<!-- sdlc:table declares=BRQ -->
| Code | Requirement | BO | Priority | Phase | Parent |
|---|---|---|---|---|---|
| BRQ-01 | Store documents by stage | BO-01 | Must | 1 | |
| BRQ-02 | Look up traceability by requirement code | BO-02 | Should | 1 | |
| BRQ-03 | Export the traceability matrix | BO-02 | Could | 2 | |

## 5. Open items

Open items are recorded in the stage 1 open item list.
