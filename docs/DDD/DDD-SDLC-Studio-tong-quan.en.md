---
sdlc: 1
id: DDD-SDLC-STUDIO
type: DDD
stage: 3
title: DDD of the SDLC Studio project. Overview
language: en
version: "0.8"
translationOf: DDD-SDLC-STUDIO
sourceHashes:
  "1": 21d862e155cd992c45b856f06bcc432e1cc45f41d97af9d57cc407d73413b66e
  "2": 8f58295b79fae4e4134feb143b9da24b3f682af765c80eec522e1cdaf6c0b1a6
  "3": c51db0bd5d5000fc3e01b82bdf201934a5ef0f0468e94f2de671d466511251a0
  "4": f752a50afcbd205400174cc9c139b0c2c5aab42b0aaee4f1faaaf16f44c3b1d3
  "5": 5b35bad91964a034bb53210795c0f43099a94df93658e8c7455d94b128c27211
  "6": ddab4cefab68ee641655834eefa0c1796858bb01ff349188df464b844f097049
  "7": 616561027f6762d6bb8f4e680326734f7722d167cdae2e6f66fd7413d390d17c
  "8": b3dbfe75bbf2aa3ce1c37f47a7a315ea1e46a9033733f0be363e02bdef72f232
  "9": 8e6c1fadef8955d2ddfd77b4e281a7348f46ea6054828df5bac8fd4b1e9fc7fd
  "10": e1f274e154cc8a2958d8f1ffd9915b6995ce1996252676211bccf590b6a5845a
  "11": 9b5350b4f4a5797444640eb1912ce009e28e319a269d7083da65a98d2a3ec15f
  "12": 14bf7cd8372d2d7bbe68cdcf8a78aaa348eeb0b0237952aa47b228bb5cbdf168
  "13": 144e21113fbcb98a5727af3141edbecc24a4098b174dc9e625d85cbfc2339b24
  bang-ghi-nhan-thay-doi: c9beec2ed4eafe6af02acf4139d6932780677805146e5dc53ee9a3e1759fffef
---
# DDD of the SDLC Studio project. Overview

Detail Design Document

| Attribute | Value |
|---|---|
| Document code | DDD-SDLC-STUDIO |
| Version | 0.8 |
| Status | Version 0.1 signed on 29/11/2026. Version 0.2 updates the counts per change request no. 3; the product owner signed the changed part on 29/11/2026. Version 0.3 per change request no. 4 (the five proposals of stage 4), approved by the product owner on 29/11/2026. Version 0.4 per change request no. 6 (results of the Phase 0 risk tests), approved by the product owner on 29/11/2026. Version 0.5 per change request no. 7 (results of the trial run of `sdlc migrate`, `sdlc check` at milestone M0.2), approved by the product owner on 29/11/2026. Version 0.6 per change request no. 9 (results of TSK-013, TSK-014), approved by the product owner on 29/11/2026. Version 0.7 per change request no. 10 (results of TSK-015 to TSK-018), approved by the product owner on 29/11/2026 |
| Date created | 29/11/2026 |
| Product owner | Huy |
| Author | Claude, at the request of the product owner |
| Input documents | [TSD SDLC Studio](../TSD/TSD-SDLC-Studio.vi.md) version 0.2; [ADR log](../TSD/TSD-ADR.vi.md); the SRS set signed on 28/11/2026 |
| Child documents | [DDD-00](DDD-00-loi-va-nen-tang-web.vi.md) to [DDD-08](DDD-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md); [openapi.yaml](api/openapi.yaml); [integrations.yaml](api/integrations.yaml) |

## Change log

<!-- sdlc:changelog -->
| Old version | Date of change | Location of change | Description of change | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 29/11/2026 | Whole document | First draft prepared | The product owner signed the SRS set and requested the TSD and DDD | 0.1 |
| 0.1 | 29/11/2026 | Section 1.2 | Change request no. 3: DDD-05 moves to version 0.2, adding the sequence diagram of UC-15.5; the total number of sequence diagrams rises from 67 to 68. The shared conventions are unchanged | SRS-05 version 0.2 | 0.2 |
| 0.2 | 29/11/2026 | Section 7 (response codes, static files), section 8 | The web UI shows ERR-PRJ-06 when data cannot be loaded; error messages are compared with the SRS after removing the trailing ", kèm …" part; the prototype frame allows local code to run; DDD-00 and DDD-04 move to version 0.2 | Change request no. 4: the five proposals of stage 4 that the product owner approved when signing stage 4 on 29/11/2026 | 0.3 |
| 0.3 | 29/11/2026 | Section 4.5 (step 3); DDD-00 moves to version 0.3 | An atomic write by overwrite-rename must retry when the operating system refuses because the file is open | Change request no. 6; test TSK-004 on the product owner's machine | 0.4 |
| 0.4 | 29/11/2026 | Section 2.2 (file naming, directories outside the document type registry); section 3.5 (code ranges); section 3.9 (`sdlc migrate`); DDD-00 moves to version 0.4 | Existing files keep their old names with a language suffix added; `docs/PLAN`, `docs/CR` are outside the index in Phase 0; a code range expands only to declared codes; `sdlc migrate` picks the document of the earliest stage as the declaration place and fixes the targets of links to renamed files | Change request no. 7; trial run of TSK-012 on a copy of the SDLC Studio repo | 0.5 |
| 0.5 | 29/11/2026 | Section 4.5 (`commit` accepts `appends`); DDD-00 moves to version 0.5 | The `commit` function also accepts text appended to the end of files, read and written while holding the write lock, used for audit lines; an operation that changes nothing produces no commit | Change request no. 9: results of TSK-013, TSK-014 | 0.6 |
| 0.6 | 29/11/2026 | Section 4.1 (dependency rules); section 4.8; DDD-00 moves to version 0.6 | `cli` may import `server` so that the `sdlc serve` command starts CMP-15; a `schemaVersion` newer than the installation returns SYS-08 as soon as it is read, a file with the wrong schema returns SYS-01 | Change request no. 10: results of TSK-015 to TSK-018 | 0.7 |
| 0.7 | 29/11/2026 | Section 7 (static files row) | Add a CSP exception for the diagram frame page | Change request no. 12: results of TSK-022 to TSK-033 (Phase 0) | 0.8 |

## 1. Purpose, scope and how to read

### 1.1. Purpose

The DDD set states the design in enough detail for stage 5 to split it into TSKs and write code without reopening architecture decisions. This document states the conventions shared by all 28 components. DDD-00 designs the core and web platform (CMP-01 to CMP-20). DDD-01 to DDD-08 design the eight stage packs (CMP-21 to CMP-28).

### 1.2. Layout of the DDD set

| Document | Components | Source SRS | Number of UCs with a sequence diagram |
|---|---|---|---|
| DDD overview (this document) | Shared conventions of all CMPs | SRS overview | 0 |
| [DDD-00](DDD-00-loi-va-nen-tang-web.vi.md) | CMP-01 to CMP-20 | SRS-00 | 26 |
| [DDD-01](DDD-01-nghien-cuu-thi-truong-va-brd.vi.md) | CMP-21 | SRS-01 | 5 |
| [DDD-02](DDD-02-phan-tich-nghiep-vu-va-srs.vi.md) | CMP-22 | SRS-02 | 5 |
| [DDD-03](DDD-03-danh-gia-ky-thuat-tsd-ddd.vi.md) | CMP-23 | SRS-03 | 5 |
| [DDD-04](DDD-04-thiet-ke-ui-ux-va-prototype.vi.md) | CMP-24 | SRS-04 | 5 |
| [DDD-05](DDD-05-lap-trinh.vi.md) | CMP-25 | SRS-05 | 5 |
| [DDD-06](DDD-06-kiem-thu-sit-uat.vi.md) | CMP-26 | SRS-06 | 6 |
| [DDD-07](DDD-07-ha-tang-performance-pentest-go-live.vi.md) | CMP-27 | SRS-07 | 6 |
| [DDD-08](DDD-08-tai-lieu-van-hanh-va-huong-dan-su-dung.vi.md) | CMP-28 | SRS-08 | 5 |
| [api/openapi.yaml](api/openapi.yaml) | Interface between the browser and the server; schemas of all entities | Section 7 of the SRSs | |
| [api/integrations.yaml](api/integrations.yaml) | Contracts of API-01 to API-13 | Section 8 of the SRSs | |

In total, 68 sequence diagrams for the 68 UCs of the SRS set (CHK-S3-08).

### 1.3. Generated parts

Three kinds of content repeated across many files are generated from a single source by the script `tools/tsd-ddd/gen.py`, so that tables in the text and machine-readable files do not drift apart:

| Source | Generates |
|---|---|
| `tools/tsd-ddd/spec/entities.txt` | Entity tables and relationship diagrams in section 3 of DDD-00 to DDD-08; `components.schemas` of `openapi.yaml` |
| `tools/tsd-ddd/spec/endpoints.txt` | Endpoint tables in section 6 of DDD-00 to DDD-08; `paths` of `openapi.yaml` |
| FR tables of the SRS set and the assignment rule set | [Table assigning requirements to components](../TSD/TSD-gan-yeu-cau.vi.md) |

In Markdown files, the generated part lies between the lines `<!-- GEN:...:BEGIN -->` and `<!-- GEN:...:END -->`. Do not edit this part by hand. Once SDLC Studio is good enough to use on itself, the stage 3 pack replaces this script (FR-S3-06, FR-S3-08).

### 1.4. Level of detail by phase

The architecture and data model are designed for all of Phase 0 to Phase 4. The level of detail in version 0.1 differs by the phase in which a component starts to be built:

| Starting phase | Components | Level of detail in version 0.1 |
|---|---|---|
| 0 and 1 | CMP-01 to CMP-17, CMP-21 | Enough to write code: entities, endpoints, algorithms, sequence and state diagrams, how each CHK is performed |
| 2 | CMP-18, CMP-19, CMP-20, CMP-22, CMP-23, CMP-24 | As above; agent algorithms are described at the level of inputs, outputs and write scope |
| 3 and 4 | CMP-25 to CMP-28 | Entities, endpoints, diagrams and state rules are complete; details of calls to external tools are reviewed through a CR when the phase arrives, because tool versions will change |

### 1.5. Presentation conventions

- Entity names and attribute names are written in English in `camelCase`, exactly as in the source code and in `openapi.yaml`. The accompanying Vietnamese names are taken from the glossary of the SRS overview.
- Data types in entity tables: `string`, `text` (multi-line), `integer`, `number`, `decimal` (decimal number string; floating-point numbers are not used for money), `boolean`, `datetime` (RFC 3339, UTC), `date`, `commit` (40 hexadecimal characters), `hash` (SHA-256, 64 hexadecimal characters), `code` (a code per section 4 of the SRS overview), `path` (relative path in the repo, with `/`), `url`, `enum[...]`, `list:<type>`, `ref:<entity>` (key of another entity), or the name of a nested entity.
- "Required" column: M is mandatory, O is optional.
- Diagrams are written in Mermaid. Immediately before each sequence diagram there is the directive `<!-- sdlc:diagram type=sequence ref=<mã UC> -->`; before each state diagram there is `<!-- sdlc:diagram type=state ref=<tên đối tượng> -->`. CHK-S3-08 counts these directives.
- Information status: every design choice in version 0.1 is "(proposed)" until the product owner signs.

## 2. Project repo layout and data directory

### 2.1. Principle of separating content and evidence

A project repo has two areas:

- `docs/` holds signed content: document source files and the accompanying structured data files (`_data/*.yaml`). A change in this area invalidates signatures per BR-COR-04.
- `.sdlc/` holds records and evidence written by the system: project configuration, submissions, sign-off records, CRs, run records, tool results, audit trail. A change in this area does not count as a content change (BR-COR-04).

The system is the only party that writes to `.sdlc/`. Agents have no write permission on `.sdlc/`; the agent orchestrator rejects every unit containing a file under `.sdlc/` (section 5.6 of DDD-00).

### 2.2. Directory tree in the repo

```text
<repo>/
  docs/
    BRD/  SRS/  TSD/  DDD/        tài liệu giai đoạn 1, 2, 3
    UIUX/                          giai đoạn 4: tokens.json, flows.yaml, screens.yaml, prototype/
    TEST/                          giai đoạn 6: kế hoạch, test case, kịch bản UAT, biên bản nghiệm thu; scripts/
    RELEASE/                       giai đoạn 7: mô tả hạ tầng, quy trình CI/CD, báo cáo hiệu năng và bảo mật, kế hoạch rollback
    OPS/  UG/                      giai đoạn 8: tài liệu vận hành, hướng dẫn sử dụng, release-notes/
    <LOẠI>/_data/*.yaml            dữ liệu có cấu trúc của giai đoạn, thuộc nội dung được ký
    <LOẠI>/<tên>.vi.md             bản tiếng Việt
    <LOẠI>/<tên>.en.md             bản tiếng Anh
  .sdlc/
    project/
      project.yaml                 dự án, cấu hình cổng, mô hình của tác tử, tham số
      users.yaml                   người dùng và phân vai
      tools.yaml                   cấu hình công cụ kiểm tra (giai đoạn 5, 7)
      environments.yaml            môi trường (giai đoạn 6, 7, 8)
    gates/G<n>/submissions/<seq>.yaml               lần nộp và kết quả CHK
    gates/G<n>/submissions/<seq>.review.yaml        điểm gắn cờ của tác tử review
    gates/G<n>/submissions/<seq>.resolutions.yaml   cách xử lý điểm gắn cờ
    gates/G<n>/returns/<seq>.yaml                   bản ghi trả lại
    signoffs/G<n>/<seq>-<vai trò ký>.yaml           hồ sơ ký
    cr/CR-<nn>.yaml                                 yêu cầu thay đổi
    runs/<năm>/<runId>.yaml                         bản ghi lần chạy tác tử
    stages/S<n>/...                                 hồ sơ riêng của từng giai đoạn (DDD-01 đến DDD-08)
    audit/<năm>-<tháng>.jsonl                       lưu vết, chỉ ghi thêm
    counters.yaml                                   số thứ tự đã cấp cho từng loại mã
    .gitattributes                                  "* text eol=lf" cho thư mục .sdlc
```

`.sdlc` keeps all 5 subdirectories of section 6.2 of SRS-00 and adds `stages`, `audit`, `counters.yaml`. The directory names `docs/RELEASE` and `docs/TEST` follow the proposal of SRS-00.

Document file naming rule: `<tên>.<vi|en>.md`. For documents newly created by SDLC Studio, `<tên>` is the document code in lower case, without diacritics. Existing documents (TR-01, TR-02) have no language suffix yet: the `sdlc migrate` command keeps the old name and adds the suffix, for example `SRS-00-loi-va-nen-tang-web.md` becomes `SRS-00-loi-va-nen-tang-web.vi.md`, adds the YAML front matter and directives, and fixes the targets of links to renamed files; apart from that it does not change content (section 3.9). The document code lives in the `id` field of the YAML front matter, so it does not depend on the file name.

The `docs/PLAN` and `docs/CR` directories of the SDLC Studio repo are outside the document type registry in Phase 0: files there are not indexed and `sdlc migrate` does not convert their format (it only fixes link targets). Whether to add these two directories to the registry is decided again when building the stage 5 pack and CMP-10.

### 2.3. Installation data directory

Outside every repo, per operating system user: `%APPDATA%\sdlc-studio` on Windows, `~/Library/Application Support/sdlc-studio` on macOS, `$XDG_DATA_HOME/sdlc-studio` or `~/.local/share/sdlc-studio` on Linux. The `SDLC_HOME` environment variable overrides this location.

```text
<thư mục dữ liệu>/
  config.yaml          InstallConfig: người dùng cục bộ, ngôn ngữ giao diện, sổ đăng ký dự án, kết nối Claude (không có khóa)
  cache/<projectId>/   chỉ mục đã phân tích, khóa theo mã băm blob của git; xóa được, dựng lại được
  logs/app.log         nhật ký vận hành, xoay vòng 10 tệp x 10 MB
  logs/model-calls.jsonl   nhật ký gọi mô hình (NFR-01)
  logs/audit.jsonl     lưu vết các thao tác không thuộc dự án nào (đổi kết nối Claude)
  worktrees/<projectId>/<runId>/   cây làm việc của lần chạy tác tử
  exports/<projectId>/ bản xuất; không vào repo
  serve.lock           cổng và mã tiến trình của máy chủ đang chạy
```

API keys and sample account passwords are kept in the operating system secret store (ADR-013), not in this directory.

## 3. Source file format

Implements ADR-003 and answers Open item 21.

### 3.1. File

One document in one language is one text file: Markdown per CommonMark 0.31 with the GFM table extension; UTF-8 encoding without BOM; LF line endings; the last line ends with LF. Maximum size 2 MB; a larger file is reported as ERR-TRC-01.

### 3.2. YAML front matter

The file starts with a block between two `---` lines:

```yaml
---
sdlc: 1                       # phiên bản định dạng, bắt buộc
id: SRS-03                    # mã tài liệu, duy nhất trong dự án theo từng ngôn ngữ
type: SRS                     # loại tài liệu do gói giai đoạn đăng ký
stage: 2                      # giai đoạn 1..8
title: Đánh giá kỹ thuật, TSD và DDD
language: vi                  # vi hoặc en
version: "0.2"                # M.n, luôn để trong dấu nháy
parent: SRS-TQ                # tùy chọn: mã tài liệu cha
translationOf: null           # bản dịch thì ghi language của bản gốc
sourceHashes: {}              # bản dịch: mã mục -> mã băm nội dung mục gốc lúc dịch (mục 3.8)
template: srs-detail@1        # template của gói miền dùng cho CHK-COR-05
---
```

The document status (Draft, Awaiting signature, Signed, Needs update, Invalidated) is not stored in the file. The status is a value computed from the records in `.sdlc` (section 4.2 of DDD-00). Reason: if the status were written into the file, signing would modify the signed file and invalidate the signature.

### 3.3. Sections

Each Markdown heading opens a section. The section key (`sectionId`) is the number string at the start of the heading (`4.2` for `### 4.2. Yêu cầu`). A heading without a number uses the normalized heading as its key: lower case, diacritics removed, spaces replaced by `-`. Two sections with the same key in one file is a structural error (ERR-TRC-01). The unit of editing on the web, the unit of translation and the unit of commit of the composing agent is a level-2 section (`##`) together with all its subsections.

### 3.4. Code declarations

A code is considered declared in only three places:

| Directive | Placed at | Meaning |
|---|---|---|
| `<!-- sdlc:table declares=<LOẠI> -->` | The line immediately before a table | Each data row of the table declares a code in its first column. `<LOẠI>` is the code kind prefix (BO, BRQ, FR, BR, NFR, UC, SCR, API, ERR, CHK, ADR, CMP, TC, OPS, UG and kinds added by the domain pack). The declaration region of the code is that row |
| `<!-- sdlc:item code=<MÃ> -->` | The line immediately before a heading or a block | Declares one code. The declaration region extends from the directive to the next heading of the same or higher level, or to the next `sdlc:item` directive |
| `<!-- sdlc:diagram type=<loại> ref=<mã hoặc tên> -->` | The line immediately before a `mermaid` code block | Attaches the diagram to a code or an object. `type` is one of `context`, `container`, `component`, `sequence`, `state`, `flow`, `usecase`, `er`, `screenflow` |

Secondary directive: `status=na reason="..."` on `sdlc:item`, or the string `Không áp dụng: <lý do>` in the last column of a table row, marks a code as no longer in effect (FR-DOC-06). A code no longer in effect still holds its place, is not reallocated and is not counted in the denominator of the coverage ratio (BR-COR-21).

### 3.5. References and links

Every string matching the code pattern outside the first column of a declaration table and outside directives is a reference. General code pattern:

```text
\b(BO|BRQ|FR|BR|NFR|UC|SCR|API|ERR|CHK|ADR|CMP|TSK|TC|DEF|REL|OPS|UG|CR)(-[A-Z0-9]{2,4})?-\d+(\.\d+)?\b
```

The exact format of each kind (number of digits, with or without a group) is set by the code kind registry, section 5.3 of DDD-00. A range string such as `FR-PRJ-01 đến 03` or `FR-PRJ-01 đến FR-PRJ-03` (English: `to`) is expanded into each declared code: the two codes at the ends of the range are written out, so they are always references and are checked for existence; a code between the two ends becomes a reference only when it is declared in the project. As a result, a range spanning reserved numbers (for example the SCR code range spanning the three reserved numbers noted in section 4 of the SRS overview) does not raise a CHK-COR-03 violation. Strings inside code blocks (three backticks) and inline code (one backtick) do not count as references.

Traceability links are inferred, not declared separately: each code B referenced inside the declaration region of code A creates a link from A to B. The link type (upward, downward, same layer) is computed from the layer order of the two code kinds in the code kind registry. References outside any declaration region (prose) are checked for existence (CHK-COR-03) but do not create links.

### 3.6. Three information statuses

| String in the content | Status | How it is recognized |
|---|---|---|
| (none) | Confirmed | Default |
| `(đề xuất)` or `(proposed)` | Proposed | Verbatim match, case-insensitive |
| `(chờ xác nhận, Open item <n>)` or `(to be confirmed, Open item <n>)` | To be confirmed | The number `<n>` must exist in the `open-items.yaml` file of the document type (CHK-COR-07) |

### 3.7. Change log and versions

Each document has a table placed after the `<!-- sdlc:changelog -->` directive with 6 fixed columns: old version, date of change, location of change, description of change, reason for change, new version. `version` in the YAML front matter must equal the "new version" column of the last row (CHK-COR-08).

Version increment rule (implements FR-DOC-07 in the way proposed in section 11 of the TSD): the version number increases on submission to a gate, not on signing. On the first submission after the document has content changes compared with the latest signed version, the gate engine adds a row to the table and updates `version` in the same commit before running the CHKs. Never signed: increase the `n` part (0.1 to 0.2). Change per a CR after signing: increase `n`. The product owner chooses "major version" on submission: increase `M`, reset `n` to 0. The effective version is the version of the submission that has all its signatures.

### 3.8. Bilingual documents

The original and the translation are two files with the same name, differing in the `.vi.md` and `.en.md` suffixes, with the same `id` and the same `version` (BR-COR-08). The translation records `translationOf` and `sourceHashes`: for each level-2 section, the SHA-256 hash of the normalized content of the original section (trailing whitespace removed) at the time of translation. A section of the translation is "out of date" when the current hash of the original section differs from the recorded value (FR-PUB-07). Codes, directives and diagram blocks are kept identical between the two versions; only the text is translated.

### 3.9. File reading algorithm

`parseDocument(path, bytes) -> ParsedDocument | ParseError`:

1. Decode UTF-8; if there is a BOM, a CR character, or the bytes cannot be decoded, return an error with the position.
2. Split off the YAML front matter; validate it against the schema in section 3.2 (`ajv` library). A missing required field or a wrong type returns an error with the field name.
3. Parse the Markdown into a tree (`remark-parse` and `remark-gfm` libraries), keeping the line position of each node.
4. Walk the tree in order: build the section list; for each HTML comment starting with `sdlc:`, read the directive name and the `khóa=giá trị` pairs. An unknown directive name, a missing parameter, or no table, heading or code block immediately after returns an error with the line.
5. For each declaration region, collect the declared code and the references inside it. For the rest, collect references.
6. Return: metadata, section list (key, heading, level, first line, last line, hash), declaration list, reference list, diagram list, list of information status strings.

The function does not read the disk, does not read the clock and does not depend on call order, so the same input gives the same output (NFR-11). Every error of the function is presented as ERR-TRC-01 with the file name and line.

The command `sdlc migrate <thư mục>` converts existing Markdown files to this format and creates exactly one commit:

1. Rename files without a language suffix to `<tên cũ>.vi.md` (section 2.2); add the YAML front matter from the attribute table at the top of the file; add `sdlc:changelog` before the change log table.
2. Add `sdlc:table` before each table whose first column is named "Mã" and whose first-column cells all match the same code kind. Each code has only one declaration place: files are considered in the stage order of their document type (BRD, SRS, TSD, DDD, then later types), and within the same type by path; the earliest document with a "Mã" table containing a code is the declaration place of that code. A table whose codes all already have a declaration place is a lookup table and does not receive a directive; the codes in it are still references and are checked for existence. A table that repeats only some of its codes still receives the directive, and the repeated codes are reported by CHK-COR-02 until the content is fixed.
3. Change the targets of Markdown links pointing to renamed files to the new names, in every Markdown file of the repo, including files whose format is not converted (README, `docs/PLAN`, `docs/CR`, files outside `docs/`). Only the file name part of the target changes; the link text, the anchor after `#` and links inside code blocks are kept unchanged.
4. Print the list of skipped files with reasons, the number of links fixed in each file, and the list of tables it is unsure about (including the lookup tables of step 2 and partially repeated tables) for the user to decide.

Apart from the YAML front matter, directive lines and link targets in step 3, the command does not modify content. Running it a second time changes nothing.

## 4. Source code layout and core conventions

### 4.1. Packages

```text
packages/
  core/            thư viện lõi, không phụ thuộc web
    docstore/ git/ trace/ gate/ project/ agent/ claude/ publish/ i18n/ change/ report/ eval/
    install/ audit/ tools/ browser/ http/
    kernel/        kiểu dùng chung: Result, AppError, Clock, Actor, sổ đăng ký
  stages/s1 ... s8 gói giai đoạn, phụ thuộc core
  server/          Fastify: ánh xạ điểm cuối sang lời gọi lõi
  web/             React
  cli/             lệnh sdlc
packs/default/     gói miền mặc định: template, glossary.yaml, vague-words.yaml, pack.yaml
evals/             bộ đề đánh giá của chính SDLC Studio
```

Dependency rules, checked with `eslint-plugin-boundaries` in CI: `core` does not import from `stages`, `server`, `web`, `cli`; `stages/*` imports only from `core`; a stage pack does not import from another stage pack; `server` and `cli` import from `core` and `stages`; `cli` additionally imports `server`, only so that the `sdlc serve` command starts CMP-15, while `server` does not import `cli`; `web` imports only data types generated from `openapi.yaml`.

### 4.2. Result and error types

Core business functions return `Result<T, AppError>` and do not throw exceptions for business errors.

```ts
type AppError = {
  code: string;            // "ERR-GAT-04" hoặc "SYS-03"
  params: Record<string, string | number>;  // dữ liệu điền vào thông báo: số cổng, mã CR, tên tệp
  cause?: unknown;         // chỉ ghi vào nhật ký vận hành, không trả cho trình duyệt
};
```

User messages are not in the core code. The shell layer (web server, command line) looks up `code` in the message table of the UI language (section 8) and fills in `params`. Unexpected exceptions are caught in the shell layer, written to the operations log and returned as `SYS-01`.

Technical codes outside the ERR set of the SRS:

| Code | Condition | HTTP |
|---|---|---|
| SYS-01 | Unexpected error | 500 |
| SYS-02 | Request data does not match the `openapi.yaml` schema | 400 |
| SYS-03 | Object not found by key | 404 |
| SYS-04 | No session or session expired | 401 |
| SYS-05 | Host or Origin header not in the allowed list | 403 |
| SYS-06 | Repo has been write-locked for more than 30 seconds | 503 |
| SYS-07 | A mandatory external tool (git, Claude Code) is missing or has the wrong version | 503 |
| SYS-08 | The schema version of `.sdlc` is newer than the installation | 409 |

### 4.3. Actor and permission checks

Every business function that writes takes as its first parameter `Actor = { userId, displayName, email, roles, signRoles }` of the project being operated on. The first line of the function calls `authorize(actor, action, resource)` of CMP-05; if it fails, it returns ERR-PRJ-05. The permission table is in section 5.5 of DDD-00. The shell layer does not check permissions itself, so that the web and the command line give the same result (FR-PRJ-07).

### 4.4. Clock and key generation

The core gets time through the `Clock.now()` interface and generates keys through `Ids`; tests replace them with fakes. Time is stored as RFC 3339 in UTC, rounded to the second. The UI displays it in the browser's time zone.

### 4.5. Writing to the repo

Every write operation goes through one function of CMP-02: `commit(repo, {files, deletes, appends, message, trailers, author})`. `appends` is text appended to the end of files (audit lines of section 9), read and written in step 3 while holding the lock, so that two operations close together do not erase each other's lines; when `files` and `deletes` change nothing compared with the branch head, the appended part is also dropped and no commit is made (change request no. 9). Sequence:

1. Acquire the repo write lock: the file `<repo>/.git/sdlc.lock` created with the exclusive flag, recording the process ID and time. A lock older than 60 seconds whose process no longer exists is removed. Wait at most 30 seconds, then return SYS-06.
2. Check the main working tree: if a file about to be written has uncommitted changes made from outside, return ERR-DOC-02.
3. Write each file to a temporary file in the same directory, then rename over the target (atomic write). On Windows, renaming over a file that another process has open (even open only for reading) is refused with `EPERM`, `EBUSY` or `EACCES`; in that case retry every 50 ms, for at most 5 seconds. When the time runs out, delete the temporary file and treat it as a write error of this step. SDLC Studio processes do not keep a file open longer than one read (change request no. 6).
4. `git add` exactly those files and `git commit` with the actor as author and "SDLC Studio" as committer.
5. If step 3 or 4 fails: `git checkout -- <các tệp>` to return the working tree to the branch head commit; return ERR-PRJ-04.
6. Release the lock.

One call creates exactly one commit (NFR-12). The commit message has machine-readable trailer lines: `Sdlc-Action` (operation name), `Sdlc-Run`, `Sdlc-Cr`, `Sdlc-Task`, `Sdlc-Gate` where applicable. The system does not call `push`, `rebase`, `commit --amend`, `reset` on the main branch.

### 4.6. Status is a computed value

The status of documents, gates, CRs and the validity of sign-off records is not stored. They are pure functions of three inputs: the record files in `.sdlc` at the branch head commit, the git history of the files in `docs/`, and the project configuration. Consequence: there is no status data that can drift from reality; when a user edits files in an external editor and commits by hand, the next read already reflects it correctly (FR-GAT-16). The computing functions are in section 4 of DDD-00. Results are cached by the branch head commit ID.

### 4.7. Index and cache

CMP-03 builds an in-memory index for a commit: code table, reference table, link table. The parse result of each file is cached on disk by the git blob hash, so after a save only the changed file is parsed again. The cache can be deleted at any time. Targets measured in Phase 0: a full rebuild with 5,000 codes in at most 10 seconds, and after a save in at most 2 seconds on the reference machine (NFR-10).

### 4.8. Backward compatibility of `.sdlc`

`project.yaml` records `schemaVersion`. When a newer installation reads a repo with an older `schemaVersion`, the `sdlc migrate` command runs the conversion steps in order and creates one commit per step. When an older installation reads a newer repo, reading `project.yaml` already returns SYS-08 because the old installation cannot understand the new file; therefore every write operation is refused with SYS-08. A `.sdlc` file with the wrong schema returns SYS-01 with the file name, the path to the wrong field and the reason.

## 5. Stage pack registration interface

Each stage pack exports a `StagePack` object. The core loads the 8 packs at startup from a fixed list in `packages/core/kernel/stages.ts`.

```ts
interface StagePack {
  stage: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  documentTypes: DocumentType[];     // phần 1
  agents: AgentDefinition[];         // phần 2
  checks: CheckDefinition[];         // phần 3
  services: (core: CoreApi) => StageServices;   // phần 4
  routes: RouteDefinition[];         // phần 5
  screens: ScreenDefinition[];       // phần 6
  codeKinds?: CodeKind[];            // loại mã mà gói thêm vào sổ loại mã
  layers?: LayerResponsibility[];    // tầng truy vết mà cổng của giai đoạn chịu trách nhiệm (CHK-COR-04)
}
```

| Part | Content | Used by the core to |
|---|---|---|
| 1. `documentTypes` | Type name, directory in `docs/`, default template, accompanying `_data` files, which part of the stage the document belongs to (stage 6 has two parts) | List the documents of the gate; check CHK-COR-05; compute the comparison scope of BR-COR-04 |
| 2. `agents` | Agent type (`compose`, `review` and specific types), skill path, input files, writable directories, allowed tools, commit unit (`section`, `component`, `document`, `task`), preconditions before running | Let the agent orchestrator set up sessions, check write scope, commit each unit |
| 3. `checks` | CHK code, kind, gate, check function, external data to collect beforehand | Fill the CHK registry of the gate engine |
| 4. `services` | Functions reading and writing the stage's own data, receiving `CoreApi` to call the document store, git gateway, index | Serve as the target of the pack's endpoints and CHKs |
| 5. `routes` | Specific HTTP endpoints, prefix `/projects/{projectId}/s<n>/`, with an `operationId` matching `openapi.yaml` | Let the web server register them; contract-test them against `openapi.yaml` |
| 6. `screens` | SCR code, UI path, lazily loaded React component, required permission | Let the web UI build the stage menu |

`CoreApi` is the set of public functions of CMP-01 to CMP-20. A stage pack does not read or write `.sdlc` directly outside its own `.sdlc/stages/S<n>/` directory and does not call git outside `CoreApi`. Agent skills are in `packages/stages/s<n>/skills/<loại>/SKILL.md`; their content contains no model name and no connection method (FR-AIC-11), checked by a unit test that scans the skill directory for the strings `claude-` and `api key`.

## 6. Deterministic check framework (CHK)

Implements ADR-011.

### 6.1. Definition of a CHK

```ts
interface CheckDefinition {
  code: string;                         // "CHK-S3-01"
  kind: (gate: number) => 'block' | 'flag' | 'stat';   // CHK-COR-09 đổi loại theo cổng
  gates: number[] | 'all';
  needs?: CollectedKind[];              // dữ liệu ngoài phải có sẵn: 'link-check', 'a11y', 'task-checks', ...
  run: (snap: Snapshot, ctx: CheckContext) => CheckOutput;
}
type CheckOutput = { violations: Violation[]; value?: string };
```

`Snapshot` is a read-only image of the repo at a commit: parsed files, index, `_data` files, records in `.sdlc`. `CheckContext` holds the project configuration, the current phase, the domain pack and the gate number. The `run` function is a pure function: it does not read the disk, call the network, call a model or read the clock. When "the current time" is needed (data age in BR-S1-05), the value used is the commit time of the `Snapshot`.

Result: a Blocking or Flagging CHK passes when `violations` is empty. A Statistic CHK always has `outcome` equal to `stat` and records `value`. Violations are sorted by `check`, `docId`, `line`, `code` before being returned, so that two runs give byte-identical output (NFR-11).

### 6.2. External data

Some CHKs need results of non-deterministic operations: path checks (API-06), accessibility (API-07), project tools (API-09), measurement results (API-11). These operations run in a collection step, separate from the check step:

1. The collection step runs the tool, writes the result as a file in `.sdlc/stages/S<n>/` together with the measured commit ID, then commits that file.
2. The CHK reads the result file from the `Snapshot`. If there is no result for the current content commit, the CHK fails with the violation "no measurement result for this commit".

On the web, `submitToGate` runs the collection step before running the CHKs. From the command line, `sdlc collect <số cổng>` runs the collection step, while `sdlc gate <số cổng>` only runs the CHKs and needs no network (API-04). The "content commit" of a document set is the latest commit touching the files of that set in `docs/`; a commit that only adds files to `.sdlc/` does not invalidate measurement results.

### 6.3. Running CHKs

`runGate(snap, gate) -> CheckResult[]`: take from the registry every CHK whose `gates` contains that gate (shared CHK-COR, CHKs of stage packs, additional CHKs of the domain pack); run them in code order; catch the exception of each CHK and turn it into a Blocking violation "CHK could not run", so that one failing CHK does not hide the others. A CHK considers only FRs and NFRs whose phase is less than or equal to `currentPhase` when the CHK specification states a phase-based scope (BR-S3-24).

Additional CHKs of the domain pack are declared in `pack.yaml` as data, not code: forbidden or required regular expression patterns by document type and section. A domain pack cannot run arbitrary code (section 10 of the TSD, threat regarding domain packs).

### 6.4. API specification format rule set (CHK-S3-03)

The `openapi.yaml` file passes when all three of the following hold:

1. The file can be read against the root schema of OpenAPI 3.1.
2. The `spectral:oas` rule set has no `error`-level errors.
3. The following five custom rules have no violations:

| Rule | Pass condition |
|---|---|
| `sdlc-operation-id` | Each operation has an `operationId` in `camelCase`, unique in the file |
| `sdlc-owner` | Each operation has `x-cmp` set to a CMP code that exists in the TSD, and `x-ddd` set to an existing DDD document |
| `sdlc-errors` | Each code in `x-errors` matches `ERR-<nhóm>-<nn>` and is declared in the SRS; each operation with `x-errors` has a 422 response using the `Error` schema |
| `sdlc-schema-ref` | Named object request bodies and response bodies use `$ref` to `components.schemas`; each schema in `components.schemas` has `x-cmp` and is referenced by at least one operation or another schema |
| `sdlc-technical-field` | In `integrations.yaml`, each input and output property has exactly one of: `x-srs-field`, or `x-technical: true` with `x-adr` pointing to an existing ADR. A label placed on an operation applies to all properties of that operation |

The `integrations.yaml` file passes when it can be read against the schema `tools/tsd-ddd/integrations.schema.json`, each contract has `x-srs-api`, and the `sdlc-technical-field` rule has no violations.

### 6.5. Matching APIs against the SRS (CHK-S3-04, BR-S3-21)

For each API code declared in the SRS: find the contract whose `x-srs-api` equals that code; if none, raise the violation "API has no detailed specification". For each field name in the "Input" and "Output" rows of the API table in the SRS (split by semicolons): find a property whose `x-srs-field` starts with that field name after normalization (lower case, parenthesized parts removed); if none, raise the violation "missing field". The set of error codes of the contract must equal the set of error codes the SRS states for the API; a mismatch raises a violation naming the extra or missing codes. A DDD property with neither `x-srs-field` nor `x-technical` is an "extra field" violation. Type and requiredness are compared when the SRS table has a type column and a required column; for descriptive tables such as those of SRS-00, only names and error codes are compared.

## 7. HTTP conventions

Implements ADR-009 and ADR-020. The full specification is in [openapi.yaml](api/openapi.yaml).

| Topic | Convention |
|---|---|
| Address | `http://127.0.0.1:4680/api/v1`. The server listens only on 127.0.0.1. If the port is busy, try 4681 to 4689 and record the port in `serve.lock` |
| Session | `sdlc serve` prints an address with a one-time startup token (32 random bytes, expiring after 5 minutes). The browser calls `exchangeToken`; the server sets the `sdlc_session` cookie with `HttpOnly`, `SameSite=Strict`, `Path=/`, expiring after 12 hours of inactivity. Missing cookie: SYS-04 |
| Request forgery protection | Every request must have a `Host` header of `127.0.0.1:<cổng>` or `localhost:<cổng>`; requests that write must have a matching `Origin`. Otherwise: SYS-05. Request bodies accept only `application/json` or `multipart/form-data` |
| Input validation | Fastify validates the request body, path parameters and query parameters against the schemas of `openapi.yaml`. Otherwise: 400 with SYS-02 and the list of invalid fields in `details` |
| Response codes | 200 for reads and operations returning a result; 201 created; 204 no content; 400 SYS-02; 401 SYS-04; 403 ERR-PRJ-05, SYS-05; 404 SYS-03; 409 ERR-DOC-02, ERR-GAT-07, ERR-AIC-06; 422 all other ERR codes; 500 SYS-01; 503 SYS-06, SYS-07. Browser side: when a call reading screen data gets no response within 30 seconds, loses the connection, or receives 500 or 503, the web UI shows the screen error state with ERR-PRJ-06 and a "Retry" button; SYS codes are only written to the log |
| Error body | `Error` schema: `code`, `message` in the UI language, `details` |
| Language | Messages follow the installation's `uiLanguage`; the `Accept-Language` header is not used, so that the command line and the web give the same messages |
| Overwrite protection | Content-editing operations accept `baseHash`, the hash of the section when it was opened. Mismatch with the current one: ERR-DOC-02 |
| Push events | `streamRunEvents` returns `text/event-stream`. Each event has `id` equal to `seq`; the browser reconnects with `Last-Event-ID` and the server replays from a buffer of the run's last 500 events. A keep-alive comment line is sent every 15 seconds |
| Lists | No pagination in Phase 0 to Phase 2: the data of one project fits in memory and the UI filters locally. The `listAudit` and `listRuns` endpoints accept a time range as a limit |
| Uploaded files | At most 20 MB; saved to the target directory under a server-generated name; the original name is only recorded in the metadata |
| Static files | The web UI and the stage 4 prototype are served with the header `Content-Security-Policy: default-src 'self'`; the prototype is served under `/prototype/{projectId}/` with `sandbox` (`allow-scripts`, without `allow-same-origin`) so that the prototype's local code can run but cannot call `/api`. The only exception: the diagram frame page `/mermaid-frame.html` gets `style-src 'self' 'unsafe-inline'; frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN`, because `mermaid` injects styles when measuring text; the SVG returned to the main page is sanitized (section 5.16 of DDD-00; change request no. 12) |

## 8. Two UI languages

UI strings are in `packages/web/src/locales/{vi,en}.json`; messages of ERR and SYS codes are in `packages/core/i18n/messages.{vi,en}.yaml` so that the command line shares them. The key of an error message is the error code. A unit test confirms: the two language files have the same key set; each ERR code declared in the SRS set has a message in both languages; the Vietnamese message matches the "Thông báo cho người dùng" column of the error code table in the SRS after removing the trailing part starting with ", kèm" (the accompanying data is in `details` of the error body and is shown as a separate line). UI terminology is taken from the domain pack glossary (FR-PUB-08). Numbers are displayed per the language's convention: Vietnamese uses a period as the thousands separator and a comma as the decimal separator.

## 9. Logs and audit trail

| Type | Written to | Content | Component |
|---|---|---|---|
| Operation audit trail | `.sdlc/audit/<năm>-<tháng>.jsonl`, committed with the operation | Each operation that writes: time, actor, operation name, object, result, previous commit ID | CMP-14 |
| Model call log | `<thư mục dữ liệu>/logs/model-calls.jsonl` | Each Claude session: time, project, run, model, connection method, result; no conversation content | CMP-14, CMP-07 |
| Operations log | `<thư mục dữ liệu>/logs/app.log` | Errors, warnings, processing time of each request | CMP-14 |

Before writing any line, CMP-14 replaces the values of keys whose names match `key|token|secret|password|authorization|cookie` with `***`, and replaces every string matching the Anthropic API key pattern with `***` (NFR-13). Audit records are not modified or deleted; CHK-COR does not check this, but the `sdlc doctor` command reports when the git history shows that an audit line was modified.

## 10. Testing of SDLC Studio itself

| Layer | Tool | Scope | Requirements checked |
|---|---|---|---|
| Unit | Vitest | Pure core functions: file parsing, index, CHKs, status computation, ratio computation, cost computation. Each BR has at least one test; each numeric example in the SRS is a test | BR-COR-21 to 27; NFR-04, NFR-11 |
| Integration | Vitest with temporary git repos | Writing and committing, secondary working trees, gate submission, signing, CRs; the Claude connector is replaced with a fake that replays recorded JSON streams | NFR-12; acceptance criteria 2 to 5, 8, 9 of SRS-00 |
| Contract | Vitest | Every endpoint registered on the server is in `openapi.yaml` and vice versa; sample responses match the schemas | CHK-S5 on API contracts |
| UI | Playwright | Main flow of each UC on the sample project; axe-core on each SCR | NFR-05, NFR-17, NFR-18 |
| Evaluation suite | `sdlc eval` | Sample projects with seeded defects | FR-EVL-01 to 04; NFR-04 |
| Contract with Claude Code | Script run weekly in CI with the product owner's API key | One minimal session through the real `claude`; detects changed parameters or a changed stream format | Risk 1 in section 13 of the TSD |

CI runs on Windows, macOS and Ubuntu (ADR-018).

## 11. List of state diagrams

Each object with states in the SRS set has a state diagram (FR-S3-10, CHK-S3-08):

| Object | Document | Object | Document |
|---|---|---|---|
| Document | DDD-00 | TSK | DDD-05 |
| Gate | DDD-00 | Work plan | DDD-05 |
| CR | DDD-00 | DEF | DDD-06 |
| Agent run | DDD-00 | TC result | DDD-06 |
| Sign-off record | DDD-00 | Test case set | DDD-06 |
| Clarification question | DDD-01 | Authorization letter | DDD-07 |
| Open item | DDD-01 | Security finding | DDD-07 |
| BRD review row | DDD-02 | REL | DDD-07 |
| Function list | DDD-02 | OPS section | DDD-08 |
| ADR | DDD-03 | Section needing update | DDD-08 |
| UI standards set | DDD-04 | | |
| Comment | DDD-04 | | |
| Screen design | DDD-04 | | |

## 12. Open item

The DDD opens no open items beyond the list in section 12 of the TSD. The two deviations from the SRS (section 11 of the TSD) are written in the DDD following the proposed direction: subscription login is held by Claude Code (section 5.7 of DDD-00), and the version number increases on submission (section 3.7 of this document).

## 13. Approval

| Role | Full name | Date | Result |
|---|---|---|---|
| Product owner (also acting as Architect and Information Security in the sample project) | Huy | 29/11/2026 | Signed the TSD and DDD sets version 0.1; signed the changed part of version 0.2 (change request no. 3) |
