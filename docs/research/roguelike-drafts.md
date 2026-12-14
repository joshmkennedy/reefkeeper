# Four chances to shape a reef

**Prototype recommendation.** Let the player choose how the reef kills after wave one. Randomize which opportunities arrive first, then show the incoming wave alongside each draft. Keep enemy timing, damage and targeting predictable during this experiment. The question is whether a different hand makes the player plant differently on the same map.

## What happens today

At `ee14380`, [four fixed menus](../../src/game.ts#L144-L156) grant global bonuses, pearls or a heal with pearls. The [reward screen](../../src/hud.ts#L585-L590) shows the payout and choices. The [next wave becomes current after selection](../../src/game.ts#L406-L440). A player choosing a blessing therefore has less information about its immediate value than a player placing towers.

I tried all 81 pick sequences on each [reference layout and purchase plan](../../tests/reefBattles.test.ts), stopping a plan if it could no longer afford a purchase. Sunken Temple and Kelp Chasm each won 50, Ember Atoll 53 and Mirror Shoals all 81. Crown Trench won 4, lost 55, and could not complete the shopping list in 22. The [reproducible probe](probe.mjs) separates unaffordable plans from losses. These are outcomes for a particular strategy, not human win rates.

Crown illustrates why a pure shuffle is risky. Even a clean run earns at most 60 starting pearls + 71 kills + 80 in clear bonuses = **211** before wave five. Two level-three corals and one level-two anemone cost 90 + 90 + 36 = **216** under the [current upgrade and payout rules](../../src/game.ts). A pearl reward enables that exact purchase plan. Other defenses could win for less.

## What to borrow

- [Mark Rosewater on variance](https://magic.wizards.com/en/news/making-magic/variance-part-2-2020-03-02) distinguishes variety players can steer from outcomes decided for them. Vary the preparation problem and let players predict their shots.
- [Riot's Runeterra Reforged design](https://teamfighttactics.leagueoflegends.com/en-au/news/game-updates/runeterra-reforged-mechanics-overview/) reserved one of three offers for the player's chosen style. Later guarantees were deliberately weaker fallback options. Guarantee access to a useful direction without guaranteeing the strongest pick.
- [Mega Crit's Regent design](https://megacrit.com/news/2025-12-11-neowsletter-issue-17/) lets a forged weapon participate in a second strategy because it is also a colorless card. In Reefkeeper, a poisoned enemy can also be slowed, giving both tactics a reason to meet.
- [Supergiant's Hades patch notes](https://www.supergiantgames.com/blog/hades-the-nighty-night-update-patch-notes/) guarantee a fresh option on a reroll. In four drafts, even one wasted reroll is expensive. Start with guaranteed variety and test a limited redraw only if choices still feel dead.

These examples establish precedents. The following effects, numbers and odds are proposals for testing.

## The first hand

After wave one, show **12 jellies and 5 puffers** with the gate breakdown and the three choices below. Let the player inspect the map before committing. Show the required plants and cost to switch, including the [full preparation refund](../../src/game.ts#L280-L286). The chosen effect lasts until the run ends. All three plants remain available.

| Direction | Example blessing | Where the player gets paid | What can go wrong |
| --- | --- | --- | --- |
| Area damage and slow | **Undertow**. A spore blast hitting a slowed swimmer repeats at that spot after 0.8 s for half damage, once per blast. | Aim a pod at a bend covered by an anemone. A second pair can cover the other fork. | A spread-out pack swims clear of the echo. Cruising puffers resist blasts. |
| Rapid single-target fire | **Needle Reef**. Arc Corals fire 75% faster and lose both jumps. | Set an upstream coral to Strong for large targets. Put another on First downstream to intercept escapes. | A healthy three-target chain normally deals up to 2.19 base hits. The trade gives 1.75 hits in the same time before cooldown rounding. Swarms can win that exchange. |
| Damage over time | **Red Tide**. Spore hits deal 80% now and another 80% across three seconds. While poisoned, swimmers take only the immediate portion on repeat hits. | Poison a pack near the entrance and let it swim. Place another pod where the poison expires. | Overlapping pods waste poison applications. A late hit may leave too few seconds before the seed. |

Keep poison damage tied to the original impact and give it a visible countdown. In three seconds an unboosted standard jelly travels 11.7 world units and a standard eel travels 15 under [current speeds](../../src/game.ts#L58-L66). A short trail on the route during placement can show where the effect will wear off.

## The next three hands

Each hand offers a specialist blessing, a shared tactical option and a guaranteed safety choice. Show the next threat before every pick. Keep rolls stable across menu visits and log the seed so a surprising result can be replayed.

1. **Specialist.** Shuffle three upgrades for the chosen direction, dealing one after each remaining clear without replacement. For Red Tide, try infection jumping once on death, an extra tick when slowed, or a coral consuming the remaining poison immediately. For Needle Reef, test a burst on changing targets, a bonus after three consecutive shots at one swimmer, or a free shot on a kill. For Undertow, try a wider echo, a delayed pulse, or a splash that slows nearby survivors. Each has a 1/3 chance to appear before wave three, 2/3 by wave four, and 100% by wave five if the player survives. Passing one gives it up.
2. **Shared.** Independently shuffle three effects any build can use. Try extra damage on the first hit after two seconds without a tower hit, a brief slow when a second species hits, or a finisher against low-health swimmers near the seed. Prevent self-triggering loops.
3. **Safety.** Always offer Pearl Cache at full seed health or New Bloom when injured. Taking it costs a combat upgrade. Revisit its generosity if buying a new tower wins every comparison.

That gives 3! × 3! = **36 possible offer orders per direction**, before player choices. For comparison, dealing three random cards from a pool of 12 containing just three relevant upgrades misses all three **38%** of the time, calculated as 84 / 220. The proposed guarantee removes that specific failure without prescribing the purchase.

**One decision before wave three.** Four crabs are coming with six eels and seven jellies. You took Red Tide. Do you take an extra poison tick on slowed swimmers and buy an anemone, reward a long gap between hits and relocate a coral, or take pearls to cover the other branch? Each answer puts something different on the map.

## The smallest useful test

Keep the same first wave, starting pearls and enemy schedule. Try the three opening blessings with identical later offers on Ember Atoll first. Watch where players spend the next 35 pearls. Then vary offer order while keeping the chosen direction constant. Record the first changed placement or targeting choice, wasted poison ticks, echo hits, and whether the player can describe what they would try on a replay. If every choice still rewards the same entrance cluster, revisit the encounter before adding more blessings. If choices differ but feel forced, test one redraw that swaps an unseen future shared option into the current hand.

**Open decisions.** Are all three openings viable through wave two after an imperfect start? Can the player read an expiring status from the normal camera? Does a safety pick rescue a struggling run or become the automatic best purchase?
