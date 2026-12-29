import { type Context, penOn } from "@scene/pixels";

export const HIKER_BOX = { width: 70, height: 60, footX: 35, footY: 56 };

/** Draws the hiker with their feet at `footX`, `footY`; `step` -1 stands. */
export function hiker(ctx: Context, step: number, facingLeft: boolean) {
  ctx.save();
  ctx.translate(HIKER_BOX.footX, HIKER_BOX.footY);
  if (facingLeft) ctx.scale(-1, 1);
  const pen = penOn(ctx);
  const stride = step < 0 ? 0 : [5, 2, -5, -2][step & 3];
  const bob = step < 0 ? 0 : step & 1;

  // Legs
  const legs = [
    { reach: -stride, trousers: "#1d2850", boot: "#2a1c28" },
    { reach: stride, trousers: "#33457c", boot: "#5b3a36" },
  ];
  for (const { reach, trousers, boot } of legs) {
    for (let i = 0; i < 13; i++) {
      pen(trousers, -2 + (reach * i) / 13, -14 + i, 4);
    }
    pen(boot, -2 + reach, -2, 6, 3);
  }

  // Jacket
  pen("#96213e", -5, -29 - bob, 10, 16);
  pen("#c4254f", -3, -29 - bob, 8, 16);
  pen("#e8557a", 2, -29 - bob, 3, 12);
  pen("#8f1a3a", -5, -15 - bob, 10);

  // Backpack with a rolled mat
  pen("#9a6414", -12, -31 - bob, 7, 17);
  pen("#d1962a", -12, -31 - bob, 6, 13);
  pen("#f7cb5a", -11, -30 - bob, 4, 3);
  pen("#7fa3a6", -12, -34 - bob, 8, 3);
  pen("#a5b8bb", -12, -34 - bob, 8);

  // Arm
  pen("#7a1f3a", -1 + stride * 0.5, -26 - bob, 3, 9);
  pen("#f6caa0", -1 + stride * 0.7, -18 - bob, 3, 2);

  // Head and hat
  pen("#e0a87c", -3, -37 - bob, 7, 8);
  pen("#f6caa0", -1, -37 - bob, 6, 7);
  pen("#1c2a4a", 3, -35 - bob, 1, 2);
  pen("#2b3f7a", -4, -41 - bob, 9, 5);
  pen("#4660a8", -2, -41 - bob, 6, 2);
  pen("#ffffff", -4, -37 - bob, 9);
  pen("#ffffff", 0, -43 - bob, 2, 2);
  ctx.restore();
}
