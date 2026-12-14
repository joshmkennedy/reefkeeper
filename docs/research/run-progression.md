# Reefkeeper · Build a colony across one run

> The [playable expedition](../../README.md#how-an-expedition-works) now covers Temple, Kelp and Ember. See [Expedition rules](../expedition-rules.md) for current decisions and differences from this draft. The [controller tests](../../tests/expedition.test.ts) exercise the implemented rules.

Design draft, December 13, 2026. Based on Josh's requested direction and his reference to How Many Dudes?. This outlines the longer-term design. Balance is still open. See the separate [reference-game research](how-many-dudes.md) for sourced findings.

## Direction Josh has chosen

- Replace repeatable campaign-level progression with a run through successive reefs. Defeat ends the run and the next attempt begins at the first reef.
- The run accumulates turret choices, upgrades and modifications across reefs. Call the behavior-changing modifications **mutations**.
- Begin with one basic turret type. Arc Coral is the proposed interpretation of that basic turret, consistent with the existing roster.
- Between reefs, choose one free evolution. Recruit a species or mutate one already on the roster. An upgrade improves one turret, while a mutation applies to every current and future turret of its species for that expedition.
- In a five-reef expedition, show shops on the expedition map after reefs 1, 3 and 4. Players can buy additional evolutions at these stops. Shops stay closed between waves.
- Award money for completing a reef, in addition to enemy income. Later reefs should support more elaborate defenses and combinations.
- Poor placement can cost the player a turret. The player bears that loss even if it leaves them short of pearls. There is no automatic cash rescue.
- Use How Many Dudes? as a reference for roster selection, bonuses and shops. Reefkeeper should have a much shorter sequence, not roughly a hundred encounters.

Essence is the finite secondary currency. Starting improvements, exact offer rules and shop prices remain open. The current three-reef build still has a shop between the first two waves and sells mutations but no recruitments.

## Recommended run structure

Use the existing five reefs for the first full-run design. Keep their order fixed initially so we can judge build choices against familiar terrain. Vary offers and selected enemy formations; procedural maps and branching routes can be evaluated later.

Proposed loop:

1. Start at the first reef with Arc Coral available and a small pearl budget.
2. Plant and upgrade your current colony; defend several waves.
3. Reclaim the reef when its seed has survived every wave. Receive the reef bounty.
4. If another reef remains, choose a free evolution before seeing its forecast. The [geography decisions](../geography.md) supersede the original preview proposal.
5. Visit the shop if the map shows a stop, then carry your colony and remaining pearls into the next reef.
6. Reclaim the final reef to win. Defeat ends the expedition and costs the player their roster, turrets, mutations, pearls and consumables. Lineage milestones and unspent Essence persist.

Keep the first reef short to give the player an early evolution and shop visit after their opening placements.

Normal quitting, pausing or refreshing should save and resume the same living run. They must not count as a defeat. A loss has no ordinary retry-at-this-reef option. Practice or exact-seed experiments, if added, should be separate from run progression.

## Three meanings of “unlock”

| Layer | What the player gains | What survives defeat |
| --- | --- | --- |
| First sighting | See Venom Fan offered for the first time. | **Discovered** and one Essence. |
| Recruitment | Recruit Venom Fan to plant it during this expedition. | **Integrated** and two Essence on first recruitment. |
| Deployment and upgrading | Spend pearls on Fan instances and their ordinary levels; apply acquired mutations. | Nothing. |

Discoveries persist across expeditions. Recruiting a species adds it to the current roster, and planting each turret costs pearls. Show the planting cost on the offer.

Keep the run roster small enough to have an identity. A target of three or four species by the final reef is a hypothesis, not a hard cap. Test natural scarcity from the four between-reef choices before adding roster slots, replacement rules or another resource.

## Roster choices should shape future opportunities

The key reference-game idea to adapt is that recruiting a type changes the upgrade pool. In Reefkeeper:

- Always include a small collection of generally useful offers.
- Add species mutations only for species in the current run roster.
- Add crossover mutations when the player has both required species or effects.
- Keep new-species offers available so a narrow build can broaden later.
- Permanently discovered but unchosen species stay out of ordinary species-mutation offers.

Recruiting Fan buys access to poison strategies; it also brings poison mutations into future offers. Keeping a Coral-heavy roster means a greater share of relevant offers can support Coral. Broadening gains tools but can reduce how often one exact specialization appears. Do not guarantee a particular winning combination.

For the first growth choice, test two randomly sampled eligible new species plus one Coral mutation. Tide Anemone and Spore Pod are the initial familiar candidates; later discoveries expand the candidates. On later growth screens, test one new species, one mutation useful to the current roster and one wildcard that is still usable. These are category guarantees, not exact cards.

Do not require every player to recruit a second species at a fixed point. A player who repeatedly chooses Coral mutations should get a coherent, risky specialist build, not an automatic loss to an enemy immune to Coral. Balance threats as strengths and weaknesses rather than compulsory roster checks.

Random offers should be generated once and saved. Opening menus or resuming must not silently reroll them. An explicit redraw can be a limited resource or pearl purchase; guarantee it changes the offer instead of wasting the payment on identical cards. Exact rarity and redraw prices need testing.

## What a mutation does

Recommend applying an acquired species mutation to all current and future plants of that species for the run. This gives each roster choice a recognizable identity. Ordinary pearl upgrades still improve individual plants. Keep the two decisions legible: acquire a new behavior versus invest money in a stronger instance.

Examples below are design hypotheses, not approved mechanics:

| Mutation | Change in play | What it asks the player to give up |
| --- | --- | --- |
| Coral · Forked Discharge | The third-hit charged attack reaches another enemy. | A growth pick that could have added slow or splash. Exact charged-chain rules remain open. |
| Coral · Patient Hunter | Keeping the same primary target increases its charged-hit payoff. | Less benefit from frequently switching targets. |
| Anemone · Undertow | A pulse pulls swimmers slightly backward. | Can disrupt carefully timed arrivals at another tower. |
| Pod · Echo Bloom | A weaker initial blast is followed by a second blast at the same location. | Fast schools may escape the second hit. |
| Fan + Coral · Conductive Venom | A charged primary hit consumes that enemy's remaining poison for immediate damage. | Trades long poison uptime for an early burst; chains do not automatically detonate every victim. |
| Clam + Pod · Nursery Current | Blast kills help produce guards at a chosen downstream bed. | Depends on a successful upstream kill zone. |

Some mutations can stack; incompatible alternate forms should be labeled before selection. Avoid every mutation adding a new effect with no cost: tradeoffs, opportunity cost and clear prerequisites keep the build understandable. Define whether effects can trigger one another and prevent accidental infinite chains.

The [recorded Coral decisions](../turret-decisions.md) remain the base design: normal chain damage at 100%, 25%, 15% and 10% of initial damage; every third consecutive primary-target hit produces a stronger and visibly distinct charge. Do not turn that approved base charge into something the player must randomly unlock.

## Shops that compete with planting

Use pearls for both the battlefield and the run shop. This makes a mutation purchase compete with another plant, an ordinary upgrade, a seed repair or money saved for later. A separate shop currency would weaken that particular tension.

The first shop lets players establish a strategy. After reef 2 they still get a free evolution, then must survive reef 3 to reach the next shop. The last two stops let players weigh an immediate purchase against saving for the final reef. The map shows these stops in advance. Randomizing their locations in future expeditions remains an option.

Players can browse the first three offers for free and spend pearls to refresh the selection. A species or mutation becomes **Discovered** the first time the player sees it, including after a refresh. Stock in an unopened shop does not count. Acquiring it for the first time earns **Integrated**.

Proposed shop details

- Show a separate repair service alongside the three offers. At least one card should support the current roster.
- Start with the playable build's refresh rules. Purchased slots stay sold. Each refresh changes at least one remaining offer and costs 5 more pearls than the previous refresh, starting at 5 per visit. Prices are open for playtesting.
- Show the next threat, wallet, owned plants and their sell values while shopping. The player can go back to preparation to make the spending decision with context.
- Test prices for both recruitment and mutation offers. Show the cost to plant a turret alongside the cost to recruit its species.
- Do not initially add item locking, shops that travel indefinitely, upgrade rarity currencies or permanent shopping trees. These can be evaluated if the short run needs them.

Illustrative decision using today's plant prices, not a tested shop economy: with 70 pearls, a 30-pearl supporting mutation leaves 40, enough for a 35-pearl Pod. Buying a Pod and a 24-pearl Coral upgrade leaves 11. Either can be right depending on the next reef. Price the mutation so the decision is real; avoid making every purchase affordable or making shops unusable after essential planting.

Seed health should carry between reefs in the first proposal, with a small, disclosed baseline recovery plus optional paid repair. Let damage matter without making every imperfect early clear unrecoverable. Exact recovery and prices are open. Destroyed plants and repair rules need to be tested alongside route-crossing damage.

## Preserve the colony's investment between reefs

**Half-price restoration is a proposal to test.** Give each destroyed permanent plant one chance to return in the next preparation. Pay half its normal cost including upgrades, rounded up, to put it in reserve at its old level. Let the player choose a safer position. Two destroyed Corals and 29 pearls would buy one restoration for 15, leaving 14. Starting the next wave lets the other one go. The [implementation plan](run-implementation.md#paid-restoration) covers selling, defeat and saving this choice.

Recommendation: surviving plants return to a deployable reserve with their paid levels intact. On the next reef, place owned plants without buying them again. Purchase additional copies with pearls. Ordinary preparation selling converts an owned plant into its refund once and removes it from the reserve.

This preserves both run growth and the ability to redesign positions for a new map. Unused pearls, chosen species and mutations also carry. Reset temporary charges, combat cooldowns, local guardians and other short-lived battle effects. The reserve is a proposed transition mechanism, not implemented inventory.

Do not both carry a plant and automatically refund its value at reef completion. A fully upgraded plant is owned combat power; a refund is liquid money. Those are alternative forms of the same investment.

Show the clearance reward as a simple ledger:

```text
Unspent pearls from this reef
+ guaranteed reef-clear bounty
+ any disclosed contract income
= wallet entering the next preparation/shop

Owned surviving plants and upgrades carry separately.
Kill and wave income already paid into the wallet is not added again.
```

The clear bounty is an actual additional reward, not money moved forward from a later wave. Start the first budget experiment with a bounty roughly sufficient for one useful new plant plus one ordinary upgrade. Using today's trio, Pod plus Coral II costs 35 + 24 = 59 pearls, so 60 is a useful initial test value, not a balanced final payout. Later bounties can rise with independent fronts and threats. Avoid blindly adding a fresh full starting wallet on top of carried plants at every reef.

Separate total wealth from cash when balancing. More money alone does not create more strategies; the encounters must give slow, poison, angles, splash and downstream interception different jobs. Test finite budgets against route demands, upgrade costs and shop prices together.

## A five-reef example

Every offer and choice here is illustrative. The purpose is to show a changing plan within one short run.

| Stage | Offer or purchase | How the build changes |
| --- | --- | --- |
| Temple | Start with Coral. Clear choice: Anemone, Pod or a Coral mutation. Choose Anemone. | Commit to holding a priority target in firing range. |
| Kelp | The shop offers support for charge attacks; the clear choice includes Fan. Recruit Fan. | Poison the inlet, then slow survivors before the Coral. |
| Ember | Choose Conductive Venom over Shrimp or another slow mutation. | The same poison-and-charge roster becomes a burst build. |
| Mirror | Choose Pod over another Coral mutation. Buy copies with clearance income. | Cover two entries and punish schools at the merge. |
| Crown | Spend the final preparations on another Pod, stronger existing plants, repair or a shop mutation. | Test the complete build across three fronts. Win or end the run here. |

Another attempt can choose Pod first, invest in echo blasts, recruit Clam and use guards to hold enemies at the next impact. Another can remain mostly Coral and Shrimp, exploiting firing lanes and precise targets. The game needs enough different offers and threat mixes to support those alternatives; listing combinations is not proof they are fun or viable.

Place a particularly transformative choice before the finale so players can use it in battle. A victory records which species and mutations have flourished for the first time.

## Permanent progression

**Lineage** is the evolutionary history of the ecosystem across generations of Reefkeepers. Each turret species and mutation has its own **Lineage Entry**. Players advance their Lineage each time they reach a new **Lineage Milestone**.

| Milestone | Earned when | Essence |
| --- | --- | ---: |
| **Discovered** | The player first sees it, even if they pass it up. | 1 |
| **Integrated** | The player first recruits the species or acquires the mutation. A mutation counts immediately, even if its effect never triggers. | 2 |
| **Flourished** | The player first wins an expedition with the species on their roster or the mutation acquired. | 3 |

These are the agreed starting values for playtesting. Each milestone pays once per entry. Seeing the same offer again pays nothing, including after a shop refresh. Spending Essence leaves the Lineage intact. All three milestones complete one entry. With three turret species and nine mutations, a complete Lineage spans 12 entries and 36 milestones, earning 12 × (1 + 2 + 3) = 72 Essence.

Enemies never have Lineage entries. Seeing or defeating an enemy grants no Lineage progress or Essence. Enemy defeats still earn pearls during the expedition.

**Achievements** celebrate player milestones and unusual feats independently of Lineage. They grant no pearls, Essence, Lineage progress or gameplay advantages. Examples include seeing every enemy type and reclaiming a reef with just one turret.

**Creative direction.** Each generation inherits a world shaped by those who came before. A growing visual pattern could show Lineage without introducing another organism into the story. The visual design and the specific advantages each generation inherits remain open.

### The first five Catalysts

**Agreed direction.** Reefkeepers spend Essence between expeditions to unlock five cumulative Catalysts. All unlocked effects apply together automatically in every subsequent expedition. The full set costs exactly the Essence earned by completing Lineage.

**Proposed playtest values.** Allow one purchase of each Catalyst in any order. Use a range of 10–20 Essence. The least expensive effect saves a small amount once per expedition. The strongest gives the player more control over their strategy at every reef transition.

| Catalyst | Essence | Effect |
| --- | ---: | --- |
| Tidal Shift | 10 | One free shop refresh per expedition. The first paid refresh at that shop still costs 5 pearls. |
| Nutrient Upwelling | 12 | Start with 70 pearls instead of 60. A third opening Arc Coral still costs more than the player can afford. |
| Resilience | 14 | Raise starting and maximum shared seed health from 10 to 11. |
| Regenerative Bloom | 16 | Recover up to 3 seed health between reefs, up from 2. Shop repairs stay unchanged. |
| Adaptive Radiation | 20 | See a fourth distinct free evolution option whenever enough eligible choices exist. Still choose only one. |
| **Total** | **72** | **All five effects active** |

**Completion check.** The initial 12 entries each pay 6 Essence. Credit Arc Coral for Discovered and Integrated when it first joins the starting roster, then Flourished on the first victory with it. Earning every milestone except one final Flourished leaves 69 Essence, three short of the full set. Reserve Essence spending for these five purchases so players can always afford all five by completing Lineage.

**Balance check.** Compare a fresh expedition with one where all five Catalysts are active. Check whether the extra starting pearls change what players buy at the first shop, whether recovery makes seed repairs irrelevant and whether the fourth choice still allows meaningful variation in small offer pools.

**Future exploration.** Revisit selectable Catalysts if players want to specialize before an expedition. Leave selection screens, slots and strategic trade-offs out of the first version.

Winning an expedition should be possible with no Catalysts. Later selectable starting species could add variety, but would be a separate choice from the present basic-turret opening.

As the collection expands, avoid making each new unlock reduce the chance of seeing every old favorite without compensation. Category-weighted offers, eligible-only mutations and eventually an optional discovery-pool selection are candidates. Do not guarantee every desired species or mutation each attempt.

## Smallest useful prototype and unresolved choices

First prototype three linked reefs using Coral, Anemone and Pod, a handful of species and crossover mutations, one optional shop per reef and a proper death reset. Keep permanent power constant while testing the run. Then expand to five reefs and the newly designed organisms once the decisions actually create different deployments.

Watch whether players can explain why they took a species instead of a mutation, whether both choices survive, where shop spending displaced a plant purchase, and whether the next reef rewards changing the layout. Track run duration, health loss, roster/wealth at each transition, unused offers and interest in trying a different build after defeat. A simulation can check survival and economy; people must judge tension, clarity and enjoyment.

The remaining playtest questions concern Catalyst balance and shop timing.

1. Do the five Catalyst effects justify their relative costs during playtesting?
2. Does the starting pearl bonus preserve the opening tradeoff?
3. How many waves make the gap between the first and second shops interesting without making the opening repetitive?

No implementation is implied by this draft. The earlier campaign/retry experiments and single-reef drafts in this research folder remain historical alternatives; Josh's run-based direction above supersedes them as the target progression model.
