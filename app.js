// --- Navigacija unutar frameworka ---
const funZoneBtn = document.getElementById("funZoneBtn");
const funZoneMenu = document.getElementById("funZoneMenu");
const views = document.querySelectorAll(".view");

function prikaziPogled(viewName) {
  views.forEach((v) => v.classList.remove("active"));
  const target = document.getElementById(`view-${viewName}`);
  if (target) {
    target.classList.add("active");
  }
  funZoneMenu.classList.remove("open");
}

funZoneBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  funZoneMenu.classList.toggle("open");
});

document.addEventListener("click", () => {
  funZoneMenu.classList.remove("open");
});

document.querySelectorAll("[data-view]").forEach((btn) => {
  btn.addEventListener("click", () => {
    prikaziPogled(btn.dataset.view);
  });
});

// --- Zajedničko dugme: Snimi kao PDF ---
document.querySelectorAll(".shared-pdf-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const aktivniPogled = document.querySelector(".view.active");
    if (!aktivniPogled || !window.html2canvas || !window.jspdf) {
      alert("PDF izvoz nije dostupan u ovom trenutku.");
      return;
    }
    const platno = await window.html2canvas(aktivniPogled);
    const imgData = platno.toDataURL("image/png");
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const sirina = pdf.internal.pageSize.getWidth();
    const proporcija = platno.height / platno.width;
    pdf.addImage(imgData, "PNG", 20, 20, sirina - 40, (sirina - 40) * proporcija);
    pdf.save(`${aktivniPogled.id}.pdf`);
  });
});

// --- Zajednički pop-up: Pošalji mailom ---
const mailModal = document.getElementById("mailModal");
const mailInput = document.getElementById("mailInput");
const mailSendBtn = document.getElementById("mailSendBtn");
const mailCancelBtn = document.getElementById("mailCancelBtn");

document.querySelectorAll(".shared-mail-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    mailInput.value = "";
    mailModal.classList.remove("hidden");
    mailInput.focus();
  });
});

mailCancelBtn.addEventListener("click", () => {
  mailModal.classList.add("hidden");
});

mailSendBtn.addEventListener("click", () => {
  const primalac = mailInput.value.trim();
  if (!primalac) {
    alert("Unesite e-mail adresu.");
    return;
  }
  const aktivniNaslov = document.querySelector(".view.active h2")?.textContent || "IPI Akademija";
  const subject = encodeURIComponent(`IPI Akademija - ${aktivniNaslov}`);
  const body = encodeURIComponent(`Pozdrav,\n\nŠaljem prikaz sa stranice: ${aktivniNaslov}.`);
  window.location.href = `mailto:${encodeURIComponent(primalac)}?subject=${subject}&body=${body}`;
  mailModal.classList.add("hidden");
});

// --- Whiteboard logika ---
const wbCanvas = document.getElementById("wbCanvas");
const wbCtx = wbCanvas.getContext("2d");
const wbColor = document.getElementById("wbColor");
const wbSize = document.getElementById("wbSize");
const wbEraserBtn = document.getElementById("wbEraserBtn");
const wbClearBtn = document.getElementById("wbClearBtn");
const wbPngBtn = document.getElementById("wbPngBtn");

let wbDrawing = false;
let wbErasing = false;

function wbResetPozadina() {
  wbCtx.save();
  wbCtx.fillStyle = "#ffffff";
  wbCtx.fillRect(0, 0, wbCanvas.width, wbCanvas.height);
  wbCtx.restore();
}
wbResetPozadina();

function wbKoordinate(e) {
  const rect = wbCanvas.getBoundingClientRect();
  const scaleX = wbCanvas.width / rect.width;
  const scaleY = wbCanvas.height / rect.height;
  const cx = e.clientX ?? e.touches?.[0]?.clientX;
  const cy = e.clientY ?? e.touches?.[0]?.clientY;
  return {
    x: (cx - rect.left) * scaleX,
    y: (cy - rect.top) * scaleY,
  };
}

function wbStart(e) {
  wbDrawing = true;
  const { x, y } = wbKoordinate(e);
  wbCtx.beginPath();
  wbCtx.moveTo(x, y);
}

function wbEnd() {
  wbDrawing = false;
  wbCtx.beginPath();
}

function wbDraw(e) {
  if (!wbDrawing) return;
  const { x, y } = wbKoordinate(e);
  wbCtx.lineWidth = wbSize.value;
  wbCtx.lineCap = "round";
  wbCtx.strokeStyle = wbErasing ? "#ffffff" : wbColor.value;
  wbCtx.lineTo(x, y);
  wbCtx.stroke();
  wbCtx.beginPath();
  wbCtx.moveTo(x, y);
}

wbCanvas.addEventListener("mousedown", wbStart);
wbCanvas.addEventListener("mousemove", wbDraw);
window.addEventListener("mouseup", wbEnd);

wbCanvas.addEventListener("touchstart", wbStart, { passive: true });
wbCanvas.addEventListener("touchmove", (e) => {
  wbDraw(e);
  e.preventDefault();
}, { passive: false });
wbCanvas.addEventListener("touchend", wbEnd);

wbEraserBtn.addEventListener("click", () => {
  wbErasing = !wbErasing;
  wbEraserBtn.textContent = wbErasing ? "Piši" : "Briši";
});

wbClearBtn.addEventListener("click", wbResetPozadina);

wbPngBtn.addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = wbCanvas.toDataURL("image/png");
  a.download = "whiteboard.png";
  a.click();
});
// --- Visual Board logika ---
const vbBoard = document.getElementById("vbBoard");
const vbAddNoteBtn = document.getElementById("vbAddNoteBtn");
const vbAddQuoteBtn = document.getElementById("vbAddQuoteBtn");
const vbAddStickerBtn = document.getElementById("vbAddStickerBtn");
const vbSaveBtn = document.getElementById("vbSaveBtn");
const vbClearBtn = document.getElementById("vbClearBtn");

const VB_STORAGE_KEY = "ipi_visual_board_v1";
const vbBoje = ["#fef08a", "#fbcfe8", "#bae6fd", "#bbf7d0", "#fed7aa"];

// Prilagodi putanje prema stvarnim nazivima slika u tvom folderu slika/
const vbSlike = [
  "slike/slika1.png",
  "slike/slika2.png",
  "slike/slika3.png",
  "slike/slika4.png"

];

let vbBrojacBoja = 0;
let vbIndeksSlike = 0;
let aktivniElement = null;
let offsetX = 0;
let offsetY = 0;

function napraviVbElement({ tip, tekst = "", slikaUrl = "", x = 30, y = 30, boja = "" }) {
  if (!vbBoard) return;

  const el = document.createElement("div");
  el.className = `vb-item vb-${tip}`;
  el.dataset.tip = tip;
  el.dataset.slikaUrl = slikaUrl;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;

  if (tip === "note" && boja) {
    el.style.background = boja;
  }

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "vb-delete";
  delBtn.title = "Ukloni";
  delBtn.textContent = "×";
  delBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    el.remove();
  });
  el.appendChild(delBtn);

  if (tip === "card" && slikaUrl) {
    const img = document.createElement("img");
    img.src = slikaUrl;
    img.alt = tekst || "Vizualna kartica";
    el.appendChild(img);
  }

  const sadrzaj = document.createElement("div");
  sadrzaj.className = "vb-editable";
  sadrzaj.contentEditable = "true";
  sadrzaj.textContent = tekst;
  el.appendChild(sadrzaj);

  el.addEventListener("mousedown", (e) => {
    if (e.target === delBtn || e.target.isContentEditable) return;
    aktivniElement = el;
    const rect = el.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
  });

  vbBoard.appendChild(el);
}

document.addEventListener("mousemove", (e) => {
  if (!aktivniElement || !vbBoard) return;
  const boardRect = vbBoard.getBoundingClientRect();
  const maxX = Math.max(0, vbBoard.clientWidth - aktivniElement.offsetWidth);
  const maxY = Math.max(0, vbBoard.clientHeight - aktivniElement.offsetHeight);

  let noviX = e.clientX - boardRect.left - offsetX;
  let noviY = e.clientY - boardRect.top - offsetY;

  noviX = Math.max(0, Math.min(noviX, maxX));
  noviY = Math.max(0, Math.min(noviY, maxY));

  aktivniElement.style.left = `${noviX}px`;
  aktivniElement.style.top = `${noviY}px`;
});

document.addEventListener("mouseup", () => {
  aktivniElement = null;
});

vbAddNoteBtn?.addEventListener("click", () => {
  const boja = vbBoje[vbBrojacBoja % vbBoje.length];
  vbBrojacBoja++;
  napraviVbElement({
    tip: "note",
    tekst: "Nova bilješka...",
    x: 24 + ((vbBrojacBoja * 18) % 180),
    y: 24 + ((vbBrojacBoja * 14) % 140),
    boja,
  });
});

vbAddQuoteBtn?.addEventListener("click", () => {
  napraviVbElement({
    tip: "quote",
    tekst: "„Upornost spaja ideju i rezultat.“",
    x: 90,
    y: 70,
  });
});

vbAddStickerBtn?.addEventListener("click", () => {
  const podrazumijevanaSlika = vbSlike[vbIndeksSlike % vbSlike.length];
  vbIndeksSlike++;

  const izbor = prompt(
    "Unesi putanju/URL slike (ostavi kako jeste za sljedeću tvoju sliku):",
    podrazumijevanaSlika
  );
  if (izbor === null) return;

  const opis = prompt("Opis ili naslov kartice:", "Ideja / Inspiracija") ?? "Ideja";
  napraviVbElement({
    tip: "card",
    tekst: opis,
    slikaUrl: izbor.trim(),
    x: 110 + ((vbIndeksSlike * 25) % 140),
    y: 70 + ((vbIndeksSlike * 20) % 110),
  });
});

vbSaveBtn?.addEventListener("click", () => {
  if (!vbBoard) return;
  const boardRect = vbBoard.getBoundingClientRect();
  const stavke = Array.from(vbBoard.querySelectorAll(".vb-item")).map((el) => {
    const rect = el.getBoundingClientRect();
    return {
      tip: el.dataset.tip,
      slikaUrl: el.dataset.slikaUrl || "",
      tekst: el.querySelector(".vb-editable")?.textContent || "",
      boja: el.style.background || "",
      x: Math.round(rect.left - boardRect.left),
      y: Math.round(rect.top - boardRect.top),
    };
  });
  localStorage.setItem(VB_STORAGE_KEY, JSON.stringify(stavke));
  alert("Visual Board je sačuvan.");
});

vbClearBtn?.addEventListener("click", () => {
  if (!vbBoard) return;
  vbBoard.innerHTML = "";
  localStorage.removeItem(VB_STORAGE_KEY);
});

(function ucitajVbIzStorage() {
  const sacuvano = localStorage.getItem(VB_STORAGE_KEY);
  if (!sacuvano || !vbBoard) return;
  try {
    const stavke = JSON.parse(sacuvano);
    stavke.forEach((stavka) => napraviVbElement(stavka));
  } catch (err) {
    console.error("Greška pri učitavanju Visual Boarda:", err);
  }
})();