/* ============================================================
   KONFIGURASI APLIKASI ABSENSI PJLP
   ------------------------------------------------------------
   URL backend TIDAK disimpan di sini (rahasia). Nilai di bawah
   ("__APPS_SCRIPT_URL__") adalah placeholder yang otomatis
   diganti oleh GitHub Actions saat deploy, diambil dari
   GitHub Secret bernama APPS_SCRIPT_URL.
   Tanpa login: identitas menempel pada perangkat (HP) ini.
   ============================================================ */

const CONFIG = {
  APPS_SCRIPT_URL: "__APPS_SCRIPT_URL__",

  OFFSET_JAM: 9,
  LABEL_ZONA: "WIT",

  // Pengingat jurnal (menit). 120 = setiap 2 jam.
  INTERVAL_JURNAL_MENIT: 120
};

/* ---------- ID Perangkat (dibuat sekali, disimpan lokal) ---------- */
function getDeviceId() {
  let id = localStorage.getItem("pjlp_device_id");
  if (!id) {
    id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : "dev-" + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    localStorage.setItem("pjlp_device_id", id);
  }
  return id;
}

/* ---------- API ---------- */
const API = {
  belumDikonfigurasi: function () {
    // URL valid selalu diawali "http". Placeholder yang belum tersisip tidak,
    // jadi pengecekan ini tidak menyebut teks placeholder (agar tak ikut diganti sed).
    var u = CONFIG.APPS_SCRIPT_URL;
    return !u || u.indexOf("http") !== 0;
  },
  post: function (payload) {
    if (payload.deviceId === undefined) payload.deviceId = getDeviceId();
    return fetch(CONFIG.APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); });
  }
};

/* ---------- Cetak surat dengan nomor otomatis dari server ----------
   Nomor diminta saat tombol cetak ditekan bila kolom nomor kosong. Cetak ulang
   surat yang sama memakai nomor yang sama; bila jenis, tanggal, atau nama
   berganti, diminta nomor baru. Nomor yang diketik manual tidak diubah. */
function cetakBernomor(idNomor, ambilSurat, render) {
  var tombol = document.getElementById("btn-cetak"), kolom = document.getElementById(idNomor);
  var nomorOtomatis = "", suratTerakhir = "";
  function cetak() { render(); window.print(); }

  tombol.addEventListener("click", function () {
    var surat = ambilSurat(), tanda = JSON.stringify(surat), isi = kolom.value.trim();
    if (API.belumDikonfigurasi() || (isi && (isi !== nomorOtomatis || tanda === suratTerakhir))) { cetak(); return; }
    tombol.disabled = true;
    API.post({
      action: "nomorSurat", kode: surat.kode, tanggal: surat.tanggal, nama: surat.nama,
      email: sessionStorage.getItem("pjlp_admin_email") || "", password: sessionStorage.getItem("pjlp_admin_pw") || ""
    }).then(function (res) {
      if (!res || res.status !== "success") throw new Error((res && res.message) || "server tidak menjawab");
      kolom.value = nomorOtomatis = res.nomor;
      suratTerakhir = tanda;
      return true;
    }).catch(function (err) {
      if (isi) kolom.value = ""; // nomor surat sebelumnya tidak boleh terpakai lagi
      render();
      return confirm("Nomor otomatis gagal dibuat: " + err.message + "\n\nCetak tanpa nomor?");
    }).then(function (lanjut) {
      tombol.disabled = false;
      if (lanjut) cetak();
    });
  });
}
