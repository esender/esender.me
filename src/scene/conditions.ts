import { berlinHour, berlinSeason } from "@scene/clock";
import { SEASONS, type Season } from "@scene/types";

const STORAGE_KEY = "world";
const isSeason = (v: unknown): v is Season => SEASONS.includes(v as Season);
const isHour = (v: unknown): v is number =>
  typeof v === "number" && v >= 0 && v < 24;

/**
 * Season, hour and rain, as the visitor sees them. `null` means "as in Berlin
 * right now". Choices last for the session of the browser tab.
 */
export class Conditions {
  chosenSeason: Season | null = null;
  chosenHour: number | null = null;
  rain = false;
  /** A whole day in 24 seconds. Never restored in a new page load. */
  playing = false;

  #now = { hour: berlinHour(), season: berlinSeason(), readAt: Date.now() };

  constructor() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}");
      if (isSeason(saved.season)) this.chosenSeason = saved.season;
      if (isHour(saved.hour)) this.chosenHour = saved.hour;
      this.rain = saved.rain === true;
    } catch {
      // Storage is blocked or damaged: start with the real season and time.
    }
  }

  get season(): Season {
    return this.chosenSeason ?? this.#berlin().season;
  }

  get hour(): number {
    return this.chosenHour ?? this.#berlin().hour;
  }

  save() {
    try {
      const { chosenSeason: season, chosenHour, rain, playing } = this;
      const hour = playing ? null : chosenHour;
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ season, hour, rain })
      );
    } catch {
      // Without storage a choice lasts until the page is reloaded.
    }
  }

  /** Moves the played day forward by some seconds, one hour for each. */
  advance(seconds: number) {
    if (this.playing) this.chosenHour = (this.hour + seconds) % 24;
  }

  /** Reading the time zone is slow, so do it once a second at most. */
  #berlin() {
    if (Date.now() - this.#now.readAt > 1000) {
      this.#now = {
        hour: berlinHour(),
        season: berlinSeason(),
        readAt: Date.now(),
      };
    }
    return this.#now;
  }
}
