# Reefkeeper · 24 abilities for playtesting

December 13, 2026 · [Original ideas](mutation-ideas.md) · [Design references](mutation-references.md) · [Run implementation](run-implementation.md) · [Interactive example](mutations.html)

**Start with Storm Relay, Stowaway and Borrowed Tide.** One player can stay with Coral, another can recruit Pod and set up a moving explosion, and a third can borrow a slow from a different bend. The same encounter should let each player point to where their decision paid off.

Josh wants to explore all 24 ideas. The [run direction](run-progression.md#direction-josh-has-chosen) and [Coral decisions](../turret-decisions.md#arc-coral) describe the agreed features. The first [playable catalog](../../src/mutations.ts) includes Storm Relay, Stowaway and Borrowed Tide alongside simpler upgrades and support. The remaining 21 ideas and the experimental hatch are proposals. The numbers below are starting points for playtesting. The [existing observer](mutation-opportunities.mjs) counted opportunities in old combat only.

> These are design proposals. In this draft, “Growth” means a free evolution and “Run” means an expedition. See [Expedition rules](../expedition-rules.md) for current decisions and the [playable catalog](../../src/mutations.ts) for implemented effects.

## How to offer them

Use the [three-reef plan](run-implementation.md#colony-and-economy). Temple opens with Coral, 10 HP and 60 pearls. Its two waves are followed by three on Kelp and three on Ember. Pay one pearl per kill, 20 after an intermediate wave and 60 after a reef. Each nonfinal reef grants up to two seed HP and one free growth pick. Carry paid survivors with their levels, unspent pearls, roster and run effects. Defeat clears the attempt. Permanent power stays fixed for these tests.

- **Growth** means a free pick between reefs. **Shop** means a purchase before Temple wave two or on entry to Kelp or Ember after growth. Show recruitment cost as free and planting cost separately. The [current prices](../../src/game.ts#L46) are Coral 30, Tide 20 and Pod 35.
- **Run** effects last for the attempt, have one rank, apply to current and future copies and cannot be bought twice. A designated pair, plant or bed limits the active benefit where stated. Selling a plant keeps the acquired mutation. **Single use** items are bought once per visit, may wait for any wave on that reef and expire when the reef ends. This extends the implementation plan’s one-wave support rule so an entry purchase can answer Kelp’s later hatch. Keep immediate stat supports limited to the next wave.
- Prices below are in pearls. Mutation 30 and single use 15 follow the [shop plan](run-implementation.md#growth-and-shop-generation). **The interactive example used 25 and 10.** At 60 cash, a Pod plus Stowaway costs 65 under these defaults. A player carrying 23 loose pearls before the bounty enters at 83 and has 18 left after both. For a controlled comparison start each arm at 65, then try 60 with the example prices. Never base a strategic choice on an undisclosed planting cost.
- Require all named species and prerequisite effects. A species on the roster counts even without a planted copy. For effects needing multiple copies, show how many and how much they cost. Offer a pair-dependent pick only if the player could field the pair after paying, counting reserve and legal preparation refunds. Forecast conditions include the remaining waves of the destination reef. Filter against the new roster after growth. Use the run’s saved offers, visit and roll. Recheck legality when spending, with no debit or reroll on rejection.
- **Losses stand.** Josh ruled out a rescue payment and suggested paying half price to restore a destroyed plant. Let earned income, returns and free picks resolve. Check for survivors, affordable plants, restoration and reversible locks before declaring defeat. If all options fail, explain the shortfall. Follow the [proposed shop rule](run-implementation.md#paid-restoration) to disable purchases that would strand an empty colony and show the shortfall. No automatic refund, free plant or top-up.
- **Restoration trial.** Use the [run plan’s rules](run-implementation.md#colony-and-economy). At the next preparation, including entry to a new reef, pay half of normal cumulative price through the lost level, rounded up. Return the same paid ID and level to reserve once. Reset its resale basis to restoration cost plus future upgrades. Clear old links, orders, local effects and guard credits. Species-wide mutations still apply. Unused wrecks expire at Start. Two lost level-I Corals and 29 pearls allow one restoration for 15, leaving 14. With 14 to start and no alternatives, the run ends. Temporary copies never yield restoration rights.

**The pool needs a few dependable Coral choices.** Storm Relay is the only Coral-specific mutation in these 24 without a prerequisite mutation, and even it needs a pair. Keep the earlier plan’s Patient Hunter (2× charged primary), Forked Discharge (fifth distinct charged hit at 10% of charged base) and Long Arc (+1 hop reach) available as basic options outside this list. Forked Current below changes jump strength and requires Relay. These two similarly named effects need distinct labels before release.

For Temple’s shop reserve two eligible Coral picks for the remaining two drafts. Count only independently usable picks when protecting supply. Allow at most one Temple mutation sale. On the first draft show Tide, Pod and one randomly eligible Coral option. In a guided test, fix that third offer to Relay with a prepared pair. On the second, reserve a new species and a relevant mutation when available. Fill from valid remaining options. A five-reef version needs at least five broadly usable Coral options to cover four pick opportunities and one early purchase. Test two more basic variants or restrict early sales before expanding. Keep the next-wave universal support cards from the implementation plan as shop fillers.

## Rules that make combinations predictable

Use simulation seconds at [60 ticks per second](../../src/game.ts#L442), including at 2×. Resolve equal priorities by distance remaining to the seed, then lowest stable ID. A time window ends at its deadline. All radii and lengths below use board units. Use exact health internally. Round prices to whole pearls.

Let **D** mean the firing plant’s ordinary damage after level and run bonuses, before target modifiers. [Base attacks](../../src/game.ts#L51) deal 8 for Coral, 4 for Tide and 23 for Pod. Snapshot damage, geometry and eligible effects at launch. Use live target status at impact. Each victim gets [one applicable multiplier](../../src/game.ts#L89). Coral hits crabs and puffers at 1.2×. Pod and Tide use 1.4× against boosted swimmers and 0.6× against unboosted puffers. Pod otherwise gets 1.2× against jellies and mantas. Generic area effects use the boost and puffer rules only. Direct generic and poison damage have no species bonus.

Keep Coral’s ordinary 100%, 25%, 15%, 10% shares and visibly stronger third strike on the same primary. Test four distinct victims, 5.2 hop reach and 1.5× damage across that third strike. Count hits 3, 6, 9 per Coral. Reset on primary change, departure, death, sale or wave end. A stun pauses progress if the target stays in range. Keep current targeting. These multiplier, cap and reset choices follow the [implementation proposal](run-implementation.md#mutations-and-combat).

Process each original attack fully, then its explicitly triggered bonuses, before the next attack. Death pays once, even when multiple effects coincide. Secondary damage can kill and feed a local kill counter but cannot emit sparks, plant buds, create echoes or start further attacks. Preserve one ownership record for each timed effect. Clear temporary effects at wave end except for the explicit carry rules below.

## First combat comparison

### 01 · Storm Relay

**Growth · Run · two Corals.** Link one directed pair during preparation at any distance. On a sender’s third-hit discharge, store one spark on the receiver for 6 seconds. A new spark replaces the old one. The next direct hit on any swimmer adds **0.5 × receiver D** to its primary only. A receiver’s own third strike can coincide. Apply its natural charge first and add the bonus once. No multiplier on the extra damage beyond the victim’s own modifier. The bonus leaves jump damage unchanged.

Show an arc between plants on delivery, then a shrinking bead. Relinking or losing either plant clears the spark. Links persist within the reef, with fresh selection on each new board. The old Temple script counted **10** opportunities versus **4** if the same target had to survive, and zero in its opening two waves. Compare on a later split fight. [Observer findings](mutation-ideas.md#two-checks-against-todays-combat)

### 02 · Stowaway

**Growth or shop 30 · Run · Pod + Coral.** After a Pod blast resolves, place a bud on its original target if hit and still alive. Otherwise select the surviving hit swimmer closest to the seed. Skip already budded swimmers. One per blast, one per swimmer, no refresh. A direct Coral primary hit consumes it even on a killing blow. After the chain, burst at the carrier’s impact position for **0.5 × launch Pod D**, radius **2.5**, using Pod modifiers. Include the carrier if still alive. An earlier death from any other source, escape or wave end loses the bud. Show the bud and its prospective radius on inspection. A Pod sold after launch still produces the bud.

### 03 · Borrowed Tide

**Shop 15 · Single use · Tide.** Arm one Tide and a route point anywhere during preparation. Its normal home pulse continues until a swimmer enters the remote circle. When ready and unstunned with any remote target present, divert exactly one normal pulse there in place of its home pulse. Remote takes priority on a tie. Use current range as radius (5.2 at level I), 4 base damage, 52% slow for 1 second at level I, 20% longer on darts and eels, and the normal 1.45-second base cooldown. Show both circles and the armed state. Cancel before release without spending the use. Losing the source or ending the wave before release disarms it. Rearm later on this reef. Tripwire does not consume the order.

## Develop the existing trio further

### 04 · Forked Current

**Growth or shop 30 · Run · Storm Relay and a viable pair.** On spark use, replace the primary bonus with **100% of the receiver’s ordinary or naturally charged strike** on the first jump, replacing its 25% share. Later jumps remain at their usual shares. The spark is spent even on an isolated primary. Preview the lost primary bonus and highlight a possible second target.

### 05 · Hold Fast

**Shop 15 · Single use · Storm Relay and a viable pair.** Before a wave, reserve the next spark for the current link. It cannot expire or be replaced until used, the link breaks or the following wave ends. It may cross one wave break within this reef. Spend the item when the spark is caught. Show a closed ring over the bead. Reject arming without a linked pair. Do not move a saved spark to another plant via relinking.

### 06 · Tripwire

**Shop 30 · Run · Tide and eels forecast.** After contact damage and stun, each surviving Tide immediately releases one extra local pulse on its first eel stun per wave. Use normal damage, range and slow. The full **1.6-second** stun remains. Leave regular cooldown unchanged. A lethal crossing gives no pulse. A second eel extending the stun cannot repeat the bonus. Show the trigger as spent. The [current placement probe](mutation-ideas.md#two-checks-against-todays-combat) found an entrance Tide destroyed and a downstream Tide surviving on 22 HP.

### 07 · Low Water

**Growth or shop 30 · Run · Tide.** Track swimmers slowed by each regular local or borrowed pulse. When the last surviving member’s slow expires, drop one **radius 2** pool at that swimmer for **3 seconds**. Pick the closest to the seed on simultaneous release. Death or escape alone cannot create a pool. Renewed slows move that swimmer to the latest pulse group. Each Tide can have one pool, newest replaces oldest. The first new swimmer crossing into it consumes it for **52% slow over 0.75 seconds**. Exclude the original group and swimmers already inside at creation. The pool cannot leave a pool.

### 08 · Early Bloom

**Shop 15 · Single use · Pod.** Before the wave, pin one Pod’s opening shot to a route point within range. Hold its shot until a swimmer enters **radius 1.5** of the point. Fire at the pin with normal **0.35-second** travel and **3.8** base blast radius. Use the triggering swimmer as original target for Stowaway. Normal cooldown follows launch. Cancel before launch to release normal targeting and keep the use. Moving out of range or losing the Pod also disarms the order.

### 09 · Pressure Valve

**Growth or shop 30 · Run · Pod and a source of boosts.** Require forecast puffers or mantas, or an available Rush of Water. The first boosted swimmer struck by a primary blast sets one echo at that swimmer’s impact position, including on death. After **0.5 seconds**, deal **0.5 × launch Pod D** in **radius 2.5** with live Pod modifiers. No new bud or echo from an echo. A ring contracts until impact. Discard pending echoes when the wave ends.

### 10 · Rush of Water

**Shop 15 · Single use · Tide or Pod.** During preparation mark **6 units** along one route. The first entry opens a **2-second** intake window. Up to **6 distinct** swimmers entering during it receive **+30% speed for 1.5 seconds** and count as boosted. Consume on the first entry. Share the manta speed multiplier once, allow the normal puffer dash separately and cap area vulnerability at 1.4×. Preview the downstream exit and show the existing chevrons. Untriggered orders return to inventory at wave end within this reef.

### 11 · Castaway

**Growth or shop 30 · Run · any owned species.** Once per wave during combat, move one paid living plant to a legal site for zero pearls. Preview both locations. Keep its IDs, health, target, cooldown, stun, crossing history, links and charge. Recheck reach before firing and clear a streak if the target has left range. Recompute exposure. Preserve projectiles in flight. An illegal drop or cancel costs nothing. The use belongs to the colony, so replacing a plant cannot refresh it.

### 12 · Fossil Bed

**Growth or entry shop 30 · Run · two of the original trio and at least two waves ahead on this reef.** Mark one legal planting site each reef. A paid plant within **0.5** of the marker must stay there for a whole wave and survive. Capture its species once. A different paid species from the trio replacing it there inherits one effect on its first connecting attack each wave. Coral adds **50% of replacement D** to one victim. Tide slows one victim **52% for 1 second**. Pod adds generic splash **50% of replacement D** in **radius 2**. For an area attack choose the victim closest to the center. Display the imprint and once-per-wave indicator. The site owns the cooldown even after a sale. Clear at reef exit.

## Ways to spend, save and steer a draft

### 13 · Pearl Shield

**Growth or shop 30 · Run · any roster.** Once per preparation, optionally lock **30** loose pearls for the next wave. Allow cancellation before Start. At the first leak, subtract one point from incoming seed harm, then mark the shield spent. A crab dealing two still gets one through. Return the original 30 exactly once on a surviving wave settlement even if the shield activated. Locking subtracts from spendable cash immediately. Display the lock separately. Death clears it with the wallet.

### 14 · Beachcomber

**Growth · Run · at least one future shop.** On the first paid refresh of each visit, bring back one unsold discarded card at **half price rounded up**, beside the regular replacements. Select the lowest stock position that is still eligible and show it before payment. Exclude it from replacement rolls. If no legal fresh stock remains, disable the refresh without charging. The returned card expires when bought, on the next refresh or when leaving. It cannot be returned again. Persist its price and used flag. At a 5-pearl refresh, a 30-pearl card costs 20 total. The normal 5, 10, 15 fee sequence still applies.

### 15 · Living Deposit

**Entry shop · One contract for 20 · a nonfinal reef with future spending.** Take 20 immediately and pay **35 total** once upon successfully clearing that reef, alongside the normal bounty. This is 15 profit. Quote the maturity reef and post-purchase wallet. No partial payout, withdrawal or duplicate contract. Death forfeits it. With the three-reef visit schedule only Kelp entry qualifies. Temple’s visit occurs after its first wave.

### 16 · Rain Check

**Shop 15 · Single use · at least two future growth screens and an eligible recruit.** At the next free draft, optionally pin one passed-over species when confirming the actual pick. Consume the voucher then. The following draft includes that species in its recruitment slot at no additional cost. Choosing it still consumes that draft’s pick and planting still costs pearls. Save the reserved ID with the original choice. No stock refresh can change it. Show the reservation in the next-reef preview. This is the one voucher that crosses a reef. In three reefs only Temple’s shop qualifies. If the next draft would already guarantee that species, suppress the offer. With only Tide and Pod left to recruit, hold this card back until a larger species pool can make it useful.

## Eight later experiments

The [concept roster](../turret-decisions.md#new-turret-concept-art-scope) still needs its underlying units. The following fixtures extend the [turret pitches](turret-pitches.md#proposed-roster-and-builds) just enough to test interactions. Only enable a card after its base mechanic exists. Each is a **run mutation, free in growth or 30 in the shop**, one rank, requiring its named species. Values for these fixtures apply at level I. Later growth scaling, model clearance and final base prices remain open. Start with one fixed test level rather than guessing a full upgrade curve.

### 17 · Second Dose — Venom Fan

Require two feasible Fans. Test a **25-pearl** Fan applying **6 damage every 0.5 seconds for 3 seconds** on a crossing. The second distinct Fan consumes the remaining unpaid ticks as poison damage to the carrier and **50% of that amount** to other swimmers within **2.5**. Preserve the original expiry as a lock against redosing. Never spread poison from this cloud. Store the first Fan ID, ticks remaining and expiry. Resolve a due tick before calculating remaining damage. After two ticks the burst is 24 to the carrier and 12 to each neighbor. A third Fan before expiry does nothing.

### 18 · Bank Shot — Pistol Shrimp

Require an eligible second plant. Test a **35-pearl** Shrimp firing a **16-unit** line of width **1.5** for **20 direct damage every 1.5 seconds** when occupied. Aim at a paid ally within **10** and choose a second bearing in preparation. Spend the remaining line length after turning once. The second segment does **50%** damage. Resolve the first segment before the second and hit each swimmer only once. Show both segments. If the ally moves or disappears, continue straight along the original bearing.

### 19 · Passing Light — Lantern Sponge

Require an allied Coral or Pod. Test a **20-pearl** Sponge marking an unmarked swimmer within **7** every **3 seconds**. A mark matures after **2 seconds**, remains lit for **3** and adds **50%** to the next direct Coral or original Pod impact on that target. If the carrier dies before maturity, move the mark once to the nearest unmarked swimmer within **5**. Preserve both deadlines. No transfer on escape, a second death or death at maturity. Use the proposed outline-to-filled light cue, with a visible short jump when inherited.

### 20 · Foster Brood — Nursery Clam

Require another wave on the same reef. Test a **25-pearl** Clam producing one waiting guard for every **3 kills within 6**, capped at one waiting. Guards hold one swimmer at a chosen downstream point for **1 second**, then disperse. If a living Clam’s guard never engaged, carry exactly one to the next wave as an extra starting guard. Allow one additional fresh guard in that wave. A carried guard cannot roll forward a second time. Save its destination, allow retargeting during preparation and discard it on source loss or reef change.

### 21 · Stolen Current — Cleaner Wrasse

Require a forecast manta and an attacking ally. Test a **25-pearl** Wrasse suppressing one active manta aura within **6** for **2 seconds** every **4 seconds**. On the first successful suppression per manta across the whole colony, grant the nearest attacking plant within **6** of the Wrasse **+30% attack rate for 3 seconds**. Missing an ally wastes the theft. Refresh duration only. Divide new cooldowns by 1.3, leaving already scheduled shots unchanged. Suppress the original aura on the next boost calculation. Other manta auras and Rush can still boost a swimmer.

### 22 · Bristle Trail — Urchin Bed

Require Tide or Clam. Test a **20-pearl** Bed dealing **12 contact damage** once per crossing under [normal impact rules](../../src/game.ts#L607). First contact per swimmer per wave attaches spines for **5 seconds**. A subsequent Tide slow, pool slow or guard hold breaks them for **18 generic area damage in radius 2.5**. Consume before damage. Existing slow alone cannot trigger them. Simultaneous control effects get one burst. Keep the spines after source loss. Show their expiry on the carrier.

### 23 · Seed Pearl — Pearl Oyster

Require another wave on this reef and an allied Coral, Tide or Pod. Test a **30-pearl** Oyster earning **8 pearls** after **4 local kills within 5** in a wave it survives. Before settlement, allow the player to opt into trading the next payout for one temporary level-I copy of a chosen paid neighbor within **3**. If that neighbor vanishes before settlement, pay normally. Deploy the copy in a legal spot during the next preparation. It uses run mutations but cannot be sold, upgraded, copied, used as a Relay endpoint, imprint a bed or enter reserve. Cap at one copy per colony per wave. Extra Oysters pay normally. Copies expire after one wave. Disable conversion before a reef’s last wave.

### 24 · False Moon — Lurefish

Test a **25-pearl** Lurefish diverting up to **4** swimmers in range **6** for **1.2 seconds** every **5 seconds**. Use an offset from each swimmer’s route that rises from zero to a maximum **2 units** halfway through and returns to zero, preserving forward progress. Choose a second legal point within **4** of the first, farther along the same route. Only the leader diverts toward it. Validate the deviation against the board and solid obstacles, otherwise use the ordinary diversion. No swimmer takes two diversions at once. Use actual positions for range, exposure and manta aura. Preview both paths. A swimmer reaching the seed still inflicts its ordinary harm.

## Two combinations to verify

**Relay + Forked Current.** Two level-I Corals have 8 D. With no enemy modifiers, a waiting spark changes the receiver’s ordinary primary from 8 to 12. The first jump remains 2. Forked Current instead gives 8 to the primary and 8 on the first jump. Against a lone enemy this costs 4 damage. Against a pair it gains 2 combined. Test on clustered and isolated targets before making it a default improvement.

**Rush of Water + Pressure Valve + Stowaway.** A level-I Pod hits a boosted puffer for 23 × 1.4 = **32.2**. The echo stores **11.5** before target modifiers. A puffer still in range after losing its boost takes **6.9**, while a boosted one takes **16.1**. A surviving carrier can also receive a bud. A subsequent Coral primary can detonate that bud, but neither the bud nor echo produces another one. Instrument which trigger actually secured each kill.

## Mechanics and acceptance checks

| Build order | Needed behavior | Evidence to collect |
| --- | --- | --- |
| 1 · Coral and progression | Base charge counter and unique jumps, paid plant identity through reserve, growth filtering, one wallet and saved shop visits. | Test hits 3 and 6, departing targets, stale clicks, voluntary overspending, one affordable 15-pearl restoration at 29 pearls, and defeat at 14 with no alternative. Replay recruitment and specialization through Ember. |
| 2 · First three cards | One link and spark, surviving blast target selection, status on a moving swimmer, remote pulse order, visible source and destination. | Replay a fixed encounter with a hatch and without it. Count delivered and wasted sparks, burst locations and borrowed pulses. Check if players move the receiver, Pod or Tide. Compare cheap support and upgrading an owned plant as alternatives. |
| 3 · Remaining current-roster cards | Scheduled effects, temporary zones, coverage previews, contact triggers, paid refresh state, escrow, contracts and location imprints. | Verify end-of-wave cancellations, repeated eel contacts, no duplicated payout on reload, rejection without spending and move-without-heal. Show remaining inventory and each effect’s expiry. |
| 4 · Future species | Explicit damage families, timed poison, segmented lines, marks, guard destinations, suppression, contact tracking, temporary ownership and route offsets. | Enable one species with its mutation at a time. Verify both eligible and excluded rosters, partial effects at save, a killed source, a sold source and nonrecursive combinations. |

Persist plant IDs for ownership and live simulation IDs for targets. Record charges, links, active orders, remaining uses, expiry ticks, original attack values, affected IDs, delayed hits, imprint and wallet flags with the [saved stage](run-implementation.md#save-the-living-battle). Restore with no replay of a prior purchase or launch. Compare a paused and restored fight to an uninterrupted one at 1× and 2×. A growth pick, stocked visit, one waiting spark, a sold Pod still in flight and one expiring guard each deserve a distinct round-trip check.

**Playtest decision.** Use the [Kelp hatch fixture](level-design.md#change-one-thing-and-try-to-break-it) on its original encounter 3, which becomes Kelp’s second local wave. Try identical forecasts with the three branches and a save-the-money control. Ask players which plant changed position and why. If the effect never fires, tune its trigger or encounter. If the effect fires unseen, improve feedback. If it is clear but consistently passed over, vary price independently. Record pearl costs, damage, trigger counters and player observations separately.
