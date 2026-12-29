# Checks of the faults stream

They need `playwright` and a server of the game (`node serve.mjs <folder> 8812`). Each file says on its first line how it is called.

- `arreglos_run.mjs`: any list of pages with a condition, pictures and a result. `arreglos_bot.mjs`: the test player.
- `arreglos_planos2.mjs`: every shot of every talk, drawn when it is set, with how much of it is something close to the lens.
- `arreglos_frame.mjs`: the talk camera from twelve places round a person. `arreglos_cam.mjs`: the following camera, old against new.
- `arreglos_ab.mjs`: two ways of drawing in one page, in turns, so that a busy computer weighs on both alike.
- `arreglos_perf.mjs`, `arreglos_prof.mjs`: cost of a frame by parts, and a profile of the real loop.
- `arreglos_mem.mjs`, `arreglos_gpumem.mjs`: memory of the browser through several levels, and what the graphics card holds.
