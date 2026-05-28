import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export default function ShelterDropdown({ label, autoLabel, autoHint = "自動媒合", shelters, value, onChange, className = "" }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const selectedShelter = shelters.find((shelter) => shelter.id === value);
  const selectedLabel = selectedShelter ? `${selectedShelter.name}${selectedShelter.city ? ` / ${selectedShelter.city}` : ""}` : autoLabel;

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

  const selectShelter = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <span className="sr-only">{label}</span>
      <button
        className={[
          "focus-ring flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border bg-surface-container-lowest px-4 text-left text-sm shadow-sm transition",
          open ? "border-primary ring-2 ring-primary/20" : "border-outline-variant hover:border-primary/70"
        ].join(" ")}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="min-w-0">
          <span className="block truncate font-bold text-on-surface">{selectedLabel}</span>
          {selectedShelter?.city ? <span className="mt-0.5 block text-xs text-on-surface-variant">{selectedShelter.city}</span> : null}
        </span>
        <ChevronDown className={["shrink-0 text-primary transition", open ? "rotate-180" : ""].join(" ")} size={18} />
      </button>

      {open ? (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-outline-variant bg-white shadow-lift" role="listbox">
          <button
            className={[
              "flex min-h-[4rem] w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-bold transition",
              value === "" ? "bg-primary-container/45 text-primary" : "text-on-surface hover:bg-primary-container/25"
            ].join(" ")}
            type="button"
            role="option"
            aria-selected={value === ""}
            onClick={() => selectShelter("")}
          >
            <span>
              <span className="block font-black">{autoLabel}</span>
              <span className="mt-0.5 block text-xs text-on-surface-variant">{autoHint}</span>
            </span>
            {value === "" ? <Check className="shrink-0" size={16} /> : null}
          </button>
          {shelters.map((shelter) => {
            const selected = value === shelter.id;

            return (
              <button
                key={shelter.id}
                className={[
                  "flex min-h-[4rem] w-full items-center justify-between gap-3 border-t border-outline-variant/60 px-4 py-3 text-left text-sm transition",
                  selected ? "bg-primary-container/45 text-primary" : "text-on-surface hover:bg-surface-container-low"
                ].join(" ")}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => selectShelter(shelter.id)}
              >
                <span>
                  <span className="block font-black">{shelter.name}</span>
                  <span className="mt-0.5 block text-xs text-on-surface-variant">{shelter.city ?? "指定收容所"}</span>
                </span>
                {selected ? <Check className="shrink-0" size={16} /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
