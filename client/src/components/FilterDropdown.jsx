import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export default function FilterDropdown({ label, options, value, onChange, className = "" }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const selectedOption = options.find((option) => option.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [open]);

  const selectOption = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <span className="sr-only">{label}</span>
      <button
        className={[
          "focus-ring flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border bg-surface-container-lowest px-4 text-left text-sm shadow-sm transition",
          open ? "border-primary ring-2 ring-primary/20" : "border-outline-variant hover:border-primary/70"
        ].join(" ")}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="truncate font-bold text-on-surface">{selectedOption?.label ?? label}</span>
        <ChevronDown className={["shrink-0 text-primary transition", open ? "rotate-180" : ""].join(" ")} size={18} />
      </button>

      {open ? (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-outline-variant bg-white shadow-lift" role="listbox">
          {options.map((option) => {
            const selected = value === option.value;

            return (
              <button
                key={option.value || "all"}
                className={[
                  "flex min-h-12 w-full items-center justify-between gap-3 border-t border-outline-variant/60 px-4 py-3 text-left text-sm font-bold transition first:border-t-0",
                  selected ? "bg-primary-container/45 text-primary" : "text-on-surface hover:bg-surface-container-low"
                ].join(" ")}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => selectOption(option.value)}
              >
                <span className="truncate">{option.label}</span>
                {selected ? <Check className="shrink-0" size={16} /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
