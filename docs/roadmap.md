# Reefkeeper desktop roadmap

## Pre-release priorities · December 16, 2026

Follow the [current sequence and acceptance criteria](research/gameplay-experiments.md). First measure [where decisions matter](research/decision-density.md), make escapes understandable and prepare voluntary feedback for a static build. Investigate one readable enemy interaction separately, then use [matched evidence](balance.md#evidence-for-a-change) to decide whether a targeted adjustment is justified.

The [five-person playtest](human-playtesting.md) waits for a hosted baseline. Blessing experiments are deferred. Preserve the [design commitments](design-principles.md) while investigating. A completed study and a shipped feature have different meanings.

## Earlier desktop review

December 15, 2026 · Reviewed at `1c65dcb` · Combat version 10. The sections below retain their historical observations and proposed checks.

**Start with the moment a swimmer reaches the seed.** A player who loses a long expedition should leave with an idea for the next attempt. The game already knows which route broke, which swimmer escaped and how close it was to dying. Give that evidence to the player and let them invent the fix.

Two independent reviews covered gameplay and desktop presentation. Both identified escape feedback and the premature end of reef growth. We checked the current code, desktop screens, local practice history and matched simulations. The order below is a proposal. [Expedition rules](expedition-rules.md) describes what is playable today.

Keep the five authored reefs in order, ten waves each, one opener, three recruit slots, fresh planting and meaningful savings. Preserve the ink map, illustrated cards, restrained gold accents and light on the organisms themselves. Keep combinations discoverable.

## 1. Make a loss teach the next move

**First playable change.** In the reviewed defeat scene, the recap showed zero seed health and 51 pearls. The turret report showed zero attacks. Neither identified the swimmer that ended the attempt. In a real Temple practice run, one large crab escaped on wave nine with about 74 HP and cost two seed health. Moving one planned upgrade forward prevented the escape in a matched replay.

- Show a brief, quiet summary when the seed takes damage. Keep the last damaged wave accessible through blessings, the turret report and defeat. Group escapes by route and swimmer. Distinguish a fork’s two routes even when they share one gate.
- Let players locate the affected route without unpausing. Show remaining swimmer health on inspection. Keep the main recap sparse. Give a stranded player the existing economy explanation.
- Store the summary with the expedition. The [local journal](playtesting.md) is useful for research, but a published static build must work without it. Handle old saves without inventing events.

**Done when** someone watching the wrong gate at 2× with sound off can name what escaped, where and the health lost, even after a pause, resume or immediate defeat. Verify a clean wave, simultaneous escapes, lethal overkill and between-reef healing. No duplicate counts on resume.

Evidence · [Combat events](../src/game.ts) · [Frame feedback](../src/main.ts) · [Report](../src/combatReport.ts) · [Recap](../src/expeditionPanels.ts)

## 2. Give every opener a future

**At selection.** Coral gets the first bright focus state. Its group damage is easy to picture. Drum’s rhythm and Urchin’s distance rules are harder to evaluate. The next map does not remind the player which species is selected. In [two model tests](research/opener-balance.md), the current text yielded 12 Coral choices in 12 sessions. More mechanical detail yielded six Coral, three Drum and three Urchin. Both models still picked Coral in the usual order. Human preference remains open.

**Try first.** Reuse the attack animations for a short hover or focus demonstration. Show the same bend and swimmers for all three species. Give each one comparable range and timing details, a reduced-motion still, and a small portrait on the first map. Identify the affected species on mutation cards such as Long Arc. Keep the card face short.

**Version 10 baseline.** Coral has four mutations requiring only Coral and two involving partners. Drum and Urchin have one each and no partner mutations. The [shop](../src/offers.ts) reserves standalone opener mutations for future free drafts, which can keep the sole signature card off earlier shelves.

| Free evolution after Mirror | Arc Coral | Drum Kelp | Glass Urchin |
| --- | ---: | ---: | ---: |
| Two choices after early recruitment and shop purchases | 0/1,024 | 909/1,024 | 909/1,024 |
| Two choices after taking free recruits and skipping shops | 0/1,024 | 0/1,024 | 0/1,024 |

**In testing since version 11.** For Drum, compare Echo Beat’s longer rhythm window with Overdrive’s payoff for staying on one durable swimmer at full speed. For Urchin, compare Prism Strike’s stronger criticals with Splinter’s ability to hit a nearby second swimmer. Both work before a particular partner arrives. The [mutation catalog](research/mutation-catalog.md) and [build experiments](research/mutation-playtests.md) cover the next candidates, draft access and the choice between another mutation and a third species. Test shop changes separately. Keep some drafts uncertain. Avoid guaranteed combinations.

**Done when** a new player can predict where each opener thrives, and each has at least two viable evolution plans that change a placement, target or purchase. Repeat the draw comparison and check offers, actual planting, ability triggers and clears separately. A recruited species can sit unused for an entire reef.

## 3. Make saving a risk players can see

At the end of Mirror, players decide how many pearls to sacrifice for an easier opening on Crown. The map still hides Crown’s three approaches while those purchases matter. The current balance already produces a real dilemma.

| Same 12 starts, no Catalysts | Reached Crown | Won the expedition |
| --- | ---: | ---: |
| Continue buying throughout Mirror | 8 | 0 |
| Skip purchases on Mirror waves 9 and 10 | 6 | 4 |

On one draw all three openers lost Crown wave two after arriving with 238–262 pearls. Saving yielded 450–464 pearls and all three won. On another draw, saving killed two defenses on Mirror wave ten. These are strategy comparisons across four draws, not player win rates.

**Try first.** During late Mirror preparation, let the player see that three gates lie ahead, unspent pearls carry over and every turret must be replanted. Keep the ink intact. Reveal neither a recommended savings target nor a winning formation.

**Done when** players can explain why they spent or saved before seeing Crown, and matched draws still include cases where each choice pays off. Compare new draws and actual Crown arrivals before tuning health or income.

## 4. Finish the feeling of reclaiming a reef

The [growth calculation](../src/main.ts) adds 16% per completed wave and 6% per current turret. With four turrets the target reaches 100% on wave six. Selling can reduce it. The [victory garden](../src/menu/backdrop.ts) uses two level-one Corals, Tide and Pod even after a Coral-free win.

- Spread earned growth across the actual wave count and preserve it through losses of turrets, sales and resume. Reserve a visible change for the final defense. Preserve buildable areas and path readability.
- Keep the shrine composition. Populate it from the winning roster and growth stages. Let **View reef** return to the living board.
- Give a normal clear, a reef reclaimed and an expedition win distinct sound cues. Today the clear and victory share a chime. Audition a crowded 2× fight before adding layers. Keep danger audible and give muted players the same information.

**Done when** the same camera at waves 1, 6, 10 and victory shows meaningful progression, and a player can recognize their own team in the ending. Compare a Coral-free and a Coral-led victory. Check reduced motion and [material clarity](art/turrets/materials.md) in the actual water.

## 5. Test replay value before adding levels

[Thirty of fifty wave slots](../src/schools.ts) have a fixed school, including all of Temple and every second half. Layout mastery is rewarding. The question is when it stops asking the player to think.

Keep a first expedition learnable. For return visits, compare two authored variants of one early Temple school at equal payout. Change arrival spacing first. Keep the map, enemy health, wallet and blessings matched. The forecast must show the difference before spending. Compare opening sites, targeting, upgrades, leaks and waiting time. A variant earns its place if players knowingly make a different decision. Drop it if it only makes the same plan slower.

Defer procedural maps, extra campaigns, additional currencies and global balance changes. Keep watching Spore Pod across comparable placements with and without Tide. One excellent entrance is a reason to investigate.

## Desktop finish checks

| Area | Before calling it finished |
| --- | --- |
| Keyboard and focus | Complete a wave, inspect, upgrade, sell, aim Borrowed Tide and cancel without a pointer. Today shortcuts select cards and pan, while placement and aiming depend on pointer events. Announce health along with the seed locator. |
| Lineage | Distinguish a won expedition, five active Catalysts and a complete collection. At full completion 282 Essence remains in version 12. Make the endpoint clear before considering further rewards. Preserve credit on older saves. |
| Continuity | Resume during combat, after a blessing, in a shop and after choosing a mutation. Verify no duplicate rewards, lost choices, page reload or repeated entry charges. |
| Performance and art | Measure real frame times in a foreground desktop browser on a crowded Crown wave, at both zoom extremes, after multiple reef transitions. Compare input response, memory and lighting to the same scene before any new effects. |
| Presentation | Review new states alongside adjacent screens at 1280 × 800 and a wider desktop size using the [desktop review process](ui-review.md). Include long names, full rosters, empty states, muted play and reduced motion. Mobile remains deferred. |

## Evidence and repeatability

- **Review scope.** Desktop title, picker, maps, evolution, Mirror HUD, paused battle, defeat and turret report. Sound observations came from code. We did not conduct a listening study or measure performance. The local history included a completed version 10 practice reef and no completed version 10 human expedition. Recheck with fresh players.
- **Offer comparison.** Use [Expedition](../src/expedition.ts) with seeds 1–1,024 for each opener, version 10, no Catalysts. Assume clears as in the [availability study](../tools/agent/balance/availability.ts). Take the first recruit or first remaining card. At each available shop buy at most one affordable recruit and then one affordable mutation, in offer order. Skip repairs, refreshes and supports. Compare skipping shops. Count the free choices after Mirror. This tests eligibility only.
- **Saving comparison.** Use [Trial](../tools/agent/play.ts) with seeds 106, 2147483754, 963 and 2147484611 for every opener. Use [mixed spending](../tools/agent/pace.ts), compact placement through Mirror and spread on Crown. Prefer haste, power, then reach. For free choices and repeated affordable shop purchases prefer Maw, Clam, a mutation, then the first other card. Change only the two late Mirror purchase windows. Draw 2147483754 rewarded saving. Draw 2147484611 punished it. Draw 963 ended before Mirror in every case.
- **Next playtest.** Start with a new player and a returning player. Observe an opener choice, an off-screen escape and a late spending decision. Ask what they expected, what they noticed and what they would change. Use the journal to check their accounts. Keep the build recipes internal.
