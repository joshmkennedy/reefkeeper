# Building a 3D game with GPT-6.3 Astra

Research reviewed December 12, 2026. For Reefkeeper, start with the moment a player plants one organism and sees it intercept an enemy. Judge that moment from the camera the player will actually use. The examples below explain where this recommendation comes from. They do not establish the time or hardware needed for Reefkeeper.

## Direct GPT-6.3 Astra examples

| Example | What the source shows | Limits |
| --- | --- | --- |
| [SkyGlide](https://github.com/Joji228/SkyGlide) · [browser build](https://joji228.github.io/SkyGlide/) | A wingsuit game using TypeScript, Vite and Three.js. Its [entry point](https://github.com/Joji228/SkyGlide/blob/main/src/main.ts) imports the same simulation used by its [balance checks](https://github.com/Joji228/SkyGlide/blob/main/tests/balance.mjs). Those vary flight inputs and gear. [Browser checks](https://github.com/Joji228/SkyGlide/blob/main/tests/browser.mjs) exercise keyboard input and capture runtime errors. The [playtest report](https://github.com/Joji228/SkyGlide/blob/main/docs/playtest.md) separates scripted outcomes, emulated touch and graphics measurements. | The author attributes the project to Astra. The code supports the testing approach. It cannot establish model provenance, human effort or how well first-time players do. |
| [Abyss](https://developers.openai.com/showcase/abyss) | OpenAI’s reef showcase begins with one jellyfish. The early prompt asks for a “real-time procedural 3D model with physically simulated motion.” Further passes connect habitats, add responses to movement and give animals different ways to swim. | A curated sequence of prompts. The showcase provides no full development log or frame timings. Use it for animation direction. |
| [The Bell Pond](https://developers.openai.com/showcase/the-bell-pond) | OpenAI describes a mirror puzzle, then a top-down pond with three puzzles, lighting refinements, difficulty tuning and a single drag gesture for aiming. | A promotional example of sequencing design work. The page does not document a Three.js implementation. |
| [CmdBench island](https://cmdbench.com/worlds/models/gpt-6-3-astra/) · [result](https://cmdbench.com/worlds/gpt-6-3-astra-same-picture/gpt-6-3-astra-xhigh/) | Codex received a reference PNG and a common prompt to create a Three.js scene. The operator reports one run with no manual edits or browser access during generation. | A useful image-to-scene experiment. No gameplay checks, quality score or evidence of repeatability. |

I reviewed the linked material and source excerpts. I did not independently play or benchmark these third-party builds.

## Related examples from GPT-6 Astra

[Void Explorer](https://developers.openai.com/showcase/void-explorer) used the earlier model. Its [developer’s account](https://developers.openai.com/blog/how-to-build-games-with-astra) describes collecting concept images for specific stages of a flight. Separate views clarified the ship’s wing silhouette before Blender modeling and export. The environment was largely procedural. Named test scenes made screenshots repeatable, while trips using actual controls caught transition problems.

[Abyssal](https://developers.openai.com/showcase/abyssal-bioluminescent-ecosystem) publishes a detailed prompt for a procedural WebGL habitat. Its most useful direction for this game is giving different organisms independent pulse rhythms. Keep ambient movement quiet enough that a synchronized flash still means something during an attack.

## Proposed Reefkeeper prompts

Use these as separate passes. The mechanics remain design choices.

1. **Establish the view.** “Frame the seed, one bend in the path and a planting spot together. Use a warm seed against cool stone. Show the default view and a quarter turn with the game controls visible. Preserve the route at both angles.”
2. **Test a choice.** “Replay the same wave with the same budget. Move the same coral from the approach to the bend. Compare time in range, enemies through and seed health. Show the first moment the results diverge.”
3. **Review the busiest moment.** “Match the earlier camera and viewport. Compare the empty reef with the densest fight. If a glow hides an enemy or a planting cue, change one effect and repeat the comparison. Check motion in real time.”

Keep reference frames for both the planning view and a crowded wave. For a future hand-modeled organism, compare top and side silhouettes with the procedural version at gameplay size before spending time on surface detail. Whether that improves recognition enough to justify a new asset remains open.

For each browser pass, record the viewport, quality setting and wave. Check that orbiting leaves the resource count unchanged, planting spends once, a defeated enemy cannot damage the seed, and restarting clears previous attacks. Use the real controls to reach a reward, loss and victory. Keep the results separate from simulation tests and ask a new player what they expected their first plant to do.
