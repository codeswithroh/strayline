import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

const FOLDER = "public/listings";
const PACK = "listings.pack";
const CIPHER = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;

const key = process.env.LISTINGS_KEY && Buffer.from(process.env.LISTINGS_KEY, "hex");

function pack(secret: Buffer) {
  const files = Object.fromEntries(readdirSync(FOLDER).map((name) => [name, readFileSync(join(FOLDER, name), "base64")]));
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(CIPHER, secret, iv);
  const body = Buffer.concat([cipher.update(gzipSync(JSON.stringify(files))), cipher.final()]);
  writeFileSync(PACK, Buffer.concat([iv, cipher.getAuthTag(), body]));
}

function unpack(secret: Buffer) {
  const packed = readFileSync(PACK);
  const decipher = createDecipheriv(CIPHER, secret, packed.subarray(0, IV_BYTES), { authTagLength: TAG_BYTES });
  decipher.setAuthTag(packed.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
  const files = JSON.parse(gunzipSync(Buffer.concat([decipher.update(packed.subarray(IV_BYTES + TAG_BYTES)), decipher.final()])).toString());
  mkdirSync(FOLDER, { recursive: true });
  for (const [name, content] of Object.entries<string>(files)) writeFileSync(join(FOLDER, name), content, "base64");
}

if (key && process.argv[2] === "pack") pack(key);
else if (key && existsSync(PACK)) unpack(key);
else console.log("No LISTINGS_KEY, so the site uses the openly licensed stand-in photos.");
