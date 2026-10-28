import { PrismaClient } from "@prisma/client";

// FR8: imports every French aerodrome with an ICAO code (LFxx) from OurAirports open data (public domain).
// SIA AIP has no API we could use; its XML files can replace this source later.
const SOURCE_URL = "https://davidmegginson.github.io/ourairports-data/airports.csv";
const KEPT_TYPES = ["small_airport", "medium_airport", "large_airport"];

// One CSV line: fields may be quoted, and quotes inside a field are doubled.
export function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      fields.push(field);
      field = "";
    } else {
      field += char;
    }
  }
  fields.push(field);
  return fields;
}

export function frenchAirports(csv: string) {
  const [header, ...lines] = csv.split(/\r?\n/).filter(Boolean);
  const col = Object.fromEntries(parseCsvLine(header).map((name, i) => [name, i]));
  return lines
    .map(parseCsvLine)
    .filter((r) => r[col.iso_country] === "FR" && /^LF[A-Z]{2}$/.test(r[col.ident]) && KEPT_TYPES.includes(r[col.type]))
    .map((r) => ({
      code: r[col.ident],
      name: r[col.name],
      city: r[col.municipality].split(",")[0].trim() || r[col.name],
      latitude: Number(r[col.latitude_deg]),
      longitude: Number(r[col.longitude_deg]),
      country: "FR",
    }));
}

async function main() {
  const response = await fetch(SOURCE_URL);
  if (!response.ok) throw new Error(`Download failed: ${response.status}`);
  const airports = frenchAirports(await response.text());
  const prisma = new PrismaClient();
  try {
    for (const airport of airports) {
      await prisma.airport.upsert({ where: { code: airport.code }, update: airport, create: airport });
    }
    console.log(`Imported ${airports.length} French aerodromes`);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
