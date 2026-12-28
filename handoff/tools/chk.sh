#!/bin/bash
# Parse every game script as an ES module (node --check alone lets some errors through).
cd /home/user/torchnep/llavise && for f in js/*.js js/chapters/*.js js/districts/*.js js/codex/*.js; do node --input-type=module --check < "$f" 2>/dev/null || echo "BROKEN $f"; done; echo "modules checked"
