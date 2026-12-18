# Jellico

A landing page for one AI agent made of jelly, who turns into whoever you need. A concept design.
© 2026 7frames_aryan. All rights reserved. The code is public to look at and learn from only: no commercial use, no copying, no reuse. See [LICENSE](LICENSE).

    npm install
    npm run dev      # http://localhost:5173
    npm run build    # puts the finished site in dist/

- `src/content/` has all the words and roles, `src/sections/` has one component per part of the page.
- `src/jellico/` is the React side of him, `src/jelly/` draws and moves him.
- How fast he swaps: `STAY` in `src/jellico/useRoles.ts` (seconds per agent) and `TEMPO` in `src/jellico/useStage.ts` (how slow each change is).
- PCs without a graphics card get a lighter version made of pictures. Add `?light` to the address to see it. After changing a shape or a flavour, make the pictures again: see `tools/pictures.mjs`.
