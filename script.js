/* Caesar Cipher Modular
   Huruf : E(x) = (x + k) mod 26     D(x) = (x - k) mod 26
   Angka : E(d) = (d + k) mod 10     D(d) = (d - k) mod 10   (k dipakai sebagai k mod 10)
*/

// Ganti contoh di bawah ini bila ingin memakai objek percobaan lain.
const CONTOH = { nama: "Budi Santoso", tanggal: "17-08-2005" };

const MIN_KEY = 1;
const MAX_KEY = 25;
const MINUS = "−";

// Modulo yang selalu non-negatif (operator % di JavaScript bisa negatif).
const mod = (n, m) => ((n % m) + m) % m;

function shiftChar(ch, k, dir) {
  const c = ch.charCodeAt(0);

  if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122)) {
    const base = c <= 90 ? 65 : 97;
    const x = c - base;
    const y = mod(x + dir * k, 26);
    return { type: "huruf", x, y, m: 26, k, out: String.fromCharCode(base + y) };
  }

  if (c >= 48 && c <= 57) {
    const x = c - 48;
    const kd = k % 10;
    const y = mod(x + dir * kd, 10);
    return { type: "angka", x, y, m: 10, k: kd, out: String(y) };
  }

  return { type: "lain", out: ch };
}

function shiftText(text, k, dir) {
  return Array.from(text).map((ch) => ({ ch, ...shiftChar(ch, k, dir) }));
}

const joinOut = (items) => items.map((i) => i.out).join("");

// Penjelasan perhitungan satu karakter, dipakai untuk presentasi.
function explain(it, dir) {
  if (!it || it.type === "lain") return null;
  const op = dir === 1 ? "+" : MINUS;
  const raw = it.x + dir * it.k;
  const wrapped = raw < 0 || raw >= it.m;
  const notes = [];

  if (wrapped) {
    notes.push(
      raw < 0
        ? `Hasilnya negatif, jadi ditambah ${it.m} agar kembali ke 0–${it.m - 1}: ${raw} + ${it.m} = ${it.y}.`
        : `Hasilnya melewati ${it.m - 1}, jadi dikurangi ${it.m} agar kembali ke 0–${it.m - 1}: ${raw} ${MINUS} ${it.m} = ${it.y}.`
    );
  }
  if (it.type === "angka") {
    notes.push(`Angka memakai modulo 10, kunci yang dipakai k mod 10 = ${it.k}.`);
  }

  return {
    who: it.type === "huruf"
      ? `Huruf ${it.ch.toUpperCase()} bernomor x = ${it.x} (A=0, B=1, …, Z=25)`
      : `Angka ${it.ch}, x = ${it.x}`,
    calc: `(${it.x} ${op} ${it.k}) mod ${it.m}` + (wrapped ? ` = ${raw} mod ${it.m}` : "") + ` = ${it.y}`,
    to: it.type === "huruf" ? `Nomor ${it.y} adalah huruf ${it.out}` : `Hasil: ${it.out}`,
    notes,
  };
}

function maskDate(value) {
  const d = value.replace(/\D/g, "").slice(0, 8);
  let out = d.slice(0, 2);
  if (d.length > 2) out += "-" + d.slice(2, 4);
  if (d.length > 4) out += "-" + d.slice(4);
  return out;
}

// null = belum lengkap, true = valid, false = tidak valid
function validDate(s) {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(s);
  if (!m) return null;
  const d = +m[1], mo = +m[2], y = +m[3];
  if (y < 1900 || y > new Date().getFullYear()) return false;
  const dt = new Date(y, mo - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
}

function clampKey(n) {
  if (!Number.isFinite(n)) return 3;
  return Math.min(MAX_KEY, Math.max(MIN_KEY, Math.round(n)));
}

if (typeof module !== "undefined") {
  module.exports = { shiftText, joinOut, explain, maskDate, validDate, mod, clampKey };
}

if (typeof document !== "undefined") {
  (function () {
    const $ = (id) => document.getElementById(id);

    // Karakter yang sedang dijelaskan di tiap panel.
    const sel = { enc: null, dec: null };

    const getKey = () => clampKey(parseInt($("key").value, 10));

    function setKey(n) {
      n = clampKey(n);
      $("key").value = n;
      $("keyRange").value = n;
      render();
    }

    function el(tag, cls, text) {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    }

    function tiles(id, items, panel, field) {
      const box = $(id);
      box.textContent = "";
      box.dataset.text = joinOut(items);
      items.forEach((it, i) => {
        if (it.type === "lain") {
          box.appendChild(el("span", it.ch === " " ? "sep gap" : "sep", it.ch === " " ? "" : it.ch));
          return;
        }
        const b = el("button", "tile");
        b.type = "button";
        b.setAttribute("aria-label", `${it.ch} menjadi ${it.out}, lihat perhitungan`);
        b.append(el("span", "o", it.out), el("span", "i", it.ch));
        if (sel[panel] && sel[panel].f === field && sel[panel].i === i) b.classList.add("sel");
        b.addEventListener("click", () => {
          sel[panel] = { f: field, i };
          render();
        });
        box.appendChild(b);
      });
    }

    // Pilih karakter pertama bila pilihan lama sudah tidak berlaku.
    function ensureSel(panel, data) {
      const s = sel[panel];
      if (s && data[s.f] && data[s.f][s.i] && data[s.f][s.i].type !== "lain") return;
      sel[panel] = null;
      for (const f of ["name", "date"]) {
        const i = data[f].findIndex((x) => x.type !== "lain");
        if (i >= 0) { sel[panel] = { f, i }; return; }
      }
    }

    function renderExplain(id, panel, data, dir) {
      const box = $(id);
      box.textContent = "";
      const s = sel[panel];
      const info = s ? explain(data[s.f][s.i], dir) : null;
      if (!info) {
        box.appendChild(el("p", "hintline", "Isi data, lalu klik salah satu kotak hasil untuk melihat perhitungannya."));
        return;
      }
      box.append(el("div", "who", info.who), el("div", "calc", info.calc), el("div", "to", info.to));
      info.notes.forEach((n) => box.appendChild(el("p", "note", n)));
    }

    function dateHint(value) {
      const hint = $("dateHint");
      const input = $("date");
      hint.className = "hint";
      input.classList.remove("valid", "invalid");
      if (!value) {
        hint.textContent = "Format dd-mm-yyyy. Tanda “-” terisi otomatis.";
        return;
      }
      const v = validDate(value);
      if (v === null) {
        hint.textContent = "Lanjutkan mengetik, formatnya dd-mm-yyyy.";
      } else if (v) {
        hint.textContent = "Tanggal valid.";
        hint.classList.add("ok");
        input.classList.add("valid");
      } else {
        hint.textContent = "Tanggal tidak valid. Periksa hari, bulan, dan tahun.";
        hint.classList.add("bad");
        input.classList.add("invalid");
      }
    }

    // Isi kolom dekripsi dari hasil enkripsi (dipanggil saat sisi enkripsi berubah).
    function syncDecryptInputs() {
      const k = getKey();
      $("decNameIn").value = joinOut(shiftText($("name").value, k, 1));
      $("decDateIn").value = joinOut(shiftText($("date").value, k, 1));
    }

    function render() {
      const k = getKey();
      const kd = k % 10;

      // Rumus dan konsep
      $("fEnc").textContent = `E(x) = (x + ${k}) mod 26`;
      $("fDec").textContent = `D(x) = (x ${MINUS} ${k}) mod 26`;
      $("fNote").textContent = `Huruf memakai modulo 26. Angka memakai modulo 10 dengan k mod 10 = ${kd}.`;

      $("c1").innerHTML = "<b>Kongruensi modulo.</b> Hasil <code>x + k</code> dibawa kembali ke rentang 0–25 dengan mod 26, sehingga Z yang digeser maju menjadi A.";
      $("c2").innerHTML = `<b>Invers aditif.</b> Dekripsi memakai ${MINUS}k, yaitu <code>${MINUS}${k} ≡ ${26 - k} (mod 26)</code>. Mundur ${k} langkah sama dengan maju ${26 - k} langkah.`;
      $("c3").innerHTML = "<b>Pembuktian.</b> <code>(x + k) − k ≡ x (mod 26)</code>, jadi D(E(x)) = x. Itu sebabnya dekripsi selalu mengembalikan data asli.";
      $("c4").innerHTML = `<b>Dua modulus.</b> Huruf memakai mod 26, angka memakai mod 10 dengan <code>k mod 10 = ${kd}</code>.` +
        (kd === 0 ? " Pada kunci ini angka tidak berubah." : "");

      // Enkripsi
      const nameIn = $("name").value;
      const dateIn = $("date").value;
      const enc = { name: shiftText(nameIn, k, 1), date: shiftText(dateIn, k, 1) };
      ensureSel("enc", enc);
      tiles("tilesEncName", enc.name, "enc", "name");
      tiles("tilesEncDate", enc.date, "enc", "date");
      renderExplain("expEnc", "enc", enc, 1);
      dateHint(dateIn);

      // Dekripsi
      const dec = {
        name: shiftText($("decNameIn").value, k, -1),
        date: shiftText($("decDateIn").value, k, -1),
      };
      ensureSel("dec", dec);
      tiles("tilesDecName", dec.name, "dec", "name");
      tiles("tilesDecDate", dec.date, "dec", "date");
      renderExplain("expDec", "dec", dec, -1);

      // Pembuktian bahwa dekripsi mengembalikan data asli
      const verdict = $("verdict");
      const fromEnc = $("decNameIn").value === joinOut(enc.name) && $("decDateIn").value === joinOut(enc.date);
      if (fromEnc && (nameIn || dateIn)) {
        const same = joinOut(dec.name) === nameIn && joinOut(dec.date) === dateIn;
        verdict.hidden = false;
        verdict.classList.toggle("diff", !same);
        verdict.textContent = same
          ? "✓ Dekripsi mengembalikan data asli: D(E(x)) = x"
          : "Hasil dekripsi berbeda dari data asli.";
      } else {
        verdict.hidden = true;
      }
    }

    // Perubahan di sisi enkripsi ikut mengisi sisi dekripsi.
    function fromEncryptSide() {
      syncDecryptInputs();
      render();
    }

    let toastTimer;
    function toast(msg) {
      const t = $("toast");
      t.textContent = msg;
      t.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
    }

    // Kunci
    $("keyRange").addEventListener("input", (e) => { $("key").value = e.target.value; fromEncryptSide(); });
    $("key").addEventListener("input", (e) => {
      const n = parseInt(e.target.value, 10);
      if (!Number.isNaN(n)) $("keyRange").value = clampKey(n);
      fromEncryptSide();
    });
    $("key").addEventListener("blur", () => setKeyAndSync(getKey()));
    $("keyMinus").addEventListener("click", () => setKeyAndSync(getKey() - 1));
    $("keyPlus").addEventListener("click", () => setKeyAndSync(getKey() + 1));
    function setKeyAndSync(n) {
      n = clampKey(n);
      $("key").value = n;
      $("keyRange").value = n;
      fromEncryptSide();
    }

    // Data
    $("name").addEventListener("input", fromEncryptSide);
    $("date").addEventListener("input", (e) => {
      e.target.value = maskDate(e.target.value);
      fromEncryptSide();
    });

    $("btnExample").addEventListener("click", () => {
      $("name").value = CONTOH.nama;
      $("date").value = CONTOH.tanggal;
      sel.enc = null;
      sel.dec = null;
      fromEncryptSide();
      toast("Contoh terisi: " + CONTOH.nama);
    });

    $("btnClear").addEventListener("click", () => {
      $("name").value = "";
      $("date").value = "";
      sel.enc = null;
      sel.dec = null;
      fromEncryptSide();
      $("name").focus();
    });

    // Dekripsi teks sandi lain secara manual
    $("decNameIn").addEventListener("input", render);
    $("decDateIn").addEventListener("input", (e) => {
      e.target.value = maskDate(e.target.value);
      render();
    });

    // Salin
    document.querySelectorAll(".copy").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const target = $(btn.dataset.copy);
        const text = target.dataset.text;
        if (!text) return toast("Belum ada hasil untuk disalin");
        try {
          await navigator.clipboard.writeText(text);
          toast("Tersalin");
        } catch (err) {
          const range = document.createRange();
          range.selectNodeContents(target);
          const s = window.getSelection();
          s.removeAllRanges();
          s.addRange(range);
          toast("Teks terpilih, salin dengan Ctrl+C");
        }
      });
    });

    render();
  })();
}
