"use client";

import { useSyncExternalStore } from "react";
import { CheckIcon, MonitorIcon, MoonIcon, SunIcon } from "@/components/ui/icons";
import { Popover } from "@/components/ui/Popover";
import { useMessages } from "@/i18n/LocaleProvider";
import { shellMessages } from "./messages";

type Preference = "light" | "dark" | "system";

const STORAGE_KEY = "theme";
const listeners = new Set<() => void>();

function readPreference(): Preference {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

function getServerPreference(): Preference {
  return "system";
}

/**
 * "system" is the absence of an override: no data-theme attribute, so the
 * `prefers-color-scheme` rules in globals.css decide, and keep deciding as
 * the OS switches between light and dark.
 */
function apply(preference: Preference) {
  if (preference === "system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", preference);
}

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  // A choice made in another tab applies here too.
  function handleStorage(event: StorageEvent) {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    apply(readPreference());
    onStoreChange();
  }
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

function setPreference(preference: Preference) {
  try {
    if (preference === "system") window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, preference);
  } catch {
    // Storage blocked: the choice still applies to this page view.
  }
  apply(preference);
  for (const listener of listeners) listener();
}

const ICONS = { light: SunIcon, dark: MoonIcon, system: MonitorIcon } as const;
const ORDER: ReadonlyArray<Preference> = ["light", "dark", "system"];

/**
 * Light, dark, or follow the device. The button shows the current choice
 * as an icon (with the choice in its accessible name and tooltip); the
 * panel lists all three. The root layout's inline script applies a stored
 * choice before hydration, so there is no flash of the wrong theme; this
 * component reads it with useSyncExternalStore for the same reason.
 */
export function ThemeSwitcher() {
  const preference = useSyncExternalStore(subscribe, readPreference, getServerPreference);
  const t = useMessages(shellMessages);
  const names: Record<Preference, string> = {
    light: t.themeLight,
    dark: t.themeDark,
    system: t.themeSystem,
  };
  const CurrentIcon = ICONS[preference];

  return (
    <Popover
      className="relative"
      trigger={<CurrentIcon />}
      triggerLabel={t.themeCurrent(names[preference])}
      triggerClassName="inline-flex size-[34px] items-center justify-center rounded-default border border-border bg-background text-muted-foreground shadow-xs transition-colors hover:bg-surface hover:text-foreground aria-expanded:bg-surface aria-expanded:text-foreground pointer-coarse:size-[50px]"
      panelClassName="absolute right-0 top-full z-40 mt-2 w-44 rounded-default border border-border bg-background p-1 shadow-lg"
    >
      {(close) => (
        <div role="group" aria-label={t.theme} className="flex flex-col">
          {ORDER.map((option) => {
            const Icon = ICONS[option];
            const selected = option === preference;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setPreference(option);
                  close(true);
                }}
                className="flex min-h-9 items-center gap-2.5 rounded-[calc(var(--radius)-2px)] px-2.5 text-left text-sm transition-colors hover:bg-surface aria-pressed:font-semibold pointer-coarse:min-h-11"
              >
                <Icon className="text-muted-foreground" />
                <span className="flex-1">{names[option]}</span>
                {selected ? <CheckIcon className="text-accent" /> : null}
              </button>
            );
          })}
        </div>
      )}
    </Popover>
  );
}
