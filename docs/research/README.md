# Reefkeeper research

The [developer handbook](../handbook.md) explains which decisions carried forward. See the [tool index](../tooling.md) to reproduce a comparison and [performance history](../performance.md) for browser measurements.

Start with the [geography decisions](../geography.md), [answered workbook](geography-workbook.md) and [expedition rules](../expedition-rules.md). The [reef playtests](reef-playtests.md) compare the earlier fork, final layouts and enemy schools. Earlier hatch, cache and campaign pitches below are historical explorations.

## Internal design notes

- [Gameplay experiments](gameplay-experiments.md) tracks proposed comparisons, deferred work and decision criteria. [Decision density](decision-density.md) defines pacing measurements and their limits.

[Browse all 51 mutations](mutation-table.html) by required species, effect and numerical change. Filter for colony bonuses or primary effects only. See the [combat 18 comparisons](colony-bonuses.md) for the placement, cost and chance experiments.

- [Mutation catalog](mutation-catalog.md) describes four or five mutations per species. [Mutation builds and draft experiments](mutation-playtests.md) covers twelve draft studies and six focused two-species comparisons. [Expedition tuning](climb.md) tracks the targets and reproducible experiments.
- [How often can players assemble the Crown opening?](crown-access.md) compares recruitment choices on 20,000 seeds and the cost of saving on Mirror.
- [Does Tide Anemone make the Crown cluster too forgiving?](anemone-balance.md) compares slow strength and refresh rules across budgets, formations and specialist teams.
- [Why is the Crown cluster so reliable?](crown-cluster.md) tests moving the formation, replacing one species at a time, changing the budget and deferring a purchase.
- [Balance matrix](balance-matrix.md) lists each test course, reef case, expedition and recorded outcome. The [balance guide](../balance.md) includes the placement and upgrade results across draws.
- [Combat 21 preflight](2026-12-16-preflight.md) compares first fire, saving and placement across five reefs, records browser checks and tests a practice-only discharge and a Kelp lane change.
- [Which waves change a decision?](reef-pacing.md) compares waiting, buying and choosing a site or blessing from the same board, with a repeatable test for future reefs.
- [Ten waves and enemy speed](ten-wave-balance.md) compares recorded expeditions, matched five- and ten-wave attempts, late purchases and the effect of speed on placement.

- [What would I try next?](replay-decisions.md) covers targeting, longer waves, health bars and the next playtest. [Reference games](replayability-references.md) compares arrival timing, shop choices and balancing methods.
- [Five-reef balance check](five-reef-balance.md) covers the 25-wave expedition, 384 scripted attempts and a paired comparison of Ember placements.
- [Returning to Sunken Temple](returning-to-temple.md) records the first-play and replay tradeoff, the single-Coral opening, and open questions about counters and a second starting species.
- [What is a shell worth?](shop-economy.md) compares spending early, saving for a later draw, switching teams and earning permanent unlocks on the earlier three-reef route.
- [Ember strategy study](ember-strategy.md) compares team composition, placement, recruitment, spending and post-game ratings. Includes an offline way to replay the comparisons.
- [Designing for builds](builds.md) covers the proposed rooted species, choices when a draft misses and how to test interactions.
- [When the same bend wants a different build](reef-synergies.md) records the original Kelp comparison, combat opportunities and future terrain experiments.

## Six directions for Reefkeeper

[Try a recruitment choice and a shop visit](mutations.html) · [Mutation and ability ideas](mutation-ideas.md) · [Roguelike references](mutation-references.md)

**December 13 direction update:** Josh wants a multi-reef run that ends on defeat and restarts at the first reef, with an accumulating roster, mutations and clear rewards. See the [run progression draft](run-progression.md) and [How Many Dudes? research](how-many-dudes.md). The campaign and retry experiments below remain historical proposals; the new draft separates the chosen direction from details still open.

[Open the illustrated pitches](pitches.html) and choose **Another situation** to compare three possible decisions for each concept. These are design proposals for the desktop game at `ee14380`. The six research memos below include the primary sources. The separate water study is playable. The proposed campaigns, cards and encounters have not shipped.

## The choice I would test first

**What if I can turn this enemy's trip through the reef into my weapon?** A player who poisons a swimmer wants it alive long enough to spread the infection. Another wants a whole school held on a bend for a second blast. A third breaks a dangerous escort with rapid fire before the convoy reaches the turn. Each player should want to show someone a different moment in the same encounter.

Start with **Hatching Grounds** on Kelp, then **Living Reef**. The former asks where to fight. The latter asks how to fight. Combining them too early would make it hard to tell which decision changed a run. Keep free placement, the existing five-wave format, the new campaign map and the seed as the sole loss condition.

| Pitch | What you do now | What you come back to try | Biggest risk |
| --- | --- | --- | --- |
| [Living Reef](pitches.html#living) | Specialize a defense after wave one, then find upgrades that combine with it. | Change the order of poison, control and finishing blows. | A single damage upgrade still beats every combination. |
| [Hatching Grounds](pitches.html#hatch) | Read a developing hatch, then decide where to intercept it. | Learn new layouts of temporary entrances on familiar reefs. | The entire cluster just moves to the seed. |
| [Pearl Divers](pitches.html#pearls) | Spend the bigger opening on a forward bed or reinforce the exit. | Experiment with different starting advantages and optional contracts. | Early success snowballs, or skipping a side objective feels like failure. |
| [Ride the Current](pitches.html#current) | Decide when two schools collide and whether a manta should live. | Master formations across different currents, tide tools and gates. | Timing cues disappear in the effects. |
| [Symbiosis](pitches.html#symbiosis) | Pass effects between distant organisms in a deliberate order. | Assemble new combinations of producers, carriers and finishers. | Too many invisible rules or a single required chain. |
| [The Deep Expedition](pitches.html#voyage) | Decide which trait can carry the next defense. | Risk a longer expedition, build a personal garden and retry a known seed. | The player has to repeat a solved reef to get to the fun part. |

## The evidence behind the pitches

The [five legal test builds](../../tests/reefBattles.test.ts) kill all 104 enemies without taking seed damage or issuing an order during a wave. Each uses a cluster of three plants by the end. The following results come from [the simulation](../../src/game.ts), not a sample of people playing. Time is simulated at 1× and excludes menus.

| Reef | Farthest live swimmer in the reference run | Wave 5 first shot | Wins out of 81 blessing sequences | Zero-damage wins | Unaffordable plans |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sunken Temple | 10.6% | <0.1 s | 50 | 42 | 0 |
| Kelp Chasm | 5.6% | <0.1 s | 50 | 30 | 0 |
| Ember Atoll | 15.2% | <0.1 s | 53 | 30 | 0 |
| Mirror Shoals | 87.3% | 31.4 s | 81 | 61 | 0 |
| Crown Trench | 99.9% | 32.5 s | 4 | 1 | 22 |

The first two numerical columns use the reference blessings. The last three try every combination of four choices of three while keeping purchases, locations and targeting fixed for that reef. Unaffordable plans stop before the required purchase. They are neither wins nor confirmed losses. A human could adapt spending. Healing does not erase damage for the zero-damage measure.

**The first three reefs reward erasing the entrance. The last two reward waiting.** On Kelp the reference run took 97.3 seconds. Moving only the Pod to the first lane's halfway bend at (−5, −9) still left the seed untouched but took 180 seconds. At (21, 15) it took 325.7 seconds. For a player trying to clear quickly, staying put makes sense. On Mirror, waiting for the merge won even with every possible reward sequence in the current schedule. Adding randomness alone could give that player very little reason to adapt.

### One experiment that reverses the incentive

On wave three in Kelp, move just four existing jellies to a visible hatch 65% along the course. Keep enemy stats, timing, purchases and blessings fixed. Preview it before the wave so the player can use the existing full refund.

| Same investment | Today | With the hatch |
| --- | --- | --- |
| Keep everything at the gate | 10 HP in 21.9 s | 6 HP in 29.1 s |
| Move the Pod to the outer bend | 10 HP in 84.5 s | 10 HP in 26.8 s |
| Move all three to the far bend | 10 HP in 84.3 s | 10 HP in 84.3 s |

That one edit makes the split both faster and safer than the gate. A downstream cluster remains viable. [The layout study](level-design.md) records the scenario, the coordinates and the 59 out of 83 legal sites that caught the hatch quickly. The next experiment should test whether a player can anticipate the opportunity and enjoy choosing a response.

## How much money should bigger reefs give?

**Try 90 at the first two-gate reef and keep 60 on the teaching reef.** Thirty buys one Arc Coral. The player could instead buy an Anemone and keep ten, or spend 85 on all three species immediately. The last option risks removing a good wave-two choice. Test an 80-pearl alternative if players always buy the full set. Scale by the number of approaches that need attention. Kelp's single channel is longer than any Crown approach, so distance alone is a poor guide.

I tested adding one or more towers to the reference plans. Each extra 30 bought an Arc Coral immediately. The 20-pearl case bought a Tide Anemone. Cluster sites maximize route coverage within five units of the original Arc. Forward sites do the same near successive gates. The search uses integer coordinates, excludes exposed sites and checks generated rocks. Later purchases and targets stay fixed. The earned version pays 30 after a clean first wave and spends it identically. All tested reference openings earned it.

| Crown opening | Wins near seed / forward | No damage near seed / forward | Plans short of funds near seed / forward |
| --- | ---: | ---: | ---: |
| 60, reference | 4 | 1 | 22 |
| 80, one extra slow | 27 / 0 | 0 / 0 | 16 / 24 |
| 90, one extra Arc | 33 / 23 | 5 / 1 | 16 / 16 |
| 60 then earn 30 | 33 / 23 | 5 / 1 | 16 / 16 |
| 120, two extra Arcs | 51 / 35 | 9 / 2 | 16 / 16 |
| 150, three extra Arcs | 60 / 53 | 25 / 15 | 16 / 16 |

Each cell compares 81 pick sequences per policy. The surprising slow result applies to one particular spot and script. Delaying one lane can change which packs meet. That result merits a closer look before changing anemones.

- On **Crown**, one forward Arc shortened the fifth wave's wait from 32.5 to 0.1 seconds but cut only 1.4 seconds off the whole reference run. The other approaches still had to arrive. Covering all three gates cut the total from 288.5 to 248.3 seconds. Stacking the same extra three by the seed took 284 seconds and won more blessing sequences.
- On **Mirror**, 90 spent with the extra coral forward cut the sum of the five waits for a first shot from 110.7 to 0.6 seconds. Earning that coral after wave one left 16.9 seconds of initial waits. Clustering it left all 110.7 seconds. Each won all 81 sequences. These are first contacts, not measures of engagement throughout the wave.
- An **earned campaign perk** could be a choice unlocked by defending Ember. Before a later run, take 30 starting pearls or keep one emergency transplant for combat. Keep both available on every retry. A player who earned access by clearing the previous reef sees the same starting money as a fixed grant when they choose it. The decision to forgo a rescue tool is the interesting part. Only the money was simulated.

Extra money buys agency, but also reinforces the best local position. Pair it with a reason to spend forward only after testing each change separately. No permanent stat grind or perfect-clear prerequisite is needed.

## What would convince us?

[Sid Meier's design talk](https://www.gdcvault.com/play/1015756/Do-Say-The-Right-Thing) connects decision quality to timing, information and feedback. [Steve Bromley's playtest guidance](https://gamesuserresearch.com/find-the-fun-measuring-enjoyment-in-games-user-research/) explains why the reasoning behind a rating is useful. Use the [neutral moderation guidance](https://gamesuserresearch.com/expert-playtest-moderation-ask-unbiased-questions/) and avoid telling players that spreading out is the goal.

1. **Location.** Give six players the current and modified Kelp wave in alternating order. Same budget, same offers, same zoom. Before launch ask “What do you expect to happen?” Afterwards ask “What made you choose that spot?” Record voluntary moves, leaks, time to contact and moments of waiting. Keep the hatch if at least four spot it unaided and at least two different defenses work. Revisit it if everyone simply shifts the same cluster to the seed.
2. **Build.** Replay the better encounter with three fixed opening evolutions. Offer a free second attempt. Watch whether players choose a different direction, change positions or targets and can point to the moment their combination worked. Shuffle later offers only once the directions are legible. Track dead offers and unavoidable losses on identical seeds.
3. **Budget.** Compare 60, 90, and 60 plus 30 after a clean wave on Mirror, rotating the order. Watch how the first purchase changes, whether both gates get attention and whether wave two still presents a meaningful choice. Keep normal fog for this comparison.
4. **Visibility.** Use the separate zoom preview to compare H on and off with the exact same board. Ask players to trace the path, locate all three plants and place one more. If haze increases rejected drops, hides enemies or makes players zoom repeatedly for routine actions, reduce it. Keep placement warnings legible at every distance.

These are proposed small-sample screening rules. No human playtest has been performed for this research pass.

## Research and reproduction

[Draft design](roguelike-drafts.md) · [Tactical play](tactical-play.md) · [Level design](level-design.md) · [Enemy timing](encounters.md) · [Pearl economy](economy.md) · [Campaign loop](campaign-loop.md)

Run from the repository root with Node 24 and the project's installed dependencies. The first probe uses simulation terrain. The opening study loads a separate garden per process. It checks both the reference run and the exhaustive sweep when requested. Placement searches are bounded examples. No changes to the player's save are needed.

```sh
node --experimental-strip-types docs/research/probe.mjs
node --experimental-strip-types docs/research/probe.mjs --move-pod
node --experimental-strip-types docs/research/opening.mjs mirror --sweep
node --experimental-strip-types docs/research/opening.mjs crown --sweep
```

The [desktop study patch](visibility-study.patch) is for a disposable copy of `ee14380` only. It includes test-only level access and sample currency. The [December 23 implementation](../geography.md#exploration--1720) adapts the visual effect to the current camera. To reproduce the original study locally on a free port, use the following from the root.

```sh
study=$(mktemp -d)
git archive ee14380 src public package.json index.html tsconfig.json | tar -x -C "$study"
ln -s "$PWD/node_modules" "$study/node_modules"
patchfile="$PWD/docs/research/visibility-study.patch"
(cd "$study" && git apply "$patchfile" && npm run build && npm run preview -- --host 127.0.0.1 --port 4281 --strictPort)
```

Open [the sample](http://127.0.0.1:4281/?sample=natural#play) with three defenses already planted and 60 pearls remaining. **H** compares depth effects, **M** frames the map, and **R** returns to the gate. The sample is for visibility only. Use [Mirror at 60](http://127.0.0.1:4281/?level=mirror&pearls=60#play), [80](http://127.0.0.1:4281/?level=mirror&pearls=80#play), [90](http://127.0.0.1:4281/?level=mirror&pearls=90#play) or [Crown at 90](http://127.0.0.1:4281/?level=crown&pearls=90#play) for empty-board trials. The links open separate runs within the study's local origin. The earned reward and new builds are research proposals only.
