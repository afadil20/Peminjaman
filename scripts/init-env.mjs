import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const envFile = new URL("../.env", import.meta.url);
const exampleFile = new URL("../.env.example", import.meta.url);

let data;
let created = false;
try {
  data = readFileSync(envFile, "utf8");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  data = readFileSync(exampleFile, "utf8");
  created = true;
}

const line = /^[ \t]*(?:export[ \t]+)?NEXTAUTH_SECRET[ \t]*=[ \t]*([^\r\n]*)/m;
const existing = line.exec(data);
if (!existing || /^(?:""|'')?\s*(?:#.*)?$/.test(existing[1].trim())) {
  const next = `NEXTAUTH_SECRET="${randomBytes(32).toString("base64")}"`;
  data = existing ? data.replace(line, next) : `${data.trimEnd()}\n${next}\n`;
  writeFileSync(envFile, data, { flag: created ? "wx" : "w", mode: 0o600 });
  console.log(created ? ".env dibuat dan NEXTAUTH_SECRET diisi." : "NEXTAUTH_SECRET diisi di .env.");
} else {
  console.log("NEXTAUTH_SECRET sudah terisi.");
}
