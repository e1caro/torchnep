# Raw map data, kept so the maps can always be rebuilt

These are the seven files that `llavise/tools/map/fetch.py 2026-12-16.0 <folder>` downloaded from Overture Maps
(release 2026-12-16.0, bounding box lon −6.0120…−5.9780, lat 37.3740…37.4060: the old town of Seville, Triana and
the Alameda), gzipped. Overture keeps only its two latest releases online, so this release will disappear from the
network; a later release may change ids and names (see `llavise/tools/map/README.md`).

To use them: gunzip into a folder outside the repository and run `python tools/map/build.py <that folder>` from
`llavise/`. The map helper reported that all thirteen `assets/map/*.json` rebuild byte for byte from these files.

Licence: © OpenStreetMap contributors, Overture Maps Foundation, Open Database License (ODbL) 1.0. The `place` theme
is CDLA-Permissive 2.0. See `llavise/assets/map/LICENSE.md`.
