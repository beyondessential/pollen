# Cost model v2.6

Port the v2.6 hosting cost model into the internal pricing edition: size worked out from deployment inputs, defaults by size, Tupaia prod compute at 680, and no "BES cloud" in the internal edition.

## Notes

- The model is split in two: `cost()` takes the calculator's counts, works out the size and its `size_by`, applies the defaults for that size, and hands a `SizedInput` to `cost_for_band()`, which is the old arithmetic unchanged. The priced wizard calls `cost_for_band()` directly with the band the ruleset derives (integrations still left out), so the public wizard's size derivation is untouched.
- In the priced wizard, backups and Tupaia come from the plan's answers; the clone and demo/training are the pricer's settings and follow the size default until set.
- Size cut-offs live in `pricing.ron` (`size_rules`), one upper bound per size but the largest, validated against the band table so a fifth size needs a cut-off for each input.
- The patient estimate's starting share is a parameter (`patient_estimate`, Assumed, 50%) so it is not a number in the TSX.
- `tests/fixtures/pricing_cases.json` is the v2.6 `test_cases.json` verbatim. Its inputs deserialise straight into the calculator's request, so the fixtures pin the API's names and defaults as well as the arithmetic.
- The ruleset's own option labels ("BES cloud", "All in BES cloud") are public wizard copy and were left alone; changing them is a separate decision.

## Checklist

- [x] Spec: deployment size, defaults by size, calculator controls, priced wizard settings, "hosted by BES" wording
- [x] `pricing.ron`: v2.6, Tupaia prod compute 680, size rules, patient estimate share, BES-hosted naming
- [x] Model: `cost()` from counts, `cost_for_band()`, `Services`, `SizeBy`, `bes_facilities` line id
- [x] Remove the size estimator endpoint and its config
- [x] Priced wizard: clone and demo/training follow the size until set
- [x] Fixtures replaced, Rust tests updated
- [x] Calculator UI: hosting, facility counts, mobile users, patients with estimate, size note, service toggles that remember a hand-made choice
- [x] Priced wizard UI: "hosted by BES" slider, service settings follow the size
- [ ] OpenAPI and generated types regenerated
- [ ] `just test`, typecheck, lint and e2e passing
