import { berlinSeason, formatHour } from "@scene/clock";
import type { Conditions } from "@scene/conditions";
import type { Season } from "@scene/types";

function find<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

/** The season and time menus. */
export function setUpControls(
  conditions: Conditions,
  onSeasonChange: () => void
) {
  const root = find<HTMLElement>(document, "#controls");
  const menus = [...root.querySelectorAll<HTMLElement>("[data-menu]")];
  const timeButton = find<HTMLElement>(root, "#time > button");
  const seasonButton = find<HTMLElement>(root, "#season > button");
  const slider = find<HTMLInputElement>(root, "#time input");
  const nowIcon = find<HTMLElement>(root, "[data-season-now]");
  let shownTime = "";
  let shownSeason = "";

  const buttonOf = (menu: HTMLElement) => find<HTMLElement>(menu, "button");
  const isOpen = (menu: HTMLElement) =>
    buttonOf(menu).getAttribute("aria-expanded") === "true";

  /** Opens one menu and closes the other; `null` closes both. */
  function openMenu(opened: HTMLElement | null) {
    for (const menu of menus) {
      const open = menu === opened;
      buttonOf(menu).setAttribute("aria-expanded", String(open));
      find<HTMLElement>(menu, ".panel:not(button)").hidden = !open;
    }
  }

  const press = (selector: string, pressed: boolean) =>
    find(root, selector).setAttribute("aria-pressed", String(pressed));
  const iconOf = (season: Season) =>
    find(root, `[data-season="${season}"] svg`).outerHTML;

  /** Shows the current conditions; cheap enough to call for every frame. */
  function refresh() {
    const time = formatHour(conditions.hour);
    if (time !== shownTime) {
      shownTime = time;
      timeButton.textContent = time;
      timeButton.setAttribute("aria-label", `Time of day: ${time}. Change`);
      slider.value = String(Math.round(conditions.hour * 60) % 1440);
      slider.setAttribute("aria-valuetext", time);
    }
    const { season } = conditions;
    if (season !== shownSeason) {
      shownSeason = season;
      seasonButton.innerHTML = iconOf(season);
      seasonButton.setAttribute("aria-label", `Season: ${season}. Change`);
      nowIcon.innerHTML = iconOf(berlinSeason());
      onSeasonChange();
    }
  }

  function refreshChoices() {
    const { chosenHour, chosenSeason, playing, rain } = conditions;
    press('[data-time="now"]', chosenHour === null);
    press('[data-time="play"]', playing);
    press('[data-time="rain"]', rain);
    for (const button of root.querySelectorAll<HTMLElement>("[data-season]")) {
      const pressed = button.dataset.season === (chosenSeason ?? "");
      button.setAttribute("aria-pressed", String(pressed));
    }
    refresh();
  }

  slider.addEventListener("input", () => {
    conditions.chosenHour = Number(slider.value) / 60;
    conditions.playing = false;
    conditions.save();
    refreshChoices();
  });

  root.addEventListener("click", (event) => {
    const button = (event.target as Element).closest("button");
    if (!button) return;
    const menu = menus.find((m) => buttonOf(m) === button);
    if (menu) return openMenu(isOpen(menu) ? null : menu);

    const { time, season } = button.dataset;
    if (time === "now") {
      conditions.chosenHour = null;
      conditions.playing = false;
    } else if (time === "play") {
      conditions.chosenHour = conditions.hour;
      conditions.playing = !conditions.playing;
    } else if (time === "rain") {
      conditions.rain = !conditions.rain;
    } else if (season !== undefined) {
      conditions.chosenSeason = (season as Season) || null;
      openMenu(null);
      seasonButton.focus();
    }
    conditions.save();
    refreshChoices();
  });

  document.addEventListener("click", (event) => {
    // A click inside may have replaced its own target, so ask for the path.
    if (!event.composedPath().includes(root)) openMenu(null);
  });
  document.addEventListener("keydown", (event) => {
    const menu = menus.find(isOpen);
    if (event.key !== "Escape" || !menu) return;
    openMenu(null);
    buttonOf(menu).focus();
  });

  refreshChoices();
  return {
    refresh,
    show: () => {
      root.hidden = false;
    },
    hide: () => {
      root.hidden = true;
    },
  };
}
