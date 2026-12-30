# How a new place gets its list (`assets/llano/<place>.bin`)

1. Until it has one, a place is drawn on a phone in the old way: right, but slow. No list is needed on medium or high.
2. Finish the place first: whatever stands still and is built, moved or taken away afterwards makes the list out of date (up to 5 % of the pieces are drawn the old way beside it, more and the whole list is refused, with a line in the console).
3. What a script moves or hides must be loose: a part's child with `userData.dynamic`, a leaf in `w.door`, or a mesh added to `w.root` (`h.dyn` in `llavise/ENGINE.md`), never merged. And triangles the right way round: a one-sided piece that is inside out is not in the list from where it is seen.
4. If rays are cast on what is drawn (`w.keepShapes`, ch12) the place does without a list: stop here.
5. Add the chapter to `all` in `tools/llano.mjs` (two chapters with the same place and variant share one file: one of them is enough).
6. Serve the tree and bake: `BASE=http://127.0.0.1:<port> BLENDER=<folder> node tools/llano.mjs ch10b` (python with numpy, playwright; 3 to 25 minutes, the Alameda an hour, 4 GB). Never the same place in two rows at once.
7. Look at what it says: "from a spot ... at most" should be under 85k triangles, and `prueba.py` gives the part of the picture that is missing from places not looked from (a few in a million; the largest are walls grazed by the camera).
8. Play the chapter through with the test player on low with touch and read `world.llano.lost` at the end: cameras of the story where nobody can walk. Write them as `[[x, y, z], ...]` in `tools/llano/ojos/<place>.json` and bake again. It must end empty.
9. `node tools/llano.mjs --check` must say "up to date" for it, coming straight to the chapter and also from the one before; then compare a few pictures with `?llano=0`: only leaves, flames and people may differ.
10. Commit the `.bin` (it goes to the phone by itself: `wanted()` in `android-llavise/build.py`) and the `ojos` file. On the desktop: `bash C:/Users/javic/Apps/llavise-tools/jobs/mallas/llano5.sh ch10b`, as a job, with the tree served at 8871.
