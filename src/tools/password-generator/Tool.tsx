"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { HINT_CLASS, INPUT_CLASS } from "@/components/ui/Field";
import { CheckIcon, ClockIcon, CopyIcon, RefreshIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/Notice";
import { useMessages } from "@/i18n/LocaleProvider";
import { generatePassword } from "./generate";
import { passwordGeneratorMessages } from "./messages";
import {
  getRecentsSnapshot,
  getServerRecentsSnapshot,
  recentsStore,
  subscribeToRecents,
} from "./recents";
import { RecentsDialog } from "./RecentsDialog";

const MIN_LENGTH = 4;
const MAX_LENGTH = 128;
const DEFAULT_LENGTH = 16;

interface CharsetState {
  upper: boolean;
  lower: boolean;
  digits: boolean;
  symbols: boolean;
}

const DEFAULT_CHARSETS: CharsetState = {
  upper: true,
  lower: true,
  digits: true,
  symbols: false,
};

const CHARSET_OPTIONS: {
  key: keyof CharsetState;
  label: "charsetUpper" | "charsetLower" | "charsetDigits" | "charsetSymbols";
}[] = [
  { key: "upper", label: "charsetUpper" },
  { key: "lower", label: "charsetLower" },
  { key: "digits", label: "charsetDigits" },
  { key: "symbols", label: "charsetSymbols" },
];

/**
 * Password / secrets generator — a generator, never an encrypt/hash/encode
 * transform of input (see spec: secret-generator domain). Each generated
 * value is added to a generator-scoped recents list (see ./recents), viewed
 * and copied — never refilled — via RecentsDialog.
 */
export default function PasswordGeneratorTool() {
  const [length, setLength] = useState(DEFAULT_LENGTH);
  const [charsets, setCharsets] = useState<CharsetState>(DEFAULT_CHARSETS);
  const [password, setPassword] = useState("");
  const [copied, setCopied] = useState(false);
  const [recentsOpen, setRecentsOpen] = useState(false);
  const resultId = useId();
  const t = useMessages(passwordGeneratorMessages);

  // Server snapshot is always [] so SSR/first client render match (no
  // hydration mismatch); the real localStorage-backed list takes over once
  // mounted (see ./recents for why this isn't plain useState+useEffect).
  const recents = useSyncExternalStore(
    subscribeToRecents,
    getRecentsSnapshot,
    getServerRecentsSnapshot,
  );

  const hasCharsetSelected = Object.values(charsets).some(Boolean);

  function toggleCharset(key: keyof CharsetState) {
    setCharsets((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function handleGenerate() {
    if (!hasCharsetSelected) return;
    const next = generatePassword({ length, ...charsets });
    setPassword(next);
    setCopied(false);
    recentsStore.add(next);
  }

  async function handleCopy() {
    if (!password) return;
    await navigator.clipboard.writeText(password);
    setCopied(true);
  }

  function handleClearRecents() {
    recentsStore.clear();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-end">
        <Button size="sm" variant="ghost" onClick={() => setRecentsOpen(true)}>
          <ClockIcon />
          {t.recentsButton(recents.length)}
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password-length" className="text-sm font-medium">
          {t.length(length)}
        </label>
        <input
          id="password-length"
          type="range"
          min={MIN_LENGTH}
          max={MAX_LENGTH}
          value={length}
          onChange={(event) => setLength(Number(event.target.value))}
          className="w-full accent-accent pointer-coarse:min-h-11"
        />
      </div>

      <fieldset className="flex flex-col">
        <legend className="pb-1 text-sm font-medium">{t.characters}</legend>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {CHARSET_OPTIONS.map((option) => (
            <Checkbox
              key={option.key}
              label={t[option.label]}
              checked={charsets[option.key]}
              onChange={() => toggleCharset(option.key)}
            />
          ))}
        </div>
      </fieldset>

      {!hasCharsetSelected ? <Notice tone="error">{t.noCharset}</Notice> : null}

      <Button
        variant="primary"
        onClick={handleGenerate}
        disabled={!hasCharsetSelected}
        className="self-start"
      >
        <RefreshIcon />
        {t.generate}
      </Button>

      <div className="flex flex-col gap-2">
        <label htmlFor={resultId} className="text-sm font-medium">
          {t.result}
        </label>
        <div className="flex gap-2">
          <input
            id={resultId}
            type="text"
            readOnly
            value={password}
            placeholder={t.resultPlaceholder}
            className={`${INPUT_CLASS} min-w-0 flex-1 font-mono`}
          />
          <Button onClick={handleCopy} disabled={!password}>
            {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
            {copied ? t.copied : t.copy}
          </Button>
        </div>
      </div>

      <p className={HINT_CLASS}>{t.note}</p>

      <RecentsDialog
        open={recentsOpen}
        onClose={() => setRecentsOpen(false)}
        values={recents}
        onClear={handleClearRecents}
      />
    </div>
  );
}
