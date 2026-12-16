# How we check Reefkeeper balance

[Open the complete test matrix](research/balance-matrix.md) · [Browse the questions and setups](../tools/agent/balance/cases.ts) · [Read the saved measurements](../tools/agent/balance/baseline.json)

Use the cheapest test that can answer the question. **A changed result is a reason to inspect the game.** We deliberately keep losing builds, marginal clears and comfortable wins. Protect the rules of play. Decide whether each shift in difficulty or strategy is welcome.

## Evidence for a change

Start by naming the player decision at stake, an alternative worth preserving and a result that would change your mind. Use the [decision history](design-principles.md) to check why the current rule exists.

| Question | Evidence to use | Common mistake |
| --- | --- | --- |
| Mechanical · Did the rule work? | Reproduce one eligible event and one near miss. Check timing, report attribution, reset and resume. | Treating a missing trigger as a bug before verifying an opportunity existed. |
| Economic · Was the sacrifice meaningful? | Compare a purchase with banking from the same wallet. Track the next affordable alternative, leaks and earned arrival funds. | Assuming a large final wallet proves generosity. |
| Strategic · Could another plan compete? | Match seed, roster and spending policy across plausible formations. Include an awkward draw, a strong specialist and a failed pivot. | Inferring natural access from a forced loadout or requiring every team to win. |
| Experiential · Was the player engaged? | Combine [wave comparisons](research/decision-density.md) with observed waits, interventions and voluntary retries. | Counting clicks or treating every quiet wave as a defect. |
| Perceived · Could the player explain the effect? | Ask what caused an escape or rescue before showing the report. Compare the answer with event history. | Increasing damage when a powerful contribution is hard to see. |

### From a report to a decision

1. **Locate the symptom.** Record build, combat version, actual settings and the first relevant checkpoint. Keep older studies dated. A historical measurement can motivate a fresh baseline.
2. **Isolate one cause.** Recreate a legal control. Hold unrelated variables fixed. With an economy change compare identical orders where affordable, then allow buying to adapt. Record an unaffordable order separately from a defeat.
3. **Check both directions.** Pair by seed, opener, plan and buyer. Report gains and lost wins, denominators and first divergence. Inspect cases that contradict the hypothesis. Distinguish expedition starts from survivors entering a reef. Default to no Catalysts, with unlocked profiles in their own comparison.
4. **Confirm on fresh draws.** Keep the selected policy fixed. Record which cases selected the candidate and which were held back. A change from 25 to 27 clears in 48 tries alone is weak evidence. [Pilot targets](research/climb.md#approved-goals) describe scripted populations. Agent comments can suggest hypotheses. Leave human enjoyment and comprehension for [people to evaluate](human-playtesting.md).
5. **Choose a disposition.** Adopt a reproducible benefit with an acceptable tradeoff. Revise a candidate that works through the wrong mechanism. Reject a regression that defeats the purpose. Hold when results are mixed or too small to justify a change. A clear mechanical bug can be fixed and regression-tested without a population study.

Record the [result](research/gameplay-experiments.md#record-each-result) before [updating a reference](#reviewing-a-change). Keep implementation, measured effect and human confirmation separate. Use the [save compatibility guidance](architecture.md#change-recipes) when changing live rules.

## Mutation expansion

The [mutation economy study](research/mutation-economy.md) compares actual competing draft picks across nine rosters and checks the new upgrade prices against full expeditions.

Use the [choice study](research/choice-study.md) to separate a mutation’s effect on a fixed board from the cost of its partner and the buyer’s later decisions. Run `npm run choices` to repeat the short comparison.

[Expedition tuning](research/climb.md) follows 18 proposed builds with natural draws, recording deployed and active species separately. The version 12 reference includes six changed expedition decisions due to new mutation offers. All 89 cases retained their original outcome and final wave. The six decisions changed at Kelp, Mirror or Crown. Two losses differed by two pearls. The lane checks were unchanged. The desktop comparison scenes replay their recorded version 10 offers.

The [version 13 study](research/climb-results.md) rotates recruits and favors paired mutations for eligible owners. Eleven expedition histories changed at a choice, with no isolated reef or short-course differences. The compact Stormcoil case on seed 2147483754 missed Spore and changed from a win to a loss. Keep both formations on that draw. Seed 17 supplies the original trio before Kelp, giving a second pair of controls. The compact defense wins with six health and the spread defense loses on Crown wave three. These deliberately selected regression cases measure sensitivity to changes. Estimate population rates on new draws.

## Crown and recruitment choices

Version 9 makes the shield a Stormcoil trait. The [matched comparisons](research/stormcoils.md#version-9--every-stormcoil) include two complete expeditions that differ only in their Crown placement policy. The nine earlier expedition cases remain in the suite, including the former win that lost on Crown wave two.

[Opening and Crown experiments](research/stormcoils.md) compare Temple starters, mixed and Coral-only finishes, and mutation choices on matched draws. The version 8 reference adds eight cases for the Stormcoil shield and two mutation comparisons. The first difference in each of the four affected older cases was on Crown wave 6. No older case changed its win or loss. The full expedition that cleared with 5 health now clears with 3.

## Wave eight on Ember and Mirror

Version 7 changes release times on two waves. Ember brings the south sprint forward while the north crabs are still passing through the bends. Mirror starts both slow groups together and delays the faster swimmers so that more of them reach the shared channel together. The same swimmers take the same routes with the same health and potential pearl income. Version 6 saves and replays retain their schedules.

We took the wave 7 and 8 positions from 64 agent-directed expeditions with shared placement and four direct plays, all without Catalysts. For each surviving position we compared making its recorded wave 8 purchases with saving those pearls. Both branches used the same wave 7 blessing. A purchase helped if it left the seed with more health at the end of wave 8.

| Reef | Positions | Purchases helped before | Purchases help now | Lost with recorded purchases now | Lost when saving now |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ember | 66 | 3 | 12 | 0 | 2 |
| Mirror | 64 | 0 | 3 | 0 | 1 |

The player can still save. In one Ember position, spending 30 of the original 102 pearls prevented both points of damage. On Mirror, one defense held with 4 health after spending 42 pearls, held with 6 after spending 72, and lost when saving everything. Neither alternate Mirror wave 9 schedule increased the number of positions where purchases helped. Wave 9 stays unchanged.

These comparisons isolate one wave using the original starting positions. They measure the cost of waiting in those positions. They do not predict a human clear rate or the effect of entering with a different build.

Replaying all 64 agent-directed expeditions with the new schedules preserved the same 36 winners. Each run kept its earlier agent decisions and recomputed spending, upgrades and placement against the actual wallet. One former Mirror loss reached Crown. Luna made the newly available choices and lost on Crown wave 5.

### Can control teams finish Crown without Coral?

On version 6, 20 of the saved Crown teams had at least one of Tide Anemone, Cradle Clam or Mirage Orchid and an alternative damage dealer. Replaying their original rotations reproduced all 20 results. We then replaced each Coral slot with one damage dealer already owned. The pilot used the same ordered planting sites while available, recalculated purchases at actual prices and chose new sites if it outgrew the recording. Two teams had two alternatives, giving 22 comparisons.

| Replacement | Original wins | Replacement wins |
| --- | ---: | ---: |
| Snapreed | 6/6 | 5/6 |
| Spore Pod | 3/4 | 3/4 |
| Reef Maw | 6/11 | 1/11 |
| Venom Veil | 1/1 | 0/1 |

Replacing the damage slots preserved more clears with Snapreed or Spore Pod than simply deleting Coral from the rotation. These small samples test a switch at Crown. A player who plans around a recruit earlier could use different mutations or sites. No turret tuning followed from these results.

## Five decisions per reef

Since combat version 6, each odd wave offers three distinct random blessings. For comparisons, use the same expedition seed on both sides. It fixes the enemy schedule and the sequence of blessing offers for that reef. The 32 seeds used by the Crown study cover all opening schools once each, with one set of blessing draws per schedule. They do not cover all possible combinations of cards and schools.

The first two waves keep their previous enemy health. Later waves compensate for fewer blessing opportunities using the fixed [reef factors](expedition-rules.md#current-browser-build). Anemone, planting costs, payouts, map order and enemy speed stayed fixed. Without any health adjustment, the recorded winner's placements lost on all five reefs in isolated replays. Compensating for every missing damage bonus let a late defense coast. The current factors preserve more pressure on Mirror and Crown.

The same nine scripted expedition policies ran without Catalysts. Increasing pressure on Ember too far ended eight there. In that study, eight reached Crown, one cleared and one ended on Ember. The repeatable [matrix](research/balance-matrix.md) includes intentionally poor placements and low arrival budgets. These counts measure specific strategies. They cannot predict human win rates.

### Crown replay check

In a separate replay, a recorded four-species defense entered Crown with 829 pearls, 11 health, all Catalysts and the same mutations on each attempt. The replay used the recorded sites, purchase order and timestamps. At each odd wave it took the player's original choice when available, then preferred speed, damage and range in that order. Each row below uses the same 32 enemy and blessing draws. Health experiments began on wave three.

| Enemy health | Purchase plan | Clears | Flawless |
| --- | --- | ---: | ---: |
| 90% of version 5 | Full plan | 0 | 0 |
| Version 6 | Stop after wave 5 | 5 | 0 |
| Version 6 | Include the wave 6 Coral upgrade, skip wave 10 purchases | 29 | 0 |
| Version 6 | Full plan | 32 | 11 |
| 90% of version 6 | Stop after wave 5 | 30 | 0 |

Version 6 rewards the wave-six upgrade. A second flat cut would remove most of that incentive. This trial holds the roster and bank fixed and allows no adaptive placement. It measures one plan's sensitivity to health.

The separate [Crown comparison](../tools/agent/balance/cluster-reference.json) used no Catalysts. At 294 pearls the original trio in the compact formation cleared 32 of 32, with 30 flawless. The spread formation fell from 18 clears to zero. Check whether late pressure can shift between routes to reward distributed coverage before cutting health across all formations.

## What to run

From the repo root with Node 24. All commands here run offline, with zero Catalysts and no access to player saves.

| Question | Command | Evidence |
| --- | --- | --- |
| Did the ability itself change? | `npm run balance -- --lanes --team=clam+reed` | 63 short fights for a pair, across seven shapes, three levels and three schools |
| Which species changed? | `npm run balance -- --lanes` | 1,071 short fights across eleven species and six pairs |
| Which cases do we already have? | `npm run balance -- --list` | IDs and questions without running combat |
| Which builds changed on this reef? | `npm run balance -- --reef=ember` | Same budgets, rotations, seeds and policies as the reference |
| What changed first? | `npm run balance -- --case=ember-bite` | Wave results and every changed field with its old and new value |
| What if the player saves? | `npm run balance -- --reef=expedition` | Nine end-to-end attempts including the actual draws and shop prices |
| Does placement matter across draws? | `npm run balance -- --case=ember-original --sweep=placements` | Four formations on each schedule |
| Should I upgrade or plant? | `npm run balance -- --case=crown-original-106 --sweep=upgrades` | Four spending orders on each schedule |
| Is Crown's strongest cluster specific to these species or sites? | `npm run balance -- --cluster --check` | [19 matched comparisons](research/crown-cluster.md) across all 32 schedules. Separate from the regular check. |
| Who loses when Anemone slows less? | `node tools/agent/balance/anemone.ts --slow=46 --all` | [Slow strength and refresh](research/anemone-balance.md) on five openings across 32 schedules |
| Can players assemble and afford the Crown opening? | `node tools/agent/balance/availability.ts` and repeat with `--mirror` | [Recruitment odds and paired Mirror endings](research/crown-access.md) |
| Where can players wait? | `npm run arena -- pace --reef=kelp` | [Matched branches](research/reef-pacing.md) with waiting, spending and different blessings |
| Did anything in the reference move? | `npm run balance -- --check` | All courses and all named cases. Exits nonzero for a difference. |
| What is the agreed reference? | `npm run --silent balance -- --matrix` | Markdown from the saved results, without rerunning combat |

Use `npm run --silent balance -- --json` for the complete comparison. Add `--json` to a sweep to see individual seeds, encounter IDs, opening commands, spending, first leaks, waves reached, ending health and final leaks. Sweeps are extra experiments. Their results below are dated observations, separate from the automatically compared cases.

## What we protect

| Area | Questions | Evidence to use |
| --- | --- | --- |
| Rules and continuity | Can a player move a turret for the documented fee, buy again on a new reef and resume an older save? Are blessings confined to their reef? Does the roster cap stop recruit offers? | [Expedition](../tests/expedition.test.ts), [checkpoint](../tests/checkpoint.test.ts), [save](../tests/save.test.ts) and [recruitment](../tests/recruitment.test.ts) tests |
| Enemy identity | Does a Puffer's dash still alter blast damage? Does a Manta redirect the right damage? What changed when a swimmer gained one HP? | [Matchup tests](../tests/matchups.test.ts), scaled stats for each encountered variant and first changed wave |
| Recruit value | Did the turret fire, deal damage or use its ability? Did a mutation trigger? Can a winning team survive losing that mutation? | Per-species output, mutation triggers, `ember-hold` vs `ember-bite`, `*-veil` vs `*-fan`. To claim a recruit is necessary, also compare a same-cost replacement. |
| Geography | Does a center cluster dominate? Does a good opening collapse after the fork? Is a pair useful on a bend and weak in split water? | Short controls, real terrain, `ember-false-start-*`, Crown and partner comparisons below |
| Pacing | What changes after wave five? Can you skip purchases but still need to choose the right blessing? | `temple-wait`, `kelp-wait`, time per wave and [pace](agent-playtesting.md#test-the-pacing-of-an-authored-reef) |
| Decisions | Does choosing Strong or Last for Pods improve a clear? Are upgrades worth their price? | `ember-original` vs `ember-strong` and `ember-last`, spending sweeps and [targeting study](research/replay-decisions.md) |
| Economy and chance | How much does the arrival purse matter? Does spending now beat banking? Can a desired recruit fail to appear? | Crown at 223 and 294 pearls, same-draw shop policies, [offer tests](../tests/offers.test.ts) and [shop study](research/shop-economy.md) |
| Player experience | Did the player see the leak coming, feel clever saving or know what to try next? Do the formation and damage cues read at gameplay zoom? | [Human recordings](playtesting.md), flags and desktop playtests. Simulation cannot answer these. |

**Future questions.** Before adding a reef, specify one geography decision, a tempting mistake and a recovery route. Compare at a low and high arrival purse, with common and awkward teams. Try draws held back from tuning. A separate [unlocked-profile comparison](agent-playtesting.md#balance-baseline) can expose a difficulty cliff. Keep the normal order fixed. Procedural levels, campaign selection and a second starting species remain open design questions.

## Short geography controls

Every course is one wave, 40 units per swimmer and 20 units to the firing line. The same lineup faces the same departure times. A solo plant sits at (0, 2) and a partner at (0, −2). Use all eleven individuals plus Coral/Sponge, Maw/Sponge, Anemone/Pod, Clam/Snapreed, Orchid/Veil and Veil/Anemone. Both members have the same level. The game charges the actual costs. Unlimited practical health and a 1,000-pearl test wallet let every school finish. Compare damage, effects, costs and leaks. There is no campaign victory in these controls.

| Shape | What changes |
| --- | --- |
| Straight | One pass across the firing line |
| Bend | One 180-degree turn with straight approaches |
| Winding | Two opposing bends around the firing line |
| Early split | One gate divides after 8 units. The two branches meet at the seed. |
| Late split | One gate divides after 32 units. The shorter branches are narrower. |
| Early merge | Two gates share the last 32 units. |
| Late merge | Two gates share only the last 8 units. |

For the two-route controls each pack alternates routes. The game uses its normal 60 Hz combat rules. School 1 is the opening Dart school, 16 mixes speeds and sizes, and 19 includes Manta protection and heavier swimmers. There are no rocks, upgrades during combat, blessings or mutations. Test charts exist only in [the offline tools](../tools/agent/balance/lane.ts).

A level-two Clam and Snapreed stopped 10 of 17 in a straight line, 14 on one bend, 13 through opposing bends, 3 on an early split and 5 on a late merge. Keep a weak straight-line result when a turret depends on geography. Confirm the effect on at least one playable reef before changing prices or damage.

## Placement and upgrade matrix

**Historical comparison.** The counts below belong to the revision shown. Rerun the [placement and upgrade commands](#what-to-run) before citing a current result. The generated matrix and these extra sweeps have separate histories.

Measured on gameplay source `f4a141d.67b66e7fc8`. Each fraction is a full ten-wave clear count across the 32 opening schedules on that reef. Each schedule has equal weight. The last five waves are fixed. Each row holds the available purse, starting health, species order, blessing preference and draw set constant. The original trio is Coral, Anemone and Pod. The partner rotation is Coral, Sponge, Clam and Snapreed. Each team uses the same opening purchases across its four layouts.

| Placement sweep | Opening spend / budget | Cluster | Spread | Spaced pairs | First gate |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ember, original trio | 155 / 165 | 32/32 | 24/32 | 32/32 | 32/32 |
| Ember, partner rotation | 163 / 165 | 32/32 | 0/32 | 32/32 | 32/32 |
| Crown, original trio | 285 / 294 | 32/32 | 18/32 | 0/32 | 0/32 |
| Crown, partner rotation | 281 / 294 | 0/32 | 0/32 | 0/32 | 0/32 |

Compact favors legal banks near the first strong position. Spread discounts water already covered. Pairs repeat a spread placement followed by a nearby partner. Gate favors the first entrance, even on a multi-gate reef. These are particular algorithms. Different coordinates or a different order can produce another answer.

**Tempting failures.** Crown's spread trio cleared wave one cleanly every time, then lost 14 times. Crown's paired recruits also cleared wave one cleanly every time, then lost all 32. On Ember the same paired recruits won all 32. This is a useful test of overgeneralizing from one reef. Compare `ember-partners-pairs` and `crown-partners-pairs` against their spread and compact controls before drawing conclusions about an individual species.

| Upgrade sweep | Mixed | Rush level 3 | Group to level 2 first | Plant wide first |
| --- | ---: | ---: | ---: | ---: |
| Temple, Coral, compact | 1/1 | 1/1 | 1/1 | 1/1 |
| Ember, original trio, compact | 32/32 | 32/32 | 32/32 | 32/32 |
| Crown, original trio, compact | 32/32 | 32/32 | 32/32 | 32/32 |
| Crown, original trio, spread | 18/32 | 18/32 | 8/32 | 10/32 |

Mixed opens with a pair and alternates one new plant with two upgrades when affordable. Rush completes one plant before adding the next. Even fills a group of at least three, raises all to level two and then all to three. Wide doubles that group size. The last three policies save when the next intended action is too expensive. Crown's spread rush and even strategies both opened with 291 pearls spent and the same final opening board. They differed in later purchases. Sites can subsequently change as range, income and coverage change.

The eight sweeps total 900 simulated attempts, including repeated controls. These are scripted strategy comparisons. They cannot establish player win rates. Reproduce placement rows with `--sweep=placements` and cases `ember-original`, `ember-partners-pairs`, `crown-original-106`, `crown-partners-pairs`. Use `--sweep=upgrades` on `temple-coral`, `ember-original`, `crown-original-compact` and `crown-original-106`.

## Reviewing a change

1. Run `npm test`. It checks game rules, all short controls and eight representative cases. Run `npm run balance -- --check` for the complete set, especially for a change to income, costs, a swimmer or a wave.
2. Find the first changed wave. Read school changes separately from purchases, leaks and health. A changed lineup, placement rule or budget changes the question. New and removed cases are reported separately. Damage rounds to whole points and combat time to hundredths of a second.
3. Inspect a clear that turned into a loss and a loss that became a clear. Review any lost ability triggers even if both still win. Recheck relevant sweeps and a human playthrough. A strong, discovered site can stay strong. A specialist can have a poor matchup.
4. To add a question, give it a stable ID and an explicit control in [cases.ts](../tools/agent/balance/cases.ts). Isolated cases use legal roster and upgrade rules but grant specified recruits and mutations. Expedition cases actually draw, recruit and pay. They favor Maw and Clam, then mutations, then the first available option. Early spends at all shops, save skips the first, and skip spends nothing. No refreshes, repairs or mid-wave corrections. These are three sample draws, including a known successful one.
5. Only after reviewing the differences, run `npm run balance -- --accept`. This replaces the entire saved reference and regenerates the matrix. Inspect both diffs and commit them with the reason. Keep earlier results in Git. A missing or illegal action requires investigation before recording a replacement.
