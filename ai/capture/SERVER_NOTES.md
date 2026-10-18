# BeanChilling Collection: server notes

Operating notes for whoever maintains the leaf photo tool on the home server. The coordinator may be in the field,
on a phone, over Remote Desktop: keep answers short, act carefully, and say exactly what was changed.

## What it is

A data-collection tool for the capstone's leaf classifier (Arabica vs Robusta), NOT part of the BeanChilling
app. Teammates' phones open it as an installed web app, check each leaf photo on the phone, and upload the
originals here. Several phones shoot the same leaf in turn ("leaf numbers line up across phones"). The vivo
phone is kept for the classifier's final test: its photos must never go on Arabica/Robusta trees.

It is separate from the BeanChilling backend: its own server (port 8766) and its own Cloudflare quick tunnel.

## Where things are (C:\BeanChilling\leaf_capture\)

- `capture\capture_server.py`: the server (Flask). Scheduled task `LeafCapture Server`.
- `capture\capture_tunnel.py` via `run_tunnel.cmd`: the tunnel; publishes the link to the team Gist
  (file `bc-collection-tunnel.json`) and `PUBLIC_URL.txt`. Scheduled task `LeafCapture Tunnel`, log `tunnel.log`.
- `capture\checker\`: the app itself (index.html, sw.js, detector model, icons).
- `capture\config.json` (optional): app settings, see "Switches". No restart needed after editing it.
- `capture\check_uploads.py`: report on what phones actually uploaded (camera info, date taken, resolution).
- Photos: `capture_round2\<YYYY-MM-DD>\<Name (Phone)>\<Arabica|Robusta|Unlabelled>\Tree <n>\`
  + `capture_round2\upload_log.csv` (every upload / move / delete; it IS the record, the team view replays it).
- Deleted / replaced photos: `capture_round2_deleted\...` (nothing is ever erased). Previews: `capture_round2_thumbs\`.
- Practice spaces: `capture_practice\<code>\` (photos\, retakes\, thumbs\, deleted\, own upload_log.csv). Any code
  that is NOT the team code gets its own folder here (a typo, a joke, "practice"). Never part of the real data, never
  read by the training scripts. Don't move photos from here into `capture_round2\` unless the coordinator asks.
  Capped (anyone with the link can type any code): at most 20 practice codes and 500 MB for all of them together
  (`PRACTICE_MAX_SPACES` / `PRACTICE_MAX_BYTES` in capture_server.py); beyond that uploads are refused with
  "practice storage is full" / "too many practice codes". To free it, the coordinator may ask to MOVE
  `capture_practice\` aside (e.g. `capture_practice_old_<date>\`); report its size whenever asked.
- Backup of the previous version: `capture_backup_2026-10-08\`.

## Rules

1. Never touch the BeanChilling backend, its tunnel, its tasks, or any `.env` file. Never print the Gist token.
2. Never delete or rename photos, and never edit `capture_round2\` or the log by hand: the app's Move / Delete
   (or the server's /api/move, /api/delete) keep files and log in step. To set something aside, MOVE it out of
   `capture_round2\` into a clearly named folder next to it and tell the coordinator.
3. Don't restart the tunnel during a shoot unless it is dead: the link changes. Installed apps find the new link
   by themselves (Gist); only phones that never opened the app need the new link (`PUBLIC_URL.txt`).
4. No code changes unless the coordinator explicitly asks. If one is unavoidable: copy the file to `<name>.bak-<date>`
   first, keep the change minimal, and restart only `LeafCapture Server`.
5. Log EVERY change you make (settings, restarts, moves, code) in `C:\BeanChilling\leaf_capture\CHANGES_ON_SERVER.md`
   (date/time, what, why, files). The laptop holds the master copy of this tool and will be synced from that log.

## Common tasks

**What did a phone actually upload?** (e.g. the iPhone test on tree U99)
`python capture\check_uploads.py --day <YYYY-MM-DD> --tree U99` from `C:\BeanChilling\leaf_capture`.
Per photo: uploader, leaf, camera name, date taken, resolution, type, size, and OK / PROBLEM.
Deleted photos are included. Paste the full output to the coordinator.

**Reading the iPhone test result**
- Gallery photos show `NO CAMERA INFO` (or a tester's gallery pick was refused with "No camera information"):
  Safari strips it. Turn the switch to `warn` (below). Tell the coordinator.
- Camera shots show `NO CAMERA INFO`: nothing to switch (camera shots are always allowed; the training script
  falls back to the phone name in the upload folder). Tell the coordinator.
- `small (< 2000 px)` or `not JPEG`: don't change anything; tell the coordinator (it affects the dataset, the coordinator decides).
- Everything `OK`: nothing to do.

**Switches** (`capture\config.json`, plain JSON; delete the file to go back to the defaults)
- `{"gallery_without_camera_info": "warn"}`: a gallery photo without camera info gets "Keep anyway" instead of
  being blocked. Default `"block"`. Phones pick it up the next time the app is opened.
- `{"discovery": "off"}`: phones of THIS server never follow the team Gist to another address. Set it on a test copy,
  otherwise a test phone whose server is down moves itself to the live server for good.
- `{"label": "TEST COPY"}`: shown in yellow under the app's title (and in the tab title), so nobody shoots real data
  on a test copy.
- Check it: `https://<link>/api/config`.

**Team progress** (team code = the one the `LeafCapture Server` task passes as `--code`)
- `https://<link>/api/days?code=<team code>`: per day, photos / trees / phones.
- `https://<link>/api/tree?code=<team code>&day=<YYYY-MM-DD>&tree=A3`: who has which leaf of a tree.

**Server not answering** (`https://<link>/api/ping` should return `{"app":"bc-collection","ok":true}`)
- Restart only the `LeafCapture Server` task. Photos taken meanwhile wait on the phones and upload by themselves.
- If the link itself is dead (Cloudflare error even though the server runs locally on 8766): restart
  `LeafCapture Tunnel`, then give the coordinator the new link from `PUBLIC_URL.txt`.

## How the app behaves (for answering questions)

- Each photo is checked on the phone (blur, light, leaf found, leaf not touching the edge). Bad ones show
  "Retake this leaf"; "Keep anyway" uploads it anyway (logged as KEPT ANYWAY).
- Guards on the photo's own camera info: a vivo photo on an Arabica/Robusta tree is blocked; a gallery photo from
  another day or another phone gets a warning (Keep anyway possible); a gallery photo with no camera info is
  blocked unless the switch says "warn".
- Days: every photo belongs to the day it was taken into the app; leaf numbers count per day and tree; earlier
  days are view only on the phones.
- The phone's own list follows the server: a photo removed here disappears from that phone's list.
- Team code: the team code files into `capture_round2\`; any other code is a practice space (see above). Setup warns
  the phone that a code is not the team code, and the app shows an orange PRACTICE bar. Each photo keeps the code it
  was taken under, so fixing the code later never sends practice photos into the real data.
- Header colour: green = the phone reaches this server; brown + "Offline" = it doesn't (no signal, or this server /
  its tunnel is down). If every phone turns brown at once, check `/api/ping` and the two LeafCapture tasks.
- Photos not yet uploaded live only inside the app on that phone (not in its gallery). The yellow bar shows how many;
  its "Save copies" button saves them onto the phone as a backup. Photos upload only while the app is open.
- A yellow "Browser tab" bar means the phone is not using the installed app; tell them to install it (the bar explains how).
- Tapping the tree number lets them type a tree number (no need to step with - / +).
- Select mode (long-press a leaf in the phone's list): a photographer can shift their own leaf numbers by one, move
  several photos to another tree, save or delete several at once. Moves go through `/api/batch`: all checked first,
  then applied together or not at all; a target leaf holding one of their photos that isn't moving refuses the batch.
  Logged as MOVED + OK rows with "(batch)" in the reasons.
- Delete never erases: the photo moves to `capture_round2_deleted\` and the log gets a DELETED row.
