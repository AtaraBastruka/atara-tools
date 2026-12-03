"use client";

import { useId } from "react";

export interface Choice<T extends string | number> {
  value: T;
  label: string;
  /** Shown under the label; switches the group to the larger card layout. */
  description?: string;
  disabled?: boolean;
}

/**
 * Pick one of a few options. Real radio inputs in a fieldset, so arrow keys,
 * form semantics and screen readers work as they do natively; only the
 * look changes.
 *
 * Short labels render as a segmented control: the chosen option is filled
 * with the foreground colour, a luminance change rather than a hue change,
 * so it reads without colour vision. Options with a description render as
 * cards that keep the visible radio dot.
 */
export function ChoiceGroup<T extends string | number>({
  legend,
  options,
  value,
  onChange,
  name,
  hint,
  hideLegend = false,
  className,
}: {
  /** Always given, for assistive tech; hideLegend keeps it off screen when the context already says it. */
  legend: string;
  options: ReadonlyArray<Choice<T>>;
  value: T;
  onChange: (value: T) => void;
  name?: string;
  hint?: string;
  hideLegend?: boolean;
  className?: string;
}) {
  const fallbackName = useId();
  const groupName = name ?? fallbackName;
  const cards = options.some((option) => option.description);

  return (
    <fieldset className={`flex min-w-0 flex-col ${className ?? ""}`}>
      <legend className={hideLegend ? "sr-only" : "pb-2 text-sm font-medium"}>{legend}</legend>
      {cards ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-start gap-3 rounded-default border border-border p-3 transition-colors hover:bg-surface has-checked:border-accent has-checked:bg-accent/5 has-disabled:cursor-not-allowed has-disabled:opacity-50"
            >
              <input
                type="radio"
                name={groupName}
                value={option.value}
                checked={value === option.value}
                disabled={option.disabled}
                onChange={() => onChange(option.value)}
                className="mt-0.5 size-4 shrink-0 accent-accent"
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium">{option.label}</span>
                {option.description ? (
                  <span className="text-xs text-muted-foreground">{option.description}</span>
                ) : null}
              </span>
            </label>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-1 self-start rounded-default border border-input bg-background p-1">
          {options.map((option) => (
            <label
              key={option.value}
              className="inline-flex min-h-8 cursor-pointer items-center justify-center rounded-[calc(var(--radius)-2px)] px-3 text-sm font-medium text-muted-foreground transition-colors not-has-checked:hover:bg-surface not-has-checked:hover:text-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-disabled:cursor-not-allowed has-disabled:opacity-40 pointer-coarse:min-h-10"
            >
              <input
                type="radio"
                name={groupName}
                value={option.value}
                checked={value === option.value}
                disabled={option.disabled}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          ))}
        </div>
      )}
      {hint ? <p className="pt-2 text-xs text-muted-foreground">{hint}</p> : null}
    </fieldset>
  );
}
