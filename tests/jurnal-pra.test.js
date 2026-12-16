// Jalankan: node tests/jurnal-pra.test.js
const assert = require("assert"), fs = require("fs"), vm = require("vm"), path = require("path");
const sheets = {}, prop = { ADMIN_PASSWORD: "rahasia" };
const buatSheet = () => ({ baris: [], appendRow(r) { this.baris.push(r); }, getRange: () => ({ setFontWeight() {} }), setFrozenRows() {}, getDataRange() { return { getValues: () => this.baris.map((r) => r.slice()) }; } });
const ctx = vm.createContext({
  Date,
  Utilities: { formatDate: (d, tz, f) => { const p = (n) => String(n).padStart(2, "0"); const t = d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()), j = p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds()); return { "yyyy-MM-dd": t, "HH:mm:ss": j, "yyyy-MM-dd HH:mm:ss": t + " " + j }[f]; } },
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: (n) => sheets[n], insertSheet: (n) => (sheets[n] = buatSheet()) }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => prop[k] || null, setProperty() {} }) },
  ContentService: { MimeType: {}, createTextOutput: (t) => ({ setMimeType: () => JSON.parse(t) }) }
});
vm.runInContext(fs.readFileSync(path.join(__dirname, "../google-apps-script/Code.gs"), "utf8"), ctx);
ctx.simpanFoto = () => "https://foto/";
sheets.Perangkat = buatSheet();
sheets.Perangkat.baris.push(["h"], ["hp1", "Alda", "111111", "disetujui", "", "", "", ""], ["hp2", "Rahim", "222222", "disetujui", "", "", "", "PPPK Penuh Waktu"]);
const kirim = (x) => ctx.doPost({ postData: { contents: JSON.stringify(x) } });
const isi = (deviceId, tanggalKegiatan) => kirim({ action: "jurnal", deviceId, kegiatan: "kerja " + tanggalKegiatan, foto: "x", tanggalKegiatan });
const tanggal = (n) => ((sheets[n] && sheets[n].baris) || []).slice(1).map((r) => r[4]);

isi("hp1", "2026-01-05"); isi("hp1", "2026-03-31"); isi("hp1", "2026-04-01"); isi("hp1", undefined); isi("hp2", "2026-02-02");
assert.deepEqual(tanggal("Jurnal Pra-Kontrak"), ["2026-01-05", "2026-03-31"]);
assert.equal(sheets.Jurnal.baris.length - 1, 3); // 1 April, hari ini, dan PPPK tetap di jurnal biasa
assert.ok(!tanggal("Jurnal").includes("2026-01-05"));
const rekap = (action, x) => kirim({ action, ...x }).data;
assert.equal(rekap("rekapJurnal", { adminPassword: "rahasia" }).length, 3);
assert.equal(rekap("rekapJurnalPra", { adminPassword: "rahasia" }).length, 2);
assert.equal(rekap("rekapJurnalPra", { deviceId: "hp1" }).length, 2);
assert.equal(rekap("rekapJurnalPra", { deviceId: "hp2" }).length, 0); // tidak bisa melihat milik orang lain
assert.equal(rekap("rekapJurnalPra", { deviceId: "hp1" })[0]["Dicatat Pada"].slice(0, 10), ctx.Utilities.formatDate(new Date(), "", "yyyy-MM-dd")); // waktu input asli
console.log("OK");
