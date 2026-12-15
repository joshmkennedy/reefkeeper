# Reefkeeper desktop UI review

**Coordinator guide.** Use this when adding a screen or revisiting a shared component. For a quick check, compare the changed state and its neighbors to the references. For a formal council, [capture the complete set](#capture-the-nine-core-screens), [run two independent reviews](#run-the-council) and [record the decision](#record-the-decision). Keep this page and previous ratings out of the judges’ context.

To request another full pass, give the coordinating agent this instruction.

> Run the Reefkeeper desktop UI council using `docs/ui-review.md`. Include [changed screens and states] alongside the core set. Preserve the current player preview. Capture and inspect the screens, get independent reviews, address verified issues and repeat the review on the revised set. Show me the final screens, both scorecards and any remaining concerns.

## The approved direction

The title and the live reef establish the visual language. A player should be able to glance at a panel, find the decision, see what it costs and find the way back. Check a new screen beside the closest existing one before designing another control.

| World and gameplay | Choices and controls |
| --- | --- |
| [![Title with the illuminated seed](art/ui-review/title.jpg)](art/ui-review/title.jpg) **Title** · Warm light draws the eye to the primary action. | [![Pause with a single decorated frame](art/ui-review/pause.jpg)](art/ui-review/pause.jpg) **Pause** · One outer frame and cool secondary controls. |
| [![Ember Atoll with the combat HUD](art/ui-review/hud.jpg)](art/ui-review/hud.jpg) **HUD** · The reef stays visible between compact controls. | [![Blessing choices](art/ui-review/blessing.jpg)](art/ui-review/blessing.jpg) **Blessings** · Three distinct illustrations, duration and effect. |
| [![Free evolution with recruit and mutation choices](art/ui-review/evolution.jpg)](art/ui-review/evolution.jpg) **Evolution** · Same arches, with species portraits and planting costs. | [![Shop with the balance above purchasable cards](art/ui-review/shop.jpg)](art/ui-review/shop.jpg) **Shop** · Same family, with balance, purchase prices and utility actions. |

These are compact references from `c494263` and the approved shop and evolution pass at `5d98ba4`. Capture fresh PNGs for judging. The [older gallery](ui-progression.html) records how the design evolved.

- **Gold marks hierarchy.** Keep delicate arches, finials, highlights and the main action. Avoid two gold outlines a few pixels apart. Inside a framed panel, try cool portrait rings, quiet dividers or space. Check the total amount of ornament at actual size.
- **Reuse the controls.** Dark teal glass, ivory headings, restrained small caps and readable body text belong together. Use the existing secondary button shape for Back, Main menu, View reef and utilities. Avoid underlined action links. Preserve visible keyboard focus and distinct disabled, selected and sold states. Start in [theme.css](../src/theme.css) and [ornaments.css](../src/ornaments.css).
- **Let players compare.** Keep subjects sharp and use distinct artwork for distinct effects. Blessings, evolutions and purchases share `.reward-choices`. Evolution and shop share [offerCard](../src/expeditionPanels.ts) and [panel styles](../src/expeditionPanels.css). Put spendable pearls above items. Separate the price to recruit now from the cost to plant later. Essence buys Catalysts between expeditions.
- **Edit copy against the decision.** Remove repeated headings, obvious prompts and filler. Keep the trigger, amount, target, duration, cost and reason an action is locked when relevant. Preserve discovery of combinations. Check [UI copy](../src/ui.ts), [reward art](../src/relics.ts) and the [expedition rules](expedition-rules.md).
- **Test the return trip.** Back, Escape, keyboard focus, resizing and scrolling can move a frame or hide an action. Follow the real path into a screen and back out. Screenshots alone cannot verify interaction or motion.

## Start a disposable review session

Use Node.js 24 with dependencies installed as in the [README](../README.md#play-locally). Leave any player preview and its browser tab alone. Run a separate Vite development server from the repo root.

```sh
npm run dev -- --host 127.0.0.1 --port 4197 --strictPort --bypass-lock
```

For a model comparison open [Growth stages](http://127.0.0.1:4197/tools/turret-review.html?level=ember&stage=1) at 1280 × 900. It draws the combat models, bases, water and light on a clear patch of seabed without reading or writing a save. Compare all three stages. **Fire** aims one demonstration volley at fixed points. **Animate** toggles idle movement. To reproduce a frame use [a filtered lineup 0.16 seconds into the volley](http://127.0.0.1:4197/tools/turret-review.html?level=ember&stage=2&kinds=reed,clam,maw&pose=0.16). Check the portraits and a crowded fight separately in the game.

Open [the scene picker](http://127.0.0.1:4197/tools/ui-review.html) in a dedicated tab. Use a fresh browser profile if this origin has player data. **Each button replaces the review expedition on this origin.** The picker refuses other origins and unrecognized active saves. Never clear player data to make it work. If the port is busy, identify the listener before proceeding.

The [picker](../tools/ui-review.html) simulates a [five-reef expedition](../tools/ui-review.ts), writes a checkpoint and reloads into the game. It lives outside the production bundle. The core scenes use seed 822477. **first shop**, **saved** and **spent** use 1418. **miss** uses 3168. **reserve** loads a short expedition with the previous pearl shop. Reopen the picker URL in the same tab to switch scenes. The review profile retains discoveries, so use the same scene order and a fresh profile for exact Lineage comparisons. `?check` classifies [playtest events](playtesting.md) only. Browser origin isolates the save.

## Capture the nine core screens

Use **1280 × 800 CSS pixels**, 100% zoom and the same browser, device scale, camera and motion settings across rounds. Start with the pointer clear of actions. Record the source revision and any uncommitted changes. Save a separate folder per revision, viewport and round outside the repo. Keep the PNGs unedited.

| Save as | How to reach it | Check before saving |
| --- | --- | --- |
| `map.png` | Picker → **map** | Three of five reefs reclaimed, shop before Mirror selected, 4 shells and 340 pearls. Back and both edges visible. |
| `shop.png` | Visit shop | Forked Discharge, Snapreed and Long Fronds. Balance and prices readable. Leave inventory untouched. |
| `reef.png` | Back to map | Mirror Shoals selected, two gates, two routes and five waves. Compare both map edges with the first shot. |
| `hud.png` | Defend reef → let the camera settle | Mirror wave 1, two numbered gates, both route forecasts and three cards. The first blessing follows wave 1. |
| `pause.png` | Pause | Complete framed panel, chart, Resume and secondary actions. |
| `title.png` | Main menu | Continue visible with illuminated seed, logo and menu. |
| `lineage.png` | Lineage | Top of list, Back, milestones, Catalyst artwork and spending state. |
| `evolution.png` | Reopen picker → **evolution** | Temple reclaimed. Two recruits and a mutation. |
| `blessing.png` | Reopen picker → **blessing** | Temple after wave 1. Wave payout, duration and three effects visible. |

### Include the changed screen and its neighbors

Add the relevant states to the same set for both judges. A new screen needs a filename, reproducible route or fixture, expected visible content, the most constrained state, and a way back. Add a row here when a new screen becomes part of routine review.

| Area | Additional checks |
| --- | --- |
| New expedition | Choose New expedition. Capture `openers.png` with all three portraits and descriptions visible at 1280 × 800. Choose Drum Kelp and confirm the map shows Defend reef without the picker. Back returns to Drum Kelp, then to the title with any previous save intact. In the isolated review profile, launch, plant, upgrade and resume mid-wave. The map on Continue must skip the opening choice. |
| First shop and Kelp fork | **evolution** → Spore Pod → Visit shop. Recruit Snapreed for 2 shells. Check 1 shell left, 185 unchanged pearls and 3 shells to earn across Kelp and Ember. Back to map should select Kelp. Check the fork on the thumbnail, then Defend reef and compare the Basin and North cut counts. |
| Ember opening | **kelp** opens the second free evolution. Choose Tide Anemone, or load **ember** directly. The map selects Ember Atoll with no intervening shop. Defend reef and capture `opening.png` after the tour. Check an empty board, 263 pearls, both rims and no opening blessing. Also check the forecast at 1150 × 560. |
| Mirror shop and roster cap | **map** → Visit shop. Recruit Snapreed for 2 shells. Check Recruited, 4/4 and 340 unchanged pearls. Refresh once. The sold card remains and 1 shell is left. Check the fourth card after entering Mirror. |
| Final shop | **crown** shows four reefs reclaimed, cleared ink, 6 shells, 356 pearls and the shop selected. Check the last-shop warning when selecting Crown. For a tight balance, reopen **saved**, visit the shop and buy Giant Bloom. With 1 shell left, refresh is disabled. Return to the map, check the warning, reopen the shop and buy Long Fronds. The warning should clear. |
| Shop decisions | **first shop** starts with 3 shells and Snapreed available. Open each of **saved**, **spent** and **miss** fresh. Visit the last shop and refresh once. Rising Crest is affordable on **saved**, visible but too expensive on **spent** and absent on **miss**. Check that purchases leave the planting balance intact. |
| Existing pearl expeditions | **reserve** shows a three-reef map with Ember at the end. In the shop, a 15-pearl recruit must explain the 20-pearl planting reserve while a 10-pearl mutation remains available. Enter Ember to verify the saved opening blessing. |
| Live reef transitions | From **evolution**, choose Spore Pod. Visit the shop, return to the map, then defend Kelp. From **kelp**, choose Tide Anemone and defend Ember directly. Capture the canvas reference with `window.reviewCanvas = document.querySelector('#ocean')` before choosing. After entry, `window.reviewCanvas === document.querySelector('#ocean')` must remain true. Check the new minimap, gate count, roster and turret report. Opening the dedicated fixture picker starts a separate check. |
| Blessing and resume | Load **blessing** and note the planting balance. Choose Pearl Cache, return to Main menu, reload and continue. The balance should increase by 30 exactly once. Verify wave 2 is ready and resuming skips the tour. |
| Camera and gates | **crown** → select Crown Trench → Defend reef. Watch the sweep across three gates, the seed and the centered resting view. Check the forecast reappears and each numbered gate locates its route. Repeat with a click or scroll during the tour, then with reduced motion. Check **M** for the overview and **R** for the centered view. |
| Recaps and Lineage | **won** and **lost** open paused near the end of Crown wave 5 and Temple wave 1 respectively. Resume to see each recap. The loss fixture deliberately exposes a one-health seed. Compare Lineage during an expedition and from a completed recap. Check the last row after scrolling. |
| Secondary menus and restart | Title → Settings, How to play and New expedition confirmation. Cancel and verify return focus. Confirm New expedition, then choose Back on the fresh Temple map. Continue must still reach the original save. Check that restarting from Pause or a recap also opens the Temple map. Start a new defense last, since **Defend reef** replaces the review save. |
| Combat panels | [Kelp practice](http://127.0.0.1:4197/?practice=kelp&check) → crab beside the wave → expand an enemy. Check a species info panel, plant and inspect a turret, then preview an upgrade. Practice has all species and a separate budget. |
| Four-species deck | [Crown practice](http://127.0.0.1:4197/?practice=crown&seed=106&pearls=155&roster=coral,reed,clam,sponge&check) → crab beside the wave. Check the Clam's pin against eels, Coral's damage bonus against crabs and the unowned slow bonus under Enemy stats. Open each card's info and check that the panel points to the selected card. |

Spot-check changed layouts at 1280 × 720, 1366 × 768, 1024 × 768 and 1440 × 900. Watch for cropped footers, overlapping prices, clipped focus rings, long labels and accidental horizontal scroll. Keep mobile as a separate review when requested.

### Capture a settled frame in Neuron

1. Call `preview_status`, then `preview_open` with the picker URL and `reuseExistingTab: false`. Retain the returned `tabId` for every operation. Set `preview_resize` to `mode: "freeform", width: 1280, height: 800`. Use `preview_navigate` to return to the picker.
2. Inspect with `preview_snapshot`. Use `preview_click` with visible labels or the matching locator. Wait for the intended content and WebGL scene. Allow about 5–6 seconds after entering a reef and 1–2 seconds for panel entrances, longer on a slow machine. Let the camera finish and the route forecast appear. The camera uses the game clock, so finishing CSS animations does not complete the tour. Move the pointer off buttons. Take a warm-up snapshot after a transition.
3. Inspect the live entrance normally. For **resting stills only**, if a throttled preview keeps capturing the entrance, run this expression with `preview_evaluate` and `awaitPromise: true`. It finishes finite animations and leaves continuous ambient motion running. Skip this step for animation, transient feedback or timing checks.

```js
(async () => {
  await document.fonts.ready
  for (const animation of document.getAnimations()) {
    const timing = animation.effect?.getComputedTiming()
    if (Number.isFinite(timing?.endTime) && animation.playbackRate !== 0) {
      animation.finish()
    }
  }
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  return document.body.innerText.slice(0, 120)
})()
```

4. Allow another paint (about 750 ms worked in the review). Call `preview_snapshot({tabId, save: true, includeImage: false})`. Copy the returned `screenshotPath` to the named PNG. For example, with Neuron tools in Codex code mode, substitute the tab ID and use one folder for the round.

```js
const tabId = 'REPLACE_WITH_REVIEW_TAB'
const shot = await tools.mcp__neuron__preview_snapshot({ tabId, save: true, includeImage: false })
const { screenshotPath } = JSON.parse(shot.content[0].text)
image(await tools.view_image({ path: screenshotPath }))
text(screenshotPath)
```

5. **Open every saved PNG.** Check the panel itself, fonts, edges, art, balance, selected state and unintended hover. A text snapshot can report a fully loaded menu while the PNG shows only the ocean. Retry after a paint and inspect again. If the defect persists during normal interaction, record a UI bug. Never patch the DOM or retouch a judgment image.
6. On the map, compare `document.querySelector('.title-panel').scrollLeft` before and after returning from the shop. Both should be zero. A previous focus change shifted the oversized water layer by 243 px, hiding Back and part of Temple. [The map frame](../src/menu/atlas.css) now uses `overflow: clip`. Check keyboard navigation too.

Without Neuron, use the same picker, viewport and navigation with a browser’s viewport screenshot command. Keep the full game frame, exclude browser chrome and avoid stitched full-page images.

## Run the council

**Private decision rule.** Each judge gives polish, AAA aesthetic and overall ratings on a 1–10 scale for the whole set. **All six scores must independently be at least 8.2 in the same round.** An 8.2 counts. Never round up, average judges, combine rounds or let a strong overall rating erase a weak category. A missing judge, missing score or unreadable image leaves the round incomplete.

1. Inspect the pack first. Freeze the file list and order. Give both judges the same current full-resolution PNGs, including title, gameplay and any new screens. Use accessible absolute paths. Keep old screenshots, contact sheets, this guide, the cutoff, previous ratings, other judges’ opinions about scores and desired verdicts out of the task.
2. Use Neuron `orchestrator_capabilities` to check the live provider instances and models. The original pair was **GPT-6.3 Astra** (`codex` / `gpt-6.3-astra`) and **Gemini 4 Neon** (`antigravity` / `gemini-4-neon`). Report an unavailable judge explicitly. Agree on a substitute before changing the panel.
3. Start two independent `delegate_task` calls in parallel. Each task gets the text of the [blind brief](ui-judge-brief.md), the file list and any score-free context. Use a new task per judge **every round**. Do not forward the conversation or give a judge the coordinator document. The example below shows one request. Replace the placeholders and repeat with the other target.

```json
{
  "title": "Reefkeeper desktop UI review · round 1 · Astra",
  "role": "review",
  "mode": "async",
  "target": { "providerInstanceId": "codex", "model": "gpt-6.3-astra" },
  "clientRequestId": "reef-ui-<unique-session>-r1-gpt-6.3-astra",
  "task": "<blind brief text>\nCurrent PNGs in review order\n<absolute paths, one per line>\n<score-free context if applicable>"
}
```

4. Keep each returned `taskId`. A retry of the same request uses the same `clientRequestId`. A changed round or judge gets a new one. Read each result with `task_status({taskId})` after its terminal notification. The `childThreadId` identifies storage. Never continue a review by messaging it. Verify both judges viewed the entire set before comparing results.
5. Sort feedback by screen. Reproduce suspected defects in a live browser first. Separate a bad capture from a broken layout. Address missing controls and unclear choices before ornament. Check repeated findings at the shared component, then check siblings for regressions. Document any suggestion declined and why. Player-approved conventions take priority over aesthetic guesses.
6. For another round, fix the issue, recapture the same route and send the original brief with **prior findings, responses and unresolved objections** in neutral language. For example, “The shop return previously shifted the map. The frame now clips overflow. Confirm the left edge and Back control remain visible. Is the distinction between recruiting and planting clear?” Include new states when needed. Never rerun an unchanged valid set just to obtain a higher rating.
7. Report the verdict for the exact revision and screens assessed. Check live navigation, focus, motion and purchasing separately. Show the owner the affected screens, especially secondary panels. Record later human-approved changes separately from the council result.

### What the December 2026 review found

Scores are **polish / AAA aesthetic / overall**. The nine core desktop screens were the scope.

| Round | Astra | Gemini | What changed or remained |
| --- | --- | --- | --- |
| 1 | 8.4 / 7.7 / 8.2 | 5.2 / 7.1 / 6.0 | Compromised captures of title, pause and Lineage. A separate, reproducible map shift hid the left edge. Retake the captures and fix the frame. |
| 2 | 8.6 / 8.0 / 8.4 | 8.2 / 8.0 / 8.1 | Frame and entrances recovered. Pearl-shell waypoint, cooler controls and simpler trim helped. Reused Catalyst art, dense Lineage layout and competing prices still needed work. |
| 3 | 8.9 / 8.5 / 8.8 | 8.7 / 8.5 / 8.6 | Passed. Five distinct Catalyst emblems, clearer Lineage navigation and scroll cue, sharper recruits, separated prices, stronger numeric emphasis and quieter framing. |

The passing work landed in `2d2837a`. The owner then approved cooler Wave Counter rings (`c494263`) and the shared evolution/shop cards, prominent pearl balance and tighter copy (`5d98ba4`). Those later refinements and the additional secondary screens did not receive the round-three scores.

## Record the decision

Keep a short report alongside the review evidence. Use stable links or attach the approved images if the report will outlive local artifacts. Update the reference images above only when the owner accepts a new direction.

```md
### <date> · <change> · round <n>

- Source revision and local changes —
- Browser, viewport, scale, settings and fixture order —
- Screenshot folder, exact filenames and exclusions —
- Astra task ID and polish / AAA / overall —
- Gemini task ID and polish / AAA / overall —
- Council verdict and any invalid captures —
- Findings by screen → change or reason declined → verification —
- Unresolved objections and next check —
- Automated tests and production build —
- Live desktop interactions, sizes checked and gaps —
- Owner feedback and any changes after scoring —
```

Run `npm test` and `npm run build`. If a player is using the regular build, direct the check elsewhere with `npm run build -- --outDir "$(mktemp -d)/dist"`. Close only the review tab and stop only the disposable server. If the seed or economy changes, update the [review route](../tools/ui-review.ts), [fixture test](../tests/uiReview.test.ts) and expected states together. Rerun the route before sending another pack.
