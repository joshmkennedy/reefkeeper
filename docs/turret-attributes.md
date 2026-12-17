# Reefkeeper · Turret attributes

[Enemy attributes](enemy-attributes.md) · [Growth stage paintings](art/turrets/rooted/growth-stages/index.html) · [Attack studies](art/turrets/rooted/studio/six-attacks.mp4) · [Build experiments](research/builds.md)

**Playable reference · December 14, 2026.** The six recruits below are available through evolution, shops and practice. These values apply to new five-reef expeditions under combat version 3. Earlier saves retain their own upgrade prices and blessing schedules. The paintings and attack reel document early designs. For current models and firing gestures, use the [combat model viewer](ui-review.md). The examples below are internal playtest notes.

## Six recruits at a glance

All figures are for growth stage 1. Reach and area use reef units. Interval is the minimum time between attack starts, including windup and recovery. Damage is per affected swimmer before bonuses or resistance. All six stay rooted.

| Species | Pearls | Reach | Interval | Time to impact | Damage | Area and effect |
| --- | ---: | ---: | ---: | --- | ---: | --- |
| [Cradle Clam](#cradle-clam) | 25 | 10 | 2–4 s | 0.4 s | 16 | Up to two downstream swimmers. Pin survivors for 1.4 s. |
| [Reef Maw](#reef-maw) | 30 | 4.2 | 1.47 s | Immediate | 38 | Hold a survivor for 0.65 s. A killing bite halves the next interval. |
| [Venom Veil](#venom-veil) | 30 | 5.6 | 1.5 s | Sweep at 0.2 s | 4 × 6 | 100° fan. Poison every swimmer caught for 3 s. |
| [Snapreed](#snapreed) | 35 | 9.2 | 1.08 s | 0.15 s, then 18 units/s | 16 | Straight wave 2.3 units wide. Pierce up to five swimmers. |
| [Sunwell Sponge](#sunwell-sponge) | 20 | 5.8 | 1.5 s | Pulse at 0.2 s | 0 | Full circle. Mark each swimmer for one stronger hit within 2.4 s. |
| [Mirage Orchid](#mirage-orchid) | 25 | 5.5 | 2.17 s | Pull starts immediately | 16 | Pull up to two swimmers on one route back together, up to 2.8 units in 0.6 s. |

## Playable baseline

These are the current expedition values without mutations, temporary support or matchup bonuses. The baseline comes from [species](../src/species.ts), [combat](../src/game.ts) and [mutations](../src/mutations.ts).

| Species | Pearls | Reach | Interval | Stage 1 attack |
| --- | ---: | ---: | ---: | --- |
| Arc Coral | 30 | 6.8 | 0.56 s | Deal 8 immediately. Every third consecutive strike on the same primary deals 12. Up to three jumps within 5.2 units of the previous swimmer deal 25%, 15% and 10% of the initial strike. Switching or losing the primary breaks the streak. |
| Tide Anemone | 20 | 5.2 | 1.45 s | Immediately deal 4 to everyone in reach and reduce movement speed by 52% for 1 / 1.15 / 1.30 s by stage. Overlap keeps the longer remaining slow. |
| Spore Pod | 35 | 8.1 | 1.6 s | After 0.35 s, deal 23 within 1.25 units of the original target position. Damage drops linearly to 40% at 3.8 units. Giant Bloom extends the outer edge to 4.8. Stowaway bursts retain their own radius and uniform damage. |

Arc Coral supplies the rapid single-target build. Three uninterrupted hits deal **28** to the primary before bonuses. A level 1 Pod can deal **69** across three swimmers in its center, or **27.6** across three at its far edge. Whether a swimmer stays near the impact point now matters even when both placements would hit.

## Growth stages

An **upgrade** changes one turret. A **mutation** changes every turret of its species for the expedition. Each new reef starts without planted turrets. The species and mutations travel with you. Pay pearls to plant each turret at stage 1 and upgrade it again. See the [glossary](../CONTEXT.md#growth-stages).

| Attribute | Stage 1 | Stage 2 | Stage 3 |
| --- | ---: | ---: | ---: |
| Maximum health | 100 | 135 | 170 |
| Damage multiplier | 1× | 1.85× | 3.2× |
| Reach added to base | 0 | 0.65 | 1.30 |

Each upgrade adds 35 current health. Attack intervals stay fixed. A fan, pulse or line extends to the new reach. Line width, fan angle, food radius and target caps stay fixed. Each reef offers three random blessings after waves 1, 3, 5, 7 and 9. Choose one. Combat bonuses last until that reef ends. The opening wave has no blessing.

### Pearl prices

The middle columns show the cost of each step. The total includes the original planting and both upgrades at base prices.

| Species | Plant | Upgrade to 2 | Upgrade to 3 | Total |
| --- | ---: | ---: | ---: | ---: |
| Arc Coral | 30 | 24 | 42 | 96 |
| Tide Anemone | 20 | 16 | 24 | 60 |
| Spore Pod | 35 | 28 | 42 | 105 |
| Cradle Clam, Mirage Orchid | 25 | 16 | 24 | 65 |
| Reef Maw, Venom Veil | 30 | 19 | 29 | 78 |
| Snapreed | 35 | 22 | 34 | 91 |
| Sunwell Sponge | 20 | 13 | 19 | 52 |

An upgrade costs **18 extra pearls** when two turrets of that species already meet or exceed the target stage. Two stage 2 Corals make a third Coral’s stage 2 upgrade cost 42. The first two stage 3 upgrades still cost 42 each. A third costs 60. Count plants on the board and in reserve. Exclude destroyed plants until restored.

Arc Coral’s ordinary primary hit rises from 8 to 14.8 to 25.6. A stage 3 Coral costs 3.2 times as much as a fresh planting and deals 3.2 times the base damage before charge and other bonuses. Upgrading extends one turret’s reach. A second planting can cover a different stretch and track a separate target.

### Recruit effects by stage

| Species | Stage 1 | Stage 2 | Stage 3 |
| --- | --- | --- | --- |
| Cradle Clam | 16 damage, 1.4 s root | 29.6 damage, 1.6 s root | 51.2 damage, 1.8 s root |
| Reef Maw | 38 bite, 0.65 s grip | 70.3 bite, 0.75 s grip | 121.6 bite, 0.85 s grip |
| Venom Veil | 4 per tick, 24 total | 7.4 per tick, 44.4 total | 12.8 per tick, 76.8 total |
| Snapreed | 16 per swimmer | 29.6 per swimmer | 51.2 per swimmer |
| Sunwell Sponge | Add 16 + 40% of hit | Add 29.6 + 40% of hit | Add 51.2 + 40% of hit |
| Mirage Orchid | 16 damage, pull 2.8 | 29.6 damage, pull 3.6 | 51.2 damage, pull 4.4 |

## Attack rules

These species use the existing **First** (least route left), **Last** (most route left) and **Strong** (highest current health, leader wins ties) priorities. Apply them only to eligible swimmers. Unless specified, start on First. A ready turret waits for a valid target. No attack uses a random hit, critical strike or status roll.

### Cradle Clam

**Staghorn Snare** · [See the three stages](art/turrets/rooted/growth-stages/cradle-clam.png) · [Watch the cutting](art/turrets/rooted/studio/staghorn-snare.mp4)

Plant the nursery upstream of the stretch you want to cover. The dashed ring shows where defeats speed regrowth.

- Start each wave ready. A volley regrows in 4 s. Each defeat within 6 units removes 2 s from that wait, down to the ordinary attack interval. Haste changes the minimum interval. A swimmer reaching the seed supplies nothing.
- For each route, find its closest point to the shell. A target must have reached that point and still be within the Clam’s reach. At a fork, measure along the swimmer’s own route. Prefer the earlier point if two are equally close.
- Fire at the chosen target and the most advanced other eligible swimmer, even if it is on a different rim. Each cutting tracks its own swimmer for 0.4 s, deals damage and pins a survivor. If one target dies in flight the other cutting can still land.
- **Tradeoff.** A lone leader can draw the whole volley early. Upgrading nearby damage can move the deaths outside the nursery.

### Reef Maw

**Comb bite** · [See the three stages](art/turrets/rooted/growth-stages/reef-maw.png)

Leave the mouth open for the one swimmer that matters.

- On contact within reach, the combs snap shut on one target. Deal the full bite immediately. A lethal bite swallows the victim. A survivor stays targetable at the bite point until release.
- The next bite is ready about 1.47 s after the bite starts. A killing bite halves that wait to about 0.73 s. A survivor takes the full interval, even if another plant finishes it during the grip. Other swimmers pass freely.
- **Tradeoff.** Set Strong near the exit of a bend to catch a heavy among survivors. Strong cannot reserve a bite for a crab that has yet to arrive. Put the jaws just off the route to avoid needless crossing damage.

### Venom Veil

**Poison sweep** · [See the three stages](art/turrets/rooted/growth-stages/venom-veil.png)

Give the poison time to work. At base speed a standard Dart covers **16.8 units** in three seconds. A standard Crab covers **8.4**.

- Face the chosen swimmer at attack start. After 0.2 s, sweep every swimmer inside the fixed fan once. The sweep deals zero immediate damage. Lime bands flare at 0.5 s intervals after contact, with the sixth tick at 3 s.
- Allow one poison per swimmer. An equal or stronger dose refreshes expiry to 3 s from contact and uses the stronger tick value. Keep the next scheduled tick. A weaker dose has no effect. A tick due exactly at expiry still lands.
- **Tradeoff.** A second Veil on the same bend mostly extends coverage. Farther downstream it can catch missed swimmers or apply a fresh dose. An early dose can also trigger a Puffer’s sprint before the next turret is ready.

### Snapreed

**Pressure wave** · [See the three stages](art/turrets/rooted/growth-stages/snapreed.png)

The swimmer sets the angle. The planted reed determines how much of the school lies behind it.

- Lock the line through the target’s position at attack start. The fins clap 0.15 s later. The crest travels to full reach even if the original target moves or dies. It never turns.
- Hit swimmers within 1.15 units of the centerline as the crest passes. Deal full damage once to each of the first five distinct swimmers encountered. A swimmer 5.4 units along the line is struck 0.45 s after the attack starts if still in the strip.
- **Tradeoff.** Three aligned victims take 48 total damage at stage 1. A shot across the same route might hit only one for 16. Try firing upstream from the end of a straight so incoming targets meet the crest.

### Sunwell Sponge

**Golden fracture** · [See the three stages](art/turrets/rooted/growth-stages/sunwell-sponge.png)

Decide which ally gets the next hit by moving the pulse relative to its reach.

- Whenever ready with at least one swimmer in reach, the shutters compress. After 0.2 s, mark every swimmer currently in the circle. Each receives an independent mark lasting 2.4 s. Keep one mark per swimmer. Equal or stronger marks replace and refresh it. Weaker marks do nothing.
- The next **direct strike** consumes one charge. Count Coral’s primary, a Maw bite, a Clam cutting, an Orchid hit and each actual Snapreed contact. Exclude chain jumps, Tide pulses, Pod blasts, bud bursts and poison. Each gold sun above the health bar represents one remaining charge. Twin Suns starts with two. An Afterglow transfer always carries one. Spending a charge flashes gold on the swimmer, while unused charges expire quietly.
- Add the stage’s flat bonus plus 40% of the strike after its own charge bonuses and before enemy modifiers. Apply the enemy multiplier once to the combined hit. Extra damage stays on the marked swimmer.
- **Tradeoff.** A stage 1 bite goes from 38 to **69.2**. An ordinary Coral primary goes from 8 to **27.2**. Letting Coral fire first may save a leak or spend the mark too soon. The Sponge deals no damage alone. Its inspector counts marks spent by allies.

### Mirage Orchid

**False bloom** · [See the three stages](art/turrets/rooted/growth-stages/mirage-orchid.png)

Turn a leader back through a firing line. A poorly placed lure can pull it clear of a blast.

- Select a swimmer that has passed the nearest point on its own route to the flower by at least 1 unit. Use the Clam’s tie rule. The lure folds in, deals one hit and draws a survivor backward along its route over 0.6 s. At stage 1 a full pull travels about 4.67 units/s.
- If another eligible swimmer is on the same rim within the pull distance minus 0.1, gather the nearest such partner. Both aim for the same spot, one full pull behind the leader. The trailing swimmer travels a shorter distance.
- Stop at the gate if the full distance is unavailable. Keep the original fork and resume forward motion from the new position. The swimmer can be lured only once across all Orchids. Its movement remains visible and targetable throughout.
- **Tradeoff.** At ordinary speed a full stage 1 pull costs a Crab 1.6 s of progress, including the pull. A Dart loses only 1.1 s. Moving a target out of Coral’s reach also breaks the charge streak.

## Recruit mutations

These are expedition-wide changes to the corresponding attacks. The player must first recruit the species. The mutation can then appear at a free evolution or in a shop. The final column describes the trigger counted in the playtest history and on the selected turret. Each plant keeps its own totals through upgrades, waves and reloads. A killing blow can earn a mutation hit even when no swimmer survives to be pinned or pulled. Earlier saves begin tracking these hits when play resumes.

| Species | Mutation | Change | Recorded trigger |
| --- | --- | --- | --- |
| Sunwell Sponge | Twin Suns | The first direct strike leaves the mark with one use and its original expiry. A refresh still creates a fresh mark. | A second direct hit spends the remaining use. |
| Reef Maw | Giant Bite | Multiply the bite by 1.5 against a large swimmer. The hold and recovery rules stay the same. | A bite hits a large swimmer. |
| Venom Veil | Mirror Fan | Sweep a second 100° fan directly behind the first. Both resolve together. A swimmer can receive one dose per sweep with the same six ticks. | The rear fan applies or refreshes a dose. |
| Snapreed | Rising Crest | Each earlier contact adds 25% of the shot’s starting damage. A stage 1 crest deals 16, 20, 24, 28 and 32 before other modifiers. | Each hit after the first on that crest. |
| Cradle Clam | Pearl Feast | At least one kill within 6 units doubles the next volley that wave. Firing spends the bonus for the whole volley. A second kill still speeds regrowth. | Each fed cutting that lands. |
| Mirage Orchid | Solo Bloom | Multiply the strike by 2.5 if the lure has no eligible partner. A pair still takes normal damage. | An unpaired strike. |

## When effects meet

| Situation | Current rule |
| --- | --- |
| Root, bite and lure overlap | These three attacks skip swimmers already held or being pulled. After release, give 1 s of immunity to all three actions. A cutting already in flight deals only damage if its target is controlled or immune on arrival. Other swimmers can pass through the held target. |
| Slow, haste or poison during control | Timers and poison ticks continue. A hold stops movement. A lure controls displacement for its duration. Apply still-active speed changes when forward movement resumes. Only Tide’s slow qualifies for existing slow-dependent mutations. |
| Crossing a turret twice | Preserve the existing one impact per swimmer per turret, including a return trip. A new crossing can still hurt another turret. An Eel can interrupt a windup before release. Fired waves, cuttings and existing effects finish independently. |
| Enemy resistances | Use the [current area rules](enemy-attributes.md#damage-and-speed) for Snapreed contacts and each poison tick. Treat bite, lure and cutting as single-target damage. Snapreed can spend a mark and still count as area damage. No new species gets a family bonus by default. |
| Several hits land together | Resolve one impact at a time. Use planting order to break simultaneous direct-hit ties. The first eligible hit spends the mark. Resolve deaths once, at the victim’s position. |

## Builds worth trying

The [current expedition](expedition-rules.md#current-browser-build) starts with Arc Coral. Choose one free evolution after each of the first four reefs. The shops after Temple, Ember and Mirror can also offer recruits or mutations for shells. The roster holds four species including Coral, so each pair below uses two of the three recruit slots. A [second starting species](research/returning-to-temple.md#ideas-to-keep-open) remains a proposal for returning players.

| Picks | What to try | If the second pick never comes |
| --- | --- | --- |
| Tide Anemone + Spore Pod | Slow a school at a merge so it stays inside the delayed blast. Pressure Bloom rewards the overlap. | Use Tide to keep one target under Coral through its third hit. |
| Sunwell Sponge + Reef Maw | Clear escorts with Coral, pulse beyond its reach and give the jaws the marked crab. | Pulse inside Coral range for frequent primary hits. Patient Hunter rewards uninterrupted focus. |
| Venom Veil + Mirage Orchid | Sweep early. Pull a leader back toward the next sweep while poison keeps ticking. | Put Coral farther down the route to finish survivors. Avoid spending shots on swimmers about to die from poison. |
| Cradle Clam + Snapreed | Feed the nursery near the first kills. Pin a leader down the straight so the tail lines up for a shot fired upstream. | Catch the survivor inside a second Coral’s range. Move the Clam if upgrades move the kill zone. |
| Venom Veil + Cradle Clam | Place the shell where the sixth tick lands. Use those defeats to hold the next survivor near the seed. | Add a second Veil on the other route. Watch for duplicate doses at the merge. |

**One choice worth preserving.** After recruiting a Veil, the next evolution could buy a new position with Orchid or deepen the existing Coral with a mutation. The first choice spends more planting pearls. The second leaves more for upgrades. [Designing for builds](research/builds.md) covers all 15 pairs of the new recruits and how to test a missed draft.

## First balance pass (historical)

The [paper playtest](research/turret-paper-playtest.md) walks through three encounters by hand. Keep the proposed numbers until we see how players respond. The comparisons suggest three decisions worth testing in play.

| Pair | What changed on paper | What to watch in play |
| --- | --- | --- |
| Sunwell Sponge + Reef Maw | A marked Coral shot killed an 18 HP escort before it took the bite. A 20 HP escort survived that shot and the Crab escaped. | Can players see why moving the Coral changed which enemy reached the jaws? |
| Venom Veil + Mirage Orchid | The pull bought a Dart’s sixth poison tick. Moving the pair 2.8 units downstream cost that tick and the Dart escaped with 2 HP. | Does the last flash help players judge where to plant the fan? |
| Cradle Clam + Snapreed | Two shots made four contacts on First, five on Last and six on First with a fed Clam. The opening Crab pack supplies no early food on its own. | Try an empty Clam and one with an opening cutting. Does a free shot remove the incentive to follow the kills? |

**First player session.** Give the player one existing Coral and 60 spare pearls. Run the Jelly and Crab in both orders. Let the player move one turret and try again. Record the intended target, who spent each mark and the resulting seed damage. Use [practice mode and the journal](playtesting.md) to review the result.
