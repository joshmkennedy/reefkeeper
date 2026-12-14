# Ember Atoll · Budget, placement and the fork

Internal playtest, 13 December 2026. Game fingerprint `c792062cc5`. No balance changes.

**The fork rewards reading the forecast, but the middle lets players ignore it.** At 230 pearls, a fixed middle defense beat all eight schedules at full health. A split defense could also win all eight by moving one Coral to the route with crabs. That took more work and left 2–10 health.

Keep the current economy for the next test. Try a small map variant that shortens the stretch where both routes share firing range in the middle. Check the approach to the seed too. It was another reliable place to stack. Preserve a place to catch leaks. Measure whether responding to the forecast buys the player anything over camping either location.

## What can a player discover?

Eight independent GPT-6.3 Astra low-effort sessions played Ember headlessly. Each used the same three waves (seed 106), full health, no Catalysts, Forked Discharge and Patient Hunter. Those mutations came from Astra's latest expedition. Each player chose its own placements, upgrades and blessings. These are post-shop budgets. Adding a species to the test roster did not charge a recruitment fee.

| Pearls | Coral and Anemone | Spore Pod also available |
|---:|---|---|
| 170 | Won with 1 health | Lost wave 3, never planted Pod |
| 200 | Lost wave 3 | Won with 10 health, planted Pod in wave 2 |
| 230 | Won with 10 health | Won with 10 health, planted Pod in wave 2 |
| 260 | Won with 10 health | Won with 10 health, never planted Pod |

All eight opened in the middle. All survived the first wave without a leak. Replaying only those openings against the other first wave (encounter 9) left 6 and 3 health at 170, and full health at higher budgets. That difference matters when interpreting the earlier random expedition loss.

One player per cell gives examples of discovery. The four flawless runs at 230–260 are a warning about overfunding Ember. We cannot estimate a human win rate or isolate a causal effect of offering Pod from eight playthroughs with different builds.

## Does the expedition budget constrain the opening?

The recorded 169-pearl expedition entered Ember at full health. Its opening spent 164 on one level-three Coral, an Anemone and a level-two Coral near the seed. The simulation reproduced the original two waves exactly, including the loss. We varied the starting wallet and moved only the rear Coral from (29, −1) to (−9, 0) in the alternative opening.

| Opening | Survived wave 2 | Won Ember |
|---|---:|---:|
| 169, original | 6/8 | 2/8 |
| 169, moved | 8/8 | 3/8 |
| 199, original | 6/8 | 6/8 |
| 199, moved | 8/8 | 7/8 |
| 200, original | 8/8 | 8/8 |
| 200, moved | 8/8 | 8/8 |

At **200** the second Coral can reach level three alongside the first Coral and the Anemone (90 + 90 + 20). Against the opening that hurt Astra, the original layout kept 3 health at 169 and 199, then all 10 at 200. The script reserved spare pearls for that upgrade, so the threshold is specific to this shopping list. A player could spend 199 differently.

We held Astra's second wave fixed. Take Long Fronds, sell everything and place a maxed Coral and an Anemone on each route. For survivors, the scripted third wave took New Bloom, added a middle Coral, upgraded it as far as possible and added an Anemone if affordable. Astra never reached that decision in the original expedition.

## Can the same shopping list defend different locations?

Each cell counts full clears across all eight possible Ember schedules. Column names refer to two damage dealers supported by Anemones. The Pod replaces the second Coral and costs more. The wallet stays fixed. Other than that swap, each defense follows the same purchase order, buying until the next item is unaffordable, then resuming after each wave. Blessings are Deep Current then Spring Tide.

| Pearls | Two Corals, middle | Split | Finish | Coral + Pod, middle | Split | Finish |
|---:|---:|---:|---:|---:|---:|---:|
| 170 | 5 | 0 | 2 | 8 | 4 | 8 |
| 200 | 8 | 0 | 8 | 8 | 8 | 8 |
| 230 | 8 | 0 | 8 | 8 | 8 | 8 |
| 260 | 8 | 8 | 8 | 8 | 8 | 8 |

A Pod made the split workable earlier in this particular order. Even the 170-pearl Pod defense at the finish cleared every schedule with no leaks. The tested coordinates are examples. These results do not bound the best possible split or prove every Pod strategy wins.

## Does reacting to the fork help?

The split Coral plan at 230 spent 204 and saved 26. Buying the second Coral's final upgrade before the third Anemone changed the opening spend to 220 and improved the result from 0/8 to 4/8. In the middle and at the finish, either purchase order won all eight with full health.

For the split plan, we then held the first two waves fixed. In preparation for wave three we moved one level-three Coral using the normal full refund. All three variants spent the same amount.

| Final guard | Crabs north | Crabs south |
|---|---:|---:|
| Always north | 4/4 | 0/4 |
| Always south | 0/4 | 4/4 |
| Follow the visible crab forecast | 4/4 | 4/4 |

This follow-up was designed after seeing which route leaked. The two final waves also differ in their other packs. Crabs are a useful visible signal on this build. Future wave changes could break that rule.

## Reproduce

The [study script](../../tools/agent/emberStudy.ts) produces 280 arena recordings. There are 192 base cases, 24 purchase-order checks, 16 additional guard checks and 48 expedition reconstructions. The eight schedules exhaust the current combinations of two schools per wave. They share waves and do not represent independent players.

```sh
study=$(mktemp -d)
node --experimental-strip-types tools/agent/emberStudy.ts > "$study/ember.json"
npm run arena -- report "$study/ember.json"
```

Use the [arena review workflow](../agent-playtesting.md) to watch a recording. To repeat the eight live playthroughs with fresh SDK sessions, run the following from the project root. This uses the signed-in Codex account. Model decisions can vary on the same schedule.

```sh
for pearls in 170 200 230 260; do
  for roster in coral,anemone coral,anemone,spore; do
    npm run arena -- codex --models=gpt-6.3-astra --efforts=low --limit=12 \
      --reef=ember --seeds=106 --health=10 --pearls="$pearls" --roster="$roster" \
      --mutations=forkedDischarge,patientHunter
  done
done
```
