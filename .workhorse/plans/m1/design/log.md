# Design loop log

Run at Medium rigour, cap 3 rounds. Clean means no major finding. Holder names `design-loop/<role>`.

## Scope

The calculator's Deployment card as v2.6 left it (the new facility server, Tamanu Mobile user and patient inputs), the size note in the result, and the same components where the priced wizard and the migration estimator use them.

The person's brief for the run:

- "Patients with encounters" does not work as a label.
- Some alignment is off.
- It is not clear how the facility server count relates to BES / Client / A mix.
- The number of facility servers is always present.

## Needs design

Yes. The facility servers field changes its layout (a count that is always there, and a hosting choice that relates to it), so it gets directions before polish. The rest of the card is polish.

## References

No product reference was supplied. The references are the app's own neighbouring surfaces, shot from the rig: the wizard's question cards, the priced wizard's rail and facility server slider, and the migration estimator, which uses the same field layout and count input.

## Where the run is

- Step 3, polish. Round 1: baseline shot and critiqued, direction chosen, chosen mockup written, build in flight (a Sonnet agent owns `web/src/routes/Calculator.tsx`, `web/src/components/Cost.tsx`, `web/src/components/PlanCostPanel.tsx`, `web/src/app.css`, `web/e2e/pricing.spec.ts`).
- Next: lease the build's commit, re-shoot the matrix, compare with the mockup, report round 1. Round 2 is a fresh critic on the new build.
- Scripts and screenshots are in the card's rig work directory: `shoot.mjs` (state matrix and element bounds), `capture.mjs` (standalone capture), `shotfile.mjs` and `shotstates.mjs` (mockups), `refs.mjs` (neighbouring surfaces). Screenshots by round under `shots/r0`, `shots/r1`, and so on; mockups under `shots/mock`; critic reports under `reports/`.

## Rigs and disk

- Start: 81 GB free, card use 0 of 10 GB.
- Round 1: 81 GB free, one lease (`design-loop/orchestrator`), one build (275 MB), rig memory 0.5 of 6.0 GB. The first build compiled every crate (13 minutes); later builds reuse them.
- A lease taken with `--holder-pid parent` from a one-off shell ends when that shell does. The orchestrator's lease names the session's own process.

## Direction (step 2)

Three mockups from a capture of the build, one per stance, critiqued side by side by a fresh critic (report kept with the card as `r1-critic.md`, card crops as `direction-*.png`).

- **A, faithful:** total count with a hint, a "Hosted by" caption over BES / Client / A mix, and the priced wizard's slider for a mix. Tall; the slider is imprecise at 125 servers and brings coloured end labels and a fill that means nothing here.
- **B, minimal:** two counts always there (hosted by BES, client hosted) and a derived total. No invalid states, but it drops the three-way choice the person named, shows the total only as an output, and breaks the label column with headers over the inputs.
- **C, fastest:** total count, then "of which BES hosts" with "Client hosts 4" beside it. Every row on the grid; the sentence fragment in the label column reads oddly, and the three-way choice is gone.

**Chosen: C's rows with A's hosting choice and no slider.** Facility servers (count, always), Hosted by (BES / Client / A mix), and for a mix BES hosts (count) with "Client hosts N" beside it. It keeps the person's words and their always-present count, and puts every control on the one column. Taken from B: the client's count shown, not entered, and hints that name only the mistake.

## Taste ledger

| # | Call | Reason | Before / after | Verdict |
|---|---|---|---|---|
| 1 | Facility servers become three labelled rows: count, Hosted by, and BES hosts for a mix | The count was unlabelled under the hosting bands and vanished into two inline-labelled inputs for a mix | `shots/r0/04-mix@1440-deployment.png` / `shots/mock/calculator@1440-card1.png` | Keep (mockup) |
| 2 | Central server's two options are each a third of the column | "Hosted by BES" sits over "BES" and "Client hosted" over "Client", one option width in the card | same | Keep (mockup) |
| 3 | Counts are the bands' height (39px), a third of the column wide, with no native spinners | Two control heights and a 2.7px miss against the band edge; spinners crowd the value | same | Keep (mockup) |
| 4 | Sub rows sit 8px under the row they belong to; fields stay 14px apart | Grouping by space, no box | same | Keep (mockup) |
| 5 | "Patients seen in Tamanu", hint "With at least one encounter, not everyone registered." | The person's complaint; the critic's wording, shared by two of the three directions | same | Keep (mockup) |
| 6 | Tamanu Mobile hint "Excludes staff using the desktop app on a tablet." | One sentence that names the mistake without repeating the label | same | Keep (mockup) |
| 7 | The patient estimate loses its inset box and uses sub rows on the card's grid | One grammar for rows that belong to a field; space before boxes | `shots/r0/05-estimator@1440-deployment.png` / `shots/mock/calculator-states.png` | Keep (mockup) |
| 8 | Disclosure text on the column edge, chevron after | The text started 20px off the column | same | Keep (mockup) |
| 9 | "Smoke testing clone" in Services and the wizard's rail | The old label wrapped in the label column and differed from the line it switches on | `shots/r0/02-client-medium@1440.png` / `shots/mock/calculator-page.png` | Keep (mockup) |
| 10 | Line details and the "Set by" note wrap balanced; the model version never breaks inside | "· Estimate" and "Dec 2026)." were left alone on a line | same | Keep (mockup) |
| 11 | Hosting options stay enabled at a count of 0 or 1 | The critic asked for them disabled; a first view with disabled controls looks broken, hosting can be chosen before the count, and nothing is priced wrongly | n/a | Decided, not built otherwise |
| 12 | Empty counts keep the faint "0" placeholder | The critic asked for a real 0; the spec has an empty count count as none, and a real 0 has to be typed over | n/a | Decided |
| 13 | A mix's BES count is held to 0 up to the total, starting empty | The critic asked for 1 to total minus 1 with clamping on blur; fewer rules, and 0 or all is still a true answer | n/a | Decided |

## Critique findings set aside (round 1)

- **Services Yes/No bands outweigh the figure in the blur test** (critic: major). Not taken: the Services card and its control predate this card, and the same control is in the wizard's rail. For the person to decide; checkboxes as the migration estimator uses would be quieter.
- **Type scale has 11.5 and 12.5px sizes** (moderate). App-wide and documented in the design system; not this card's.
- **Per-line "Estimate" tags** (moderate). The spec requires a line resting on an estimate to carry the tag.
- **Size note as "Medium, from 23,000 patients"** (moderate). A change of content; the spec names the inputs, not their values.
- **Result first at 390 wide** (moderate). Deliberate in the existing layout (the figure is never a long scroll away).
- **Amounts in ink, tabular total** (moderate). Predates this card.
- **Band widths differ between cards** (minor). Taken for Central server only (ledger 2); Services keeps its compact on/off size.

## Findings that did not hold (round 1)

- "BES takes backups has no effect when the central server is client hosted": the backups lines at Tiny round to nothing and are left out, as the spec says.
- "Opening the estimator writes the patients field": opening does not; entering a population does, which is what the spec says the estimate is for.
- "A clone is charged while the central server is client hosted": that is the model (BES always hosts the clone).

## Backlog (feature ideas set aside)

- Keep the last figure, greyed, with a retry when a request fails (filed as an issue for the error state).
- Grouped digits in counts when not focused ("1,250,000").
- "No counts entered" in place of the size note until something is entered.
- A "Use this" step on the patient estimate so it never overwrites a typed count.
- Services as a quieter control.
