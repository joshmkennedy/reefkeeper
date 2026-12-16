# Project instructions

Never use, install, execute, or recommend Python. This includes temporary scripts, local servers, tooling, and skill helpers. Use JavaScript/TypeScript, Node.js, Bun, or shell instead. If a skill requires Python, use another approach.

Always use braces and a multiline block for conditional returns. Never write `if (condition) return expression;`.

Use blank lines to separate distinct ideas or logical steps in code when it improves readability.

Reefkeeper must be playable in a web browser. Read README.md for the concept and current scope. Distinguish confirmed requirements from proposed design choices.

Start with the [developer handbook](docs/handbook.md) for the player goals, design decisions and evidence behind them. Use [expedition rules](docs/expedition-rules.md) for live behavior and [architecture](docs/architecture.md) to trace changes through saves, combat, rendering and tests.

Choose a check from [tooling](docs/tooling.md). Start balance comparisons without Catalysts, keep matched conditions and review changes before replacing references. For rendering, input, save or map changes, consult [performance history](docs/performance.md). For model and lighting work, revisit [turret materials](docs/art/turrets/materials.md).

For new or revised screens, see [the desktop UI review guide](docs/ui-review.md) for visual references and reproducible captures. When asked to run the council, send judges only the [blind brief](docs/ui-judge-brief.md), current screenshots and score-free review context. Keep the coordinator's scoring rules private.

When tuning reefs or running balance experiments, keep base swim speed fixed by species and variant across all reefs, waves and lanes. Use route geometry, enemy counts, composition and lane assignments to adjust reef difficulty. See [base swim speed](docs/enemy-attributes.md#base-swim-speed).
