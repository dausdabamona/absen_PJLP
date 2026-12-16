// Jalankan: node tests/operator2.test.js
const assert = require("assert"), fs = require("fs"), vm = require("vm"), path = require("path");
const prop = { ADMIN_EMAIL: "ppk@x", ADMIN_PASSWORD: "rahasia", OPERATOR_EMAIL: "op1@x", OPERATOR_PASSWORD: "satu111" };
const ctx = vm.createContext({
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => prop[k] || null, setProperty: (k, v) => { prop[k] = v; } }) },
  ContentService: { MimeType: {}, createTextOutput: (t) => ({ setMimeType: () => JSON.parse(t) }) }
});
vm.runInContext(fs.readFileSync(path.join(__dirname, "../google-apps-script/Code.gs"), "utf8"), ctx);
const kirim = (x) => ctx.doPost({ postData: { contents: JSON.stringify(x) } });
const masuk = (email, password) => kirim({ action: "adminLogin", email, password }).role;
const ppk = { action: "simpanPengaturan", email: "ppk@x", password: "rahasia" };

assert.equal(masuk("", ""), undefined); // belum diatur = tidak aktif
assert.equal(masuk("op2@x", ""), undefined);
assert.equal(kirim({ ...ppk, email: "op1@x", password: "satu111", operator2EmailBaru: "op2@x" }).status, "error"); // hanya PPK
assert.equal(kirim({ ...ppk, operator2EmailBaru: "op2@x" }).status, "success");
assert.equal(masuk("op2@x", ""), undefined); // email saja belum cukup
assert.equal(kirim({ ...ppk, operator2PasswordBaru: "123" }).status, "error");
assert.equal(kirim({ ...ppk, operator2PasswordBaru: "dua2222" }).status, "success");
assert.equal(masuk("op2@x", "dua2222"), "operator");
assert.equal(masuk("op1@x", "satu111"), "operator");
assert.equal(masuk("op2@x", "satu111"), undefined); // password tidak tertukar antar akun
assert.ok(ctx.isPasswordStaf("dua2222"));
kirim({ action: "gantiPasswordSendiri", email: "op2@x", password: "dua2222", passwordBaru: "duabaru" });
assert.equal(prop.OPERATOR2_PASSWORD, "duabaru");
assert.equal(prop.OPERATOR_PASSWORD, "satu111"); // password operator 1 tidak ikut berubah
kirim(ppk); // simpan dengan kolom kosong tidak menghapus akun
assert.equal(masuk("op2@x", "duabaru"), "operator");
console.log("OK");
