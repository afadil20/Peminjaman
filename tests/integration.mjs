import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const base = process.env.SIPEDA_TEST_URL ?? "http://localhost:3000";
const password = "SipedaDemo!2026";

async function login(email) {
  const cookies = new Map();
  const send = async (path, options = {}) => {
    const headers = new Headers(options.headers);
    headers.set("cookie", Array.from(cookies, ([name, value]) => `${name}=${value}`).join("; "));
    const response = await fetch(`${base}${path}`, { ...options, headers, redirect: "manual" });
    for (const item of response.headers.getSetCookie()) {
      const pair = item.split(";", 1)[0];
      const index = pair.indexOf("=");
      cookies.set(pair.slice(0, index), pair.slice(index + 1));
    }
    return response;
  };
  const csrf = await send("/api/auth/csrf");
  assert.equal(csrf.status, 200);
  const { csrfToken } = await csrf.json();
  const response = await send("/api/auth/callback/credentials", {
    method: "POST", body: new URLSearchParams({ csrfToken, email, password, callbackUrl: `${base}/dashboard`, json: "true" }),
  });
  assert.equal(response.status, 200);
  assert.match((await response.json()).url, /\/dashboard$/);
  const session = await send("/api/auth/session");
  assert.equal((await session.json()).user.email, email);
  return (path, method = "GET", body) => send(path, { method, ...(body && { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }) });
}

test("alur SIPEDA: login, pengajuan, SSE, serah konkuren, PDF, kembali, audit", { timeout: 90_000 }, async () => {
  const nomor = `UJI-${randomUUID()}`;
  const dokumen = await db.dokumen.create({ data: { jenis: "SU", desa: "Desa Uji", nomor, tahun: 2022, lokasiArsip: "Rak uji" } });
  let reader;
  try {
    assert.equal((await fetch(`${base}/api/peminjaman`)).status, 401);
    const [peminjam, kedua, warkah, admin] = await Promise.all([
      login("peminjam@sipeda.test"), login("peminjam2@sipeda.test"), login("warkah@sipeda.test"), login("admin@sipeda.test"),
    ]);
    for (const [send, path] of [[peminjam, "/ajukan"], [peminjam, "/dashboard"], [warkah, "/warkah"]]) {
      const page = await send(path);
      assert.equal(page.status, 200);
      await page.text();
    }
    assert.equal((await peminjam("/api/dokumen?jenis=SU&desa=ab&nomor=1&tahun=xx")).status, 400);
    const search = `/api/dokumen?${new URLSearchParams({ jenis: "SU", desa: "desa uji", nomor, tahun: "2022" })}`;
    assert.equal((await (await peminjam(search)).json()).data[0].id, dokumen.id);
    assert.equal((await peminjam("/api/notifikasi/stream")).status, 403);

    const stream = await warkah("/api/notifikasi/stream");
    assert.equal(stream.status, 200);
    assert.match(stream.headers.get("content-type"), /text\/event-stream/);
    reader = stream.body.getReader();
    assert.match(new TextDecoder().decode((await reader.read()).value), /event: notifikasi/);

    const payload = { dokumenId: dokumen.id, keperluan: "Verifikasi arsip pertanahan." };
    assert.equal((await warkah("/api/peminjaman", "POST", payload)).status, 403);
    assert.equal((await peminjam("/api/peminjaman", "POST", { ...payload, keperluan: "x" })).status, 400);
    const created = await peminjam("/api/peminjaman", "POST", payload);
    assert.equal(created.status, 201);
    const loan = await created.json();
    assert.equal(loan.status, "MENUNGGU");
    assert.equal((await peminjam("/api/peminjaman", "POST", payload)).status, 409);
    const another = await kedua("/api/peminjaman", "POST", payload);
    assert.equal(another.status, 201);
    const other = await another.json();
    const idPath = (id) => `/api/peminjaman/${id}`;
    assert.equal((await peminjam(`${idPath(loan.id)}/tanda-terima`)).status, 409);
    assert.equal((await kedua(idPath(loan.id))).status, 404);

    let sseData = "";
    const sseTimeout = setTimeout(() => void reader.cancel(), 7000);
    try {
      while (!sseData.includes(loan.noPinjam)) {
        const chunk = await reader.read();
        assert.equal(chunk.done, false, "SSE harus mengirim pengajuan baru");
        sseData += new TextDecoder().decode(chunk.value);
      }
      const snapshot = JSON.parse(sseData.split("\n").find((line) => line.startsWith("data: ") && line.includes(loan.noPinjam)).slice(6));
      const notice = snapshot.data.find((item) => item.peminjaman.noPinjam === loan.noPinjam);
      assert.equal(notice.dibaca, false);
      const marked = await warkah("/api/notifikasi", "PATCH", { id: notice.id });
      assert.equal((await marked.json()).data.find((item) => item.id === notice.id).dibaca, true);
    } finally { clearTimeout(sseTimeout); }

    const handover = { aksi: "serahkan", namaPenanggungJawab: "Petugas Pengujian" };
    assert.equal((await peminjam(idPath(loan.id), "PATCH", handover)).status, 403);
    const results = await Promise.all([warkah(idPath(loan.id), "PATCH", handover), admin(idPath(other.id), "PATCH", handover)]);
    assert.deepEqual(results.map((res) => res.status).sort(), [200, 409]);
    const first = results[0].status === 200;
    const accepted = first ? loan : other;
    const pending = first ? other : loan;
    const owner = first ? peminjam : kedua;
    const nonowner = first ? kedua : peminjam;
    const handoverBody = await results.find((res) => res.ok).json();
    assert.equal(handoverBody.namaPenanggungJawab, "Petugas Pengujian");
    assert.equal(handoverBody.dokumen.status, "DIPINJAM");
    assert.equal((await owner("/api/peminjaman", "POST", payload)).status, 409);
    assert.equal((await nonowner(`${idPath(accepted.id)}/tanda-terima`)).status, 404);

    const pdf = await owner(`${idPath(accepted.id)}/tanda-terima`);
    assert.equal(pdf.status, 200);
    assert.match(pdf.headers.get("content-type"), /application\/pdf/);
    assert.match(Buffer.from(await pdf.arrayBuffer()).subarray(0, 8).toString(), /^%PDF-/);

    const returning = await warkah(idPath(accepted.id), "PATCH", { aksi: "kembalikan" });
    assert.equal(returning.status, 200);
    const returned = await returning.json();
    assert.equal(returned.status, "DIKEMBALIKAN");
    assert.equal(returned.dokumen.status, "TERSEDIA");
    assert.ok(returned.tglKembali);
    assert.equal((await warkah(idPath(accepted.id), "PATCH", { aksi: "kembalikan" })).status, 409);
    assert.equal((await warkah(idPath(pending.id), "PATCH", { aksi: "tolak" })).status, 200);

    const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date(returned.tglAjukan));
    const filtered = await owner(`/api/dashboard?${new URLSearchParams({ jenis: "SU", desa: "desa uji", dari: day, sampai: day, status: "DIKEMBALIKAN" })}`);
    assert.equal(filtered.status, 200);
    const dash = await filtered.json();
    assert.ok(dash.riwayat.data.some((row) => row.id === accepted.id));
    assert.ok(dash.ringkasan.some((row) => row.jenis === "SU" && row.tersedia > 0));
    const audit = await db.auditLog.findMany({ where: { peminjamanId: accepted.id }, orderBy: { createdAt: "asc" } });
    assert.deepEqual(audit.map(({ aksi }) => aksi), ["PENGAJUAN", "PENYERAHAN", "PENGEMBALIAN"]);
  } finally {
    await reader?.cancel();
    await db.$transaction([
      db.notifikasi.deleteMany({ where: { peminjaman: { dokumenId: dokumen.id } } }),
      db.auditLog.deleteMany({ where: { peminjaman: { dokumenId: dokumen.id } } }),
      db.peminjaman.deleteMany({ where: { dokumenId: dokumen.id } }),
      db.dokumen.delete({ where: { id: dokumen.id } }),
    ]);
  }
});

test.after(() => db.$disconnect());
