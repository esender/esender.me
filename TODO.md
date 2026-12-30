# To do

- [x] **The scene stretched between Home and a page.** Cause: `drawSky` stretched the
      old sky image while the stage folded. Now the sky is painted for each frame, and
      the camera zooms out on a page and in again on Home (`src/scene/camera.ts`).
- [x] **It still rippled.** Cause: during that zoom an art pixel was 1.5 to 2 CSS pixels
      wide with hard edges, so some pixels were wider than others. Now the browser gets a
      larger picture on the way and makes it smaller smoothly (`#present` in scene.ts).
