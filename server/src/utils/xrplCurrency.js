export function toXrplCurrencyCode(currency) {
  const value = String(currency ?? "").trim().toUpperCase();

  if (/^[A-Z0-9]{3}$/.test(value)) {
    return value;
  }

  const bytes = Buffer.from(value, "ascii");
  if (bytes.length === 0 || bytes.length > 20) {
    throw new Error("XRPL currency code must be 1 to 20 ASCII characters.");
  }

  return bytes.toString("hex").toUpperCase().padEnd(40, "0");
}

export function displayCurrencyCode(currency) {
  return String(currency ?? "").trim().toUpperCase();
}
