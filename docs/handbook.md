# Reefkeeper handbook

**Help the player learn to read a reef, make a bet on a living defense, and change course when the sea deals them something unexpected.** Protecting the seed through Crown is the objective. The reason to start again is a new idea about what might work.

This is an internal design and development guide. The examples contain discoveries we want players to make for themselves. Keep named combinations, optimal sites, testing targets and winning recipes out of player-facing copy. Explain individual effects, costs and consequences clearly.

## Start with the task

| I need to… | Start here | Check the result against |
| --- | --- | --- |
| Understand why a rule exists | [Design decisions and tradeoffs](design-principles.md) | [Live rules](expedition-rules.md) and [proposed experiments](research/gameplay-experiments.md) |
| Plan a human playtest | [First desktop group](human-playtesting.md) | [Pacing measures](research/decision-density.md) and [evidence for a change](balance.md#evidence-for-a-change) |
| Understand a fresh expedition or an older save | [Playing locally](guide.md#play-locally), [expedition rules](expedition-rules.md), [vocabulary](../CONTEXT.md) | [Runtime and versioning](architecture.md) |
| Investigate a human playthrough | [Private campaign history](remote-playtests.md) or [local journal and replay](playtesting.md) | Build, combat version, seed, actual purchases and first point of divergence |
| Change a reef or enemy | [Geography](geography.md), [workbook](research/geography-workbook.md), [enemy attributes](enemy-attributes.md) | [Pacing](agent-playtesting.md#test-the-pacing-of-an-authored-reef), [balance cases](balance.md), real placement at play zoom |
| Design a recruit, mutation or starter | [Build hypotheses](research/builds.md), [synergies](research/reef-synergies.md), [opener comparisons](research/opener-balance.md) | [Earned drafts](research/mutation-economy.md), [access and strength](research/climb.md), [implementation](architecture.md) |
| Check difficulty or an economy change | [Balance method below](#how-we-balance), [tooling](tooling.md) | [Matrix](research/balance-matrix.md), [choice study](research/choice-study.md), [past rounds](research/climb-results.md) |
| Change a screen, model or effect | [Desktop UI review](ui-review.md), [turret materials](art/turrets/materials.md) | Input, combat readability at distance, [performance history](performance.md) |
| Fix lag, a stale preview or a lost save | [Architecture](architecture.md), [commands and side effects](tooling.md) | [Performance checks](performance.md) and a same-build browser reproduction |

**How to resolve disagreements.** The player's current request sets the direction. Use [expedition rules](expedition-rules.md) for the intended live contract. Verify what actually ships in source and tests for the relevant combat version. Record any disagreement explicitly. The original brief, [early state of play](state-of-play.md), [roadmap](roadmap.md), [research archive](research/README.md) and dated audit reports describe different moments. Check their assumptions before bringing an idea back. A proposed species, an experiment flag or an old screenshot can exist without corresponding live behavior.

## What makes a good decision

| When | What the player is working out | What the game owes them |
| --- | --- | --- |
| At a site | Will I get two passes around a bend? Will they cross this turret? Should I cover the join or a neglected gate? | An honest placement ghost, usable land, clear water at close zoom, a visible seed and readable routes at overview |
| During a wave | Which enemy just got through? Did my trap, chain or slow help? Is the emergency purchase worth it? | Visible attack contact, recognizable enemy behavior, accurate costs and time to react. Avoid stealing a click when the wave ends. |
| Between waves | Upgrade this turret, buy another, or risk saving for later? | A useful preview of the next school. A blessing should affect what the player can try on this reef. |
| Between reefs | Invest shells now, leave room for a partner, or pivot to a card that works immediately? | Understandable eligibility, the chance to miss, an obvious shop stop and a clear account of what carries forward |
| After an expedition | What would I try next? Which part of that defense did the work? | A legible recap, individual and species reports, Lineage progress even after defeat, and a short path back to a new choice |

The reef itself is part of the reward. Preserve the sense of tending a beautiful, dangerous underwater place. Give plants distinct silhouettes, physical windups and luminous anatomy. Keep ambient movement quieter than combat. Check crowded boards at normal distance before polishing a close-up. Show the effects of a good interaction without printing a recipe for it.

## Design commitments and their tradeoffs

- **Let map knowledge pay off.** The five reefs stay in difficulty order. Each has [three authored layouts](geography.md#replay--2124) with the same tactical lesson. Temple teaches bends, Kelp introduces pressure on a second approach, Ember splits, Mirror brings two gates together, Crown asks for coverage of three. Vary incoming schools within the rules. A learned central cluster on Ember is legitimate. Investigate when the same answer works everywhere, across drafts and budgets. Procedural layouts and multiple campaigns remain future ideas.
- **Give each opener a reason to want different ground.** Coral wants active neighbors, including other Corals. A sustained recruit contributes slightly more at base speed. Drum rewards uninterrupted contact with successive targets. Urchin trades cadence for long sightlines and isolation. Test a proposed advantage against its opportunity cost. An extra neighbor can feed one opener and cost another Solitude. Only one opener may occupy a roster.
- **Make commitments matter.** Pearls buy a fresh defense on each reef. Saving can pay off later, at the risk of a leak now. Shells let a player invest in the shop without giving up a planting. A new recruit takes a scarce slot, changes later offers and still costs pearls to plant. Automatic healing between reefs requires Regenerative Bloom. Selling during the final wave is locked so a spent defense cannot be cashed out behind the last swimmer.
- **Leave room for bad bets.** A useful pivot should be plausible. The perfect card can stay rare. A focused two-species board can succeed with a smaller eligible pool, and some combinations can fail. Count plants actually used separately from forced draft picks. Treat full-health finishes as a clue to investigate savings, leaks and healing. There is no quota for them.
- **Keep enemies learnable.** [Base swim speed](enemy-attributes.md#base-swim-speed) belongs to the species and variant across every reef, lane and wave. Change geography, counts, composition and lane assignments for difficulty. Preserve real combat slows, stuns and other documented behaviors. Check arrival at the contested bend as well as at the seed.

### How to judge a new ability

Start with the behavior you hope to see. For Living Battery, a player should sometimes prefer buying a neighbor over upgrading one Coral. The neighbor has to attack. An idle plant offers no charge. That makes the overlap of two useful firing windows matter as much as the distance between roots. Compare one level-two Coral with two level-one Corals at the same opening budget. Move the neighbor just outside the radius, then try a recruit. Record time in contact, discharges, leaks and remaining pearls. A win with no discharges needs another explanation.

Use these questions before adding a card or changing a species.

- **What is the trade?** Name a site, partner or enemy where the mechanic shines and one where it struggles. If increasing cadence, check damage, overkill, interrupt windows and effects that roll on each shot. Equal average damage can produce different outcomes against a fast school.
- **What exactly triggers it?** Count opportunities at the right unit. Burning Spore rolls once per blast. Fever Tide needs a fresh direct dose and an eligible neighbor to spread. A low chance can become reliable on a dense board. Compare a single plant with several on the same budget. Verify replay and resume preserve the rolls.
- **Who benefits?** Separate the primary effect, any colony bonus and any newly earned upgrade discount. A card can have value even if its owner sits out a reef. Check the [mutation catalog](research/mutation-table.html) and [placement experiments](research/colony-bonuses.md) before adding another global effect.
- **Can the player see why?** Stormcoil shields resist the openers until a recruit hits. The same rule follows that variant everywhere. Check that the response looks different before and after a shield breaks. An unexplained failure can feel like a broken turret.

## How we balance

1. **State a decision that might change.** “Will I plant a second Coral here instead of upgrading the first?” is measurable. Define what should get better, which alternative must remain attractive and what would make you revert. Capture the current build, rules, pilot, conditions and comparison first.
2. **Find the mechanism cheaply.** Test activation, timing, price or eligibility in isolation. Use short control routes to separate reach from geography. Compare compact vs spread, one max upgrade vs several partial upgrades, and plausible weak sites as well as strong ones. A straight lane can eliminate a bad idea quickly. Take promising changes back to authored reefs.
3. **Separate opportunity from payoff.** Track eligible → offered → taken → planted or applied → triggered → useful. Measure access on natural draws, including missed partners and the cost of refreshes. Give matched boards the same budget, health, waves and choices to test power. Let buyers change purchases in a second comparison if the effect changes affordability. A forced Crown loadout says nothing about the chance of getting there.
4. **Compare the same expeditions.** Default to no Catalysts. Pair on seed, plan, pilot and start state. Count losses turned into wins **and** wins turned into losses. Inspect representative reversals and the first changed action. Report reef clears over entrants as well as expedition wins over starts. Separate acquired species from deployed species and split results by opener. Repeat on fresh draws after selecting a candidate. Run unlocked comparisons separately.
5. **Check against a person.** A high damage share can follow from firing first. A low one can conceal decisive control. Look at first leaks, ability triggers, money held, time under pressure, skipped shops and where play changed. Ask the player what they noticed, what they were saving for and what they would change. Simulations establish consequences. People tell us whether the decision was interesting.

Use the [approved bands and definitions](research/climb.md#approved-goals) for the specific scripted populations. For example, the experimental target is 35–45% and adaptive is 55–65%. Small differences on a handful of seeds are weak evidence. Prioritize large misses, dependence on one answer and changes that survive fresh comparisons. Never translate pilot targets into a human win-rate promise or tune every pairing to win.

## What we learned by combat 21 · December 16, 2026

| Observation | Design response | What could still be wrong |
| --- | --- | --- |
| In human play, ten waves gave saving and spending time to matter. Repeating the same Temple opening could feel routine. Learning the Ember center turned a near miss into an easy clear. | Keep the longer authored run and reward reading the map. Check early decisions after the first win. | Extra income, familiarity and novelty changed together. Watch when a returning player first needs to reconsider. |
| A player found Maw and Clam useful alongside Coral. Veil with Anemone got through the first two reefs and stalled on the third. | Preserve the chance of an interesting failure. Check whether another offered choice could have changed the outcome. | One report cannot establish that a pair is generally weak or that the player recognized its contribution. |
| Extra purchases could compensate for missed mutations. In [86 fresh earned drafts](research/mutation-economy.md), the paired-card Ember clears rose from 19 to 32. | Combat 20 made the first mutation covering a species save 6 pearls per future upgrade. Additional cards still grant abilities. | These were constrained Ember starts. Check repeat fees, paired discounts and late spending in full expeditions. |
| [Living Battery](research/opener-balance.md#living-battery) changed experimental Coral wins from 25 to 27 of 48 and adaptive from 29 to 31 on the same 48 seeds. Each pilot gained three wins and lost one. | Combat 21 rewards nearby attacks. The Crown checks held at 24/32 mixed and 0/32 Coral alone. | The Crown loadouts differ. Compare each to its own baseline. Revisit the Temple reversal on seed 353207217, plan 10, and validate on a larger fresh population and with players. |

## Leave the next person evidence

Update the relevant rule, focused test and linked study together when behavior changes. Keep the old comparison dated. Record the question, revision and combat version, exact command or human setup, seed group, population and exclusions, result with denominators, counterexample, decision and remaining uncertainty. Mark work as proposed, tested in isolation, integrated, browser-checked or player-confirmed as appropriate. When a new tool or performance pass lands, add its use and evidence to [tooling](tooling.md) or [performance history](performance.md).
