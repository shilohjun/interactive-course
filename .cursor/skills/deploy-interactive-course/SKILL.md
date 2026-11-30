---
name: Deploy interactive course
description: >-
  Use when updating the interactive-course local preview and/or the live /course
  site to a requested git commit, or when asked to ship, publish, redeploy, or
  sync the course after a merge.
---
# Deploy the interactive course

Use this recipe when the user asks to update the live course site, the local preview, or both, to a specific commit (usually current `master` after a merge). Do the work on the submitter's Windows computer. Never write passwords, API keys, SSH private keys, or key paths into the repo, the build, the handoff, or chat.

## 1. Check what to ship

- Confirm the target commit on the GitHub repo (`master` unless the user named another ref).
- Work in the existing workspace `D:\\interactive-course` on the submitter's Windows machine. The assistant's own computer cannot SSH to the course server.
- Default is both: local preview at `http://localhost:5174/course/` and live `http://101.33.230.189/course/`. Skip one only if the user said so.
- Do not set up HTTPS unless the user explicitly asks. The public URL stays `http://`.
- Do not commit or push unless the user explicitly asked. The root `HANDOFF.md` is gitignored; leave it local. Never commit videos, `.env` files, API keys, or SSH keys.
- Leave other preview worktrees alone unless asked. Do not copy unofficial highlight or caption fixtures into `master` or the live tree.

## 2. Update the local workspace

- If tracked files such as `docs/one-pager.md` are dirty, do not overwrite a newer `master` copy with an older local draft. Stash or copy the draft aside, then fast-forward. Do not pop a stash over a newer official one-pager.
- Preserve the local gitignored `HANDOFF.md`.
- Fetch and fast-forward (or check out) the target commit. The working tree should match that commit except for gitignored files.
- Restart the master Vite dev server on port 5174 from `D:\\interactive-course`. On this Windows machine:
  - Start it with `npm.cmd run dev` (not a bare `npm` via `Start-Process`; npm is a `.cmd` shim and that launch can fail).
  - Set `TEMP` and `TMP` to `D:\\ic-tmp` (or another directory on `D:`). The C: drive is too full; do not write build output or npm cache there.
  - Vite often binds `[::1]`, so `http://localhost:5174/course/` works and `http://127.0.0.1:5174/course/` may not.
- Stop extra preview ports only when the user asked (for example a layout preview after it has been merged). Do not stop an unofficial highlight preview unless asked.

## 3. Build the release

- Build from the target commit in `D:\\interactive-course`, with `TEMP` and `TMP` on `D:\\ic-tmp`.
- The Vite `base` is `/course/`.
- Do not run the media-fetch script just to deploy if the lecture videos are already present and their hashes match. Do not re-commit those files.
- Do not use `deploy/deploy.sh` as-is on this Windows machine: it assumes `npm ci`, a media fetch, and `rsync --delete`, which can delete live videos or fill C:.

## 4. Deploy to the live server

- SSH as `ubuntu` to `101.33.230.189` from the Windows machine, using a key already on that machine, in BatchMode. If the default identity fails, use the existing key already used for this host. Never print, copy, or write the private key or its path. Never use or ask for the server password.
- Live layout:
  - Nginx serves `/course` to `127.0.0.1:5174`.
  - `course.service` runs `deploy/server.mjs` with `DynamicUser` and `ReadOnlyPaths` on `/opt/interactive-course/current`.
  - Releases live at `/opt/interactive-course/releases/<full-sha>/`.
  - `current/` must remain a real directory, not a symlink (a symlink breaks `ReadOnlyPaths`).
- The same server hosts other sites. Only update `/opt/interactive-course/` and the already-added `/course` Nginx locations. Do not change the site root `/`, other units, or their environment files. Do not restart nginx or other units unless the user asked for a config change.
- Safer update:
  1. On the server, copy the previous release directory to `/opt/interactive-course/releases/<new-sha>/` so the existing lecture videos are kept.
  2. Upload only the new non-media `dist` plus `deploy/server.mjs` (Windows often has no `rsync`; `tar | ssh` is fine).
  3. Sync that tree into `current/` without deleting the videos. Never run a `--delete` sync into `current/` unless both lecture mp4s are already in the new tree.
  4. Run `sudo systemctl restart course` only. Confirm `course.service` and nginx stay active.
- Do not re-upload the lecture videos when they are already on the server at the expected sizes.

## 5. Verify

Check immediately after deploy, and report times in Asia/Shanghai:

- `http://101.33.230.189/course/` returns 200.
- The HTML references the new hashed JS and CSS under `/course/assets/`, not the previous build's filenames. Those new assets also return 200.
- `http://101.33.230.189/course/media/lecture-10.mp4` supports Range (206), with a `Content-Range` whose total size matches the known lecture file.
- `http://101.33.230.189/` still returns 200.
- The live sha is visible as the new release directory. `current/` is still a real directory.
- Node on `:5174` may 404 `/course/media/...` while Nginx serves the media with Range; that is expected.
- If the user will check the UI, a hard refresh may be needed to drop a cached old bundle. Official lectures still have no region catalogs unless a later pack added real highlights, so the Highlights toggle may not draw boxes.

## 6. Update the local handoff, then stop

- Update the gitignored `D:\\interactive-course\\HANDOFF.md` so the live sha, deploy time, and new JS/CSS asset names are current. Do not commit it.
- Do not commit or push. Leave other sites, HTTPS, and unrelated previews as they were.
- Done when the requested targets (local `5174` and/or live `/course`) are on the target commit, media still plays, the site at `/` still responds, and the local HANDOFF records the new live assets.
