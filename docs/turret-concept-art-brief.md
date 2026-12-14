# Turret models and upgrade concept art

Requested by Josh on December 13, 2026. This is a design and concept-art task for Reefkeeper, a browser-playable 3D underwater tower defense game.

Read `AGENTS.md`, `README.md`, [turret decisions](turret-decisions.md), [turret research](research/turret-pitches.md), and the existing organism rendering code before designing. The decisions take precedence over conflicting research. Never use, install, execute or recommend Python, including skill helpers or Blender scripts. Use the image-generation tool for concept artwork and follow the applicable imagegen skill using a non-Python workflow.

## Deliverable

Create actual concept artwork for all eight new turrets: Venom Fan, Pistol Shrimp, Lantern Sponge, Nursery Clam, Cleaner Wrasse, Urchin Bed, Pearl Oyster and Lurefish. Each needs a complete 3D model concept and visual upgrade progression. Start with a coherent roster overview, then develop each organism rather than stopping at a written plan or prompts.

For each organism, provide:

- A clear base design with a recognizable silhouette, seabed attachment or movement arrangement, anatomy, material and color choices, and the parts that perform its role.
- Model-reference views sufficient to understand its volume: a three-quarter view and useful front, side or back views. Include a top-down gameplay-scale view to check readability in the real camera.
- A side-by-side progression from base through proposed upgraded forms. Propose a practical stage count after inspecting current upgrades; label stage counts and any alternative evolution branches as proposals. Change shape and anatomy as well as emissive intensity so upgrades remain legible without bloom.
- Idle, attack or ability, and recovery poses or annotations. Include attack origin, direction, effect footprint and any dependent creature, such as the Nursery Clam's guardian crab.
- Concise notes for eventual 3D construction: major mesh parts, articulation or deformation, translucent and emissive regions, relative scale, and browser rendering considerations. Images are concepts, not completed 3D assets.

Keep a consistent jewel-like underwater art direction informed by the current game. Distinguish silhouettes and roles at strategic zoom; inspect the existing art before choosing palettes or geometry. Account for the orbiting camera, upgrade footprints, nearby enemies and clusters of towers. Keep outlines readable with restrained transparency and bloom. New visual decisions should be described as proposals for review.

## Arc Coral and the existing roster

Include an Arc Coral rework sheet alongside the eight new organisms. Its ordinary attack retains weak chaining: first enemy 100%, second 25%, third 15%, fourth 10% of the initial hit. Later falloff and maximum length are undecided. Every third consecutive hit on the same enemy creates a stronger, clearly different charge. Explore visible buildup and a distinct discharge, including the candidate stronger chain based on the existing attack. The exact charged damage and chain formula remain open.

Use Tide Anemone and Spore Pod as visual context so the roster feels coherent. Their previously proposed reworks and evolution names are not approved requirements. Optional visual suggestions for them should stay clearly labeled.

## Files and presentation

Save the overview, individual sheets, and concise model notes under `docs/art/turrets/`. Copy generated images to stable project paths. Add an index linking every organism, its concept images, upgrade views and open decisions; show images in the thread so Josh can review them directly. Include a coverage checklist so none of the eight new turrets or their upgrades is missed.

Keep this work to design documents and concept images. Do not implement gameplay, replace live models, commit, or alter running previews/servers as part of this task. Existing research under `docs/research/` is intentionally untracked; preserve it and unrelated work. Report what is complete with direct file links and what still needs visual review. Do not ask for confirmation before beginning the requested art exploration.
