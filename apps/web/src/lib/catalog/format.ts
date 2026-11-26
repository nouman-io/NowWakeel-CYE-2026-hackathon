export function fee(amountMinor: number) {
  return new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR" }).format(amountMinor / 100);
}

export function localTime(value: string) {
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: "Asia/Karachi",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
