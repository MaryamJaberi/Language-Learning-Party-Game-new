# Redirect for the old `-new` address

`deploy.yml` publishes **only this folder** to this repo's own GitHub Pages site
(`maryamjaberi.github.io/Language-Learning-Party-Game-new/`). Every page there,
including unknown paths (via `404.html`), sends the visitor to the canonical game at
`maryamjaberi.github.io/Language-Learning-Party-Game/`, keeping the rest of the path,
the query and the hash.

The game itself is built and published at the canonical address by the site repo's
`tools/sync.sh` (`MaryamJaberi.github.io`). The Android app (release v1.2.13) already
opens the canonical address, so no new Android release is needed.
