# How a reef changes the defense

**Design decisions · December 13, 2026. Updated December 23 after further play.** The [workbook](research/geography-workbook.md) preserves Josh’s answers, exceptions and original experiments. The numbers below refer to its questions. See [expedition rules](expedition-rules.md) for what’s playable.

A good test of replayability is to return to a familiar reef with a different roster. Can the player point to somewhere they passed over last time, explain why it matters now and see their idea work in combat? Count that as progress even when the seed falls.

**Discovery in play.** Show the rules of each ability, its reach and what happened when it fired. Keep build names, recommended pairings and solved placements in [internal design notes](research/builds.md). The [placement comparisons](research/reef-synergies.md) are for testing.

## Current browser build

New expeditions draw one of three authored layouts for each of the same five reefs in order, with [ten waves on each](enemies-and-waves.md#current-browser-build). Start each reef with an empty board and pay pearls for every planting and upgrade. Choose a blessing after waves 1, 3, 5, 7 and 9. After the tenth wave, choose a free evolution if another reef remains. The map offers a shop after Temple, Ember and Mirror.

On first entry, the camera shows the gates, pans to the seed and settles over the center at half zoom. Moving the camera interrupts the tour. Reduced motion skips it. Use the minimap or numbered gates to revisit an entrance, select seed health to find the goal, or press **R** to center the camera.

| Reef | Gate and forecast | Original layout |
| --- | --- | --- |
| Sunken Temple | One gate | A single winding channel passes the same bank twice in the east. |
| Kelp Chasm | One gate · Basin and North cut | The current splits about 15 units in. The north shortcut skips the tide wheel basin, saving about 58 units. Both groups still share the last 82 units around the eastern hook. |
| Ember Atoll | One gate · North rim and South rim | The rims part after 2 units and rejoin just before the seed. They pass close together at the central saddle. A concentrated defense there is a valid strategy. |
| Mirror Shoals | Gate 1 west · Gate 2 east | Two independent loops feed a shared final channel about 36 units long. Separate gates can release swimmers at the same time. |
| Crown Trench | Gate 1 west · Gate 2 center · Gate 3 east | The three currents come close to one another, but only meet at the seed. The central trench is the shortest. |

Distances follow the [playable paths](../src/layout.ts). Slows, holds and pulls can reverse the arrival order of two groups. On Kelp, the north branch carries **2, 3, 5, 7 or 8, and 14 or 19 swimmers** in waves 1–5, then **24, 26, 16, 22 and 27** in waves 6–10. The fourth and fifth waves vary with the draw. See the [current schools](../src/schools.ts) and [wave scheduling](../src/encounters.ts). Ember gives the player much less shared water to recover.

## Geography · 1–4

An exceptional cluster at the gate can win. If it works easily for most rosters, the rest of the reef has little value. Let different builds prize different stretches of water. Repeat some recognizable features so players can transfer what they learned. Give individual reefs distinctive opportunities too. A specialist can have a difficult reef.

The first reason to leave the gate is still an **inference from question 2**. A promising angle or overlap should draw the eye. The later answers explicitly rule out adding a second objective to pull the player away.

## Terrain · 5–8

Start with the shape of the reef. Offer several plausible planting sites. Their value can be uneven across builds. A placement on the path trades exposure to crossing damage for a better position. Keep the terrain fixed and leave currents outside player control.

A passive terrain effect needs a visible cause and an observable consequence. Avoid marked bonus spots. The [crossing decision](enemies-and-waves.md#enemy-growth) is playable. An amber base shows the risk while planting and stays on the reef and minimap. The swimmer raises a short bow wave as it loses speed. Local detours remain an open idea.

## Routes · 9–12

Gates and waves set departures. Players affect arrivals through their defenses. A cluster beside the seed is a legitimate last stand that sacrifices upstream coverage.

**Repositioning.** A preparation sale refunds 95% of the amount spent on the planted turret and its upgrades. Round to the nearest pearl and keep a minimum cost of 1 pearl. Selling during combat refunds 70%. Selling an undeployed restoration cancels it for the full restoration payment.

Players control game speed. The same seed and actions at the same simulation times should give the same outcome at every speed. A third speed setting remains open.

## Encounters · 13–16

All swimmers enter through visible gates. No hatches or surprise spawns behind a defense. During planning, show each gate’s portraits and counts. Leave the player to work out where the school will meet trouble. Start every wave manually. During a breakthrough, keep combat in real time and let players use their existing tools.

The workbook’s speed escort example predates the canopy change. With [Protective Canopy](enemies-and-waves.md#enemy-growth), a player could target the manta directly or wait for a dense school and hit several sheltered swimmers at once. Test both approaches with placement and current targeting before considering more controls.

## Exploration · 17–20

The reasons to explore are the reef itself, new ways to use a roster and Lineage discovery. Keep one defensive objective. Skip side bounties and hidden caches. The ordinary reward for reclaiming the reef remains.

**December 23 decision.** Use distance haze to encourage scouting during a wave. Pull back to find a fight by turret light, attacks and moving silhouettes. Move closer to identify swimmers, read their health and judge distances. This brings [workbook question 18](research/geography-workbook.md#18-what-should-remain-visible-through-deep-water) into play.

The [December 13 study](research/visibility-study.patch) was an isolated comparison against `ee14380`. It used one fade for the entire camera and reached maximum haze at 53 units. That would put the starting view of some larger reefs in deep haze. The [current camera](../src/cameraBounds.ts) sets the range from each reef's opening view. The water pass measures depth across the scene at full pullback. Zooming in leaves only a trace of haze at mid-range and clears the entire view just inside it. Swimmer markers and wakes follow the same fade. The study's H switch, sample currency and level unlocks stay in the study.

An **optional cove on the expedition map** is an untested idea. Pick one of three random eligible evolutions exclusive to the cove, without a reroll or pearl reward. General mutations qualify, species-specific ones need a roster match. An expedition can win without visiting. Discovering that pool would require a visit. Fewer than three eligible options and the effect on Lineage remain open.

## Replay · 21–24

**December 23 decision.** After repeated expeditions, Josh wanted fresh placement decisions even when bringing the same roster back. This replaces the single fixed layout in [question 21](research/geography-workbook.md#21-when-you-return-to-a-familiar-reef-what-should-be-different). Each reef keeps its theme, position in the climb, gate count and difficulty target. Keep the existing layout and add two authored alternatives. The channels move and the rock shelves follow them. The same seed reproduces both.

**After comparing the first drafts**, Josh wanted different silhouettes and new places to cover multiple passes. Keep the original five layouts and the third Mirror Shoals. Let the long side change on Kelp. Judge difficulty with matched defenses and full expeditions. A strict per-route length limit ruled out that experiment.

**Combat 24 implementation.** Each reef draws independently from the expedition seed and reef ID. That gives 243 possible combinations. Repeats are possible. Changing the starter or reloading a save keeps the same draw. Existing expeditions retain all their original charts, including any reefs they have yet to reach.

| Reef | Second layout | Third layout |
| --- | --- | --- |
| Sunken Temple | One channel sweeps across the court three times. The two hairpins sit at opposite walls. | A single spiral circles the outer walls and doubles back toward a central seed. |
| Kelp Chasm | The long route moves north. Both groups return west along the southern shore. | Equal arcs around one island lead to a tight shared hook. The two branches each measure 45 units. |
| Ember Atoll | A single high western saddle puts both rims in range before they open into a wide eastern basin. | Two short saddles offer shared coverage, first in the southwest and then the northeast. Swimmers stay on their own rims until the outlet. |
| Mirror Shoals | Upper and lower loops meet on the west. The return runs east between the loops. | Southern gates feed loops that meet in the north before returning south. |
| Crown Trench | Three arms curl from the perimeter toward a central seed. | Three western gates feed stacked switchbacks. Neighboring paths come close twice before all three meet at the eastern seed. |

See the [matched layout checks](research/reef-layouts.md) for practice seeds, clear counts and limits.

Vary the [composition of waves](enemies-and-waves.md#wave-composition) within each theme. Choose the free evolution without seeing the next reef’s forecast. After arrival, use the gate forecast to plan. A specialized roster can encounter a genuinely bad matchup. Acquiring every current Catalyst completes the game. Further expeditions are voluntary.

The [returning-player notes](research/returning-to-temple.md#ideas-to-keep-open) ask whether a different layout, a second starting species or an enemy strong against Coral could vary the opening. Players now choose one of three openers and see the drawn Temple before committing.

## First comparison · Ember Atoll

**Historical simulation.** On the short route, an earlier fork alone left the reference defense at 7 health. The playable redesign now forks after 2 units. See the [layout and wave comparisons](research/reef-playtests.md) for the separate geometry and school tests. The following is the original plan for a human comparison.

In the [recorded baseline](research/geography-workbook.md#test-setup), the farthest swimmer in three waves reached 25.2 units along a shared inlet of about 30. That particular defense never had to account for the fork.

1. Compare the existing route with a modestly earlier fork. Keep the gate, seed, roster, resources, targeting, enemies, timing and prices fixed. Record the new fork distance and the resulting length of each rim.
2. Alternate which layout players see first. Before planting, ask where they expect trouble. After the wave, ask what they would change on a replay. Avoid pointing out the fork.
3. Look for someone considering both rims or a second defense who can explain why that position suits this roster. Record the strongest entrance and merge plans as comparisons.
4. Reconsider if the whole cluster simply moves to the merge or the split still goes unnoticed. More scattered turrets alone prove little.

Keep relocation costs, wave variation, new species and terrain experiments out of this comparison. If geometry needs help, try a different swimmer mix, count or lane assignment in a later pass. Keep [base swim speeds](enemy-attributes.md#base-swim-speed) fixed.
