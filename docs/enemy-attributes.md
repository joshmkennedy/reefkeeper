# Reefkeeper · Enemy attributes

[Turret attributes](turret-attributes.md) · [Growth stage vocabulary](../CONTEXT.md#growth-stages) · [Expedition rules](expedition-rules.md) · [Planned enemy abilities and waves](enemies-and-waves.md)

**Current game reference · December 15, 2026.** A swimmer’s family determines its basic behavior. Its growth stage determines its form and any special traits. Its variant and encounter determine its health. The tactical examples at the end are ideas for testing the six recruits.

## What reaches the seed

Read each pair as **standard / large**. Speeds are reef units per second before effects. Multiply base health by the encounter’s health multiplier and round to the nearest whole point, with halves rounded up. Open **Wave matchups → Enemy stats** to see the resulting health for the selected wave.

| Family | Base HP | Speed | Seed damage | Turret damage per crossing | Behavior |
| --- | ---: | ---: | ---: | ---: | --- |
| Dart | 18 / 24 | 5.6 / 4.5 | 1 | 10 | Fastest unassisted swimmer. Can outrun a delayed hit. |
| Crab | 88 / 112 | 2.8 / 2.2 | 2 | 20 | Highest health and crossing damage. No separate armor value. |
| Jelly | 29 / 38 | 3.9 / 3.1 | 1 | 12 | Often arrives in close groups. Its threat comes from spacing and numbers. |
| Puffer | 32 / 42 | 2.6 / 2.1 | 1 | 14 | Resists area damage at ordinary speed. Inflates and surges after its first surviving hit. |
| Eel | 23 / 31 | 5 / 4 | 1 | 10 | A crossing also disables the turret for 1.6 s. Stormcoils have 20% less base health. They resist 90% of Arc Coral damage or 80% of Drum Kelp and Glass Urchin damage until a recruit connects. |
| Manta | 65 / 87 | 3.4 / 2.7 | 2 | 16 | Absorbs 25% of incoming damage for other families within 4.5 units. |

Enemies have no repeating ranged attack or attack interval. A swimmer damages the seed once on arrival and leaves play. A crossing within **0.9 units** of a turret hits it once per swimmer, even during a long slow. One swimmer can hit several different turrets. Five Crab crossings destroy a full-health stage 1 turret. Surviving expedition turrets heal to full between waves. A defeated standard swimmer drops 1 pearl. A large swimmer drops 2. Escaping swimmers pay nothing.

## Growth stages

Each column shows the usual form on that reef. For example, the first crabs enter in Temple’s third wave as Reef Crabs. Later crabs appear as Sunclaws on Kelp and Bell Thieves on Ember.

| Family | 1 · Sunken Temple | 2 · Kelp Chasm | 3 · Ember Atoll | 4 · Mirror Shoals | 5 · Crown Trench |
| --- | --- | --- | --- | --- | --- |
| Dart | Reef Dart | Needlefin | Rakejaw | Cindermaw | Veilfang |
| Crab | Reef Crab | Sunclaw | Bell Thief | Thornback | Caldera King |
| Jelly | Moon Jelly | Sun Nettle | Ember Crown | Glass Widow | The Watcher |
| Puffer | Reef Puffer | Tiger Burr | Blastcap | Shardback | Blight Maw |
| Eel | Reef Eel | Ribbon Eel | Emberjaw | Bone Eel | Stormcoil |
| Manta | Reef Manta | Moonveil | Basilisk Ray | Omenwing | Night Choir |

A standard Sunclaw and a large Sunclaw share stage 2. Both deal 2 seed damage. The standard one moves at **2.8** and the large one at **2.2**. The larger crab can lag behind its school and still have more health left when it reaches a defense. Mirror Shoals introduces a mixed school on wave 10. Six Bone Eels lead four large Stormcoils. Both sizes of Stormcoil on Crown have the same shield as those visitors. Their lightning fades when another species breaks the shield.

## Wave health and variation

The [five-reef wave table](enemies-and-waves.md#current-browser-build) gives the headcounts for all 25 waves. Temple introduces all six families over five fixed waves. On Kelp, Ember, Mirror and Crown each wave has two authored alternatives. The expedition seed chooses one and a reload keeps it. An older three-reef save keeps its original schedule.

Equal numbers of standard and large swimmers across alternatives keep the potential pearl payout fixed. Total health can still differ. A crab starts with more health than a dart, even when the wave applies the same multiplier to both.

**Temple opener.** Eight standard Darts and two large Darts enter through one gate. Defeating all ten earns 12 pearls from kills. Surviving the wave pays another 30 and offers the first blessing.

**Kelp shortcut.** Swimmers taking the North cut have about 58 fewer units to travel. Even a later group can reach the shared eastern hook first. See the [reef guide](geography.md#current-browser-build) for the two rims on Ember and the additional gates on Mirror and Crown.

## Base swim speed

Species and variant alone set base speed in units per simulation second. Use the same value on every reef, growth stage, wave, gate and route. For example, every standard crab swims at 2.8 and every large crab at 2.2 before effects. A shortcut can bring a crab to the junction earlier. The crab itself moves at the familiar pace.

Tune reef difficulty with route geometry, swimmer counts, species and variant mix, and lane assignments. Keep the same speed rule in the playable game and in balance experiments. A change to a variant’s base speed applies everywhere it appears. Temporary combat effects still operate by their own rules. The 2× playback control advances the entire simulation together.

[The movement regression test](../tests/swimSpeed.test.ts) checks the stats, spawn speed and distance throughout the swim of each swimmer on every current encounter alternative, with no turrets in the water.

## Damage and speed

| Effect | Current behavior |
| --- | --- |
| Tide slow | Movement ×0.48. Darts and Eels take 20% longer slows. A stage 1 pulse slows them for 1.2 s instead of 1 s. Slow intensity does not stack. |
| Puffer inflation | The first damaging hit that leaves the Puffer alive starts 0.55 s at ×0.45 speed, then 1.2 s at ×1.8. A standard Puffer goes from 2.6 to 1.17 to 4.68 units/s, then back to 2.6. |
| Protective Canopy | The nearest live Manta within 4.5 units absorbs 25% of a non-Manta’s damage after modifiers, capped by its remaining health. Canopies never stack. The transfer applies no second resistance or mark. |
| Eel disruption | Each new Eel crossing deals its impact and sets the turret’s disable timer to 1.6 s from contact. A second Eel can refresh the timer. Already launched Pod shots still land. |

Check the target’s state at each impact. Current area attacks are Tide pulses, Pod blasts and Pod bud bursts, Snapreed contacts and poison ticks. Arc Coral’s primary and chain jumps use Coral’s matchup rules.

| Target at impact | Arc Coral | Tide Anemone | Spore Pod |
| --- | ---: | ---: | ---: |
| Dart or Eel | 1× | 1× damage, 1.2× slow duration | 1× |
| Crab | 1.2× | 1× | 1× |
| Jelly or Manta | 1× | 1× | 1.2× |
| Puffer outside a speed boost, including ordinary inflation | 1.2× | 0.6× | 0.6× |
| Puffer during its sprint | Keep family multiplier | 1.4× damage, keep slow rule | 1.4× |

The last row replaces other area multipliers. For example, a stage 1 Pod hits an ordinary Puffer for **13.8**. The same blast during its sprint hits for **32.2**. Snapreed and poison use the same resistance and sprint multipliers.

## Matchups to try with the new recruits

These are hypotheses for [the six turret designs](turret-attributes.md). Use the playtest journal to check them.

| Threat | Placement to try | What could go wrong |
| --- | --- | --- |
| Dart | Sweep with Venom Veil early, then turn the leader back with Mirage Orchid. | A fresh dose needs 3 s after application. A late sweep leaves several ticks unused. |
| Crab | Mark with Sunwell just beyond Coral’s reach. Catch it in Reef Maw. | A stage 1 marked bite deals 69.2 before other modifiers. A fresh Sunclaw can survive it. |
| Jelly | Fire Snapreed upstream along a tight school. | The crest stops after five contacts. A second bend may need its own defense. |
| Puffer | Trigger inflation with Coral. Aim to meet the sprint with Snapreed farther along. | A shot arriving during inflation gets the resistance. |
| Eel | Keep Reef Maw more than 0.9 units off the lane but within its 4.2-unit reach. | A nearby second lane can still expose the jaws to disruption. |
| Manta | Feed Cradle Clam on the escort’s deaths and hold a surviving Manta under downstream Coral fire. | Holding the Manta can also keep its canopy over incoming escorts. |

### Sources

The [combat rules](../src/game.ts) define movement, contact and damage. [Enemy progression](../src/enemies/progression.ts) names the forms. The [school definitions](../src/schools.ts) and [encounter planner](../src/encounters.ts) set health multipliers, release times, variants and routes. The [expedition controller](../src/expedition.ts) preserves those choices when a player resumes.
