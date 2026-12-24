# Redirect for the old `-new` address

`deploy.yml` publishes **only this folder** to this repo's own GitHub Pages site
(`maryamjaberi.github.io/Language-Learning-Party-Game-new/`). Every page there,
including unknown paths (via `404.html`), sends the visitor to the canonical game at
`maryamjaberi.github.io/Language-Learning-Party-Game/`, keeping the rest of the path,
the query and the hash.

The game itself is built and published at the canonical address by the site repo's
`tools/sync.sh` (`MaryamJaberi.github.io`). The Android app (release v1.2.13) already
opens the canonical address, so no new Android release is needed.

---

## Automatic sync to `MaryamJaberi.github.io` (1-time setup)

`deploy.yml` now includes a `sync-canonical-site` job that automatically sends a
`repository_dispatch` event (`event_type: sync-project`) to
`MaryamJaberi/MaryamJaberi.github.io` on every push to `main`.

If the secret is missing, the job only prints a notice and the site is still updated by its scheduled sync. To activate it for this repo (and any other project repo):

1. Create a Fine-Grained Personal Access Token in GitHub with **Contents: Read & write**
   (or classic `repo` scope) on `MaryamJaberi/MaryamJaberi.github.io`.
2. Add it as an Actions secret named `SITE_SYNC_TOKEN` in this repo
   (**Settings → Secrets and variables → Actions → New repository secret**).
3. Done: `.github/workflows/auto-sync.yml` already exists in `MaryamJaberi/MaryamJaberi.github.io`. For another site repo it looks like this:

```yaml
name: Auto-sync projects

on:
  repository_dispatch:
    types: [sync-project]
  workflow_dispatch:

permissions:
  contents: write

concurrency:
  group: site-sync
  cancel-in-progress: false

jobs:
  sync:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Run sync script
        run: bash tools/sync.sh
      - name: Commit and push if changed
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add -A
          if ! git diff --cached --quiet; then
            git commit -m "chore: auto-sync from ${{ github.event.client_payload.repo || 'manual' }}"
            git push
          fi
```
