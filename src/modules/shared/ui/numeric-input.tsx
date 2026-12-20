import * as React from "react";

export interface NumericInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
  > {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Value committed on blur when the field is left empty. Defaults to `min ?? 0`. */
  emptyValue?: number;
}

function clampNumber(val: number, min?: number, max?: number): number {
  let next = val;
  if (typeof min === "number" && next < min) next = min;
  if (typeof max === "number" && next > max) next = max;
  return next;
}

function sanitizeDigits(raw: string): string {
  const digits = raw.replace(/\D+/g, "");
  if (digits.length === 0) return "";
  return digits.replace(/^0+(?=\d)/, "");
}

/**
 * Controlled integer input that allows free editing (backspace, delete,
 * select-all replacement, clearing to empty while typing) without snapping
 * mid-keystroke. Clamps and normalizes on blur or Enter.
 */
export const NumericInput = React.forwardRef<HTMLInputElement, NumericInputProps>(
  function NumericInput(
    {
      value,
      onChange,
      min = 0,
      max,
      step = 1,
      emptyValue,
      onBlur,
      onFocus,
      onKeyDown,
      inputMode = "numeric",
      autoComplete = "off",
      ...rest
    },
    ref,
  ) {
    const fallbackEmpty = emptyValue ?? min;
    const safeInitial = Number.isFinite(value) ? String(Math.trunc(value)) : String(fallbackEmpty);

    const [draft, setDraft] = React.useState<string>(safeInitial);
    const isFocusedRef = React.useRef(false);
    const lastEmittedRef = React.useRef<number>(Number.isFinite(value) ? Math.trunc(value) : fallbackEmpty);

    React.useEffect(() => {
      const normalizedProp = Number.isFinite(value) ? Math.trunc(value) : fallbackEmpty;
      if (!isFocusedRef.current) {
        lastEmittedRef.current = normalizedProp;
        setDraft(String(normalizedProp));
        return;
      }
      // If value changed externally while focused (not caused by our own onChange)
      if (normalizedProp !== lastEmittedRef.current) {
        lastEmittedRef.current = normalizedProp;
        setDraft(String(normalizedProp));
      }
    }, [value, fallbackEmpty]);

    const commitDraft = React.useCallback(
      (currentDraft: string) => {
        const cleaned = sanitizeDigits(currentDraft);
        const rawNumber = cleaned === "" ? fallbackEmpty : Number.parseInt(cleaned, 10);
        const clamped = clampNumber(
          Number.isFinite(rawNumber) ? rawNumber : fallbackEmpty,
          min,
          max,
        );
        lastEmittedRef.current = clamped;
        setDraft(String(clamped));
        if (clamped !== value) {
          onChange(clamped);
        }
      },
      [fallbackEmpty, max, min, onChange, value],
    );

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const cleaned = sanitizeDigits(e.target.value);
      setDraft(cleaned);

      if (cleaned === "") {
        return;
      }

      const parsed = Number.parseInt(cleaned, 10);
      if (!Number.isFinite(parsed)) {
        return;
      }

      const bounded = typeof max === "number" && parsed > max ? max : parsed;
      if (bounded >= min) {
        lastEmittedRef.current = bounded;
        onChange(bounded);
      }
    };

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      isFocusedRef.current = true;
      onFocus?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      isFocusedRef.current = false;
      commitDraft(draft);
      onBlur?.(e);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const base = draft === "" ? fallbackEmpty : Number.parseInt(draft, 10);
        const current = Number.isFinite(base) ? base : fallbackEmpty;
        const delta = e.key === "ArrowUp" ? step : -step;
        const next = clampNumber(current + delta, min, max);
        lastEmittedRef.current = next;
        setDraft(String(next));
        if (next !== value) {
          onChange(next);
        }
      } else if (e.key === "Enter") {
        commitDraft(draft);
      }
      onKeyDown?.(e);
    };

    return (
      <input
        {...rest}
        ref={ref}
        type="text"
        inputMode={inputMode}
        pattern="[0-9]*"
        autoComplete={autoComplete}
        value={draft}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
      />
    );
  },
);
