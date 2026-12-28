# Handover: the project is moving to sessions on the player's own PCs

The player has decided to move all work on Llavisé from this cloud container (4 CPU cores, no graphics card, 16 GB) to Claude Code
sessions running on their two Windows PCs, which have real graphics cards. This container and everything outside the git repository
(the scratchpad, `/home/user/sgossner`, `/home/user/freepats`, Blender, the Python venv) will be gone. Only what is committed in
`/home/user/torchnep` survives. A fresh session there will know nothing of what you know unless you write it down.

## What to do now (about 10 minutes, then hand back)
1. **Start nothing new.** If the piece you are on is minutes from done, finish it. Otherwise stop where the tree is sound.
2. **Leave the game loadable.** Every file under `llavise/` must parse (`chk.sh` prints "modules checked") and the chapters you touched
   must start. A file that is half converted: put back your "before" copy, and save your partial version under
   `/home/user/torchnep/handoff/<stream>/` (outside `llavise/`, so it is not shipped) with the same file name.
3. **Move into the repository whatever a successor needs and cannot regenerate:** your scripts and tools (under `llavise/tools/<area>/`
   if they are part of the project, else `handoff/<stream>/`), design notes, comparison frames worth keeping (a few, under
   `handoff/<stream>/frames/`, JPEG or small PNG, under 3 MB in total). Do not copy downloaded libraries, raw data or renders that a
   script can fetch or rebuild: write the command or URL instead.
4. **Write `/home/user/torchnep/handoff/<stream>/STATUS.md`**, for a successor who starts cold on Windows with a real GPU:
   - the request in the player's own words, and every decision taken since (quote my messages where they changed your brief);
   - what is DONE and how it was verified (and what was never verified: be exact);
   - what is LEFT, in order, with enough detail to continue without rediscovering (files, functions, names, numbers, pitfalls you hit);
   - how to run your tools (they were written for Linux paths under `/tmp/claude-0/s/125024575263/scratchpad/`: say what must change);
   - external things to fetch again, with exact repository names or URLs and licences.
5. No git commands that change anything (no commit, checkout, stash, reset): I commit and push. Then hand back with a five-line report.
