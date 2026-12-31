// The two rate blocks use identical group headers. Only the explicitly marked
// supplier block can carry costs. Website duration is reference information too.
export type Sheet = string[][];
type Metadata = { note: string; fromNote?: boolean };
const paxHeader = /^([1-9]\d{0,2}) pax$/i;
const malformed = () =>
  new Error("לא ניתן לזהות בבטחה את עמודות מחירי הספק. בדקו את כותרות הקובץ.");

function tiers(header: string[], first: number, end: number) {
  const labels = Array.from(
    { length: end - first },
    (_, i) => header[first + i]?.toLowerCase() ?? "",
  );
  if (
    !labels.length ||
    !labels.every((s) => paxHeader.test(s)) ||
    new Set(labels).size !== labels.length
  )
    throw malformed();
  return labels;
}

function serviceInfo(service: string, place: string, unit: string, note: string) {
  const type = service.toLowerCase();
  const category =
    type === "hotel"
      ? "Hotel"
      : type.includes("transfer")
        ? "Transfer"
        : type === "guide only"
          ? "Guiding"
          : type === "guided sightseeing"
            ? "Tour"
            : /experience|wellness/.test(type)
              ? "Experience"
              : "Extra";
  const billing = unit.toLowerCase();
  const code =
    billing === "per vehicle"
      ? "vehicle"
      : billing === "per room/night"
        ? "roomNight"
        : billing === "per person"
          ? "person"
          : billing === "per day"
            ? type === "guide only"
              ? "guideDay"
              : "day"
            : "";
  const label = [service, place, category === "Hotel" ? note : ""].filter(Boolean).join(" · ");
  return { category, label, code };
}

export function splitSupplierRates(treks: Sheet, services: Sheet) {
  const head = treks.findIndex((row) => row[0] === "Trek" && row[1] === "Website days");
  if (head < 0) return null;
  const bands = treks[head - 1] ?? [],
    header = treks[head]!;
  const start = bands.findIndex((s) => /^B2B\s*[•-]\s*TREK ONLY\s*\(SUPPLIER INPUT\)$/i.test(s));
  const end = header.indexOf("Notes / scope");
  if (
    start < 3 ||
    end <= start ||
    !/^WEBSITE\b/i.test(bands[2] ?? "") ||
    !treks
      .slice(0, head)
      .some((row) => row.some((v) => /B2B:\s*trek-only rates, USD per person/i.test(v)))
  )
    throw malformed();
  const trekPax = tiers(header, start, end);
  const serviceHead = services.findIndex(
    (row) => row[0] === "Service" && row[2] === "Pricing unit",
  );
  if (
    services.length &&
    (serviceHead < 0 ||
      !services.slice(0, serviceHead).some((row) => row.some((v) => /\bUSD\b/i.test(v))))
  )
    throw malformed();
  const noteCol = services[serviceHead]?.indexOf("Notes / inclusions") ?? -1;
  const servicePax = services.length ? tiers(services[serviceHead]!, 3, noteCol) : [];
  const columns = Array.from(new Set([...trekPax, ...servicePax])).sort(
    (a, b) => parseInt(a) - parseInt(b),
  );
  const table: Sheet = [["Category", "Product / Service", "Days", ...columns, "Any pax", "Unit"]];
  const meta = new Map<string[], Metadata>();
  const missing: string[] = [];
  function add(
    category: string,
    label: string,
    unit: string,
    groups: string[],
    values: string[],
    note: string,
    daily = "",
  ) {
    if (!values.some(Boolean) && !daily) {
      missing.push(label);
      return;
    }
    const row = [
      category,
      label,
      "",
      ...columns.map((c) => values[groups.indexOf(c)] || ""),
      daily,
      unit,
    ];
    table.push(row);
    meta.set(row, { note, fromNote: !!daily });
  }
  for (const row of treks.slice(head + 1)) {
    if (!row[0]) {
      if (row.slice(start, end).some(Boolean)) throw malformed();
      continue;
    }
    const reference =
      row[1] && /^\d+$/.test(row[1]) ? " באתר מופיעים " + row[1] + " ימים לחבילה המלאה." : "";
    const note = [
      "טרק בלבד. יש לאשר את משך הטרק ואת השירותים הכלולים עם הספק." + reference,
      row[end],
    ]
      .filter(Boolean)
      .join(" ");
    add("Trek", row[0], "person", trekPax, row.slice(start, end), note);
  }
  for (const row of services.slice(serviceHead + 1)) {
    const values = row.slice(3, noteCol),
      note = row[noteCol] || "";
    if (!row[0]) {
      if (values.some(Boolean)) throw malformed();
      continue;
    }
    const info = serviceInfo(row[0], row[1] || "", row[2] || "", note);
    // Only accept an entire, unqualified USD/day statement as a candidate.
    // Explicit approval is required separately from the normal bulk selection.
    const daily =
      !values.some(Boolean) &&
      /^(Guide|Porter) only$/i.test(row[0]) &&
      /^Per day$/i.test(row[2] || "")
        ? /^USD\s+(\d{1,7}(?:\.\d{1,2})?)\s+Per Day$/i.exec(note)?.[1]
        : undefined;
    add(info.category, info.label, info.code, servicePax, values, note, daily);
  }
  return { table, meta, missing };
}
