# To do

- [x] **The scene stretched between Home and a page.** Cause: `drawSky` stretched the
      old sky image while the stage folded. Now the sky is painted for each frame, and
      the camera zooms out on a page and in again on Home (`src/scene/camera.ts`).
- [x] **It still rippled.** Cause: during that zoom an art pixel was 1.5 to 2 CSS pixels
      wide, so some pixels were wider than others. The zoom is gone: CSS moves the
      stage up (`src/scripts/fold.ts`), and the picture stays the same.
