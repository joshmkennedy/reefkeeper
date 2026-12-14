# December 14, 2026 · HUD finish council

The owner rejected the small-control corners, stacked frame edges and seed-badge
junction after the initial HUD pass. The planting hint and existing turret cards
were the reference to preserve. This review covered those details and the full
desktop interface. The final **round 4 passed** both independent reviews.
The scores apply to the captured screens, before the follow-up HUD changes below.

## Follow-up HUD changes

After reviewing the captures, the owner asked for the wave forecast to meet
the top edge again. Start Wave now centers on the health panel and stays in
place as the forecast changes height. Help, sound and pause share a vertical
panel against the right edge. Its top aligns with Start Wave. Freestanding
overlays use the turret cards' cut corners, while nested controls keep their
own shapes. These changes were checked in the browser after the council.

The local review archive at `~/.local/share/reefkeeper/ui-reviews/2026-12-14-hud/`
contains the council gallery, original PNGs, scorecards, interaction evidence,
source patches and reviewed source. The later HUD captures are in `right-edge/`.

## Source and capture scope

- Rounds 1 and 2 used `cd500e7` plus the recorded local visual edits. Concurrent
  gameplay work landed after their captures. Their findings apply to their PNGs.
- Round 3 recaptured `c863949` plus the visual changes after shop prices and the
  mutation catalogue changed. The later `49b32b0` commit concerned simulation
  study tooling and tests, not the captured interface.
- Round 4 used a frozen source copy based on `49b32b0` plus the working-tree
  snapshot, including the independent in-progress catalogue addition. The final
  Lineage capture therefore has 24 entries and 72 milestones. The full snapshot
  and patch are archived as `reviewed-source/`; the visual source hashes are in
  `visual-manifest.json`. All 11 listed visual files matched the main checkout
  when final verification ran. Unrelated gameplay edits were preserved.
- Rounds 1–2 used the Neuron collaborative Chromium preview. Its host disconnected
  before the remaining interaction checks. Rounds 3–4 used the isolated
  `reefkeeper-council-checks` Chrome 149 session through the agent-browser skill.
- All council PNGs are unedited, native **1280 × 800**, device scale 1, at 100%
  zoom. Every saved PNG was opened and inspected. Finite entrances were completed
  for resting captures; continuous environmental motion remained enabled.
- The original player tab was not navigated or closed. The dedicated Neuron
  review tab was closed. Round 4 used a separate frozen development server on
  port 4198, with only its copied fixture's origin guard adjusted to that port.
  The player's server was preserved.

## Exact screen set

Each judge received the same 12 PNGs in this order, along with the blind brief
and score-free findings/responses. No coordinator thresholds, prior scores or
other judges' scorecards were supplied.

| PNG | Fixture / route |
| --- | --- |
| `map.png` | map fixture, shop selected, two reefs reclaimed, 286 pearls |
| `shop.png` | Visit Shop; leave inventory unchanged |
| `reef.png` | Back to map; Ember selected |
| `opening.png` | Defend reef; before choosing an opening blessing |
| `hud.png` | Choose Deep Current; Ember preparation, two routes |
| `pause.png` | Pause |
| `title.png` | Main menu |
| `lineage.png` | Lineage, scroll position zero |
| `evolution.png` | evolution fixture, Temple reclaimed |
| `blessing.png` | blessing fixture, Temple after wave 1 |
| `temple-wave2.png` | Choose Deep Current, toggle 2× |
| `temple-prepare.png` | practice=temple, seed=106, pearls=60, roster=coral |

Final PNGs are in `round-4/` in the archive. The practice toolbar belongs to
the fixture and is not ordinary expedition UI. Discovery counters vary across
profiles and sequential fixture visits; no player profile was cleared.

## Scorecards

Scores are **polish / AAA aesthetic / overall**. Both judges explicitly
confirmed inspecting every image in every round.

| Round | GPT-6.3 Astra | Gemini 4 Neon | Result for that exact set |
| --- | --- | --- | --- |
| 1 | 8.3 / 8.5 / 8.4 | 7.4 / 8.1 / 7.8 | Failed; one possible staggered blessing capture noted |
| 2 | 9.1 / 8.8 / 9.0 | 8.4 / 8.3 / 8.4 | Passed, then superseded by independent gameplay changes |
| 3 | 9.1 / 8.8 / 9.0 | 8.3 / 8.0 / 8.2 | Failed; Lineage and mutation artwork remained concerns |
| 4 | **9.3 / 9.0 / 9.2** | **8.8 / 8.9 / 8.9** | **Passed; all six scores independently meet the council rule** |

The final result uses only round 4. No averages or scores from earlier rounds
were combined. Both final reviews reported no capture defects.

Raw task IDs, provider/model identifiers and complete final answers for all
eight tasks are preserved in `scorecards.json` in the archive. The request IDs
use `reef-ui-a83b50a9-20261214-hud-r<round>-astra` and the corresponding
`-gemini` suffix. Each round used fresh Neuron delegated tasks.

## Findings and decisions at round 4

| Finding | Resulting change / decision |
| --- | --- |
| Seed crest crossed a rectangular border | Resource-panel body begins behind the crest; intersecting left/corner trim is removed |
| Small HUD corners had several angular edges | Speed, utilities and collection use one cool edge with 4px corners and the existing teal material |
| Wave panel touched the viewport top | Wave, resources and utilities share the same top inset |
| Start Wave felt detached and overframed | Preserve vertical centering against the full forecast panel; reuse Continue/Resume's primary frame |
| Crab glyph lacked the illustration standard | Use the actual 256px enemy portrait in the existing cool socket |
| Lineage was a dashboard of equally weighted boxes | Use display typography, larger portraits, open unknown rows with faint motifs, and quiet unboxed disabled costs |
| Lineage fade obscured descriptions | Remove the mask and add a separate visible scroll cue |
| Patient Hunter reused Deep Current art | Add a distinct three-charge targeting-jewel illustration |
| Mutations looked flat beside recruits | Add material gradients and relief lighting to illustrated offers; preserve rendered recruit portraits |
| Purchase-button bevels competed with content | Use one rounded edge for Buy/Recruit |
| Map thumbnail looked pasted on | Add a quiet cool frame and 4px corners |
| Possible Pearl Cache entrance captured | Recapture after finishing finite entrances; all three cards at opacity 1, no translate, identical top coordinates |

The lower planting hint and turret-card treatment remain the reference and
were preserved. The single inset gold rail and ornaments extending beyond it
follow the owner's direction. We retained the stable crab symbol for the enemy
matchup control: the forecast beside it already identifies incoming species.

The judges disagreed about adding an Evolution header crest. It was not added:
the existing simpler hierarchy is intentional. Further broad changes to card
crowns and the large secondary control family were deferred after the verified
HUD defects were resolved. No product economy or gameplay rules were changed
for these visual decisions.

## Verification and limits

- **266/266 tests passed** on the reviewed frozen source; production type checking
  and bundle build passed. Logs: `tests-reviewed.log`, `build-reviewed.log`.
  Earlier verification runs caught a concurrent module replacement and an
  omitted research JSON in the initial archive. The complete fixture was
  restored before the passing full run.
- At **1024 × 768, 1280 × 720, 1366 × 768 and 1440 × 900**, header measurements
  found no resource/wave overlap, no Start Wave/utility overlap, and no horizontal
  scroll. Start Wave's vertical center matched the forecast panel in each size.
- Keyboard Enter opened enemy matchups; Escape closed the dialog and restored
  focus to the scout control. Speed changed to 2× with `aria-pressed=true`.
  These checks are recorded in `round-4/interaction-checks.json`.
- The map panel's horizontal scroll stayed zero on entering and returning from
  Shop. Lineage's last row was reachable by scrolling; at the bottom it cleared
  the visible scroll boundary, with no mask over the text.
- This council covers desktop resting states. It does not establish mobile
  acceptance, physical Retina rendering, long-session performance or production
  deployment. The separate map-resolution work is documented in
  [the asset notes](../art/map/README.md).

## Remaining concerns at round 4

Both judges consider the small HUD finish successful. Residual suggestions are
Lineage's still-functional grid, the tight lower edge of the partially visible
Clam card above the cue, more organic surface variation in mutation emblems,
and consistency of the larger secondary-button silhouettes. Gemini also
suggested quieting the planting-price pearl icon. Those are refinements, not a
claim that the owner has accepted the visuals.

The existing approved reference images were preserved.
