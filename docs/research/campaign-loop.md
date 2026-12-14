# Give a defended reef a reason to call you back

**Proposal for playtesting.** Keep the five reefs in order and five waves per run. After a victory, let creatures migrate back to a defended reef through new openings. A player can try the optional rematch or head straight to the next reef.

## What carries over today

At `ee14380`, the [campaign](../../src/campaign.ts) remembers how many consecutive reefs were defended. The [game](../../src/game.ts) starts each reef with 60 pearls, 10 seed health and the same waves and blessing offers. The [enemy forms](../../src/enemies/progression.ts) change name, appearance and size by reef. Combat stats depend on species, size variant and wave. The [winning examples](../../tests/reefBattles.test.ts) use the same purchase order and blessing picks on the first four reefs. That confirms a repeatable strategy. Player enjoyment needs a separate test.

## What other teams tried

| Developer evidence | Implication to test here |
| --- | --- |
| Ironhide [planned catch-up XP](https://www.ironhidegames.com/News/Details/487) for rarely used towers, then [removed individual tower leveling](https://www.ironhidegames.com/News/Details/522) after demo players described a grind. | Keep all three organisms equally ready for a new experiment. Per-tower XP could punish trying a new build after four reefs of specializing. |
| Ironhide also describes [short challenge variants on the same stages](https://www.ironhidegames.com/News/Details/504) with different wave counts, resources and available tools. | Reuse a favorite reef with one changed rule. Keep five waves here so a new build has time to mature. |
| [Supergiant’s Hades FAQ](https://www.supergiantgames.com/blog/hades-faq/) describes knowledge carried through randomized attempts, evolving relationships, permanent progression and adjustable challenge. [Its run records](https://www.supergiantgames.com/blog/hades-the-nighty-night-update-patch-notes/) track past attempts. | Let the reef remember a win visually. On a loss, show the first leak’s species and route so a retry starts with a hypothesis. |
| Eremite [separates settlements, world cycles and permanent saves](https://eremitegames.com/faq-and-livestream/). Its [cycle redesign](https://eremitegames.com/cycles-reforged-update/) made routes and optional hazards relevant to a later objective. | A longer expedition needs its own stakes, destination and save state. Add it only if players want to carry a plan across multiple defenses. |
| [Monster Train](https://store.steampowered.com/app/1102190/Monster_Train/) attaches different opportunities to alternative routes. [Into the Breach](https://store.steampowered.com/app/590380/Into_the_Breach/) pairs randomized challenges with visible enemy intent. | Let chance determine the situation. Show the consequence before players commit pearls or choose a route. |

These sources document mechanics and developer decisions. They do not establish what Reefkeeper players will prefer.

## A first experiment on Kelp Chasm

1. **Win Ember Atoll.** Reveal Mirror Shoals normally. On Kelp Chasm, a small school swims against the gold route. Its optional briefing reads, *Emberjaws have found a way through the kelp. Six enter at the northern bend in wave three.* Ordinary replay stays available. No reef can be lost while you are away.
2. **Show the changed water before planting.** Mark two temporary openings on the minimap and in the world. Move the six wave-three eels to the bend near (2, −19) and the eight wave-five jellies to (19, 4). Keep the original counts, size mix, timings and pearl budget. Keep the normal gate for everyone else. Use Ember forms with familiar counters. Eels stun exposed defenses and jellies take extra spore damage.
3. **Give a real choice after the second wave.** Cash out an early coral at the existing full preparation refund, invest in a slow near the breach, or trust a last stand downstream. A standard unimpeded eel has about 15 seconds to the seed from its new opening. The later jelly has about 8.4 seconds. I measured 75.1 and 32.6 units remaining at the nearest [route samples](../../src/layout.ts) and divided by [base speed](../../src/game.ts). Slows and manta boosts change those times.
4. **Make the memory visible.** A win grows luminous kelp beside the map landmark. A loss resets only this attempt’s plants, pearls and blessings. Offer the same forecast and, once randomized drafts exist, the same draft sequence on retry. An explicit fresh run can draw a new forecast. Keep the first test fixed to isolate the changed entrances.

## Alternatives and cost

| Approach | What the player risks | Scope and reason to use it |
| --- | --- | --- |
| A fixed replay with a personal record | This run’s result | Smallest. Save the best seed health and winning build per reef. Weak motivation if the same cluster already wins perfectly. |
| Optional migration | One five-wave attempt | **Test first.** Needs route offsets shared by combat and previews, guest portraits, one challenge flag and a cosmetic reward. Start with local species and text markers for the test. |
| A two-reef expedition after Crown Trench | The expedition streak | Larger. Pick one of two forecast destinations after the first win. Carry one chosen adaptation, reset the budget, save between reefs. Losing ends the expedition only. Requires balancing every legal pairing and persisting the choice across [scene reloads](../../src/main.ts). |

## How to reject the idea

First try the changed encounter directly with six players familiar with Kelp. Alternate which version they see first. Record placements, first leak and predicted response. If everyone can win by moving the entire cluster beside the seed, the problem just moved. Revise the encounter before making cosmetics or more migrations.

Then show six other players the ordinary map after Ember with both options available. Mention no reward. Track voluntary returns over their next three starts so choosing Mirror first is valid. If fewer than two try Kelp, ask what they thought would happen. If most believe the detour is required or that Kelp is in danger, fix the briefing. If they understand it and still decline, prioritize the next main reef. Treat these counts as tentative guides for this small test.

**Open decision.** If players mainly wish they could take a favorite build to the next reef, test the two-reef expedition against the migration before expanding either.
