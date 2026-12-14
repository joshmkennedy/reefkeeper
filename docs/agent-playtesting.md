# Agent playtesting

Use the arena to compare OpenAI players, isolate a tough reef, or retry an exact defense after a balance change. It runs the same Expedition, fixed-step combat, offers, costs, routes and generated rock outlines as the browser. It uses structured observations and skips rendering. It measures decisions under those conditions. Use [human play history](playtesting.md) for player behavior and [desktop review](ui-review.md) for readability and input.

## Pick the smallest test

Run from the repo root with Node.js 24 and the normal npm dependencies. Only `codex` without `--dry-run` makes model calls. It uses the [OpenAI Codex TypeScript SDK](https://developers.openai.com/codex/sdk/) and your Codex authentication. Model access and usage limits apply. No server is needed.

```sh
# Offline sanity check. The same Ember defense puts its final guard north or south.
npm run arena -- bench

# One fresh expedition with Terra making all decisions without a browser.
npm run arena -- codex --models=gpt-6.1-terra --efforts=high

# Let the same player respond during each wave, then rate the finished game.
npm run arena -- codex --checkpoint=26 --rate

# A short first-reef comparison at two reasoning efforts.
npm run arena -- codex --models=gpt-6-luna --reef=temple --efforts=low,high --seeds=106

# Two players on exactly the same Ember school, with a known starting build.
npm run arena -- codex --reef=ember --seeds=106 --pearls=261 --health=10 \
  --roster=coral,spore,anemone --mutations=stowaway --efforts=low,high

# Inspect the cost in trials and maximum SDK turns before a larger comparison.
npm run arena -- codex --reef=kelp --seeds=schools --pearls=150 --roster=coral,spore \
  --models=gpt-6.3-astra,gpt-6.2-astra --efforts=low,high --repeat=2 --dry-run
```

- **Full expedition** starts at Temple with Arc Coral. Use this to test whether a team can actually be recruited and funded. Use `--catalysts=resilience,tidalShift` to simulate existing unlocks. No Catalysts are assumed.
- **Upgrade prices** include the current 18-pearl increase when two turrets of the same species already meet or exceed the target level. Level 2 and level 3 count separately, including reserve turrets. Recheck the price after a sale or loss. Old pearl recordings keep their original prices.
- **Shop currency** appears alongside the full expedition’s planting budget. Inspect `shopCurrency`, `shells`, `finalShop` and `shellRewardAfterClear` before deciding to save, refresh or buy. Prices on offers use the shop currency. A recruit’s `plantCost` and each turret’s `upgradeCosts` use pearls. Recordings without `setup.shopCurrency` replay under the earlier pearl economy.
- **Single reef** starts on an empty board after shop closure. Specify `--reef=temple`, `kelp` or `ember`. By default it gets the ordinary starting wallet, health and Coral. Explicit `--pearls`, `--health`, `--roster` and `--mutations` are controlled starting conditions. Every planting and upgrade still costs pearls. A win here means clearing only that reef. Compare equal budgets, then change one variable.
- **Random expeditions** are the default for `codex`. Omit `--seeds` or use `--seeds=random`. Each attempt, including each repeat and effort setting, lets the game draw a fresh seed just as it does in the browser. The player sees the current board and offers. The runner records the draw in `records[].setup.seed` for replay. The offline `board` command still defaults to 106.
- **Matched trials** require an explicit seed or `--seeds=schools`. Each model × effort × strategy × seed × repeat uses a fresh SDK thread. Defaults are `gpt-6.3-astra`, `low`, self-directed play and one attempt. Models must be available OpenAI GPT models supporting the selected efforts. Runs are sequential. Expect one turn per decision plus retries, with a default `--limit=24` turns per attempt. A timeout, invalid response or turn limit is unfinished. A player can correct a rejected placement. The report includes errors and short stated intentions.
- **School coverage** uses `--seeds=schools` for eight fixed seeds covering each Kelp schedule once and each Ember schedule once. This samples eight pairings of the two reefs. Temple has a fixed schedule. Use `--seeds=106,963` for targeted repeats. A fresh model decision can vary on the same seed.
- **Strategy tests** can repeat `--strategy="Concentrate around one shared bend"` and `--strategy="Cover both rims separately"` in one invocation. Inspect the actual placements for compliance. Leave strategy unspecified to test discovery. Keep these instructions and internal combinations out of player-facing copy.

### Measure tactical choices and replay value

With `--checkpoint=26`, starting a wave advances 26 simulated seconds. If combat is still active, the player sees the moving school, health and earnings. It can plant, sell, upgrade, retarget or wait again. A short wave can finish before the checkpoint. Replays record ordinary `start` and `wait` actions. The default decision limit rises to 36 with a checkpoint. Use `--limit=60` for a full expedition if frequent short waits matter. The agent has unlimited thinking time on a paused simulation within each SDK request, a substantial advantage over real-time input.

With `--rate`, the same thread gets one extra call after victory or defeat. It rates variety and replay value from 1 to 10, identifies a turning point, frustration and proposed change, and names a specific alternative it could try on the same draw. Check those claims against the action tape. Human playtests are needed to assess enjoyment, art and controls. A missing evaluation never counts as a zero. Reports separate checkpoint settings and include the number of rated games. Offline scripts and sweeps do not generate ratings.

### Compare combat rules

Use `--combat=1` for the original uniform Spore blast, older recruit rules and first Ember blessing after wave one. Version 2 is the default. New expeditions pay 135 pearls on clearing Kelp. Older version 2 replays with pearl shops pay 125. On Ember it offers an opening blessing with both forecasts before any planting. A move list must start with `bless power`, `bless reach` or `bless harvest` after entry. Long Fronds grants 3 range on Ember and 1.3 on other reefs. The next blessing follows wave two. A recording stores the rules in `setup.combatVersion`. Recordings made before that field existed replay as version 1.

For a paired browser check, open `/?practice=ember&seed=106&pearls=155&health=10&roster=coral,reed,maw,sponge` on a preview build. Add `&combat=1` to compare the same school under the earlier rules. Practice accepts a comma-separated list of mutation IDs in `mutations`. Keep Arc Coral first and use at most three other species for an expedition-sized roster. Omitting the roster opens the unrestricted practice tray. Reset repeats the school. Practice leaves campaign saves and Lineage alone.

Use `--dry-run` to check the maximum number of calls including the rating. When comparing conditions, keep the model, effort, starting state and strategy constant. Check how often the agent changed its mind during combat and whether it had enough time to do so. See [the Ember strategy study](research/ember-strategy.md) for the internal experiments.

### Test what a different investment could have saved

The internal roster tests use the game simulation without a model or browser. Keep their example builds and placements out of player-facing text. These are long sweeps. Store the output outside the checkout.

```sh
study=tools/agent/studies
out=$(mktemp -d)
node --experimental-strip-types "$study/rosterStudy.ts" classic,current 155 6 > "$out/trios.jsonl"
node --experimental-strip-types "$study/rosterStudy.ts" report "$out/trios.jsonl"
node --experimental-strip-types "$study/rosterReplay.ts" "$out/trios.jsonl" 1 96 trio > "$out/before.jsonl"
node --experimental-strip-types "$study/rosterReplay.ts" "$out/trios.jsonl" 2 "$out/before.jsonl" trio > "$out/after.jsonl"
node --experimental-strip-types "$study/rosterReplay.ts" report "$out/before.jsonl" "$out/after.jsonl"
```

To search the same placements for a different first blessing, pass `--gift=reach` or `--gift=harvest` to `rosterStudy.ts`. The default is `power`. Pass `--between` to plant and upgrade only during preparation. Each report separates these conditions. Use one condition per ruleset as input to `rosterReplay.ts`.

The first pass selects a placement and upgrade plan for each trio on four schools, then tries four other schools, shifted placements and one disabled species at a time. The second pass takes the first recruit at each evolution and buys the first recruit at the first shop. It plays through Kelp on three sites (`trio`) or four (`wide`). It repeats that legal history for each Ember investment, including the earned wallet and health. Each replay stores its common `prefix` plus the option's `actions`.

`choices` counts draws with zero through four successful trios. A trio must be fully planted to count. `keep` counts wins when keeping the Kelp trio, including early wins. `rescued` counts losses with that plan where switching to a different trio would have worked. This measures alternatives available in hindsight. Each agent or human gets one attempt in a real expedition.

To test whether a winning team needs each member, reuse the same study and one recruit-only replay file. This runs several extra battles per plan.

```sh
node --experimental-strip-types "$study/rosterControls.ts" "$out/trios.jsonl" "$out/after.jsonl"
```

The control checks the recorded commands and outcome first. `allThreeNeeded` counts wins that turn to defeats when any one species is silenced, leaving its plants and cost in place. `noReplacement` counts wins for which no single recruited species wins by itself at those same sites and levels. Each substitute pays its own prices as income arrives. `both` counts plans that pass both checks. A different layout might still favor a single species.

### Is there a reason to choose a different opening blessing?

Keep the `study`, `out` and `trios.jsonl` from the previous commands. The [256 archived draws](research/ember-draws.json) came from randomly drawn scripted expeditions with no player data. Use a count in place of the file to generate fresh draws. The replay tools also accept a previous replay file as a source of draws.

```sh
for policy in trio wide
do
  node --experimental-strip-types "$study/openingReplay.ts" "$out/trios.jsonl" docs/research/ember-draws.json "$policy" > "$out/gifts-$policy.jsonl"
done
node --experimental-strip-types "$study/openingReplay.ts" report "$out"/gifts-*.jsonl
```

Each draft commits to one available team before entering Ember. It ranks plans by wins on the four training schools, then by the number of successful layouts, remaining health and kills. It replays the same purchases and placement offsets with each opening blessing, always taking Spring Tide after wave two. It repeats the comparison after buying the first affordable mutation, falling back to a support if needed. The script never activates a support manually.

In the shell economy, buying a mutation must preserve the planting budget. Compare the purchased and passed branches within the same draw. Check that their pearl balances match and only the purchase consumes shells. For historical comparisons keep the same training plans, school draws and positioning offsets, and label which build generated each result.

`onlyWin` counts boards where just one gift won with all three plants. `firstWaveLosses` includes defeats before all three were affordable. `unfinishedBuildWins` keeps a lucky clear with an incomplete build out of the gift win counts. Each row stores the starting draw, the shared moves through the second evolution and the individual moves from the shop onward. These scripts measure tactical options under fixed decisions. They cannot predict which options a human will find.

## Read and replay the evidence

Each job prints a local file under `~/.local/share/reefkeeper/agents/<session>/results.json`. The runner checkpoints after model decisions. Keep the evidence with the build under test. The file contains starting conditions, requested model and effort, seed, accepted moves, turn summaries, rejected commands and wave outcomes. Automated agent runs stay separate from campaign reports. Only the game observations and play instructions are needed by the model. Keep private information out of strategies.

```sh
npm run arena -- report "$FILE" "$OTHER_FILE"
npm run arena -- replay "$FILE"
npm run arena -- sweep "$FILE"
npm run arena -- sweep "$FILE" --without-mutations
```

Set `FILE` and `OTHER_FILE` to the printed paths. Use `npm run -s arena -- … --json` for compact machine output. Progress goes to stderr.

**Report** groups by game build, player, strategy and starting conditions. Check trial and distinct seed counts. Wins use finished attempts as the denominator. Wave starts count only players who got that far. A close clear leaves at most two health before between-reef healing. Mean damage is health lost per resolved wave. Mean unspent is the balance when the wave started. Leak keys identify route and species, with route 0 north and 1 south on Ember. Check the per-wave `triggers` in the file to tell which mutations fired.

**Replay** reapplies accepted actions on the current build. Compare the original build, match flag and final health. Changed enemy timing can invalidate a later turret ID or purchase. Treat a divergence as a case to inspect. **Sweep** takes winning single-reef records, verifies their original outcomes, then tests the same placements and upgrades on all schedules. It rebinds combat IDs to planted identities. Use `--without-mutations` to keep the same starting wallet and remove mutation effects. Any now-illegal plan is unfinished. These are fixed replays, never extra independent model wins.

**Watch a wave** by running the [disposable review server](ui-review.md#start-a-disposable-review-session). Open the [scene picker](http://127.0.0.1:4197/tools/ui-review.html), choose your local results file, and click the player's reef and wave. It loads the board immediately before Start Wave. Watch it play or try a different decision. After wave start you control further commands, including mid-wave purchases. Catalyst runs use terminal replay because the review profile has its own Lineage. Keep browser saves on the dedicated review origin.

## Inspect or script moves locally

```sh
npm run -s arena -- board
npm run -s arena -- board --moves="plant coral -4 -1; plant coral 8 0; go"
npm run -s arena -- board --moves="plant coral -4 -1; start; wait 3"
```

The board shows current commands, prices, forecast, effects and optional safe bank coordinates. Paths are sampled in swim order as `[x,z]`. Use any legal coordinates. Route crossings can destroy a turret. `go` resolves the rest of a wave and stops at the next decision. A model command list stops at the first rejected command or phase change. Successful earlier actions stand. The scripted board command instead accepts a whole sequence across phases.

For each incoming family, `counter` identifies the species with an actual damage or slow bonus. When that species is missing, `rosterResponse` describes one available ability, just as the Wave Matchups panel does. The ordinary ability adds no matchup bonus.

When a reef feels too hard, compare arrivals from real expeditions to the controlled setup. Check wallet, remaining health, effective roster and activation opportunities before changing enemy strength. A plan that clears every school can still be hard to discover. Two players independently finding the same compact layout is a reason to investigate placement incentives.

## First checks on the December 13 balance

See the [Ember follow-up experiment](research/ember-balance.md) for matched budgets, Spore Pod access, route choices and a reproducible offline study.

These are single attempts per condition on game fingerprint `c792062cc5`. Use them as examples of what to investigate. They do not estimate human win rates.

- **Temple, seed 106.** GPT-6 Luna at low effort placed two Corals early, took Pearl Cache and upgraded both. High effort planted two later, took Deep Current and upgraded one. Both cleared all 27 swimmers at full health, ending with 145 and 139 pearls respectively. No Catalysts. Temple's encounters are fixed at 1 and 15. Its free evolution offers use the seed after the second wave.
- **Ember, seed 106.** GPT-6.3 Astra at low and high effort each started with the same 261 pearls, 10 health, Coral, Pod, Anemone and Stowaway. Both concentrated around the central passage, chose Deep Current and Spring Tide, and stopped all 89 swimmers. Both fixed plans also cleared all eight schedules without a leak, even when Stowaway was removed. The interaction fired but was unnecessary in these cases.
- **Full expedition, seed 106.** Low-effort Astra arrived at Ember with 158 pearls, 10 health, Coral, Anemone and Storm Relay. Two crabs leaked in the first wave. It lost in the second. Several variables changed together. To isolate a budget effect, keep roster, mutations, health, effort and seeds constant and vary starting pearls.
