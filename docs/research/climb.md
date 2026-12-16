# Expedition tuning

Internal experiment. The [18 plans](mutation-playtests.md) define what each player wants before seeing the draw. Default to no Catalysts, no extra global mutations, no guaranteed cards and no selling at the end of a reef. Keep global spending, the four-slot cap and forced offers in the game. Measure late sales as a separate economy stress test.

## Reef tuning rule

Keep [base speed](../enemy-attributes.md#base-swim-speed) fixed by species and variant in every study. Change reef geography, enemy count, species and variant mix, or which lane a group takes. Retire any experiment that scales speed for a particular reef, lane or wave. Existing health progression stays in the baseline.

## What a good draft should reward

Keep powerful combinations, unsuccessful experiments and the occasional extraordinary draw. A player should have reasons to abandon a favorite plan when the right recruits or mutations fail to appear. Use the goals below to check the population of expeditions. An individual pairing can fail consistently. Before strengthening it, ask whether players have credible ways to pivot using the offers they actually saw.

Measure three things. Does the same strategy dominate across different draws? Can a player improve a bad hand by changing direction? When a difficult combination comes together, does its payoff justify the risk? A full-health win is useful context. It can follow healing, and its frequency has no target.

## Approved goals

- Simulated expedition win rates by strategy — learning 10–20%, experimental 35–45%, adaptive 55–65%, specialized 70–80%, exceptional 90–98%. These players are proxies. Validate the feel with humans.
- Conditional reef clears in order — 97%, 92%, 84%, 80%, 66%. Compare losses at each reef and wave, including failed attempts before the build formed.
- Each opener 35–45% in the experimental group with at most five points between them. Aim for three competitive families per opener. Each recruit should contribute in winning plans with at least two openers and appear in 10–60% of wins on natural draws.
- Conditional access through Crown — functional 95–100%, recognizable synergy 75–90%, strong 40–55%, exact plan 10–20% without refreshes or 20–35% with refreshes, exceptional 2–5%. Track the first twelve plans separately from focused teams. Do not classify missing implementation as bad luck.
- Matched late-game wins — solo 0–10%, Coral alone on Crown 0–5%, poor coordination 10–25%, mismatched mutations 25–40%, complementary 50–65%, specialists 65–80%, exceptional 90–98%. Seek a 15–25 point paired improvement from taking complementary cards.
- Decision quality — two useful options on 85% or more of evolutions, beneficial pivot in 35–55% of expeditions, win 30–45% after missing the signature card, meaningful purchase in 75–95% of wins. One universal strategy should account for at most 20% of wins. One formation should work unchanged across all five reefs in at most 10% of expeditions. A purchase, eligible card or trigger alone cannot prove usefulness.

## Reproduce a round

Run from the repository root using Node 24. Choose a fresh directory outside the checkout. Standard output is JSON. Progress goes to standard error.

```sh
out=$(mktemp -d)
npm run --silent climb -- --draft --count 1024 > "$out/draws.json"
npm run --silent climb -- --draft --count 1024 --refresh > "$out/refresh.json"
npm run --silent climb -- --count 16 --out "$out/base.jsonl"
npm run --silent climb -- --count 16 --hp crown:0.98 --out "$out/alternate.jsonl"
node tools/agent/climb/report.ts "$out/alternate.jsonl" "$out/base.jsonl"
npm run --silent climb -- --style focused --count 12 --out "$out/pairs.jsonl"
node tools/agent/climb/report.ts "$out/pairs.jsonl"
```

Combat count is per opener. Draft count is per plan. Use the same group and policy across comparisons. Run the same command again to resume an unchanged build. One worker by default. Set `--jobs` explicitly for a larger batch. The JSONL header records the game revision, source fingerprint, pilot fingerprint, policy and group. Every subsequent row is a real expedition. The HP option is an offline sensitivity check. Never score it as a shipped change.

The focused pilot plants only the planned opener and partner. Count attempts that never found the partner, and distinguish active species, species planted, and roster members. When the planned third recruit and an eligible mutation are both for sale, replay the identical seed up to that decision, spend two shells on the third recruit instead and compare both finishes. The draft-only sample estimates availability assuming survival. The combat sample measures access earned through play.

Freeze the policy before comparisons. Report wins gained and lost on the same seeds. Reject changes that only teach the script a better placement. After selecting a candidate, run a fresh group with 1,000 expeditions per opener, then another independent group, plus a separate --all run with Catalysts. Retire each validation group after use. Report Wilson 95% intervals. An interval touching a boundary is uncertain. Human acceptance and decision quality require separate evidence.

## Verify fresh draws

Choose two new group names before running a candidate. Keep the build and pilot fixed between groups. Reserve the first 64 draws per starter from the first group for a separate comparison with all Catalysts. The second group is an independent replication. Run it on a candidate still in contention. Once a result informs tuning, retire that group.

```sh
node tools/agent/climb/run.ts --split --group "$first" --count 1000 --out "$out/a.jsonl"
node tools/agent/climb/validation.ts "$out/a.jsonl" > "$out/a.json"
node tools/agent/climb/run.ts --split --group "$first" --count 64 --all --out "$out/catalysts.jsonl"
node tools/agent/climb/validation.ts --catalysts "$out/a.jsonl" "$out/catalysts.jsonl"
node tools/agent/climb/run.ts --split --group "$second" --count 1000 --out "$out/b.jsonl"
node tools/agent/climb/validation.ts "$out/a.jsonl" "$out/b.jsonl" > "$out/replication.json"
```

The validator reconstructs the scheduled seeds, starters, plans and buyers. It rejects incomplete, duplicate or modified assignments and overlapping replication groups. Group names alone cannot establish freshness. Record which draws informed a change. The Catalyst comparison reports gained and lost victories against the same initial seeds and policies. Later decisions and rewards can diverge.

Read each sample separately before the combined results. For the three starter differences use Newcombe intervals built from Wilson bounds with a Bonferroni adjustment for three comparisons. A pair is inside the five-point target only when its whole interval falls strictly between −5 and +5 percentage points. Even equal win rates of 40% at 1,000 attempts each leave that comparison uncertain. These estimates describe the scheduled mix of simulated players.

The twelve broad plans represent nine distinct combinations of starter and intended partners. Report all assignments alongside the subset where both partners fired. The second group selects for teams surviving long enough to find both partners. Likewise show missing-card wins across the expedition and separately for Crown entrants. Winning lineups and plan counts describe concentration. They cannot prove that a particular tactic caused victory.

For each wave and starter, the pressure table counts teams that reached the wave, teams that leaked, health actually lost, defeats and escaping swimmers by route and species. One dying team can leak several swimmers. Use those counts to choose a lane or composition to test on future training draws. Keep earlier defeats in the full expedition totals.

## How to read the results

Use `--split` to assign half of each plan's seeds to the route coverage pilot and half to the formation pilot. Use a count divisible by eight per opener for the twelve plans, four for focused plans. Coverage scores each route separately, favors long shots for Glass Urchin and completes upgrades early. Formation uses compact groups, pairs or spread positions with mixed or even spending. Neither sees future draws. The assignments stay fixed across matched probes. `--strength 1.03,0.97,1.03` is an offline damage probe in Coral, Drum, Urchin order.

`report.ts` groups by species planted, species that fired, and recruits left on the bench. A two-plant win still counts with a full roster. Count failed attempts to recruit a partner in the plan denominator. A forced pick is a hand containing only off-plan recruits. A player who voluntarily takes a third species is a different comparison. Bench cards remain in the pool. A focused player accepts the possibility of fewer attractive choices.

For a separate laboratory comparison, run `node tools/agent/climb/match.ts --count 2 --reef crown --pearls 380`. Each plan has a legal equal-size alternative card set. The cards are assigned for this test only. Compare wins and inspect triggers. A nonzero `firstChanged` is the first wave where the two purchase histories diverged, including cases where leaks changed income. Those results include the follow-on spending effect.

A scorecard shows point estimates, deviations, reef denominators and roster combinations. A target outside the observed range needs investigation. A sample reaching 1,000 only describes size. A training group, overrides, Catalyst run or incomplete comparison cannot validate the balance. A player may make several distinct strategies work with the same roster. A winning roster alone cannot establish a dominant strategy.

## Access definitions

Run `node tools/agent/climb/access.ts --group confirmDeckA --count 2048` and repeat with `--refresh`. These are proposed measurements for the approved percentage bands. Freeze them across experiments. Each draw uses the real shop and draft, assumes survival and pursues the named plan. The refresh arm allows one refresh per shop with enough shells left for a card. Default play uses no Catalysts. A card in the offering does not count as owned.

| Access | Required by entry to Crown |
| --- | --- |
| Functional | Own at least one intended recruit |
| Recognizable | Own the whole planned team or a paired mutation connecting two members of that plan |
| Strong | Own the whole planned team and at least one named mutation |
| Main | Own the whole planned team and the first named mutation |
| Exact | Own the whole planned team and all named mutations |
| Exceptional | Complete the exact plan with a mutation owned by each planned species |

These are measures of access, independent of field performance. The no-refresh band is the primary comparison. Show all refresh rates separately, including effects outside the bands. A focused pair has fewer requirements, so keep all six pair plans out of the main twelve-plan average. Group by random draw for confidence intervals on the mean across plans. Use Wilson intervals for individual plans. Draft receipt counts do not measure combat effectiveness.

## Tuning journal

The [first comparisons](climb-results.md) record complete samples only. Match the assigned plan, seed, Catalyst setting, policy and buyer. Save the original logs before changing the game. Retire every sample used for selection. Reserve fresh groups for confirmation.

For a late-wave sensitivity check, run `node tools/agent/climb/crown.ts "$out/base.jsonl" --delay 2.5`. This takes natural Crown entrants and recreates the roster, card inventory, seed health, temporary support and pearls at entry. It checks the original ending, health, leaks, spending and species against the record before changing wave seven's puffer release and the packs following it. The delay applies in the offline process only. Use `--opener urchin` on a combat survey to repeat only one opener's assigned rows. Each opener keeps the same draws as the full survey.

## Separate placement from upgrade order

Run these commands in sequence. Use the same group and count for each. The split and its reverse give each seed one attempt with each buyer. The third survey uses the coverage pilot's sites with the formation pilot's spending. The report compares the two effects separately and rejects incomplete or mixed builds.

```sh
node tools/agent/climb/run.ts --opener urchin --count 64 --group placement --split --out "$out/left.jsonl"
node tools/agent/climb/run.ts --opener urchin --count 64 --group placement --split --swap --out "$out/right.jsonl"
node tools/agent/climb/run.ts --opener urchin --count 64 --group placement --route-sites --out "$out/sites.jsonl"
node tools/agent/climb/report.ts --buyers "$out/left.jsonl" "$out/right.jsonl" "$out/sites.jsonl"
```

Use `--support-first` with the same experimental buyer and seeds for a separate test of taking affordable haste, power or reach before a card on the final shelf. No other shop changes. Compare the number of purchases that change, including draws on which both strategies buy the same things. The investment field records pearls actually spent on each species, including upgrades. A free pick on the bench costs nothing there.

## Pilot rules for the first skill comparison

The same seed, opener and desired plan are assigned to each policy. A pilot can use its current roster, budget, damage and the current reef. No pilot previews an outcome, retries a defeat, sells late or receives extra funds. Run with `--group stylesA --count 12 --style NAME` for an exploratory 36 expeditions per policy. Keep the default formation selection here. The experimental split remains a separate primary survey.

- Learning takes the first card, spends early and sometimes builds at the gate.
- Experimental pursues a plan, accepts an off-plan teammate and saves a decreasing fraction of its budget between reefs. The split survey uses two buyers on alternate sets of draws.
- Adaptive keeps a larger reserve while healthy, restores low seed health, changes layout at Crown and takes useful general support there before another permanent card.
- Specialist uses the adaptive rules with route-aware Urchin placements and a compact closing defense for the other starters.
- Exceptional looks for missing area damage or control when planned cards miss, can pay for a refresh, gives different roles the first few slots, and releases its reserve after a leak. This is a hypothesis about advanced decisions. Its actual performance may rank below other pilots.
- Solo allows a forced bench but plants only its opener. Distinguish a solo attempt from a team that never had the opportunity to use its recruits.

Compare tactics on independent groups before attributing outcomes to the game. A script trained on a particular layout may be a poor estimate of a player discovering it. Conditional results for a rare draw belong in the draft study, separately from the exceptional decision policy.

## What did a decision change?

Run the ordinary experimental group and six controls on the same build with the same starting seeds and buyers. Use a count divisible by eight. These controls change offline player decisions. The game generates every offer from the actual roster, remaining budget and seed.

```sh
node tools/agent/climb/run.ts --group choicesA --count 32 --split --out "$out/ordinary.jsonl"
for control in skip-shops bench-fallbacks alternate-card random-draft role-recruits role-draft; do
  node tools/agent/climb/run.ts --group choicesA --count 32 --split --control "$control" --out "$out/$control.jsonl"
  node tools/agent/climb/report.ts "$out/$control.jsonl" "$out/ordinary.jsonl" > "$out/$control.json"
done
```

Read the decisions section in the direction of returning to ordinary play. The general delta section goes in file order from the prior file to the new one. Keep losses beside gains.

- Skip shops to measure the value of spending across the entire expedition. Count wins that became losses without spending. The comparison includes later changes to offers, lineup and tactics. It cannot attribute a win to an individual purchase.
- Bench every off-plan recruit to measure the value of actually planting fallback choices. The control still accepts forced drafts. A team can benefit from changing its plan even when both arms win. The estimate counts only changes that decide the outcome.
- Pass up the first planned mutation when a legal off-plan mutation costs the same on that screen. Report how often the intended card is recovered later. An alternative can be strong in its own right. Neither its absence from the written plan nor a loss alone establishes poor coordination.

- Random draft samples uniformly among affordable recruits and mutations whenever that choice arises. A separate seeded draw leaves the game's random streams intact.
- Role recruits looks for missing area damage (Spore Pod, then Snapreed), then missing control (Tide Anemone, then Cradle Clam). An existing Mirage Orchid counts as control. Otherwise it follows the ordinary plan.
- Role draft uses the same recruit priorities, then prefers a mutation linking two species before returning to the ordinary plan. Compare with role recruits to test that extra preference.

All three draft controls also support `--style adaptive`. Pass the same style to the ordinary run. The placement, spending, support and blessing rules stay fixed. Actual decisions can diverge after a pick. Use `summary.finishes` to distinguish full health, full health after damage, no leaks in the expedition and no leaks on Crown.

Every scheduled draw stays in the full denominator. The exposed subset counts draws with an actual purchase, fallback planting, eligible alternate card or changed evolution and shopping decisions, respectively.

For decision comparisons keep the win flip as the primary result. Also report a better finish when a defeat moves at least one wave later or a victory retains at least two more seed health, enough to absorb one more heavy swimmer. Report worse finishes by the same rule. We defined this broader criterion after inspecting choicesA. It needs replication on untouched draws. A purchase can improve one encounter without affecting the finish.
