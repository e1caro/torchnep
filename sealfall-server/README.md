# Sealfall online server

Accounts, friends and online duels for the Sealfall card game (`../sealfall`). One file, Python standard library
only: `sealfall_server.py`. Data: one SQLite file in the data folder.

    python sealfall_server.py --data DATA_FOLDER --port 8796      run it on this PC
    python test_server.py                                         56 checks with throwaway accounts
    python deploy/deploy.py --check                               look at the Hetzner server, change nothing
    python deploy/deploy.py                                       first install there (adds its address to Caddy)
    python deploy/deploy.py --update                              new program version only (Caddy not touched)
    python deploy/deploy.py --status | --remove

What it keeps: name, password (only as a salted scrypt hash), wins and losses, friends, and the move list of
each duel. No e-mail, no card collections. Sign-in gives the phone a random token; the server stores only its hash.
Limits: sign-up 6 per hour and sign-in 30 per ten minutes per connection, 12 sign-in tries per name per ten
minutes, messages of at most 16 KB, 100 friends.

Turn clock: every move gets the server's time (`ts`). Each phone reports whose decision is next and until when
(`at`). When both reports agree and no move arrives within `--grace` seconds after the deadline (default 6;
`--grace-long`, default 25, when only the waiting phone reported), the server adds a pass for that player.
Three passes or run-outs in a row end the duel (`timeout`). Reports that disagree end it without a winner. The
clock is off in a duel with a phone that runs an older game version. Best of 3: `challenge`, `reply` and `queue` may carry `bo: 3` and a `side` list of up to 12 card ids (game version 3 and later); the queue pairs equal formats only, and the swaps between games are moves of kind `side`. Rival queue: `queue` / `unqueue`; two
waiting players are paired with the same duel set-up a challenge uses.

The game's side of it and the limits of this design are described in `../sealfall/README.md` under *Online play*.
