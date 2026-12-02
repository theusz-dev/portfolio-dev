"use client";

import { useTheme } from "@/components/blog/theme";
import s from "./theme-button.module.css";

function SunIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.06 1.06M11.54 11.54l1.06 1.06M3.4 12.6l1.06-1.06M11.54 4.46l1.06-1.06"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M13.5 9.6A5.75 5.75 0 0 1 6.4 2.5a5.75 5.75 0 1 0 7.1 7.1Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

/** Icon button for light / dark. Both icons stay in the HTML so CSS picks the right one with no layout jump. */
export function ThemeButton({ labels }: { labels: { toLight: string; toDark: string } }) {
  const { theme, setTheme } = useTheme();
  const label = theme === "dark" ? labels.toLight : labels.toDark;
  return (
    <button
      type="button"
      className={s.button}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      aria-label={theme ? label : labels.toDark}
      title={theme ? label : undefined}
    >
      <SunIcon className={s.sun} />
      <MoonIcon className={s.moon} />
    </button>
  );
}
