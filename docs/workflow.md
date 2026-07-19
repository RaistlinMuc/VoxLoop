# The Agent-Loop Workflow

How to produce curated voxel models with an agent (LLM) and a human curator.

## Roles

- **Agent**: writes model code (the DSL), runs the tools, inspects renders, iterates.
- **Machine**: validates automatically, renders headlessly.
- **Human**: taste gate. Says only "good" or "rework: <reason>".

## The loop

1. **Brief the agent** with a reference (image or description + constraints: size, materials, required anchors).
2. Agent writes/extends the model in `examples/`.
3. `npm run render -- <name>` — the validator runs first. **Any problem aborts with exact coordinates.** The agent fixes and re-runs.
4. The agent inspects the 8 views (bow/stern/port/starboard/top/close/waterline/bilge-light) and improves proportions, details, colors.
5. Repeat until the agent is satisfied, then `npm run turntable -- <name>` for the showcase GIF.
6. **Human reviews** the GIF. "Good" → merge. "Rework" → back to step 4 with the human's note as the new brief.

## Why this works

- **Agents iterate better with concrete feedback.** "5 voxels floating at (4,9,2) LEAVES" is actionable; "looks wrong" is not.
- **Renders are the ground truth**, not the code. The agent sees what it actually built.
- **Quality gates are objective.** Watertightness, connectivity, symmetry — no human time spent on mechanical bugs; the human only spends taste.

## Hard-won rules (encoded in the tools)

- The hull's **outer ring per station must always close** — fractional widths otherwise create wall-less stations (leaks).
- **Diagonal features must be L-thickened** (palm fronds, bowsprits) or they float.
- **Sails and decorations never overwrite MAST/CORE voxels** — check before writing.
- If you can't see it in the render, it probably isn't right.

## Conventions

- Bow at **high x**, stern at **low x** (call `mirrorX()` last if you built it the other way).
- People walk along **local +z**; ships sail along **local +x**.
- Ships: `voxelSize 0.5` m, register masts with `b.mast(...)`, cannons with `anchor('cannon', …)` (symmetric!).
