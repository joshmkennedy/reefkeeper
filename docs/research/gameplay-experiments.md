# Gameplay experiments and decisions

[Design commitments](../design-principles.md) · [Desktop roadmap](../roadmap.md) · [Balance evidence](../balance.md#evidence-for-a-change)

December 16, 2026 · Starting rules at combat 21. These are proposed investigations. Preserve a reference build with five ordered reefs, ten waves each, normal offers, fresh planting and no Catalysts by default. Keep experiments isolated so a player can still experience the reference.

## Sequence

| Step | Question and comparison | Evidence to keep or reason to stop |
| --- | --- | --- |
| 2 · Pacing | [Measure decisions and waiting](decision-density.md) across the five reefs. Compare banked pearls, same-cost sites, opener and speed. | Identify specific stretches with few consequences. Keep a contrasting stretch where saving pays. Simulated silence alone cannot establish boredom. |
| 3 · Understanding defeat | [Show the last damaging wave](../roadmap.md#1-make-a-loss-teach-the-next-move) with escaped swimmer, route, remaining swimmer health and seed damage. Compare a split, a lethal leak and a clean wave. | At 2×, muted, can the player explain the loss after watching the wrong gate? Check resume, overkill and no duplicate events. Avoid giving the solution away. |
| 4 · Feedback | Test a voluntary way to share a concise run summary from a static build. Preview the exact contents before sharing. | A tester can decline or copy the relevant build, circumstances and outcome. No automatic upload or dependency on local developer history. |
| 5 · Human baseline | **Deferred until a hosted build is available.** Follow the [five-person protocol](../human-playtesting.md) on one frozen version before comparing variants. | Record unprompted retries with deliberate changes, unknowns and reasons to leave. No simulated substitutes. |
| 6 · Blessings | **Deferred until after the hosted baseline.** If picks feel automatic, compare one temporary rule-changing blessing with a current alternative on Ember. Hold the other offers and school fixed. | Look for a different purchase, site or target that a player can explain. Drop the idea if it merely grants more power, becomes mandatory or duplicates an expedition mutation. |
| 7 · Enemy behavior | Select one legible interaction from [enemy proposals](../enemies-and-waves.md#enemy-growth). For example, a mature jelly could briefly disable a nearby plant on death. Compare the same school with and without that ability. | Check whether a different target or kill location helps at equal spend. Test a clustered Coral board and an isolated Urchin board. Reject unavoidable shutdowns, unclear triggers or a mandatory counter. Keep base swim speeds fixed. |
| 8 · Targeted balance | Select one replicated problem from the evidence above. Try one adjustment with matched seeds, a counterexample and fresh draws. | Keep only changes with a specific benefit and an acceptable tradeoff. Record an inconclusive result if the evidence is weak. Preserve historical references until reviewed. |

The numbering follows the development plan. Step 1 records the methodology. Independent work can proceed around a deferred step. Keep the hosted reference separate from any later experiment, and label unanswered human questions explicitly.

## Other ideas worth keeping

- **Watch the reef recover.** Compare identical views at waves 1, 6, 10 and victory. Test whether a player recognizes their roster in the shrine. Preserve legal ground, attack readability and [performance](../performance.md). This direction needs no free turret on the next reef.
- **Returning to Temple.** If repeated openings feel compulsory, test one forecasted, authored alternative at equal payout by changing composition or lane pressure where applicable. Keep the map and base speeds. Watch whether returning players deliberately change their opening.
- **Larger mechanics.** Active Keeper powers, bosses and light-dependent targeting remain ideas. Require a demonstrated problem, a readable response and an isolated comparison before investing in them.

## Record each result

Copy this short record into the relevant dated study and link back here. Keep private play histories outside Git.

```text
Status and date / question / expected player decision
Build and combat version / command or session setup / artifact location
Population, seeds and exclusions / variables held fixed / single change
Raw counts and denominators / first divergence / opposing case
Interpretation / alternative explanation / unverified human question
Decision to keep, revise, reject or defer / affected rule and test
```
