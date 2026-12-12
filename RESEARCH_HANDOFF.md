# Research thread handoff

Start a separate top-level Neuron thread in this project's root workspace, using Codex / GPT 6.3 Astra with high reasoning effort.

Suggested title: Reefkeeper — 3D web game research, lighting, and planning

## Brief

Read AGENTS.md and README.md first. Research, explore, and plan a beautiful browser-playable 3D underwater tower defense game. The user chose this concept to test the new GPT 6.3 model, likes roguelikes and deck builders, permits Blender for model design, and explicitly emphasized lighting research. Do not implement the game, deploy, publish, or buy assets during this phase.

The working fantasy is protecting a luminous seed in a flooded temple by planting living defenses. Strategic choices gradually transform the arena into a spectacular bioluminescent reef. Explore between-wave cards and replayability without forcing every genre into the first version. Proposed first playable: one arena, three defenses, three enemy types, five waves, and a complete win/lose/restart loop.

## Research questions

1. How are people getting GPT 6.3 Astra to build impressive 3D games? Browse current sources and find concrete examples, available source code, prompts, reference-image practices, asset workflows, iteration methods, and browser verification. Clearly label related-model examples, inference, promotional claims, and gaps in direct evidence.
2. What makes Reefkeeper fun moment to moment? Recommend placement and pathing rules, wave structure, resources, cards/upgrades, enemy roles, feedback, and a manageable scope. Distinguish confirmed requirements from proposed mechanics and optional later features.
3. Which browser rendering/game stack fits best? Compare justified candidates such as Three.js/React Three Fiber and Babylon.js using current primary documentation. Make a recommendation tied to art direction, iteration speed, gameplay complexity, performance, and browser support.
4. How should the underwater LIGHTING work? This is a major workstream. Research light shafts, caustics, depth fog, bioluminescence/emission, bloom, shadows, translucent materials, tonemapping and color grading, baked versus dynamic lighting, and efficient approximations. Explain how they fit together while preserving combat readability. Compare WebGL/WebGPU and browser support, quality tiers, and expected performance costs without claiming measurements that have not been taken. Specify an early lighting study, comparison views, scene composition, and visual/performance acceptance criteria.
5. What is the asset pipeline? Evaluate Blender, procedural geometry, and suitable existing assets. Cover glTF/GLB, materials, animation, optimization, reproducibility, and licensing. Never use, install, execute, or recommend Python, including Blender Python scripts or skill helpers. Consider manual Blender or another supported non-Python approach rather than dropping Blender without investigation.

## Outputs

Save useful, cohesive artifacts under docs/, with direct source links, an explicit distinction between evidence and recommendations, and open decisions. Suggested coverage: game design, lighting/art direction, technical and asset choices, sources, and implementation milestones. Update README links as appropriate.

End with the recommended game loop, rendering and lighting approach, a concrete first milestone, saved artifacts, and material uncertainty. Make routine planning recommendations autonomously, labeling assumptions. Do not launch extra threads or subagents without authorization. For browser work, use Neuron preview tools first according to environment instructions.

## Launch status

The project is registered in Neuron at /Users/joshkennedy/projects/Reefkeeper. The attempted research-thread launch was denied by Neuron's capability check: "Enable peer task tools in both the sending and target projects." A subsequent thread-list check confirmed that no thread was created. The user needs to enable that setting in the originating scratch project and Reefkeeper before the launch can proceed.
