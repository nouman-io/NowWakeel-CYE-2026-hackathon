export type Filters = { q?: string; area?: string; city?: string; jurisdiction?: string; mode?: string; maxFeeMinor?: string; maxFeePkr?: string; available?: string; offset?: string };

export function queryFilters(filters: Filters) {
  const query = new URLSearchParams();
  for (const key of ["q","area","city","jurisdiction"] as const) {
    const value = filters[key];
    if (typeof value === "string" && value.trim()) query.set(key, value.trim().slice(0,120));
  }
  if (["PHONE","VIDEO","ON_SITE"].includes(filters.mode ?? "")) query.set("mode", filters.mode!);
  if (/^\d{1,9}$/.test(filters.maxFeeMinor ?? "") && Number(filters.maxFeeMinor) <= 100_000_000) {
    query.set("maxFeeMinor", filters.maxFeeMinor!);
  } else if (typeof filters.maxFeePkr === "string") {
    const amount = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(filters.maxFeePkr);
    if (amount) {
      const minor = Number(amount[1]) * 100 + Number((amount[2] ?? "").padEnd(2, "0"));
      if (minor <= 100_000_000) query.set("maxFeeMinor", String(minor));
    }
  }
  if (filters.available === "true") query.set("available", "true");
  if (/^\d{1,5}$/.test(filters.offset ?? "") && Number(filters.offset) <= 10000) query.set("offset", filters.offset!);
  return query;
}
