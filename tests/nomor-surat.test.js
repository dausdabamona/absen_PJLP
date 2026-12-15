// Jalankan: node tests/nomor-surat.test.js
const assert = require("assert"), fs = require("fs"), vm = require("vm"), path = require("path");
const sheets = {};
const buatSheet = () => ({
  baris: [], appendRow(r) { this.baris.push(r); },
  getRange: () => ({ setFontWeight() {} }), setFrozenRows() {},
  getDataRange() { return { getValues: () => this.baris.map((r) => r.slice()) }; }
});
let terkunci = 0;
const prop = { ADMIN_EMAIL: "ppk@x", ADMIN_PASSWORD: "rahasia" };
const ctx = vm.createContext({
  SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getSheetByName: (n) => sheets[n], insertSheet: (n) => (sheets[n] = buatSheet()) }) },
  LockService: { getScriptLock: () => ({ waitLock() { terkunci++; }, releaseLock() { terkunci--; } }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => prop[k] || null, setProperty: (k, v) => { prop[k] = v; } }) },
  ContentService: { MimeType: {}, createTextOutput: (t) => ({ setMimeType: () => JSON.parse(t) }) }
});
vm.runInContext(fs.readFileSync(path.join(__dirname, "../google-apps-script/Code.gs"), "utf8"), ctx);
sheets.Perangkat = buatSheet();
sheets.Perangkat.baris.push(["Device ID"], ["hp1", "Alda", "1", "disetujui"], ["hp2", "Baru", "2", "pending"]);
const minta = (x) => ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ action: "nomorSurat", deviceId: "hp1", kode: "IZIN", tanggal: "2026-12-16", nama: "Alda" }, x)) } });

assert.equal(minta({}).nomor, "001/IZIN/XII/2026");
assert.equal(minta({ tanggal: "2026-01-05" }).nomor, "002/IZIN/I/2026"); // urut per tahun, bukan per bulan
assert.equal(minta({ kode: "KWT" }).nomor, "001/KWT/PJLP/XII/2026");     // tiap jenis punya urutan sendiri
assert.equal(minta({ tanggal: "2027-01-04" }).nomor, "001/IZIN/I/2027"); // tahun baru mulai dari 001
assert.equal(minta({ deviceId: "", email: "ppk@x", password: "rahasia", kode: "BAST" }).nomor, "001/BAST/XII/2026");
minta({ kode: "KET", nama: "=IMPORTDATA(1)" });
assert.equal(sheets["Register Nomor Surat"].baris.at(-1)[6], "IMPORTDATA(1)");
sheets["Register Nomor Surat"].baris.push(["", 999, "CUTI", 2026]);
assert.equal(minta({ kode: "CUTI" }).nomor, "1000/CUTI/XII/2026");
const jumlah = sheets["Register Nomor Surat"].baris.length;
for (const salah of [{ deviceId: "hp2" }, { deviceId: "asing" }, { deviceId: "", email: "ppk@x", password: "salah" }, { kode: "toString" }, { tanggal: "" }, { tanggal: "2026-13-01" }])
  assert.equal(minta(salah).status, "error", JSON.stringify(salah));
assert.equal(sheets["Register Nomor Surat"].baris.length, jumlah); // permintaan ditolak tidak memakan nomor
assert.equal(terkunci, 0);
console.log("OK");
