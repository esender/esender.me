# To do

- [x] **The scene stretched between Home and a page.** Cause: `drawSky` stretched the
      old sky image while the stage folded. Now the sky is painted for each frame, and
      the camera zooms out on a page and in again on Home (`src/scene/camera.ts`).
