# Reefkeeper Performance, Code Reuse & Issue Audit

> **Scope:** Read-only code audit of the working tree (including the 5-level/atlas changes across `src/` and `tests/`).  
> **Notes on metrics:** Percentages and counts below are exact static/structural measurements derived from the source (draw calls, triangle counts, texture byte sizes, loop iterations, and buffer allocations) rather than browser profiler timings.

---

## Executive Summary

The codebase already makes several strong architectural choices:

- **Shared creature templates** (`src/marine.ts`) reuse geometries and materials across spawned instances.
- **Static batching & baked shadows** (`src/temple.ts`, `src/garden.ts`, `src/main.ts`) collapse ruins and reef tiles into batched meshes with `shadowMap.autoUpdate = false`.
- **Adaptive frame pacing** (`src/frameClock.ts`) separates `active` (60 fps), `ambient` (30 fps), and `still` (on-demand) budgets.
- **Project conventions** (`AGENTS.md`): zero single-line conditional return violations across `src/` and `tests/`.

The highest-leverage problems fall into three areas:

1. **Severe crash/correctness bugs** — behind-camera projection mirroring health bars onto the screen, unguarded `sessionStorage` crashing on load in restricted environments, non-null assertions on `intersectPlane` / `getInternalformatParameter`, a floating-point out-of-bounds crash risk on route interpolation, and blocked keyboard camera shortcuts in Explore mode.
2. **Per-frame DOM & GPU churn** — `JSON.stringify` + full HUD `innerHTML` rebuilds during waves, ~1,800+ forced `style="width:..."` layout writes/sec on enemy health bars, per-frame GPU point-buffer uploads while inspecting a tower, 21 unbatched light-shaft draw calls, and steep resource scaling on larger maps like *Crown Trench*.
3. **Duplicated generators and diverging constants** — 5 inline PRNGs, duplicated `large` creature geometry/morph buffers for 3 species, 3 duplicated noise/radial texture builders, and hardcoded balance values repeated across `game.ts`, `hud.ts`, `actors.ts`, and `menu.ts`.

---

## 1. Issues & Bugs

### Severe / Crash & Functional Risks

| # | Severity | Issue | Location | Impact & Fix |
| --- | --- | --- | --- | --- |
| 1 | **Severe** | **Unguarded `sessionStorage` crashes app startup in privacy modes / sandboxed iframes** | `src/main.ts:45, 173`<br>`src/menu/menu.ts:66, 152` | `sessionStorage.getItem()` runs at top-level module evaluation. In browsers with storage disabled or third-party iframes, it throws `SecurityError` before WebGL or UI initializes. **Fix:** Wrap storage reads/writes in a `try/catch` helper. |
| 2 | **Severe** | **Non-null assertions crash on null WebGL / raycast returns** | `src/navigation.ts:24-28`<br>`src/water.ts:13-18` | `ray.ray.intersectPlane(floor, new T.Vector3())!` throws `TypeError` if the viewport collapses to `0×0` (hidden iframe/minimize) or a ray misses the horizontal plane. `gl.getInternalformatParameter(...)` can return `null` on unsupported formats/lost context, crashing on `counts.length`. **Fix:** Guard `counts?.length` and handle `null` from `intersectPlane` (and `innerWidth === 0 \|\| innerHeight === 0` in `resize()`). |
| 3 | **Severe** | **Floating-point out-of-bounds crash on route interpolation** | `src/game.ts:522-535` | After `this.distanceToSeed(enemy) <= 0` passes, `enemy.distance` can sit within `1e-15` of `(route.length - 1) * 0.1`. Because `0.1` is inexact in IEEE-754, `Math.floor(enemy.distance / 0.1)` can round up to `route.length - 1`, leaving `b = route[index + 1]` as `undefined` and throwing on `b.x`. **Fix:** Clamp `const index = Math.min(route.length - 2, Math.floor(progress))`. |
| 4 | **High** | **Behind-camera projection mirrors health bars & click hit-tests onto the screen** | `src/actors.ts:68-71, 268-274, 311-318`<br>`src/main.ts:337-346` | `project()` discards `pos.z` after `Vector3.project(camera)`. Points behind the camera (`pos.z > 1`) have negative clip `w`, inverting `(x, y)` back into the visible viewport—floating phantom health bars across the screen and letting clicks select behind-camera towers at low camera angles. **Fix:** Return `visible: pos.z >= -1 && pos.z <= 1`, hide bars when `!visible` (or off-screen), and skip `z > 1` towers in click picking. |
| 5 | **High** | **Camera shortcuts (`R`, `M`, `+`, `-`) blocked in Explore mode and post-win; Caps Lock breaks `R`/`M`** | `src/main.ts:188-209, 372-387` | `action()` exits early on `else if (modal)` (`L188`) and requires `phase === 'build' \|\| phase === 'wave'` (`L194`), silently blocking `reset`, `fit`, `in`, and `out` during `explore` mode (even after `keydown` calls `e.preventDefault()`). `key[e.key]` is also case-sensitive, unlike `navigation.ts:152`. **Fix:** Allow camera actions when `modal === '' \|\| modal === 'explore'` regardless of phase, and normalize `e.key.toLowerCase()` for letter bindings. |

### Medium / Visual, Audio & UX Bugs

6. **`AudioContext` is never resumed if suspended** (`src/main.ts:155-157, 260-262`)
   - On Safari/iOS or after backgrounding a tab, `AudioContext.state` can be `'suspended'`, keeping all sound effects permanently silent. Call `if (audio.state === 'suspended') { void audio.resume() }` inside user gesture handlers.

7. **Final enemy of every wave never emits a pearl burst; fast leaking enemies can emit false bursts** (`src/actors.ts:277-285`)
   - Killing the last enemy transitions `game.phase` to `'reward'` or `'won'` inside `game.tick()` (`src/game.ts:494-503`), so `game.phase === 'wave'` is already `false` when `actors()` checks it. Conversely, a speed-boosted swimmer at 2× speed or during a frame hitch can advance `> 1` unit in a single frame before reaching the seed, triggering a celebratory pearl burst on a leak.
   - **Fix:** Emit explicit death events/positions from `Game` rather than guessing from `phase` and distance to `seed`.

8. **Opening Main Menu and clicking Resume resets all tower light fade-ins** (`src/main.ts:428`, `src/towerLight.ts:47-51`)
   - Rendering the menu passes `[]` to `composite.render(time, [], backdrop.camera)`, causing `towerLight.update()` to wipe its `planted` map. Resuming then turns all tower lights black and replays their 0.65 s fade-in from scratch.

9. **Title camera on *Mirror Shoals* lands on/behind the northern perimeter wall** (`src/menu/backdrop.ts:4, 23-25`, `src/layout.ts:251`)
   - On `mirror`, `bounds = { x: 38, z: 28 }` and `seed = { x: 0, z: -19 }`. With fixed `yaw ≈ 2.69` (`cos ≈ -0.90`) and `distance = 12.8` (15.5 portrait), the camera sits at `z ≈ -29.0` to `-31.2`—at or behind the northern perimeter columns (`z = -28.9`) and outer wall escarpments (`z = -30.8..-32`).

10. **Global `level` used instead of `game.map` in HUD** (`src/hud.ts:112, 327`)
    - `hud.ts:327` calls `onRoute(tower)` without passing `game.map` (unlike `actors.ts:204`), and `hud.ts:112` checks `level.entries.length` instead of `game.map.entries.length`.

11. **Edge-panning and held-key panning drop to 30 fps after 300 ms** (`src/main.ts:400-417, 464-468`)
    - Holding a dragged card at a screen edge stops `pointermove`, and holding `WASD` without OS key repeat (e.g., macOS press-and-hold) stops `keydown`, letting `interactiveUntil` expire during active camera motion.

### Low / Defensive Hygiene

12. **Leaking enemy stays visible on defeat screen** (`src/game.ts:459-464`) — `tick()` returns on `health <= 0` before filtering out enemies with `distanceToSeed <= 0`.
13. **Shot height fallback when a tower is destroyed/sold the same frame it fires** (`src/actors.ts:85-89`) — `tracer()` checks `game.towers.some(...)` instead of storing origin height/type on `Shot`.
14. **Missing `redraw()` on `lostpointercapture`** (`src/main.ts:301-305`) — relies on the per-frame `redraw()` loop to clear card highlight.
15. **Unsafe `(e.target as Element).closest(...)`** (`src/main.ts:249`, `src/menu/menu.ts:112`) — guard with `e.target instanceof Element`.
16. **Unclamped route indexing & portal height** (`src/cameraBounds.ts:13-14`, `src/temple.ts:487, 518`) — `routes[0][lead]` and `path[12]` assume route length `> 24` / `12`, and `portal.position.y = 1.29` ignores `entrance.position.y`.
17. **No `webglcontextlost` recovery/notification** (`src/main.ts`) — the animation loop keeps running against a dead WebGL context if the GPU resets.

---

## 2. Performance Optimizations

### A. Per-Frame CPU & DOM Overhead (Highest Impact)

1. **Eliminate per-frame `JSON.stringify` and full HUD `innerHTML` rebuilds**
   - **Where:** `src/main.ts:489`, `src/hud.ts:226-336`
   - **Problem:** `redraw()` runs every animation frame (60 fps in waves) and calls `JSON.stringify([..., game.towers, ...])`. Whenever *any* field changes (every enemy kill changes `remaining` + `pearls`; every crossing changes `tower.hp`), `hud.draw()` executes ~20 `querySelector` calls and replaces `innerHTML` on `.count`, `#pips`, `#incoming` (destroying/recreating portrait `<img>` data-URI nodes and SVGs), `[data-action="sound"]`, `[data-action="start"]`, and `#intel`.
   - **Expected gain:** Eliminates **~100% of idle per-frame serialization** and **>90% of wave-time DOM node churn** by caching element refs in `initHud()`, dirty-checking per HUD section with primitives, and updating `#tip` directly from `message()` and its timeout.

2. **Avoid per-frame layout thrashing on floating health bars**
   - **Where:** `src/actors.ts:267-274, 311-318`
   - **Problem:** Every frame, for every active enemy (30+ in Wave 5) and damaged tower, `firstElementChild!.setAttribute('style', 'width:...')` reparses inline CSS and triggers layout even when HP hasn't changed (**1,800+ forced style/layout writes/sec** at 60 fps with 30 swimmers).
   - **Expected gain:** Caching the `<i>` bar ref, updating only when `hp / maxHp` changes, and switching `width` to compositor-only `transform: scaleX(...)` (`transform-origin: left`) eliminates **100% of health-bar layout invalidations**.

3. **Memoize range-coverage markers and `onRoute()` checks**
   - **Where:** `src/actors.ts:204, 219-228`, `src/game.ts:168-170`
   - **Problem:** While hovering a card or keeping a tower selected, `onRoute()` scans up to **~3,500 lane segments** (*Crown Trench*), and `actors()` loops ~900 `samples` and sets `covered.needsUpdate = true` **every frame**, uploading the vertex buffer to the GPU even when the cursor/selection is stationary.
   - **Expected gain:** Memoizing `(location.x, location.z, radius, invalid)` eliminates **~100% of redundant CPU scans and GPU buffer uploads** while stationary; caching `onRoute(tower)` on plant eliminates repeated scans for selected towers.

4. **Remove per-frame object allocations and $O(N^2)$ sync loops**
   - **Where:** `src/navigation.ts:25-26, 172`, `src/actors.ts:69, 242-325`, `src/game.ts:453-493, 532, 568`
   - **Problem:**
     - `navigation.ts` allocates `new T.Matrix4()` every frame and `new T.Vector2()` + `new T.Vector3()` per `unproject()`.
     - `actors.ts` allocates `new T.Vector3()` per `project()` call and performs three $O(N^2)$ `Map` vs `Array.find/some` cleanup sweeps per frame.
     - `game.ts:tick()` runs 60–120×/sec (at 2× speed) and allocates multiple filtered arrays (`mantas`, `enemies` twice, `shots`, per-tower `inRange`) plus a `{ x, z }` `previous` object per enemy every tick.
   - **Fix:** Reuse scratch `Vector2`/`Vector3`/`Matrix4` instances, use reusable `Set<number>` / frame stamps for actor cleanup, compact `enemies`/`shots` in-place, and replace inner-loop `Math.hypot` with squared-distance checks (`actors.ts:301`, `game.ts:148`).

### B. WebGL & GPU Rendering

5. **Batch the 21 underwater light shafts into 1 draw call**
   - **Where:** `src/world.ts:259-312`
   - **Problem:** `atmosphere()` creates **21 separate meshes and 21 separate `ShaderMaterial` instances** with identical GLSL and the same `elapsed` uniform.
   - **Expected gain:** Baking each beam's world offset into its geometry and merging via `mergeGeometries()` cuts **20 draw calls (-95%)** and **20 material instances**.

6. **Share 1 `MeshBasicMaterial` for all contact shadows**
   - **Where:** `src/world.ts:43-56`, `src/actors.ts:149, 286`
   - **Problem:** `shadow()` allocates a new `MeshBasicMaterial` for every enemy spawned and disposes it on death, even though every shadow uses identical properties.
   - **Expected gain:** Eliminates **100% of per-enemy shadow material allocation/disposal churn**.

7. **Reduce unused MSAA default backbuffer on the `<canvas>`**
   - **Where:** `src/main.ts:17-22`, `src/water.ts:18-19`
   - **Problem:** Creating the main WebGL2 context with `antialias: true` allocates a full-viewport MSAA default backbuffer *on top of* `water.ts`'s 2× MSAA offscreen `frame` target, even though every frame only blits an opaque fullscreen quad to screen (`antialias: true` on the canvas is only ever used for the 192×192 startup portraits).

8. **Cap large-map scaling on *Crown Trench* (`42 × 33`)**
   - **Seabed mesh (`src/world.ts:339-341`):** `PlaneGeometry(96, 78, 192, 156)` produces **59,904 triangles** for a seabed whose interior only has `0.014`-unit ripples. Halving segments to 1/unit cuts seabed triangles by **75%** (59,904 → 14,976) with negligible visual difference.
   - **Drifting motes (`src/world.ts:212-215`):** Linear area scaling jumps from `6,700` motes (*Sunken Temple*) to **`17,809` (+166%)** on *Crown Trench*, all vertex/fragment shaded every frame. Sub-linear scaling or viewport-anchored wrapping keeps mote cost flat across maps.
   - **Tower irradiance texture (`src/towerLight.ts:13-62`):** On *Crown Trench*, the `DataTexture` grows to `672 × 528 × 4` = **1.42 MB** (3.2× *Sunken Temple*). Planting a tower clears and re-uploads this full texture every frame for 0.65 s (~39 frames ≈ **55 MB of CPU→GPU uploads** per tower). Adding `if (d >= 1) { continue }` skips **~21.5%** of pixels immediately; lowering `resolution` from `8` to `4` px/unit (already linearly filtered with soft `radius = 3.4`) cuts memory, CPU painting, and GPU upload bandwidth by **75%**.

### C. Startup & Memory Overhead

9. **Lazy-build non-active levels in `src/layout.ts`** (`src/layout.ts:60-270`)
   - All 11 Catmull-Rom splines (up to 200 subdivisions/segment) and 4 procedural `shelves()` loops run synchronously at module import even though only 1 of 5 levels is active per page. Lazy-initializing the other 4 levels (only when *Choose level* opens) cuts initial `layout.ts` generation work by **~80%**.

10. **Spatially bucket `laneDistance()` in `src/garden.ts`** (`src/garden.ts:63-76, 737-767`)
    - On *Crown Trench*, ~3,245 scatter candidates plus reef shelves and `allowableHeight()` loops linearly scan ~1,200 lane points (**~3.9M+ distance checks** synchronously on load). A simple 2D grid bucket over `lane` cuts startup scatter distance checks by **>95%**.

11. **Share base geometry & morph buffers for `large` `manta`, `eel`, and `puffer`** (`src/manta.ts:186`, `src/eel.ts:151`, `src/puffer.ts:192`)
    - Unlike `creatures.ts:720-753` (`largeBody()`), which shares `position`, `normal`, and `index` buffers for `dart`/`crab`/`jelly`, `manta`, `eel`, and `puffer` build completely separate meshes, normals, and morph targets for `large` vs `standard` (and `puffer` duplicates identical eyes/fins/tail). Sharing geometry and only swapping the `color` attribute cuts `large` GPU vertex buffer memory and build time for those 3 species by **~40–50%**.

12. **Reduce startup `canvas.toDataURL()` stalls** (`src/actors.ts:25-66`)
    - `portraits()` performs **15 synchronous GPU readbacks (`toDataURL()`)** on startup, including 6 `-large` portraits only displayed if the user opens *Counters*. Deferring `-large` portraits or packing into a single atlas readback cuts startup stalls.

13. **Dispose intermediate geometries during temple batching** (`src/temple.ts:45-98, 569`)
    - Dispose the hundreds of temporary geometries and non-indexed clones after `mergeGeometries()` (and reuse one `Vector3` inside the `tendril` loop at `L553`).

---

## 3. Code Reuse & Maintainability

1. **Consolidate 5 duplicated PRNGs** — `seeded()` already exists in `src/marine.ts:23-25`, but inline LCGs are duplicated in `src/temple.ts:166, 226`, `src/garden.ts:132, 796`, and `src/layout.ts:193`.
2. **Centralize `large` scale factor (`1.22`)** — repeated in 6 places (`actors.ts:52, 311`, `creatures.ts:768`, `manta.ts:185`, `eel.ts:152`, `puffer.ts:191`). Export a single `variantScale(variant)` helper.
3. **Deduplicate procedural textures & GLSL noise**
   - Radial falloff textures: `world.ts:28-39` (`radial()`) vs `temple.ts:13-25` (`softLight()`).
   - Identical 2D hash + value noise GLSL: `water.ts:73-82` (`hash`/`mist`) vs `world.ts:111-121` (`grain`/`reefNoise`).
   - 256×256 procedural limestone textures: `temple.ts:161-219` vs `garden.ts:792-837`.
4. **Unify SVG icons, Help copy, and exported gameplay constants**
   - `icon()` SVG wrapper duplicated in `src/hud.ts:13-33` and `src/menu/menu.ts:7-18`.
   - Diverging "How to play" guides in `src/hud.ts:372-377` and `src/menu/menu.ts:20-25`.
   - Hardcoded balance values repeated across UI/rendering instead of imported from `game.ts`: wave count `5` (`hud.ts:262, 263, 393`, `menu.ts:22`), spore radius `3.8` (`game.ts:479`, `actors.ts:125`, `hud.ts:43`), slow `52%` (`game.ts:44, 520`, `hud.ts:36, 41, 316`), stun `1.6s` (`game.ts:96`, `hud.ts:67`), manta boost `30%` / `4.5` (`game.ts:63, 518`, `hud.ts:68`).
5. **Clean up dead/redundant code & formatting**
   - `species[k].description` (`src/game.ts:42-46`) is unused dead code.
   - `game.routeCounts` (`src/game.ts:211-217`) allocates the full spawn list via `planWave()` just to count round-robin remainders ($O(1)$ math).
   - `src/garden.ts:770-785` has a minified/unformatted block inconsistent with the rest of the file.
   - Duplicate `AudioContext` creation (`src/main.ts:155-157, 260-262`) can share one `ensureAudio()` helper.

---

## 4. Recommended Fix Order

1. **Stability & correctness:** Guard `sessionStorage`, `intersectPlane`, and `getInternalformatParameter`; clamp route index in `game.ts`; fix `project()` behind-camera check; unblock Explore-mode camera keys; resume suspended `AudioContext`.
2. **Runtime smoothness (DOM & hover):** Refactor `hud.ts` out of per-frame `JSON.stringify` / `innerHTML` churn, switch health bars to cached `scaleX` transforms, and memoize `actors.ts` coverage markers / `onRoute`.
3. **GPU & large-map scaling:** Merge the 21 light-shaft planes into 1 draw call, share 1 shadow material, and trim *Crown Trench* seabed triangles, mote count, and `towerLight` upload size.
4. **Startup speed:** Lazy-build non-active levels in `layout.ts`, spatially bucket `laneDistance()` in `garden.ts`, and share base geometry/morphs for `large` `manta`/`eel`/`puffer`.
5. **Cleanup & single source of truth:** Deduplicate `seeded()`, `variantScale()`, SVG `icon()`, and exported gameplay constants.
