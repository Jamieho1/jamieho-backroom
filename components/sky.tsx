"use client";
import { useEffect, useState } from "react";

/** The site has one navy look. Only the opening artwork changes, with the clock on the visitor's computer. */
export type Sky = "day" | "night";
export const DAY_HOURS = { from: 7, to: 19 } as const;
export const skyAt = (date: Date): Sky => { const h = date.getHours(); return h >= DAY_HOURS.from && h < DAY_HOURS.to ? "day" : "night"; };

/** Sets `data-sky` before the first paint, so the wrong artwork never flashes. */
export const SKY_BOOT = `(function(h){document.documentElement.dataset.sky=h>=${DAY_HOURS.from}&&h<${DAY_HOURS.to}?"day":"night"})(new Date().getHours())`;

/** Keeps `data-sky` right while a tab stays open or wakes from sleep. */
export function SkyClock() {
  useEffect(() => {
    const sync = () => { document.documentElement.dataset.sky = skyAt(new Date()); };
    sync();
    const timer = window.setInterval(sync, 60_000);
    document.addEventListener("visibilitychange", sync);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", sync); };
  }, []);
  return null;
}

/** True while the night artwork is showing. */
export function useNightSky() {
  const [night, setNight] = useState(false);
  useEffect(() => {
    const sync = () => setNight(document.documentElement.dataset.sky === "night");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-sky"] });
    return () => observer.disconnect();
  }, []);
  return night;
}
