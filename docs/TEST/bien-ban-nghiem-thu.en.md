---
sdlc: 1
id: TEST-NGHIEM-THU
type: TEST
stage: 6
title: Acceptance Report
language: en
version: "0.1"
template: acceptance@1
build: 0.1.0-p3.ea1f78b
translationOf: TEST-NGHIEM-THU
sourceHashes:
  "1": a4c36baa0fc5414fa7710ed1873ff9c28d8fa5e91b6ae436e123bbe347a7bf7c
  "2": 3620cda7ecb418f1fab4f644493824d8b20ad6c254a27e4e482edb6486bdfab0
  bang-ghi-nhan-thay-doi: 19b2ba97708003afe7db3f29831ff1981b5057852c803939bd1014cb5ad79c6d
---
# Acceptance Report

## Change Log

<!-- sdlc:changelog -->
| Old version | Change date | Changed location | Change description | Change reason | New version |
|---|---|---|---|---|---|
| (none) | 02/12/2026 | Entire document | Prepared from SIT and UAT results | Acceptance of build 0.1.0-p3.ea1f78b | 0.1 |

## 1. Scope

Round: phase 3.

- UC: UC-1.1, UC-1.2, UC-1.3, UC-1.4, UC-2.1, UC-2.2, UC-2.3, UC-2.4, UC-3.1, UC-3.2, UC-3.3, UC-4.1, UC-4.2, UC-4.3, UC-4.4, UC-5.1, UC-5.2, UC-5.3, UC-6.1, UC-6.2, UC-6.3, UC-7.1, UC-7.2, UC-7.3, UC-7.4, UC-8.1, UC-11.1, UC-11.2, UC-11.3, UC-11.4, UC-11.5, UC-12.1, UC-12.2, UC-12.3, UC-12.4, UC-12.5, UC-13.1, UC-13.2, UC-13.3, UC-13.4, UC-13.5, UC-14.1, UC-14.2, UC-14.3, UC-14.4, UC-14.5, UC-15.1, UC-15.2, UC-15.3, UC-15.4, UC-15.5, UC-16.1, UC-16.2, UC-16.3, UC-16.4, UC-16.5, UC-16.6
- FR: FR-AIC-01, FR-AIC-02, FR-AIC-03, FR-AIC-04, FR-AIC-05, FR-AIC-06, FR-AIC-07, FR-AIC-08, FR-AIC-09, FR-AIC-10, FR-CHG-01, FR-CHG-02, FR-CHG-03, FR-CHG-04, FR-CHG-05, FR-CHG-06, FR-CHG-07, FR-CHG-08, FR-CHG-09, FR-DOC-02, FR-DOC-03, FR-DOC-05, FR-DOC-06, FR-DOC-08, FR-DOC-09, FR-EVL-01, FR-EVL-02, FR-EVL-03, FR-EVL-04, FR-GAT-03, FR-GAT-04, FR-GAT-05, FR-GAT-06, FR-GAT-07, FR-GAT-08, FR-GAT-09, FR-GAT-10, FR-GAT-11, FR-GAT-12, FR-GAT-13, FR-GAT-14, FR-GAT-15, FR-GAT-16, FR-GAT-17, FR-PRJ-01, FR-PRJ-02, FR-PRJ-03, FR-PRJ-04, FR-PRJ-05, FR-PRJ-06, FR-PRJ-07, FR-PRJ-08, FR-PRJ-09, FR-PUB-01, FR-PUB-02, FR-PUB-03, FR-PUB-04, FR-PUB-05, FR-PUB-06, FR-PUB-07, FR-PUB-08, FR-PUB-09, FR-PUB-10, FR-S1-01, FR-S1-02, FR-S1-03, FR-S1-04, FR-S1-05, FR-S1-06, FR-S1-07, FR-S1-08, FR-S1-09, FR-S1-10, FR-S1-11, FR-S1-12, FR-S1-13, FR-S1-14, FR-S1-15, FR-S1-16, FR-S2-01, FR-S2-02, FR-S2-03, FR-S2-04, FR-S2-05, FR-S2-06, FR-S2-07, FR-S2-08, FR-S2-09, FR-S2-10, FR-S2-11, FR-S2-12, FR-S2-13, FR-S2-14, FR-S2-15, FR-S2-16, FR-S3-01, FR-S3-02, FR-S3-03, FR-S3-04, FR-S3-05, FR-S3-06, FR-S3-07, FR-S3-08, FR-S3-09, FR-S3-10, FR-S3-11, FR-S3-12, FR-S3-13, FR-S3-14, FR-S4-01, FR-S4-02, FR-S4-03, FR-S4-04, FR-S4-05, FR-S4-06, FR-S4-07, FR-S4-08, FR-S4-09, FR-S4-10, FR-S4-11, FR-S4-12, FR-S4-13, FR-S5-01, FR-S5-02, FR-S5-03, FR-S5-04, FR-S5-05, FR-S5-06, FR-S5-07, FR-S5-08, FR-S5-09, FR-S5-10, FR-S5-11, FR-S5-12, FR-S5-13, FR-S5-14, FR-S5-15, FR-S5-16, FR-S5-17, FR-S5-18, FR-S5-19, FR-S5-20, FR-S5-21, FR-S5-22, FR-S5-23, FR-S6-01, FR-S6-02, FR-S6-03, FR-S6-04, FR-S6-05, FR-S6-06, FR-S6-07, FR-S6-08, FR-S6-09, FR-S6-10, FR-S6-11, FR-S6-12, FR-S6-13, FR-S6-14, FR-S6-15, FR-S6-16, FR-S6-17, FR-S6-18, FR-S6-19, FR-S6-20, FR-S6-21, FR-TRC-01, FR-TRC-02, FR-TRC-03, FR-TRC-04, FR-TRC-05, FR-TRC-06, FR-TRC-07, FR-TRC-08

SIT pass rate on the build: 1.2% (1 of 78 TCs run).

Defects leaked from SIT to UAT: 0.

## 2. Build

Build under acceptance: `0.1.0-p3.ea1f78b`.

| Run | Environment | Run by | Started | Finished | TC count |
|---|---|---|---|---|---|
| SIT-001 | sit-studio | huy | 2026-12-02T04:34:17Z | 2026-12-02T04:43:13Z | 650 |
| SIT-002 | sit-studio | huy | 2026-12-02T04:47:31Z | 2026-12-02T04:47:31Z | 3 |
| SIT-003 | sit-studio | huy | 2026-12-02T04:48:10Z | 2026-12-02T04:48:10Z | 3 |
