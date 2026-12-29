
$("#c").addEventListener("wheel", (e) => { if (view !== "world") return; wheel += e.deltaY + e.deltaX; if (Math.abs(wheel) > 90 && Math.abs(target - shown) < 0.12) { const n = target + Math.sign(wheel); wheel = 0; if (KEYS[n]) goTo(KEYS[n]); } }, { passive: true });
{ const c = $("#c"); let d = null; c.onpointerdown = (e) => (d = e.clientX); c.onpointerup = (e) => { if (d !== null && Math.abs(e.clientX - d) > 45 && view === "world") { const n = target + (e.clientX < d ? 1 : -1); if (KEYS[n]) goTo(KEYS[n]); } d = null; }; }
