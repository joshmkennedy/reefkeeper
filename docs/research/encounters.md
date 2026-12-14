# What is coming around the bend?

**Try a visible convoy first.** A manta rushing six puffers toward a bend creates a dilemma. Destroy the escort to buy time, or keep it alive long enough for a Spore Pod to hit the whole accelerated school. A player should be able to predict the result, watch it happen and try the other approach next time.

This is a research proposal for the five-wave game at `ee14380`. The experiments below ran in memory. No encounter changes shipped.

## What happens today

[Game](../../src/game.ts) uses the same five schedules on every reef. Packs arrive one species at a time, with a fixed extra 1.25 seconds between packs. Swimmers take turns on routes. [Counters](../../src/hud.ts) lists species, strengths, sizes and traffic totals. Two waves with identical rosters can have entirely different timing, which those totals cannot communicate.

- An unboosted puffer takes 60% of area damage. After its first surviving hit it inflates for 0.55 seconds, then dashes for 1.2 seconds. A dash **or** nearby manta changes area damage to 140%. These bonuses do not stack. The same base 23-damage spore can deal 13.8 or 32.2 depending on conditions **at impact**. Arc Coral gets a steady 20% bonus against puffers.
- A manta boosts other species within 4.5 units by 30%. It cannot boost another manta. A Tide Anemone slows by 52% and a pod takes 0.35 seconds to land. That makes the escort a risk and an opportunity. The [current encounters and attacks](../../src/game.ts) already support this choice.
- The [reef forms](../../src/enemies/progression.ts) change names and silhouettes. Health scales by wave, while actual speed and health also depend on species and size. Keep each family's tell recognizable as the art evolves.

## Two simulation checks

I replayed the [five legal example runs](../../tests/reefBattles.test.ts) at 60 simulation ticks per second with their original placements, upgrades, blessings and default targets. I sampled the furthest live swimmer after each tick. All five finished with full seed health. The furthest swimmer in **any** wave reached approximately 11% of its route on Sunken Temple, 6% on Kelp Chasm and 15% on Ember Atoll. On Mirror Shoals and Crown Trench the same check reached 87% and nearly 100%. These are examples of successful strategies, not average player performance.

**Convoy experiment.** I changed only spawn times in wave five. Each swimmer kept its original route, size and stats. In original order within each species, puffers entered at 5.30, 5.70, 6.10, 6.60, 7.50 and 8.00 seconds, mantas at 6.85 and 7.90, and eight jellies every 0.45 seconds starting at 12.00. All other times stayed fixed. Sort by time after assigning routes. In a live prototype the preview should read that same schedule.

| Across five wave-five runs | Original | Convoy |
| --- | ---: | ---: |
| Puffers observed with manta boost | 0 of 30 | 28 of 30 |
| Area hits on manta-boosted puffers outside their own dash | 0 | 52 |
| Seed health at the end, reefs in campaign order | 10, 10, 10, 10, 10 | 10, 10, 10, 10, 6 |
| Furthest live swimmer on Temple, Kelp, Ember | 11%, 6%, 12% | 13%, 7%, 14% |

This isolates an opportunity to see the counter. It does not prove anyone noticed it or that the best strategy changed. The first three entrance clusters still won easily.

**Mirror Shoals experiment.** Its [two approaches](../../src/layout.ts) measure 122.9 and 123.3 units before the shared channel. A standard west crab leaving at 0 and an east eel leaving at 19.2 seconds reach the junction about 0.03 seconds apart at base speed. That is a chance to use a slow on one arm to separate the arrivals, or concentrate splash at the junction.

I tried wave three with four west crabs at 0, 0.7, 1.4 and 2.1 seconds, seven jellies on their existing routes every 0.4 seconds from 4.0, two large east eels at 12.9 and 13.3, and four standard east eels every 0.4 seconds from 19.2. The example build still won with 10 health. Wave duration dropped from 77.1 to 63.7 simulation seconds. A better collision alone still rewards waiting at the merge.

## What to borrow

- [George Fan's Plants vs. Zombies talk, slides 145–153 and recap](https://media.gdcvault.com/gdc2012/slides/Design%20Track/Fan_George_How%20I%20Got.pdf#page=145) recommends spacing instruction and making an enemy's behavior understandable by seeing it. Show the puffer's ordinary dash before layering on a manta.
- [Subset's Into the Breach description](https://store.steampowered.com/app/590380/Into_the_Breach/) makes advance notice of attacks central to planning. In real time, show the decisive meeting point before spending pearls. Avoid asking players to react within a fraction of a second.
- [Valve's Left 4 Dead presentation, slides 64 and 78–81](https://steamcdn-a.akamaihd.net/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf#page=78) separates encounter pacing from raw difficulty and uses bounded variability. Author a peak and a breather, then test arrival timing at the defenses. A gap between spawns does not guarantee a gap in combat.
- [Riot's visual clarity guidance](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) emphasizes silhouettes and attention proportional to consequence. Keep the existing blue chevrons for acceleration. Give the decisive convoy one cue on the minimap and a short preview line. Skip more flashing hit effects.

## Two proposed five-wave scripts

Keep total headcounts of 10, 17, 17, 27 and 33 so each run has the same possible kill income. These are alternative scenarios to test, with only the two timings above simulated.

| Wave | Sunken Temple · learn the convoy | Mirror Shoals · manipulate arrival time |
| --- | --- | --- |
| 1 | Two dart schools show how spacing affects coral jumps. | Send five west darts, then five east. Let players spot the shared exit. |
| 2 | Six jellies, five puffers, six jellies. Forecast “Puffers dash after the first hit.” | Send the five puffers west and the twelve jellies east. Preview both gates separately. |
| 3 | Space out the four crabs and let six eels overtake them. Seven jellies reward holding an area attack. Compare First and Strong targeting. | Try the synchronized crab and eel arrival above. Offer a small optional pearl cache for stopping the west lead crab by the last outer bend. Test the cache separately. |
| 4 | Let one manta escort three jellies early, pause briefly, then send the remaining two mantas with six jellies, eight darts and seven eels in groups. | Send eight darts and seven eels east while three mantas carry nine jellies west. Preview which arm is accelerated. |
| 5 | Run the measured convoy. Forecast “Mantas speed up puffers. Blasts hit harder.” | Swap which gate gets the convoy. Give the other four crabs, seven eels and six darts. Preview both before the last blessing. |

**Why venture upstream?** Test one optional objective on Mirror. Put the cache at an identifiable landmark that the junction towers cannot reach. Award a modest one-time payout such as six pearls if the lead crab dies by that point. A spread-out damage-over-time build could tag it early if that build is introduced. A burst player could focus it there. A control player could leave the cache and take the convoy at the merge. No seed damage for missing a bonus. Limit the reward so an early miss cannot lock out recovery.

**How much chance?** For the first comparison keep all blessings fixed. Later, draw from tested schedules before the preceding reward and show the selected formation alongside the choices. Preserve it through planning and combat. Always allow full-price pre-wave selling, keep all three base defenses available and allow a player to finish without a specific draft. Reject schedules that require a lucky draw or a precise mid-wave click.

## Playtest decision

Alternate the order of baseline and convoy runs with the same starting resources. Before the wave ask where the dangerous moment will happen. Afterwards ask what the manta changed and what the player would change next time. Record the first target change, pre-wave relocation, actual boosted hits, leaks and time to first contact. On Mirror separately compare the same schedule with and without the cache. Track voluntary upstream spending, time spent waiting, and whether anyone regretted skipping it.

Keep the convoy if players can describe both approaches and try different answers. If the cache becomes a compulsory errand, cut it. If most people still wait at one bend and never reconsider a placement, the next experiment should change where threats enter or what needs protecting. More health alone cannot establish why another stretch of reef is worth defending.
