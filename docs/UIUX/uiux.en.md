---
sdlc: 1
id: UIUX
type: UIUX
stage: 4
title: UI/UX and prototype description for SDLC Studio (stage 4)
language: en
version: "0.2"
translationOf: UIUX
sourceHashes:
  "1": cefee7e61c65905115403340f1efb05c23cd9db0ed83077e9ab5d42680ea7b1c
  "2": c3b5ff7ff61c1ba5426335841c5a64df92ed5d6704e22ceb896ee44a8b812843
  "3": 75887f1da5a87302fb6de157b7397d6a88deded63aa09e71ade5c23daf8163e5
  "4": 7cdba0c8e61789b16c8271fe87c84e63f75f52e08c06d80b2acaeea82a0c7adb
  "5": 004447ab59a8c32f63f7d28c68e51941d54034214266d3b8d58a0f93efd2096f
  "6": 31a895a541b66858d3133310b19d3ad9968d675e88cf5eeb503807cac40d9425
  "7": 07ce5df3518bb4f36a120c770d6a4e75b039a863689705dff9c54b47fd88658c
  "8": 06c040cdc4b3000a152a8ce5e943900875bc4e14cf6288210a520be4a3a3acde
  "9": 728ba2903b8c2f8dd0394026dacaacf85d3236a87e73e367be9b7cfc96ab8cef
  "10": ab423fcc4583118c0361023cfd5e3c1dccd0e89ef4b38fc7ae39b3c0cf394961
  "11": 207fa5fa3d446fa8f260f1cb93d268fd814cfdc8bfcaea34e7e42bfee5f9ab09
  bang-ghi-nhan-thay-doi: e7aaafa5e89b731512af2c9df64890637b7a6bf486b57cb0b4c40141a538510e
---
# UI/UX and prototype description for SDLC Studio (stage 4)

| Property | Value |
|---|---|
| Document ID | UIUX |
| Version | 0.2 |
| Status | Signed: the product owner signed off on 29/11/2026 |
| Date created | 29/11/2026 |
| Source SRS | [SRS overview](../SRS/SRS-SDLC-Studio-tong-quan.vi.md) version 0.3, [SRS-00](../SRS/SRS-00-loi-va-nen-tang-web.vi.md) version 0.3, SRS-01 to SRS-08 version 0.2 |
| Source design | [TSD overview](../TSD/TSD-SDLC-Studio-tong-quan.md) version 0.1, [DDD-04](../DDD/DDD-04-thiet-ke-ui-ux-va-prototype.vi.md) version 0.1 |
| Stage deliverables | `tokens.json`, `screens.yaml`, `flows.yaml`, `prototype/`, `strings.json`, this document |

## Change log

<!-- sdlc:changelog -->
| Old version | Date of change | Location of change | Description of change | Reason for change | New version |
|---|---|---|---|---|---|
| (none) | 29/11/2026 | Entire document | Created the first version together with the design token set, a prototype of 77 screens and 67 flows | The product owner signed the TSD and DDD, confirmed Mantine and requested stage 4 | 0.1 |
| 0.1 | 29/11/2026 | Properties, sections 7, 8, 11 | Recorded the product owner's sign-off of stage 4 and approval of the proposals in section 8; screenshots are regenerable evidence | The product owner signed on 29/11/2026 | 0.1 (signed) |
| 0.1 | 29/11/2026 | Sections 1, 6, 7, 8 and the prototype | Rebuilt the prototype per the SRS after two approved change requests: the 48 proposed fields became SRS fields; the data-loading error state uses ERR-PRJ-06; SCR-53 and SCR-54 were redesigned per the detailed deployment plan; added flow UC-15.5 | Change requests no. 3 and no. 4, approved by the product owner on 29/11/2026 | 0.2 |

## 1. Scope and results

Stage 4 designs the interface for all 77 screens (SCR) in the catalogue of the SRS overview and builds a clickable prototype. Results:

| Item | Count | Location |
|---|---|---|
| Design token set | 1 set, 7 value groups, 23 reusable components | `docs/UIUX/tokens.json` |
| Designed screens | 77 of 77 SCR | `docs/UIUX/prototype/<SCR>/` |
| Per-state designs | 384 | `docs/UIUX/screens.yaml` |
| Screen flows | 68, one flow per UC, 108 screen transitions | `docs/UIUX/flows.yaml` |
| UI strings | 1859, complete in Vietnamese and English | `docs/UIUX/strings.json` |
| Screenshots | 154 (default state of the 77 SCR at 2 sizes) | `.sdlc/stages/S4/screenshots/` |

The prototype is static HTML and CSS. Open `docs/UIUX/prototype/index.html` directly in a browser; no network and no installation are needed. All data on the screens is sample data (NFR-02): the sample project is SDLC Studio itself, and the three sample users are Minh An, Thu Hà and Quốc Bảo.

## 2. Design principles

1. **IDs are paths.** Every FR, BR, SCR, CHK, CR, TC and DEF ID on a screen is a clickable mono label that leads to the lookup-by-ID screen (SCR-18). Users do not have to remember which document an ID belongs to.
2. **Gates are always visible.** The left navigation bar shows the 8 stages with a gate status dot; the project overview (SCR-04) has 8 stage tiles. Gate status uses a single set of labels everywhere: Drafting, Awaiting signature, Signed, Reopened, Checker failed.
3. **Agent work has its own colour.** Everything done by an agent (running, drafts, reviews) uses violet, separate from the blue of user actions, so the signer knows which parts were drafted by the machine.
4. **Errors state the code and how to fix them.** Error messages take the exact sentence from the SRS ERR table, with the ERR code and a button that leads to where the fix is made.
5. **Without permission, still visible but not clickable.** Buttons the user has no permission for stay in a dimmed form with the reason, instead of being hidden, so the user knows the action exists and who can perform it.
6. **Moderate density for documentation workers.** Tables are the main component; wide tables scroll horizontally inside their own frame, and the page does not scroll horizontally at either size.
7. **Bilingual from the start.** No string is hard-coded; every string lives in `strings.json` (NFR-05).

## 3. Design token set

The single source is `tokens.json` in the W3C Design Tokens format. `prototype/assets/tokens.css` is generated from this file; stage 5 reuses the same file to build the Mantine theme (closing Open item 54: the component library is Mantine).

| Group | Content | Notes |
|---|---|---|
| `color` | 6 scales of 10 steps: gray, primary (blue, step 6 is `#13699b`), green, red, yellow, violet; plus the semantic colours body, surface, text, dimmed, border, focus | The 10-step structure matches how Mantine defines colours |
| `typography` | System font for text, mono font for IDs; 6 font sizes from 0.75 rem to 1.375 rem; 3 font weights; 2 line heights | No fonts are loaded from the network; Vietnamese diacritics display fully (NFR-03) |
| `spacing` | 7 steps from xxs to xxl | |
| `radius`, `shadow` | 3 corner radius steps, 2 shadow steps | |
| `size` | Top bar height, navigation bar width, content width, forms, controls | |
| `components` | 23 reusable components with the corresponding Mantine component names | Table below |

Version 0.1 has one light theme. A dark theme has not been built because the SRS does not require it.

**Reusable components and corresponding Mantine components**

| Component | Mantine | Used for |
|---|---|---|
| AppShell | AppShell | Application frame: top bar, left navigation, content area |
| NavLink | NavLink | Navigation items, grouped by stage |
| PageHeader | Group + Title | Screen title, description, button group |
| Button | Button | Primary, secondary, danger, subtle buttons; no-permission state |
| Badge | Badge | Status labels for documents, gates, CR, CHK, levels |
| CodeChip | Code + Anchor | Clickable identifiers |
| Card, StageTile | Card | Content cards; stage tile with gate status |
| Stat | Paper + Text | Metrics |
| DataTable, Toolbar | Table + ScrollArea, Group | Data tables and filter rows |
| Tabs | Tabs | Switching content within one screen |
| Field | TextInput, Textarea, Select, Checkbox, Radio, FileInput | Form fields |
| Alert, RoleNotice | Alert | Notifications; missing-permission banner |
| EmptyState, Skeleton | Stack + Text, Skeleton | Empty state, loading state |
| KeyValue | SimpleGrid | Labels and values |
| Timeline, Progress | Timeline, Progress | History, progress |
| Diagram | Paper | Diagram frame |
| DocView | Grid + TypographyStylesProvider | Document reading area |
| Dialog | Modal | Confirmation dialogs |

## 4. Information architecture

The application frame has three areas: the top bar (project name, lookup-by-ID box, running agents, user, language switch), the left navigation bar and the content area. On phones, the navigation bar collapses into an open button.

The navigation bar has 6 groups:

| Group | Screens |
|---|---|
| Project | Project overview (SCR-04) |
| Stages | 8 stages; each stage opens its workspace (SCR-06) and the screens specific to that stage |
| Documents | View and edit documents, compare versions, publish (SCR-07 to SCR-09) |
| Gates and traceability | CHK results, sign-off, sign-off record history, traceability matrix, lookup by ID, CR list (SCR-10 to SCR-18) |
| Agents and reports | Agent progress, time and cost report, gate report, evaluation suite |
| Configuration | Project configuration, users and roles, Claude connection, domain packs |

Three screens sit outside the project frame: first-time setup (SCR-01), project list (SCR-02), create project (SCR-03).

Screens per group: core and platform 23, stage 1 has 6, stage 2 has 7, stage 3 has 8, stage 4 has 6, stage 5 has 5, stage 6 has 7, stage 7 has 9, stage 8 has 6.

## 5. Design states

Per BR-S4-21, each SCR has: default, loading, empty, error, and one state for each permission level in the "Permission" column of the SRS. Screens that load no data (for example, create forms) are marked `noDataLoad` with a reason in `screens.yaml` and have no loading or empty state. In total there are 384 designs.

Each HTML file follows the convention of DDD-04 section 2.2: `<main data-scr data-state>`; input fields carry `data-field` with the exact name in the SRS field table; screen transitions are `<a data-action>`; error states carry `data-err`; colours, font sizes and spacing use only `var(--…)`.

The black bar at the top of each page is the prototype bar and is not part of the product: it shows the SCR ID, switches between states, opens the specification (related FR and UC) and switches the language.

## 6. Screen flows

`flows.yaml` has 68 flows, exactly one flow for each UC in the SRS set. Each node is an SCR, and each edge is a real action on the prototype. The prototype index page lists the flows for click-through testing.

## 7. Gate 4 check results

Checked with `tools/uiux/verify.py` (reads files) and `tools/uiux/capture.js` (opens each page in Chromium, runs axe-core 4.14, clicks through each flow).

| Check | Type | Content | Result |
|---|---|---|---|
| CHK-S4-01 | Blocking | Each SCR has a screen in the prototype with all states of BR-S4-21 | Pass: 77 of 77 SCR, 384 designs |
| CHK-S4-02 | Blocking | Each screen carries an SCR ID that exists in the SRS, and that SCR lists at least one FR | Pass |
| CHK-S4-03 | Blocking | The field set of the design equals the SCR field table | Pass: all fields match the SRS field tables after change request no. 4; no proposed fields remain |
| CHK-S4-04 | Blocking | The browser can click through each flow from the first node to the last | Pass: 68 of 68 |
| CHK-S4-05 | Blocking | Colours, font sizes and spacing use only design token values | Pass |
| CHK-S4-06 | Blocking | No serious accessibility violations (WCAG 2.2 AA) | Pass: 0 critical, 0 serious, 0 moderate, 0 minor across 384 designs |
| CHK-S4-07 | Blocking | No comments in the New state | Pass: no comments yet; the product owner's comments from trying the prototype will be recorded and resolved before signing |
| CHK-S4-08 | Blocking | Complete screenshots: number of states × number of sizes | Pass per SRS-04 version 0.2: the repo stores `index.yaml` and 154 default-state screenshots at 1440 × 900 and 390 × 844; screenshots of other states are regenerated with `capture.js --shots all` |
| CHK-S4-09 | Flag | Screenshots have no overflowing text, overlapping elements or clipped content | Some screenshots reviewed manually, not all; the machine confirms 0 pages with horizontal overflow |
| CHK-S4-10 | Flag | Error messages match the SRS ERR table | Pass (see point 4 in section 8) |
| CHK-S4-11 | Statistic | Design metrics | 77 SCR, 384 designs, 68 flows, 108 edges |

In addition: 0 pages with horizontal overflow at both sizes; 1859 of 1859 strings have English. The accessibility check is automated; it does not replace hands-on testing with a keyboard and a screen reader.

Evidence for commit `9246230` is in `.sdlc/stages/S4/`: `screenshots/index.yaml` with 154 screenshots, `a11y/9246230.yaml`, `flows/9246230.yaml`.

Conclusion: 8 of 8 Blocking checks pass against the current SRS set (SRS-04 version 0.2).

## 8. Deviations and proposed changes

The points below arose while building the designs. **Decision of 29/11/2026:** the product owner approved proposals 1 to 5. For point 5, option (a) was chosen: screenshots are regenerable evidence, and the repo stores only `index.yaml` and the default-state screenshots. The corresponding changes to SRS-00, SRS-04, DDD-04 and the field tables of 16 SCR are made in the next version of those documents. Point 6 stays as is.

**Applied (version 0.2):** change request no. 4 brought points 1 to 5 into SRS-00 version 0.4, SRS-04 version 0.2, DDD-04 version 0.2 and the field tables of 16 SCR. The prototype has been rebuilt accordingly: no `data-field-proposed` fields remain, and the data-loading error state uses ERR-PRJ-06. The "Current state in the prototype" column below shows the state of version 0.1 and is kept for traceability.

| # | Point | Current state in the prototype | Proposal |
|---|---|---|---|
| 1 | DDD-04 section 2.2 only allows the prototype to load `tokens.css` and `proto.css` | The prototype also loads two local files, `proto.js` and `strings.en.js`, to switch language directly on the page | CR on DDD-04: allow these two files |
| 2 | 16 SCR have input fields but the SRS has no field table for them (Open item 48) | 48 fields are marked `data-field-proposed` and listed in `proposed-fields.json`; CHK-S4-03 only compares fields already in the SRS | CR on the SRS: add field tables for these 16 SCR, closing Open item 48 |
| 3 | The SRS has no common error code for "data could not be loaded" | Screens without their own ERR use ERR-PRJ-05 in the error state | CR on SRS-00: add a common ERR for data-loading errors |
| 4 | Some ERR sentences in the SRS end with ", kèm …" describing accompanying data | The interface shows the message without that ending; the accompanying data appears on a separate line | Clarify in CHK-S4-10: match after removing the ending |
| 5 | BR-S4-22 and CHK-S4-08 (Blocking) require screenshots of every state at every size: 384 × 2 = 768 screenshots | The repo stores 154 default-state screenshots (28 MB). The full 768 screenshots weigh about 150 MB, so they are not in the repo; `capture.js --shots all` captures them all when needed | The product owner chooses one of two: (a) CR on SRS-04 and DDD-04 so that screenshots are regenerable evidence and the repo stores only `index.yaml` and the default-state screenshots; (b) keep the rule and put all 768 screenshots in the repo |
| 6 | Stage documents need two languages | The interface is fully bilingual; this document only has a Vietnamese version, like the BRD, SRS, TSD and DDD sets | Create the English version at the same time as the other document sets |

Known limitations of the English version of the prototype: permission level names on the prototype bar and some sample data sentences assembled from several parts (recent activity lines) still display in Vietnamese.

## 9. Related open items

| Open item | Content | Status after stage 4 |
|---|---|---|
| 33 | Accessibility level: WCAG 2.2 AA | The prototype meets this level by automated checking; proposed to close |
| 34 | Screen sizes for screenshots | Uses 1440 × 900 and 390 × 844; proposed to close |
| 35 | Prototype format | Static HTML per DDD-04; proposed to close |
| 48 | Screen field tables missing from the SRS | See proposal 2 in section 8 |
| 54 | UI component library | Closed: the product owner confirmed Mantine on 29/11/2026 |

## 10. How to regenerate and check

```
python3 tools/uiux/gen.py        # sinh prototype, screens.yaml, flows.yaml, strings.json từ SRS
python3 tools/uiux/verify.py     # kiểm tra tĩnh của cổng 4
node tools/uiux/capture.js --axe <đường dẫn axe.min.js> --out .sdlc/stages/S4 --shots default --commit <mã commit>
```

Details are in [tools/uiux/README.md](../../tools/uiux/README.md). This generator is a temporary tool of the design stage; from stage 5, CMP-24 replaces it.

## 11. Approval

| Role | Signer | Date | Decision |
|---|---|---|---|
| Product owner | Product owner | 29/11/2026 | Signed; approved proposals 1 to 5 in section 8, point 5 with option (a) |
