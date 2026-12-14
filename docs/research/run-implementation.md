# Reefkeeper · Implementing one run across reefs

> The [playable expedition](../../README.md#how-an-expedition-works) now covers Temple, Kelp and Ember. The research below records the starting point and design proposals. The [controller tests](../../tests/expedition.test.ts) exercise the implemented rules.

December 13, 2026 · Research and implementation plan for `ee14380` and the current working-tree design notes.

**Keep one run across page loads and one simulation per reef.** Save the next playable state before changing scenes. First prove that Temple → Kelp → Ember works with the existing three organisms, two free growth decisions, three optional shops and a real loss reset. Then add Mirror and Crown. This tests whether a choice on one reef changes where the player builds on another.

**Review update, December 13.** Josh wants destruction from poor placement to have consequences. The earlier automatic pearl rescue is withdrawn. [Paid restoration](#paid-restoration) is his proposed alternative. The exact rules and numbers below are playtest defaults.

## Scope and evidence

**Approved direction.** Keep [browser play](../../README.md#confirmed-direction). Start with one basic turret type. Across a short sequence of reefs, accumulate choices, upgrades and mutations. Random offers between reefs let the player recruit or specialize. Pay extra money for a clear. Defeat ends the attempt and the next starts at reef one. This [run direction](run-progression.md#direction-josh-has-chosen) supersedes campaign replay as the progression model. [Coral's normal chain and visible third-hit charge](../turret-decisions.md#arc-coral) are base abilities. The [eight other designs](../turret-decisions.md#new-turret-concept-art-scope) have concept-art approval only.

**Recommended defaults.** Everything below about implementation, prices, cadence, carry rules and specific effects is a proposal unless identified as existing behavior or measurement. Use the [roster-dependent pool and paid support ideas](how-many-dudes.md#selecting-a-team-changes-later-rewards) from the reference. Its [shop research](how-many-dudes.md#the-shop-and-economy) leaves exact stock and pricing unverified. Keep permanent power constant through the first playtest. No unlock currency, starting-money ladder, branching route or forced roster size.

### What the current game establishes

| Evidence | Consequence for the change |
| --- | --- |
| [Game](../../src/game.ts#L190-L277) starts with 60 pearls, 10 health and no towers. [One pack table](../../src/game.ts#L105-L156) feeds five waves on every map. [Spawns](../../src/game.ts#L379-L404) alternate by route. | Separate local wave number from encounter definition. A new Game must accept carried resources. |
| [The last kill or escape](../../src/game.ts#L482-L526) ends the wave. [Each kill](../../src/game.ts#L624-L634) already pays 1. Only intermediate clears pay 20. [Choosing a fixed blessing](../../src/game.ts#L406-L440) applies effects, heals plants, clears stuns and advances the wave. | Move recovery and advancement out of the gift handler before retiring it. Avoid a second payout from the victory UI. |
| [Campaign](../../src/campaign.ts#L3-L58) persists a count. [Main](../../src/main.ts#L110-L148) reloads for a different reef and [restart](../../src/main.ts#L228-L255) recreates the current reef. [Menu resume](../../src/menu/menu.ts#L47-L59) uses an in-memory wave number. | The count cannot restore a colony. Replace the authority for Continue, restart and URL selection together. |
| [Combat events](../../src/game.ts#L442-L456) live for one frame. [Actors](../../src/actors.ts#L426-L430) and [attack effects](../../src/attackEffects.ts#L260-L281) consume them. | Resolve progression at simulation boundaries even with no renderer. Frame effects cannot serve as receipts. |

### Two checks that affect the defaults

I ran `npm test` on Node 24.14.0 (97 passed, 0 failed) and `./node_modules/.bin/tsc --noEmit` (passed). These verify the old build's source and tests. No browser run or new-loop balance test was performed.

I also ran the current [simulation](../../src/game.ts#L393-L456) in Node, using Temple with [generated garden collision](../../tests/placement.test.ts#L29-L55). Buy two level I Corals, start wave one, step at 1/60 second until settled. For wave two, call `choose(2)` and subtract its 30-pearl instant grant to isolate regrowth without a blessing bonus. Optionally upgrade the first Coral for 24. No other commands.

| Temple positions (x, z) | Upgrade before wave two | Seed after wave two | Wave two seconds | Cash before the current second +20 |
| --- | --- | ---: | ---: | ---: |
| (−4, −1), (8, 0) | No | 10 | 36.9 | 47 |
| (−4, −1), (8, 0) | Yes | 10 | 30.5 | 23 |
| (−18, −4), (−18, −7) | No | 7 | 43.5 | 44 |
| (−18, −4), (−18, −7) | Yes | 10 | 15.3 | 23 |

The first pair preserves health without spending. The second benefits more from upgrading. Retest both after changing [today's 70% and 49% jumps](../../src/game.ts#L678-L701). The table describes current attacks with a controlled wallet. It cannot establish that the revised opening is fair or fun.

**A stranded player is possible.** Plant at Temple `route[25]` and `route[40]`, start and call `update(120)`. I observed a first-wave reward with 9 seed health, zero towers and 29 pearls including the wave payment. [Coral costs 30](../../src/game.ts#L46-L50), and [Start requires a plant](../../src/main.ts#L282-L289). Removing blessings and restricting the roster would leave no action that advances play. Cover this case explicitly below.

## State and ownership

Prefer a small TypeScript run controller around the existing mutable, fixed-step Game. Putting progression in `main.ts` ties payment to rendering and loses it on reload. Making Game own the entire journey entangles scene replacement with combat. Replaying an event log requires stable historical tick inputs and rules across releases. A versioned snapshot plus a few typed outcomes fits [the current tests](../../tests/game.test.ts#L97-L152) and [strict TypeScript](../../tsconfig.json#L2-L12) with the existing [Node runner](../../package.json#L6-L21). Add no runtime or test package.

Suggested persisted shape, using placeholder type names for the records described below.

```ts
type SaveV1 = {
  schema: 1
  revision: number
  profile: { legacyDefended: number, discoveries: string[] }
  active: Run | null
  lastResult: Recap | null
}

type Run = {
  id: string
  seed: number
  rulesVersion: number
  route: ReefId[]
  index: number
  pool: string[]
  colony: Colony
  stage:
    | { kind: 'build', board: Board, visit: Visit | null }
    | { kind: 'wave', board: Board, combat: Combat }
    | { kind: 'growth', receipt: ClearReceipt, offers: Offer[] }
}
```

- **`expedition.ts`** owns the active attempt, legal commands, stage transitions, one-time payments, profile updates and recap. `route[index]` identifies the current reef, including the just-cleared reef during growth. Only accepting a growth offer advances the index. Copy the eligible discovery pool at start so an unlock applies to future attempts.
- **Colony** holds the one wallet, seed HP and cap, ordered roster, acquired mutation IDs, next plant ID and reserve. Inject it into Game. Expose existing `game.pearls` and `game.health` as accessors if helpful. Combat writes kills, leaks and battlefield purchases there. Run commands write bounties and shop transactions there. Never synchronize two balances.
- **`game.ts`** owns one board, local wave, ordered deployed plants, active temporary effects and tick state. Project the live Game into the build or wave record only at save time. Derive the live stage from Game's phase while in battle. Consume a clear/loss outcome immediately after `update`, before another tick or user action. Keep one phase authority. The controller can retain the finished Game read-only for the closing camera.
- **`encounters.ts` and `offers.ts`** hold typed content and pure selectors. **`save.ts`** validates, migrates and commits snapshots. **`main.ts`** adapts input, clock, storage and navigation. HUD, atlas and actors read projections. Pause, Explore, camera, drag, sound and open panels are presentation state.

### Commands and outcomes

Handle commands synchronously in memory, then checkpoint. Validate attempt, stage, relevant plant or offer ID and funds before mutation. Include the visit and roll in shop commands. A rejected command changes nothing, including randomness. Use an exhaustive switch with return values, no event bus.

| Input or outcome | One transition |
| --- | --- |
| New run, or confirmed replacement | Fresh ID and seed, index 0, Temple build 1, Coral only, 60 pearls, 10/10 HP, empty plants and mutations. Cancel preserves the old run. |
| Buy, deploy, sell, target, upgrade | Validate through the simulation. Preserve [live combat controls](../../src/game.ts#L263-L377) for paid planting, targeting, upgrades and sales. Reserve actions and shop require build. |
| Start wave | Require a deployed plant in the player command. Expire the visit, activate purchased support, initialize the spawn queue once. Continue allowing empty-board simulation fixtures. |
| Wave cleared, another wave here | Stop the fixed-step loop. Credit 20 once, heal survivors, settle temporary effects, advance preview and carry destroyed plant records into the next preparation. Check whether the player can field a defense. |
| Reef cleared, another reef ahead | Settle survivors, credit the bounty, apply seed recovery, record the ledger and generate one free draft. Persist growth together. No ordinary +20 on this wave. |
| Choose growth | Validate a stored ID, grant it once, advance one reef, initialize an empty board at wave one and roll the entry shop against the **updated** roster. Commit before navigation. |
| Last reef cleared | Credit its bounty in the final ledger, record victory and update discoveries, clear active in the same write. No recovery, draft or shop after the finale. |
| Seed reaches zero | Loss takes priority over clear, including a last escape. Record defeat and clear active together. Discard roster, plants, effects, health and cash. No repair, bounty or retry here. Play again always starts at Temple. |
| No affordable defense in preparation | After all earned payouts and any pending growth choice, check deployed plants, reserve, purchases and paid restorations. If every option is exhausted, end the attempt with an explanation. |
| Pause, menu, refresh, Continue | Remain in the same logical stage. Pause combat on restore. Pending choices stay pending. A recap never grants play access. |

A clear receipt records the attempt, reef index, before and after balances, bounty and actual recovery. The stage change consumes the outcome. Persist the most recent wave payout on the board for the build view. Duplicate ticks, double clicks, scene boot and reopening a receipt cannot settle it again. Use the existing [fixed-step exit condition](../../src/game.ts#L450-L456) to stop on an outcome, even for a single 180-second update.

## Colony and economy

**Carry the plant.** [The reserve proposal](run-progression.md#preserve-the-colonys-investment-between-reefs) preserves an investment and lets players replan around new routes. Automatic liquidation simplifies the UI but erases individual continuity. Keeping coordinates would conflict with [different gates, rocks and boundaries](../../src/layout.ts#L421-L590). Full preparation refunds make voluntary rebuilding economically equivalent at today's prices.

Give each purchased organism a run-unique `plantId`, kind, level, target and cumulative pearls paid. Store each exactly once, either in reserve or inside a deployed tower. Keep the existing [simulation ID sequence](../../src/game.ts#L209-L223) for deployed entities, swimmers and shots. A new deployment gets a fresh simulation ID. Restoring the same battle preserves all IDs and order.

- A survivor heals to max between waves. Reset stuns and charge at each wave boundary unless an explicit mutation retains a charge. On transfer strip coordinates, exposure, stuns, cooldowns, charge, enemies, shots and summons. Merge with unplaced reserve. A [destroyed plant](../../src/game.ts#L607-L621) yields no refund. Upgrading mid-wave still preserves existing damage.
- Deploy by plant ID for zero pearls. Validate ownership, finite coordinates, terrain with `garden.onRock`, spacing and roster before removing it from reserve. Recompute exposure and level HP. Keep unused reserve. Paid copies use the same geometry rules plus the price check. Reject invalid drops without consuming anything.
- Sell from reserve or board in build for paid cost, in combat from board for rounded 70%. Remove the asset once. A Coral II costs 30 + 24 = 54 and returns 54 or 38. Record actual spend to avoid future discount arbitrage. No automatic refund alongside carry.

### Paid restoration

Offer **Restore** beside the destroyed organism in the deck during the next preparation, even when the shop is closed. Keep the exposed position visible in the recap. A short message such as “Swimmers crossed this Coral. Restore it and choose a new spot” connects the cost to the mistake.

| Plant | Level I | Level II | Level III |
| --- | ---: | ---: | ---: |
| Arc Coral | 15 | 27 | 45 |
| Tide Anemone | 10 | 18 | 30 |
| Spore Pod | 18 | 32 | 53 |

- Proposed price is half the ordinary planting cost plus half of all level upgrades, rounded up once. For Pod II the sum is 35 + 28 = 63, so restoration costs 32. With 29 pearls and two destroyed level I Corals, restore either for 15 and redeploy it anywhere legal with 14 left. The other still costs 15.
- At destruction move the permanent plant ID, kind, level and priority to a pending record. Sold plants, summons and temporary copies never qualify. Save the records in the colony through combat, growth and the next build, including a change of reef. A pending plant cannot fire, receive effects, deploy or sell.
- In build only, pay once to move a pending plant to reserve with its level and priority intact. Restore full HP, clear charge and stun, and require fresh placement. A bad drop leaves it in reserve. Reset its resale basis to the restoration payment plus subsequent upgrades. A restored Coral I sells for 15 during preparation, or 39 after a 24-pearl upgrade. This prevents buying a restoration to sell for the old full value. A later destruction gets a new opportunity at the normal half-price formula.
- Starting the next wave expires unclaimed records. Persist the paid action and expiry across reloads. Zero seed health still ends the run immediately. Victory on the final reef needs no restoration. Let live waves settle before testing affordability because kills and projectiles can still pay.
- **Proposed defeat rule.** Settle normal earnings, deposit returns and any free growth first. Count any deployable reserve, legal new purchase or affordable restoration alongside surviving towers. Account for cancellable commitments. If none are possible, explain the shortfall and end the run at Temple’s restart screen. A shop transaction that would strand an empty colony should show the amount required to field a plant and stay unavailable. Never add free pearls.

### Starting budget

**Initial budget.** Keep 1 per kill and 20 per intermediate wave. Add 60 per completed reef, enough for a Pod and a Coral II upgrade with 1 left. Carry remaining cash and seed HP, heal 2 up to 10 before the next reef. No fresh starting grant. In the upgraded split example, 23 cash + 60 bounty = 83 for Kelp alongside two Corals worth 84. Recruiting a Pod costs zero, planting one leaves 48, buying a 30-pearl mutation leaves 18. A 7 HP finish would enter at 9 before paid repairs.

Use fixed encounter IDs for the first experiment. Reuse [the authored packs](../../src/game.ts#L109-L142) with their [original HP scales](../../src/game.ts#L243-L250). Each definition owns packs and HP scale. Preview, remaining, route counts, queue, Counters and HUD all consume the same ordered plan. Keep [reef-specific forms](../../src/enemies/progression.ts#L4-L13) independent.

| Reef | Existing wave IDs in order | Gates / routes | Maximum ordinary new income through clear |
| --- | --- | --- | ---: |
| Temple | 1, 2 | 1 / 1 | 27 kills + 20 + 60 = 107 |
| Kelp | 2, 3, 4 | 1 / 1 | 61 + 40 + 60 = 161 |
| Ember | 3, 4, 5 | 1 / 2 | 77 + 40 + 60 = 177 |
| Mirror | 3, 4, 5 | 2 / 2 | 77 + 40 + 60 = 177 |
| Crown | 3, 4, 5 | 3 / 3 | 77 + 40 + 60 = 177 |

These are arithmetic ceilings before losses and purchases. A perfect run could enter Crown with 682 in cash plus paid plant value **combined**. That buys seven level III Corals at 90 each. Test for excessive wealth before increasing payouts. If later waves become too easy, compare reducing intermediate income against stronger formations one change at a time. Keep the clear reward distinct.

## Growth and shop generation

1. Generate a fresh unsigned 32-bit run seed once, injectable in tests. For each roll, hash the UTF-8 string `rulesVersion|seed|index|wave|purpose|roll` with [32-bit FNV-1a](https://www.rfc-editor.org/rfc/rfc9923.html#section-5) (offset 2166136261, XOR each byte, multiply by 16777619 with `Math.imul`, unsigned result). Use a fresh [`seeded32`](../../src/random.ts#L7-L12) per purpose, such as growth, shop or formation. Start roll at zero. Never share a cursor with [scenery](../../src/garden.ts#L131) or UI.
2. Filter definitions by enabled content, run pool, all required roster kinds and effects, exclusions and stack limits. An owned species needs no living copy. Deduplicate by stable ID, sort by ASCII ID, sample uniformly without replacement using `floor(random() * remaining.length)` and splice. Remove a picked ID from every category. Evaluate crossover prerequisites against holdings before this choice.
3. First draft reserves two new species and one Coral mutation. With today's trio both species are certain, so the mutation must vary. Later reserve one new species and one relevant mutation, then a wildcard from remaining legal choices. Fill missing slots from the union. If fewer than three remain, show only valid cards. If none remain, create a single 20-pearl fallback offer. Never require a specific species. Show the free pick, subsequent planting price, effect, scope and next threats before choosing. No free-draft redraw initially.
4. Persist ordered IDs, quoted prices, visit ID, roll, sold slots and repair use alongside the resulting stage. Render from that record. Validate membership and eligibility again on acceptance. No rerolls on reopening or loading. Pin the rules version and retain old definitions or migrate explicitly.

**Shop default.** Follow the [small prototype](run-progression.md#smallest-useful-prototype-and-unresolved-choices) with one optional visit per reef. Temple offers it before wave two. Each later reef offers it during entry preparation after growth. Keep the shop accessible until Start. The [larger proposal](run-progression.md#shops-that-compete-with-planting) adds mid-reef visits later if players need more opportunities.

- Three cards when available. Reserve one eligible mutation at 30, then fill from other mutations and next-wave support at 15 each (try +15% damage, +1 range or +15% attack rate). Every support works with Coral. Exclude species recruitment. For Temple allow only one mutation slot. Across all shops, withhold Coral mutations if buying one would leave fewer unowned Coral choices than remaining growth screens. Recheck after a purchase and on refresh. This keeps specialization possible. Support expires at wave end, never stacks with itself and cannot be bought twice per visit.
- Repair separately once per visit for 10 per missing HP, up to 2 in one purchase. Quote actual healing and cost. Disable at full HP. Show the wallet, reserve, sell values and next wave. A purchase atomically debits, applies and removes the card. Mark any newly incompatible option unavailable.
- Refresh unsold slots only for 5, then 10, then 15 and so on within this visit. Keep sold slots empty. Require a legal replacement set of the same size containing at least one previously unseen ID relative to this display. Reserve a replacement from outside the visible set first while satisfying category rules, then fill. If impossible or unaffordable, disable without charging or advancing the roll. Closing the shop changes nothing.

### Mutations and combat

Implement species-wide effects for present and future copies. Keep ordinary levels per plant. Individual mutations would require another plant picker and complicate selling. Use a typed catalog with ID, prerequisites, conflicts, effect scope, display text and price. Default to one copy per mutation. Resolve compatible effects in fixed ID order and derive stats for actual attacks, inspector, ghost and upgrade previews through the same functions.

- **Base Coral first.** [Today's loop](../../src/game.ts#L636-L712) skips only the primary and previous victim. Track all visited IDs for four distinct hits. Use 100/25/15/10% of initial base damage, applying [each victim's modifier](../../src/game.ts#L88-L101) independently. As a tuning default, cap at four and multiply that whole pattern by 1.5 on every third consecutive primary hit per tower. A new target starts at one. Stun pauses the streak while the target remains in range. Reset on leaving range, death, wave end or sale. Hops never advance the counter. Keep existing targeting. Flag charged shots for a visibly brighter, thicker discharge in [attack effects](../../src/attackEffects.ts#L240-L281). The cap, multiplier, reset details and visual treatment are assumptions.
- **First content.** Try three Coral choices so the early shop leaves variation. Patient Hunter raises charged primary damage to 2× base. Forked Discharge adds a fifth unique charged hit at 10% of charged base. Long Arc extends hop reach by 1. Add longer Anemone slow on large targets (+0.5 s), Pod splash against slowed victims (+25%, requires Pod and Anemone), and Coral charged primaries against slowed victims (+25%, requires Coral and Anemone). Give Pod a standalone option too, such as +1 blast radius on shots aimed at large targets. For five reefs provide at least five compatible Coral mutations to cover four growth picks and an early purchase.
- Resolve targeting → charge and launch → immediate hits or queued impact → target-specific modifiers → death and payout once. Snapshot projectile parameters at launch, check victim status at impact. Secondary hits cannot trigger new chains. New delayed or summon effects need an owner, expiry, save fields and a kill-credit test. Keep [sold Pod impacts](../../tests/game.test.ts#L201-L215) valid.
- **Retire the four fixed blessing drafts** from the run loop. Reuse [medallions and collection layout](../../src/blessings.ts#L12-L39) for learned effects, with separate labels for this wave, this run and instant services. Drop the object-identity gift switch and unconditional “+20” dialog. Stacking old multiplicative buffs across reefs would confound the economy test.

## Browser handoff and persistence

### One scene per page

[Layout chooses a level at import](../../src/layout.ts#L560-L569). [Water color](../../src/world.ts#L1-L13), [garden](../../src/garden.ts#L1-L10), [actor stage](../../src/actors.ts#L7-L13), [light texture dimensions](../../src/turretLight.ts#L13-L25) and [navigation](../../src/navigation.ts#L246-L275) depend on that selection. Replacing Game alone would leave the old world. In-page switching would require reinitialization and disposal across those systems. Keep the [reload boundary](../../src/main.ts#L110-L148).

1. Replace the [direct main entry](../../index.html#L16-L17) with a small boot module. Read and validate the save before importing the scene. Extract the pure level catalog from layout or use an independent constant list of reef IDs for validation. Set the chosen reef once in a scene configuration module, then dynamically import main. Avoid any earlier runtime import of Game or layout. Default to Temple when idle.
2. Resolve only the saved stage. Growth uses the completed reef plus a [chart of the next](../../src/menu/atlas.ts#L16-L46) and its actual first wave. Rebuild a read-only closing tableau from receipt positions if Explore is offered on reload. Store these as display data without sale or deployment rights. After a pick, commit next build and stock before changing the URL. Freeze outgoing input and disarm old save handlers. On navigation failure retry loading the committed scene, never the purchase.
3. Treat `?level` and `#play` only as hints. Normalize stale, locked and replay URLs. Only a matching committed handoff can auto-open preparation. Ordinary load shows New run or Continue with reef, wave or pending growth. Restore live combat paused at 1× and reset [the clock](../../src/frameClock.ts#L1-L33). Keep [landscape re-entry](../../src/landscape.ts#L39-L54) and [context-loss pause](../../src/main.ts#L170-L187). New run from a later reef commits Temple before reloading.

### Save the living battle

Prefer exact snapshots over restarting a wave. A restart would undo purchases, leaks and destroyed plants, and create a retry on refresh. Save a plain record through `Game.snapshot()` and restore through a constructor/factory with the selected map, colony, encounter plan and live rock predicate. Restore state directly without calling start, plant, choose or payout logic.

| Include | Reason |
| --- | --- |
| Local wave and encounter IDs, deployed plants in order, HP, target, positions, stun deadlines, temporary effects and charge counters | [Combat order, targeting and crossings](../../src/game.ts#L482-L518) affect the next tick. Recompute static ranges and exposure with the correct map. |
| Elapsed time, fractional remainder, next simulation ID, pending spawn queue and cooldown entries | [Fixed steps and private state](../../src/game.ts#L208-L223) control spawn and fire times. Restore cooldown maps from entries. Preserve near-zero rounding within [the step tolerance](../../src/game.ts#L450-L456). |
| Ordered enemies including variant, route, distance, position, heading, HP, speed, slow, surge, boost and crossed tower IDs | [Movement and contact](../../src/game.ts#L578-L622) use prior positions and a Set per swimmer. Rebuild the Sets so contact never repeats. |
| Live shots with IDs, kind, origin, destination, age, duration, blast and any launch modifiers | [Delayed impacts](../../src/game.ts#L557-L575) still resolve if the emitter or victim disappeared. Historical IDs may outlive entities. Recreate moving spores visually at their saved age without replaying launches or income. |

Exclude map geometry, callbacks, caches, DOM, WebGL objects, frame buffers `fired` and `kills`, and wall-clock time. In a Node probe, one Anemone at Temple `route[30]`, then `start()` and `update(0.9)`, produced 85,949 JSON characters from direct Game serialization. The map alone used 84,001. Both nonempty `fireAt` and `crossed` became `{}`, and the valid remainder was about −1.06 × 10⁻¹⁵. Test semantic round trips, never raw object dumps.

### Reliable writes and migration

Use native IndexedDB with one store and one current record per browser profile. A single localStorage string is simpler for boot, but the [HTML standard warns against assuming locking](https://html.spec.whatwg.org/multipage/webstorage.html#introduction-16). A stale tab could resurrect a defeated attempt. [IndexedDB transaction scheduling](https://www.w3.org/TR/IndexedDB-3/#transaction-scheduling) and [atomic commit](https://www.w3.org/TR/IndexedDB-3/#transaction-lifecycle) allow a conditional replacement without a server or library.

- Serialize writes per page. Capture immutable snapshots, coalesce only pending periodic snapshots and preserve action order. In one read/write transaction read current, compare expected revision and attempt ID including null, then write revision + 1. Wait for transaction completion. Reject stale writers, pause and reload the latest record. Keep revision monotonic across defeat, victory and replacement. A later periodic write must never overtake a pending action. Recheck on returning to a suspended tab.
- Checkpoint after every accepted gameplay command, wave boundary, choice, purchase, pause and menu exit. During combat also checkpoint once per real second when dirty, and request a flush on [visibility becoming hidden](https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event#usage_notes) or page hide. Never depend solely on unload. Freeze on terminal transitions and before handoffs until committed. Abrupt closure can lose progress after the last completed write, including an uncommitted loss. A local save cannot guarantee crash-proof permadeath.
- On blocked storage, quota error or abort, keep the current state in memory, identify the unsaved change and offer Retry save. Retry the same snapshot. Do not reload, advertise a successful save or roll a new offer. If durable storage is unavailable at boot, offer an explicitly temporary tab-only run using a separate sessionStorage record after verifying write/read. Keep this mode isolated across reloads. If both fail, explain that a cross-page run cannot be saved. Never overwrite an unreadable durable record with a temporary one.
- **Legacy import.** Only when the new record is confirmed absent, use [the old validation](../../src/campaign.ts#L3-L17) for the highest valid count from numeric `reefkeeper.defended` and `history.state.defended` (integers 0–5). Record that count once as historical recognition. Leave the key and [settings](../../src/menu/preferences.ts#L1-L18) untouched. Even a count of 5 starts at Temple with the same budget and no run victory. Explain the change on first start. A read failure is distinct from a missing key. Keep the new record with `active: null` after loss so import cannot repeat.
- Validate schema separately from rules version. Check known IDs, permitted route and stage, wave bounds, positive live HP, finite numbers, integer wallet, unique ownership, legal levels and targets, modifiers, queue, route indices, timers and offer prices. Validate positions against actual garden outlines after scene creation. Migrate known versions in order. If corrupt or newer, preserve the original, offer recovery or explicit reset and avoid silently discarding a run.

## Browser controls and extension points

- Replace [campaign destinations and replay](../../src/menu/menu.ts#L108-L138) with one resumable attempt. Use the [atlas markers, ink and tally](../../src/menu/atlas.ts#L89-L170) for this run's progress. Earlier reefs are inspection only. At growth show the next route before choosing. Back, Escape, Explore and menu must return to the same pending choice. Replace restart and Play again on [all dialogs](../../src/hud.ts#L575-L635). Confirm abandoning a live run.
- Build the deck from roster order. Separate “Buy Coral · 30” from “Deploy Coral II · owned”. Use one selection type for purchase or reserve ID across [drag, click and keyboard](../../src/main.ts#L290-L378), including [number keys](../../src/main.ts#L451-L466). Delegate pointer handlers to the stable deck as cards change. Use the same validator for previews and commits. [Ghost models and ranges](../../src/actors.ts#L341-L386) need the owned level even at zero cash. Enforce roster checks inside the rules as well as the UI.
- Refresh [cached cards, inspector and dialogs](../../src/hud.ts#L436-L570) on roster, inventory, effect or visit changes even at identical wave and balance. Show actual wave totals throughout [help](../../src/ui.ts#L49-L94), atlas, HUD and recap. Mark unavailable [counters](../../src/hud.ts#L66-L104) and suggest an owned tactic. Preserve focus on refresh and keyboard/touch navigation. Never let Space start combat under a dialog.
- Add species through exhaustive typed tables for costs, targeting, attack family, counters and effects. Replace today's [non-Coral area checks](../../src/game.ts#L88-L101) and [implicit Pod fallback](../../src/game.ts#L702-L712) before adding a fourth kind. Cover [portraits](../../src/actors.ts#L74-L90), [models](../../src/creatures.ts#L576-L595), [motion](../../src/turretMotion.ts#L158-L182), [light](../../src/turretLight.ts#L7-L17), [audio](../../src/main.ts#L90-L103) and HUD. Keep unreleased art out of the offer pool. Later milestones can immediately append future eligibility to the profile in the earning transaction. Add seeded formation variants only once preview and actual queues agree.

## Implementation sequence and proof

| Phase | Deliverable and evidence required |
| --- | --- |
| 1 · Extract combat boundaries | Parameterize encounters and separate clear, recovery and progression. Keep current fixtures during extraction. Then land base Coral independently. Adapt [matchups](../../tests/matchups.test.ts#L32-L41) to check four distinct victims, individual modifiers, charge on hits 3 and 6, target change, stun, death and no hop charge. Update the old 70% assertion in [chain origins](../../tests/combatEvents.test.ts#L77-L102) while preserving emitter identity. Preserve [final-frame events](../../tests/combatEvents.test.ts#L29-L76), [route counts](../../tests/routes.test.ts#L6-L44) and [regrowth](../../tests/crossings.test.ts#L66-L100). |
| 2 · Link three reefs in Node | Drive actual Game ticks and legal commands from Temple to Ember. Assert exact wallets, once-only bounty and recovery, no phantom starting grant, roster enforcement, reserve deployment at zero, rejected rock drops, sale once and destruction. At 29 restore one Coral and leave 14. Verify 14 alone cannot restore a Coral, 15 can, and a pending grant or reserve prevents premature loss. Check restored resale, expiry, no double redemption across refresh and transfer to another reef. Force loss during Kelp and last-escape loss. Verify fresh Temple reset and victory without a final offer. |
| 3 · Draft and spend | Pin expected IDs for fixed seeds. Sweep seeds and roster subsets for unique, eligible, reachable effects and exhaustion. Verify independent streams, changed pools after recruitment, active and future copies, shop expiry, repair cap, identical-refresh refusal, insufficient funds, double buy, stale clicks and no redraw on load. Replace [blessing history tests](../../tests/blessings.test.ts#L6-L26) with collection and effect-lifetime checks. |
| 4 · Persist and navigate | Round-trip build, growth, partly sold stock and a live wave. Compare restored and uninterrupted simulations through the next clear with the same commands at different frame sizes. Include struck towers, eel stun, partial charge, crossed IDs and a sold Pod in flight. Adapt [campaign tests](../../tests/campaign.test.ts#L22-L92) for legacy counts, malformed records, denied reads, failed commits, stale tabs and terminal records. Replace history-based map setup in [Mirror placement](../../tests/placement.test.ts#L29-L46) and [Crown navigation](../../tests/navigationInput.test.ts#L45-L60) with explicit scene fixtures. |
| 5 · Browser slice, then five reefs | Run `npm test` and `npm run build`. Exercise real WebGL and IndexedDB across refresh, menu, back, wrong URLs, tab races, context loss, keyboard and landscape touch. Verify map, rocks, lights and enemy forms after transition. Check charged visuals, reserve controls, sold cards and focus. Extend [isolated five-wave wins](../../tests/reefBattles.test.ts#L6-L60) with linked fixed-seed runs on all five reefs. Keep meaningful combat assertions as old gift-dependent sequences change. |

**Smallest playtest.** Give players two attempts with the same opening and different drafts. Observe a specialist and a recruitment route where possible. At the Ember fork, ask which purchase changed placement, what the player gave up and what they would try after defeat. Record time to first choice, seed loss, cash versus plant value, unused stock, destroyed plants and whether the shop displaced a deployment. Use simulation for affordability and survival. Use player feedback to decide if the choices warrant more shops, permanent discoveries or additional species.
