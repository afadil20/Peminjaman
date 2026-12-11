import { hash } from "bcryptjs";

const password = process.env.SIPEDA_NEW_PASSWORD;
if (!password || password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
  console.error("Atur SIPEDA_NEW_PASSWORD: minimal 12 karakter, maksimal 72 byte.");
  process.exitCode = 1;
} else {
  console.log(await hash(password, 12));
}
