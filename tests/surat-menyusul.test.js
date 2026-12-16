// Jalankan: node tests/surat-menyusul.test.js
const assert = require("assert"), fs = require("fs"), vm = require("vm"), path = require("path");
let kini = "2026-12-16T10:00:00";
class Tgl extends Date { constructor(...a) { a.length ? super(...a) : super(kini); } }
const sheets = {}, prop = { ADMIN_PASSWORD: "rahasia", ADMIN_EMAIL: "ppk@uji" };
const buatSheet = () => ({
  baris: [], appendRow(r) { this.baris.push(r); }, setFrozenRows() {},
  getRange(b, k) { return { setFontWeight() {}, setValues: (v) => v[0].forEach((x, i) => { this.baris[b - 1][k - 1 + i] = x; }) }; },
  getDataRange() { return { getValues: () => this.baris.map((r) => r.slice()) }; }
});
const p = (n) => String(n).padStart(2, "0");
const ctx = vm.createContext({
  Date: Tgl,
  Utilities: { formatDate: (d) => d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) },
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: (n) => sheets[n], insertSheet: (n) => (sheets[n] = buatSheet()) }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => prop[k] || null, setProperty() {} }) },
  ContentService: { MimeType: {}, createTextOutput: (t) => ({ setMimeType: () => JSON.parse(t) }) }
});
vm.runInContext(fs.readFileSync(path.join(__dirname, "../google-apps-script/Code.gs"), "utf8"), ctx);
ctx.simpanFoto = () => "https://surat/";
sheets.Perangkat = buatSheet();
sheets.Perangkat.baris.push(["h"], ["hp1", "Alda", "111111", "disetujui", "", "", "", ""], ["hp2", "Faden", "222222", "disetujui", "", "", "", ""]);
const kirim = (x) => ctx.doPost({ postData: { contents: JSON.stringify(x) } });
const izin = (x) => kirim({ action: "izin", deviceId: "hp1", jenis: "Sakit", tglMulai: "2026-07-20", alasan: "demam", ...x });
const isi = () => sheets.Ketidakhadiran.baris.slice(1);

assert.equal(izin({ tglSelesai: "2026-07-21" }).status, "success");
assert.equal(isi()[0][7], "demam [surat menyusul]"); assert.equal(isi()[0][8], "");
sheets.Ketidakhadiran.baris[1][5] = new Tgl("2026-07-20T00:00:00"); // Sheets mengubah teks tanggal jadi Date
izin({ deviceId: "hp2", foto: "x" }); assert.equal(isi().length, 2); // orang lain tidak menimpa
izin({ foto: "x" });
assert.equal(isi().length, 2); // melengkapi, bukan menambah
assert.deepEqual(isi()[0].slice(6), ["2026-07-21", "demam", "https://surat/"]);
assert.equal(izin({ jenis: "Cuti" }).status, "error");
assert.equal(izin({ jenis: "Dinas Luar" }).status, "error");
const adm = kirim({ action: "inputIzinAdmin", email: "ppk@uji", password: "rahasia", nama: "Alda", nip: "111111", jenis: "Izin", tglMulai: "2026-10-21", alasan: "urusan keluarga" });
assert.equal(adm.status, "success", adm.message);
assert.equal(isi()[2][7], "urusan keluarga [diinput oleh PPK] [surat menyusul]");
kini = "2027-01-01T08:00:00";
assert.equal(izin({ tglMulai: "2026-12-30" }).message, "Foto surat wajib dilampirkan."); // otomatis wajib lagi
assert.equal(izin({ tglMulai: "2026-12-30", foto: "x" }).status, "success");
console.log("OK");
