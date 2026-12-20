# FantomX Avatar Studio

Static avatar editor for the /avatars/ directory of a Cloudflare Pages website.

## Deploy
1. Extract the ZIP.
2. Copy the included avatars directory to your FantomX website repository root.
3. Commit and push, then open https://fantomx.pages.dev/avatars/ after Pages completes its deployment.

No build command, server, database, environment variables or external CDN are required. The URLs are relative to the avatars directory. For local testing, run `python3 -m http.server 8000` from the parent directory then open http://localhost:8000/avatars/. Opening index.html directly through file:// is not supported because the browser must load the frame metadata.

## Features
- Scrollable selection of complete heads, outfits, arms, legs and individual facial/clothing parts.
- Live layer composition with skin and hair colors, pose presets, weapon selection, position adjustments, flip and zoom.
- Transparent PNG downloads at 512, 1024, 2048 or 4096 square pixels.
- JSON presets, undo/redo, randomize, automatic local saves.
- Scoped service worker caches the essential app files for offline use after the first successful visit over HTTPS.

## Asset notes
Both source PNGs and plists were supplied by the user and are included unchanged. The generated frames.json maps the source frame data for use in HTML canvas. Pose pivots and part placements are independently implemented approximations, not extracted native animation transforms. Complete sprites retain their original baked appearance; use custom parts to change the face and clothing separately. The editor is standalone and does not connect to game accounts or alter game data.

## Validation
JavaScript syntax and sprite decoding/rendering were tested directly; browser UI behavior, service-worker behavior and live Cloudflare deployment have not yet been tested.
