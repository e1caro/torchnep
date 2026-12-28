# How the people in `assets/people/` were built

These are the scripts that turned the Microsoft Rocketbox avatars (MIT licence) into the files the game loads:
high-detail meshes, textures packed as WebP, meshes packed with meshoptimizer, and the rig table `rigs.json`.
They are kept as a record so the cast can be rebuilt; they are not part of the game and are not shipped with it.

`build.mjs` is the entry point. It expects the avatars (the `rocketbox-threejs-high` set) in a folder beside it
and Node with `@gltf-transform/core`, `@gltf-transform/functions`, `meshoptimizer` and `sharp` installed.
The paths at the top of each script point at the folder they were written in; change them before running.
