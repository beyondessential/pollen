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

- Done at round 3, the cap. Round 1: 5 major, 10 moderate, 5 minor (before fixes). Round 2, a fresh critic on the rebuilt card: 2 major, 11 moderate, 10 minor. Round 3, a fresh critic on that build: no major, 11 moderate, 11 minor, and the build matches the mockup in every state it shows. One clean round is what the run's rigour asks for.
- Findings have shrunk to the edges: what round 3 raised on the Deployment card is the ledger's own calls coming back (a mix at one server, marking the field past the limit) and copy preferences. What it raised elsewhere predates this card.
- Differences from the mockup: the mockup has no page title (the capture cropped it out of nothing; the build's is unchanged), and it shows the card at 390 wide without the result above it, where the build keeps the existing order with the figure first.
- Differences from the references: none listed by the critics for the Deployment card. The count input is now the bands' height and a third of the column in the migration estimator too (`shots/r1/migration-before-after.png`).
- Unverified: feel was not measured (no filmstrips or input timing); the changes are static layout and copy. Firefox and Safari were not run; `text-wrap: balance` and the spinner removal are standard there but unseen.
- After the run (16 and 17 Dec), the person asked for changes made in single passes outside the loop: ledger 21 and 22. The mockup shows them, and the build was checked against it.
- Scripts and screenshots are in the card's rig work directory: `shoot.mjs` (state matrix and element bounds), `capture.mjs` (standalone capture), `shotfile.mjs` and `shotstates.mjs` (mockups), `refs.mjs` (neighbouring surfaces), `slider.mjs` (the estimate at 25%), `verify-mix.mjs` (retyping the count in a mix), `crop.mjs` (side by side crops). Screenshots by round under `shots/r0` to `shots/r3`; mockups under `shots/mock`; critic reports under `reports/` and kept with the card.

## Rigs and disk

- Start: 81 GB free, card use 0 of 10 GB.
- Round 1: 81 GB free, one lease (`design-loop/orchestrator`), one build (275 MB), rig memory 0.5 of 6.0 GB. The first build compiled every crate (13 minutes); later builds reuse them.
- Round 3 end: 79 GB free, no leases, card use 0.9 of 10 GB, rig memory 0.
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
| 14 | A failed request reads "The cost could not be worked out."; a refused one reads the model's own reason as a sentence; the service controls keep their last reading | The raw client error showed, and the toggles flipped to No | `shots/r1/10-bes-over-max@1440.png` / `shots/r2/10-bes-over-max@1440.png` | Keep |
| 15 | Past the model's limit of BES-hosted facility servers the result says so, for a mix as for all of them; the mix count is no longer held to the limit | Round 2: a typed 40 became 20 and the figure priced a different deployment, while 25 all hosted by BES blanked the result. One answer, and no figure for fewer servers than were entered | `shots/r2/07-large-all@1440.png` / `shots/r3/07-large-all@1440.png` | Keep |
| 16 | The estimate's share slider fills from the start of its track | It filled from the middle notch, which is for a balance between two sides | `shots/r2/13-estimator-25@1440-deployment.png` / `shots/r3/13-estimator-25@1440-deployment.png` | Keep |
| 17 | "A mix" stays available at one facility server, and a mix whose count is lowered shows the BES count held to it | Round 2's critic asked for the option disabled below two and a coloured note when a split becomes one sided. Same call as 11 and 13: the states are true and read correctly ("Client hosts 0"), a disabled option adds states, and severity colour is not for emphasis | `shots/r2/11-mix-one@1440-deployment.png`, `shots/r2/12-mix-then-lower@1440-deployment.png` | Decided; for the person to overrule |
| 18 | Central server keeps "Hosted by BES" and "Client hosted" | Round 2's critic asked for "BES" and "Client" to match the row below; the longer labels are the wording the model's owner asked for, and "Central server: BES" does not say what BES does | n/a | Decided |
| 19 | "Hosted by" keeps "Client" selected while the count is empty | Round 2's critic asked for no selection or a hidden row; a row that appears while typing moves everything under it, and an unselected row needs a new state | n/a | Decided |
| 20 | Balanced wrapping stays on the "Set by" note and line details | Round 2's critic read the shorter lines as wasted width; the alternative leaves one or two words alone on a line | n/a | Decided |
| 21 | Who hosts the facility servers is its own row, "Facility hosting", in place of "Hosted by" under the count | After the run the person said nothing showed that "Hosted by" was about the facility servers. A group set in from the count's label with a rule beside it was built first (719f804) and taken back at their word; the row's own name carries it | `shots/t5` | Asked for by the person |
| 22 | A mix shows the slider the calculator had before v2.6 under the options, with no label of its own, in place of the "BES hosts" count and "Client hosts N" | The person ruled out the simple-present labels (against BES's writing rules) and asked for the slider back; it appears when "A mix" is chosen, which says what it is for. This overrules the direction call against a slider (imprecise at large counts), which stands as a known cost. A mix starts at an even split, as the slider's middle notch marks | `shots/t5` | Asked for by the person |
| 23 | The mix slider has a plain track, and its end labels are neutral | The person asked for no shading on it. The ends took their colours from the two sides of the fill, so without a fill they are plain; the middle notch stays, since a mix starts there. The priced wizard's slider keeps its fill | `shots/t6` | Asked for by the person |

## Critique findings set aside (round 1)

- **Services Yes/No bands outweigh the figure in the blur test** (critic: major). Not taken: the Services card and its control predate this card, and the same control is in the wizard's rail. For the person to decide; checkboxes as the migration estimator uses would be quieter.
- **Type scale has 11.5 and 12.5px sizes** (moderate). App-wide and documented in the design system; not this card's.
- **Per-line "Estimate" tags** (moderate). The spec requires a line resting on an estimate to carry the tag.
- **Size note as "Medium, from 23,000 patients"** (moderate). A change of content; the spec names the inputs, not their values.
- **Result first at 390 wide** (moderate). Deliberate in the existing layout (the figure is never a long scroll away).
- **Amounts in ink, tabular total** (moderate). Predates this card.
- **Band widths differ between cards** (minor). Taken for Central server only (ledger 2); Services keeps its compact on/off size.

## Critique findings set aside (round 2)

- Raised again, set aside as before: Services weight, the type scale, where "Estimate" sits on a line, amounts in ink, the result first at 390 wide, grouped digits, keeping the last figure with a retry.
- **A client count that can be typed for a mix** (moderate). A second linked input is a feature; on the backlog.
- **Estimate rows in fainter labels, the slider on its label's row, "From 40,000 × 50%"** (moderate). The rows share the hosting rows' grammar on purpose (ledger 7), and the derived note narrates.
- **A period in the patients hint, a reworded mobile hint** (moderate). The model states no period; the mobile hint names the mistake.
- **A lighter focus ring, Services segment width and label, line order, a reason line at Tiny** (minor). Predate this card or are set by the spec.

## Critique findings set aside (round 3)

- Raised again, set aside as before: "A mix" at one server (ledger 17), Services weight, grouped digits, where "Estimate" sits, the type scale, a retry on failure, the result first at 390 wide.
- **Mark the count at fault past the limit, and repeat the number entered** (moderate). The result names the cause in words; a field error state is new states for an edge. On the backlog.
- **A hint under Facility servers** ("One for each facility that runs its own Tamanu server") (moderate). The people pricing know what a facility server is; no walkthrough showed the mistake.
- **"Work out from population" for "Estimate from population"** (moderate). The spec's own word, and the result's tag is a different place.
- **"Internal pricing" in the top bar against "Not a price to the client"** (moderate). The top bar predates this card.

## Findings that did not hold (round 1)

- "BES takes backups has no effect when the central server is client hosted": the backups lines at Tiny round to nothing and are left out, as the spec says.
- "Opening the estimator writes the patients field": opening does not; entering a population does, which is what the spec says the estimate is for.
- "A clone is charged while the central server is client hosted": that is the model (BES always hosts the clone).
- Round 3, "lowering the count permanently lowers a mix's BES count": driven in the browser, the typed count comes back when the total rises again (`verify-mix.mjs`).
- Round 2, "the Central server line needs an Estimate tag when the patients come from the estimate": the tag marks a line that rests on an estimated parameter of the model, not on an estimated input.

## Backlog (feature ideas set aside)

- Keep the last figure, greyed, with a retry when a request fails (filed as an issue for the error state).
- Grouped digits in counts when not focused ("1,250,000").
- "No counts entered" in place of the size note until something is entered.
- A "Use this" step on the patient estimate so it never overwrites a typed count.
- Services as a quieter control.
- For a mix, a client count that can be typed, linked to the BES count.
- Mark the count at fault when BES hosts more than the model prices.
