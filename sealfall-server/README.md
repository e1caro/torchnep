# Sealfall online server

Accounts, friends and online duels for the Sealfall card game (`../sealfall`). One file, Python standard library
only: `sealfall_server.py`. Data: one SQLite file in the data folder.

    python sealfall_server.py --data DATA_FOLDER --port 8796      run it on this PC
    python test_server.py                                         44 checks with throwaway accounts
    python deploy/deploy.py --check                               look at the Hetzner server, change nothing
    python deploy/deploy.py                                       install or update it there
    python deploy/deploy.py --status | --remove

What it keeps: name, password (only as a salted scrypt hash), wins and losses, friends, and the move list of
each duel. No e-mail, no card collections. Sign-in gives the phone a random token; the server stores only its hash.
Limits: sign-up 6 per hour and sign-in 30 per ten minutes per connection, 12 sign-in tries per name per ten
minutes, messages of at most 16 KB, 100 friends.

The game's side of it and the limits of this design are described in `../sealfall/README.md` under *Online play*.
