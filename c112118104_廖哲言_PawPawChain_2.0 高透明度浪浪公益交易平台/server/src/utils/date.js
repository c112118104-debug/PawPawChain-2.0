export function toDateString(value = new Date()) {
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(value);
}

export function toIsoDate(value = new Date()) {
  return value.toISOString().slice(0, 10);
}
