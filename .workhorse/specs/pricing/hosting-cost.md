---
id: COST
---

# Internal hosting cost

An internal edition of the tool that shows what a deployment costs BES to host each month.
It has two surfaces sharing one cost model: a calculator that prices a handful of inputs directly, and a priced edition of the wizard that keeps a running cost beside the questions.
The public tool described in [WIZ](../wizard/onboarding.md) shows no figures, and nothing on it links to the internal edition.

## Access

The internal edition lives under a path segment set in the pricing configuration, never in the ruleset.
The segment is memorable and not obvious.
It keeps the edition from being found by accident, the way an artifact's identifier keeps the artifact; the figures are internal, not secret.
The cost endpoints answer only a request carrying the same segment, and answer anything else as though they did not exist, so the public tool cannot reach a figure.

- [ ] The calculator opens at the configured path.
- [ ] A new priced plan starts from the configured path, and an existing plan opens priced under it.
- [ ] Moving between plans in the priced edition (resuming, updating, making a new version) stays within the priced edition.
- [ ] A wrong or missing segment shows the tool's ordinary "not found" page.
- [ ] The public wizard, its artifact, and its printed record carry no figure and no link to the internal edition.

## What a figure is

Every figure is the indicative monthly hosting cost to BES, at cost price: no margin, no tax, in US dollars, at the on-demand rates of BES's primary cloud region.
It covers hosting only; support, maintenance and upgrades are priced separately.
It is never presented as a price to the client.

- [ ] Every figure is labelled as an indicative monthly cost to BES, not a price.
- [ ] The monthly figure leads, with its annual equivalent beneath it.
- [ ] Each line is displayed rounded to a step set in the pricing configuration, the monthly figure is the sum of the displayed lines, and the annual figure is twelve times it, so what is shown adds up.
- [ ] A figure quoted anywhere beside the breakdown, such as a cost still depending on an unsettled answer, is displayed the same way as the lines.
- [ ] The line beneath the figure says it is USD at cost and not a price to the client, and says instead that it includes the margin once a margin is applied.
- [ ] The same line names the version of the model the figures come from.
- [ ] A line that rounds to nothing is left out.

A margin and a currency conversion are part of the configuration, applied to the displayed figures only.
While the margin is zero and the currency is US dollars, neither is shown.

## The cost model

A deployment's monthly cost is the sum of these lines.

- **Central server**, when the central server is hosted by BES: the server for the deployment's size, its storage, and its snapshots.
  A central server the client hosts costs BES nothing.
- **BES-hosted facility servers**: one facility server, with its storage and snapshots, for each facility server BES hosts.
  A facility server the client hosts, on site or on a Tamanu Iti, costs BES nothing.
- **Clone**: the copy of the deployment used to test upgrades, which BES always hosts, even when the client hosts the central server.
  Its storage is always paid for; its compute is paid for only while it runs.
  A standard clone is stopped by default and runs for a fixed share of the month; an always-on clone runs all month.
- **Platform share**: a fixed share of the BES infrastructure every deployment uses.
- **Backups and clone feeding**: a share of the shared data cluster that takes backups and feeds clones, by the deployment's database size, when BES takes backups.
- **Backup storage**: the share of the backup buckets, by the deployment's database size, when BES takes backups.
- **Demo/training environment**: a demo or training copy of the deployment on the shared demo cluster, an even share of the cluster across its environments, the same whatever the size, the central server, the clone or backups.
- **Tupaia reporting**: over and above backups, a flat share of Tupaia's compute and the reporting pipeline plus the reporting part of the data cluster by database size, when the deployment has Tupaia reporting.
- **Windows**: the extra compute cost of a Windows server, for each server BES hosts that runs Windows, with a clone's share scaled by how long it runs.
  It applies to compute only; storage costs the same on either platform.

The database size is estimated from the deployment's size and is never entered.

Backups and the clone are priced independently, so turning backups off removes only the backups and clone feeding share.

- [ ] The breakdown lists each line that applies with its monthly figure, and the total is their sum.
- [ ] The central server line appears only when the central server is hosted by BES.
- [ ] The clone is priced from the deployment's size even when the central server is client hosted.
- [ ] Turning backups off removes the backups and clone feeding share and leaves the clone as it was.
- [ ] A Windows server adds cost to compute only.
- [ ] Every input combination in the reference fixtures produces the fixture's size, the size each input gives, and the fixture's lines, monthly and annual figures to the cent.

## Deployment size

A deployment's size is worked out, never chosen: it is the largest of the sizes three inputs give.

- **Patients with encounters in Tamanu**: patients seen at least once, or an estimate where Tamanu has no history yet; not everyone registered and not the population served.
- **Facility servers**: every facility server, hosted by BES or by the client.
- **Tamanu Mobile users**: people using Tamanu Mobile only; staff using the desktop app on a tablet, through a facility server, are not counted.

Each input's cut-offs are the upper bound of every size but the largest, set in the pricing configuration and matching the wizard's own bands for the population served, the facilities and the mobile users.
Connected systems do not count towards the size.

| Input | Tiny | Small | Medium | Large |
|---|---|---|---|---|
| Patients with encounters | up to 999 | 1,000 to 10,000 | 10,001 to 100,000 | over 100,000 |
| Facility servers | none or one | 2 to 5 | 6 to 20 | over 20 |
| Tamanu Mobile users | none | 1 to 10 | 11 to 50 | over 50 |

The size sets the central server, its storage and the estimated database size.

- [ ] The size is the largest of the three inputs' sizes, and each input's size is reported with it.
- [ ] A client-hosted facility server counts towards the size and costs nothing.

## Defaults by size

Backups are on at every size.
The clone, the demo/training environment and Tupaia reporting are on above the smallest size and off at it.
A service left unset follows its default for the size as it stands, and one set by hand stays as set whatever the size becomes.
The smallest size the services stay off at is set in the pricing configuration.

- [ ] A Tiny deployment is priced without a clone, a demo/training environment or Tupaia reporting unless they are asked for.
- [ ] A Small, Medium or Large deployment is priced with all three unless they are declined.

## The pricing configuration

Every number the model uses lives in one versioned file, `pricing.ron` at the repository root, beside the ruleset.
Nothing in the code or the interface carries a rate, a share, or a server size.

The sizes are one table: each size names the server it runs on, that server's hourly rate, its storage, how many copies of that storage its snapshots hold, and its estimated database size.
The sizes are the bands the ruleset derives, matched by name, and the table can hold a size the ruleset does not yet derive, with its own cut-offs for each input.
The facility server has its own row.

Each parameter carries the basis for its value and one of these confidence tags:

- **Decided**: settled by the person who owns the model.
- **Read**: read from a published rate or an observed bill.
- **Estimated**: an allocation of shared costs, expected to move.
- **Assumed**: a working assumption awaiting real figures.

- [ ] A breakdown line that rests on an estimated or assumed parameter carries that tag, so an estimate is never mistaken for a fact.
- [ ] A size missing from the table is reported as not priced rather than priced at another size.

## The calculator

The calculator prices a deployment described directly, for costing a proposal.
Its controls are:

- whether the central server is hosted by BES or client hosted;
- how many facility servers there are;
- the facility hosting: BES, the client, or a mix, with a slider for a mix that splits the facility servers between client hosted and hosted by BES;
- how many people use Tamanu Mobile;
- how many patients have been seen in Tamanu, with an estimate from the population served;
- whether BES takes backups, on by default;
- whether upgrade smoke testing runs on a clone, priced as a standard clone at the configured share of the month;
- whether the deployment has a demo/training environment;
- whether the deployment has Tupaia reporting.

The patient estimate takes the population served and the share of it likely to be seen in Tamanu, starting at a share set in the pricing configuration, and fills in the patient count from them.
The count can still be typed over.

The result shows the deployment's size beside the figure and, above the smallest size, which of the inputs set it, naming each input that reaches that size.

- [ ] Changing any control updates the figure, the breakdown and the size straight away.
- [ ] A count left empty counts as none.
- [ ] The count of facility servers is always asked for, and stays as entered whichever hosting is chosen.
- [ ] Choosing the facility servers as hosted by BES prices one facility server for each counted; choosing client hosted prices none, though they still count towards the size.
- [ ] Choosing a mix shows a slider from none of the facility servers hosted by BES to all of them, says how many of the count are hosted by BES, and prices those.
- [ ] A mix starts at an even split, and a split that has been set stays as the count changes, held to the count.
- [ ] The Tamanu Mobile users control says that desktop users on a tablet are not counted.
- [ ] The patients control says that it counts patients with at least one encounter, not everyone registered.
- [ ] The patient estimate sets the patient count to the population served times the share, rounded, and the share's starting value is the configured one.
- [ ] The service controls follow the defaults for the size until they are set, and once set keep their setting when the size changes.
- [ ] Turning backups off removes only the backups and clone feeding share and the backup storage.
- [ ] Turning off upgrade smoke testing removes the clone.
- [ ] Turning off the demo/training environment removes only its line, and the line is the same at every size.
- [ ] The breakdown lists backup storage straight after backups and clone feeding, and the demo/training environment straight after that, before Tupaia reporting.

## The priced wizard

The priced wizard is the wizard of [WIZ](../wizard/onboarding.md), with the same questions, flow and artifact, plus a running cost beside the questions that follows the answers.
The cost is read from the answers, with an assumed answer counting the same as a chosen one:

- the size is the highest band the catchment, facilities and mobile answers reach, without the extra band the wizard adds for connected systems, which do not size a deployment for costing; until it is derived, the cost reads as needing the sizing answers rather than pricing at the smallest size;
- the central server is hosted by BES when that is where the wizard puts it;
- backups are on unless BES may not take them;
- the clone and the demo/training environment follow the defaults for the size until the person pricing sets them beside the cost;
- Tupaia reporting is included when it is asked for;
- a hosting region other than the primary one is priced at the primary region's rates, with a note that the difference is confirmed separately;
- BES-hosted integrations are not priced, since they are referred to a separate conversation.

The wizard asks where facility servers run, not how many there are, so the number of BES-hosted facility servers is a guess from the facilities band and the share of facility servers BES hosts, both set in the pricing configuration.
When facility servers are a mix of both, a slider that splits them between client hosted and hosted by BES takes the place of the question about the balance, starting at the guess and running up to all of them.
The clone and the demo/training environment can be set beside the cost, since they are not client choices.
These settings belong to the person pricing, not to the plan, and are not stored with it.

- [ ] The running cost updates as each answer changes.
- [ ] Before the deployment is sized, the cost asks for the sizing answers instead of showing a figure.
- [ ] With every facility server client hosted, the BES-hosted facility count is none.
- [ ] With every facility server hosted by BES, the BES-hosted facility count is the guess for the facilities band.
- [ ] With a mix, the slider appears where the balance question would, and moving it changes the figure without changing the plan.
- [ ] Setting the clone or the demo/training environment changes the figure without changing the plan, and a setting made stays when the size changes.
- [ ] A finalised plan opened in the priced edition shows its cost too.
- [ ] An answer left open that would change the cost, such as whether to feed Tupaia, is noted beside the figure.
