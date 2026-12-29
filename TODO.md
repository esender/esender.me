# To do

- [ ] **The scene stretches and squeezes between Home and a page** (seen on
      2026-12-29, after `504bb6e`). Probable cause, not confirmed: while the stage
      folds, `drawSky` in `src/scene/render.ts` stretches the old sky image to the new
      height, because repainting the sky in every frame is slow. Idea: keep the sky at
      its own size and only move it, then check the frames in both directions.
      Marat's idea: zoom instead of stretching. On a page the camera zooms out a
      little, so that the hiker fits into the strip, and it zooms in again while the
      canvas grows on the way back.
