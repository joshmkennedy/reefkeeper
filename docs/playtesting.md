# Local playtest history

For the Cloudflare site use [private campaign history](remote-playtests.md). It has separate storage and no public replay viewer.

For participant setup, neutral interview questions and voluntary retry criteria, follow the [human playtest protocol](human-playtesting.md). Use [decision density](research/decision-density.md) to interpret quiet stretches.

Use the [agent arena](agent-playtesting.md) for model decisions and repeatable difficulty comparisons. It stores those trials separately from player history.

Use this throughout development to investigate a claim about the game. The local game records expeditions automatically when served by `npm run dev` or `npm run preview` on localhost. Open **Settings → Open local play history** or visit `/?history` on the same server. Refresh to see new records. Press **F** during preparation or combat to flag a moment for review. A flag tells us where to ask what happened. Only the player knows why it felt frustrating.

## Placement outcomes

Open local history for the input totals and the timeline for each attempt. To narrow the sample, run `npm run playtests -- --placements` with optional `--run=ID`, `--build=REVISION.FINGERPRINT`, `--reef=temple`, `--mode=practice` or `--json`. Each row counts only attempts with a known method. Older untagged journals stay out of the totals.

- **Placed** counts a purchase or reserve deployment once. **Recovered** is the subset placed after pointer capture failed or was lost.
- **Rejected** means ordinary rules blocked the attempt, such as a rock, another turret, a protected gate or a pearl shortage. A rejected card stays selected for a retry.
- **Cancelled** counts drags released over controls or outside the viewport, pointer cancellation, lost focus, interrupted gestures and game state changes. It excludes card selection, disabled buttons, hover and camera movement.
- **Faults** count an exception during projection, validation or planting, or a refusal after validation succeeded. [Software diagnostics](errors.md) are independent and deduplicated. Production has no gameplay denominator.

To reproduce a capture interruption on an isolated practice page, register `document.querySelector('#hud').addEventListener('gotpointercapture', e => e.currentTarget.releasePointerCapture(e.pointerId), { once: true })` in the browser console. Drag a card onto open sand. Check for one payment and one recovered placement. A retry on that exact spot should report spacing. A release over the minimap should cancel without spending.

## Start with a question

- **Where does progress stall?** Compare reached, started, reclaimed and lost by reef. Then inspect starts, clears, losses, unfinished attempts and individual leaks by wave. Look at the same build first. Split the results by seed, encounter, route, starting seed health, board and Catalyst ownership before changing a wave. A single player's repeated attempts measure that player's experience.
- **Did a build have a fair chance?** Compare visible offers, affordability, recruitment, deployment, attacks and observed effects. A shop that was never opened contributes no visible offers. Use the run timeline to check which purchases competed for shells and which plants or upgrades competed for pearls. A winning roster alone earns Lineage credit even if an ability never fired.
- **Did the defense interact?** Compare recorded contacts with the number of opportunities. Check enemy positions, targeting, interruptions and damage around a missed trigger. Recreate a suspected failure with a fixed encounter and a small combat test. Zero observed triggers can justify investigation. Proving a rule is impossible requires checking its conditions in the simulation.
- **Did a change help?** Keep the same seed, positions and action times for a controlled comparison. Change one variable, repeat on another school, then compare with human attempts. Keep these checks out of the campaign sample.

## Review a recording

Select a game and choose **Turret report** beside the replay slider. It pauses playback and shows recorded results through the end of each completed wave, including the wave that cost the seed. The replay slider does not change those totals. Expand a species to compare placements. **Save CSV** exports one row per turret per wave for the selected scope.

The local journal stores that wave's counters once at its end. A build filter limits the report to waves that ended on that build. Older recordings and interrupted waves may have no such record. Use **T** during a live wave to inspect it before it ends.

The timeline records decisions, flags, rejected placements, destroyed turrets, leaks, first mutation activations in each wave and results. Click an event to jump to the board at or just before it. Mint markers are turrets, orange markers are swimmers and the star is the seed. Playback uses sampled positions about twice per simulation second and condenses planning time. It omits the camera, audio, animation and exact input timing. Export JSON downloads all events for the selected source and build, including repeated activations.

Routes follow the recorded chart. Kelp's basin and north cut share an entrance, as do Ember's north and south rims. Mirror has west and east gates. Crown adds a center gate. The timeline matches the game’s labels. In the raw events, `route` starts at zero. Older single-channel Kelp runs retain their original path and turret chart.

The expedition ID survives a reload and a change of reef. The seed can repeat across expeditions. A wave is counted once per expedition, reef and wave number with a recorded start. A started wave without a recorded end stays unfinished, including restarts and interrupted sessions. A loss from running out of affordable defenses is attributed to the preceding battle. If a run spans builds, a build filter shows only the events that happened on that build. Inspect the entire run before drawing conclusions from a partial record. Existing saves can be continued, but missing earlier waves cannot be reconstructed.

## Developer reports

Run from the project root. Use the build and run IDs in the records. The build ID combines the Git revision and a fingerprint of the source tree at page load or bundle time.

```sh
npm run playtests
npm run playtests -- --pairs --reef=ember
npm run playtests -- --balance --reef=ember
npm run playtests -- --mode=practice
npm run playtests -- --mode=check
npm run playtests -- --build=REVISION.FINGERPRINT
npm run --silent playtests -- --run=RUN_ID --json
```

Use `--balance` for one row per expedition and reef. `previousPeak` counts the most turrets active at once on the preceding reef. `arrival` is the wallet on entering the reef, `afterShop` is the balance after shopping and `opening` is the planting budget including any early blessing. Missing history leaves unknown amounts blank. Compare teams that fired with the preceding investment, sales and leaks. Use `--balance --json` for full IDs and arrays. The default campaign filter keeps practice and automated checks separate.

For shell expeditions the shop table compares `shellsIn` with `shellsLeft` on entering combat. It reports visits, purchases, repairs and refreshes, including how many refreshes were free. A player who entered a reef without opening its available shop counts as a skip. An arrival alone leaves the visit undecided. On the five-reef route only Kelp, Mirror and Crown have shop stops. The shell earned at Kelp carries through Ember. The older short route retains its Kelp and Ember stops. Practice has no shops.

The paid recruit table follows each species from its purchase to the end of the recorded expedition. It shows whether the species fired and which mutations requiring it were offered later, affordable at least once, acquired and triggered. A free evolution counts as affordable. Another species can trigger the effect. Check the outcome and how much history was recorded before interpreting an empty column. These records can show a missed opportunity, but they cannot tell us what the player hoped to draw.

The default source is campaign. Use `/?practice=kelp` for a fixed school with Arc Coral and all eight recruits, a separate budget and no campaign saves. The selector supports all five reefs. Use `?check` for automated browser checks. It changes the recording category only. Run automated campaign checks on an isolated origin or use `?practice=kelp&check` to protect saves.

The internal interaction report counts distinct runs per column except contacts. An offer means the other species was already recruited. Affordable estimates whether the player could buy and field the missing pieces immediately, counting planted and reserve turrets. It excludes hypothetical sales, restorations and future income. Together means the pair was on the same board. A contact records one matching event, which can occur several times on a single swimmer. Contacts include mark consumption, a successful pull on poisoned prey or poison during a pull, piercing a pinned target and a blast striking slowed prey. The last case is an overlap even without Pressure Bloom. The separate mutation table records actual activation of that bonus.

The `--pairs` table covers every species pair automatically. Its unit is a wave in which both fired. This measures coverage. Only the explicitly instrumented rules in [the report](../src/playtestReport.ts) measure interactions. When adding a mechanic, log its resolved effect in combat, add a positive and negative example to the tests and document the unit. Keep pairing recommendations out of the game.

## Voluntary feedback on static builds

Open **Feedback** on the result or in the in-game turret report. Copy and Download use the same visible plain text. It includes the page build, active combat version, seed, mode, reef, wave, state, health, pearls, roster and any comment you enter. A clipboard denial leaves the preview selectable and the file available. Cancel or Escape discards the draft. The export never reads local history or adds an expedition ID. No upload is attached.

Local development still enables the journal. A Vite preview advertises it through the navigation response’s `Server-Timing: reef-journal` marker. A static loopback server without that marker skips the journal too. If a browser strips server timing, the preview journal stays off.

## Storage and failure behavior

Records stay on this machine in `~/.local/share/reefkeeper/playtests/YYYY-MM-DD.jsonl` by UTC date. Local worktrees and browser profiles on the same account share this history. Each schema 1 batch has a unique delivery ID, source, build, expedition ID, seed and events. Each event includes wall time, reef, wave and simulation time. There is no account identifier, raw keyboard log, microphone recording or video. No external analytics service is required. Plain static files alone do not send telemetry. The Cloudflare Worker can separately enable campaign summaries.

The browser flushes actions immediately, batches combat events and retries pending writes using local storage when available. Campaign saves are independent. Storage failure, an abrupt exit or an interrupted recording can leave gaps. The reader deduplicates retried batches. History is retained until removed. Archive or delete old daily files when the game is closed. Treat exports as private playtest records.
