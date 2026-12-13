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
// --- Kanban Board logika ---
const addTaskBtn = document.getElementById("addTaskBtn");
const saveBoardBtn = document.getElementById("saveBoardBtn");
const clearBoardBtn = document.getElementById("clearBoardBtn");

const taskModal = document.getElementById("taskModal");
const taskInput = document.getElementById("taskInput");
const modalAdd = document.getElementById("modalAdd");
const modalCancel = document.getElementById("modalCancel");

const clearModal = document.getElementById("clearModal");
const clearYes = document.getElementById("clearYes");
const clearNo = document.getElementById("clearNo");

const kbTaskLists = document.querySelectorAll(".kb-task-list");
const KB_STORAGE_KEY = "ipi_kanban_board_v1";

let draggedTask = null;

function sacuvajKanbanStanje() {
  const podaci = {
    todo: [],
    progress: [],
    done: [],
  };

  kbTaskLists.forEach((lista) => {
    const status = lista.dataset.status;
    if (!podaci[status]) return;
    lista.querySelectorAll(".kb-task").forEach((taskEl) => {
      const tekst = taskEl.querySelector(".kb-task-text")?.textContent?.trim();
      if (tekst) {
        podaci[status].push(tekst);
      }
    });
  });

  localStorage.setItem(KB_STORAGE_KEY, JSON.stringify(podaci));
}

function napraviKanbanZadatak(tekst, kolonaStatus = "todo") {
  const ciljnaLista = document.querySelector(`.kb-task-list[data-status="${kolonaStatus}"]`);
  if (!ciljnaLista || !tekst.trim()) return;

  const taskEl = document.createElement("div");
  taskEl.className = "kb-task";
  taskEl.draggable = true;

  const tekstSpan = document.createElement("span");
  tekstSpan.className = "kb-task-text";
  tekstSpan.textContent = tekst.trim();

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "kb-task-delete";
  delBtn.title = "Obriši zadatak";
  delBtn.textContent = "×";
  delBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    taskEl.remove();
    sacuvajKanbanStanje();
  });

  taskEl.addEventListener("dragstart", () => {
    draggedTask = taskEl;
    taskEl.classList.add("dragging");
  });

  taskEl.addEventListener("dragend", () => {
    taskEl.classList.remove("dragging");
    draggedTask = null;
    kbTaskLists.forEach((l) => l.classList.remove("drag-over"));
    sacuvajKanbanStanje();
  });

  taskEl.appendChild(tekstSpan);
  taskEl.appendChild(delBtn);
  ciljnaLista.appendChild(taskEl);
}

kbTaskLists.forEach((lista) => {
  lista.addEventListener("dragover", (e) => {
    e.preventDefault();
    lista.classList.add("drag-over");
  });

  lista.addEventListener("dragleave", () => {
    lista.classList.remove("drag-over");
  });

  lista.addEventListener("drop", (e) => {
    e.preventDefault();
    lista.classList.remove("drag-over");
    if (draggedTask) {
      lista.appendChild(draggedTask);
      sacuvajKanbanStanje();
    }
  });
});

addTaskBtn?.addEventListener("click", () => {
  if (!taskModal || !taskInput) return;
  taskInput.value = "";
  taskModal.classList.remove("hidden");
  taskInput.focus();
});

modalCancel?.addEventListener("click", () => {
  taskModal?.classList.add("hidden");
});

function potvrdiNoviZadatak() {
  if (!taskInput) return;
  const tekst = taskInput.value.trim();
  if (!tekst) {
    alert("Unesite naziv zadatka.");
    taskInput.focus();
    return;
  }
  napraviKanbanZadatak(tekst, "todo");
  sacuvajKanbanStanje();
  taskModal?.classList.add("hidden");
}

modalAdd?.addEventListener("click", potvrdiNoviZadatak);

taskInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    potvrdiNoviZadatak();
  }
});

saveBoardBtn?.addEventListener("click", () => {
  sacuvajKanbanStanje();
  alert("Kanban ploča je sačuvana.");
});

clearBoardBtn?.addEventListener("click", () => {
  clearModal?.classList.remove("hidden");
});

clearNo?.addEventListener("click", () => {
  clearModal?.classList.add("hidden");
});

clearYes?.addEventListener("click", () => {
  kbTaskLists.forEach((lista) => {
    lista.innerHTML = "";
  });
  localStorage.removeItem(KB_STORAGE_KEY);
  clearModal?.classList.add("hidden");
});

(function ucitajKanbanIzStorage() {
  const sacuvano = localStorage.getItem(KB_STORAGE_KEY);
  if (sacuvano) {
    try {
      const podaci = JSON.parse(sacuvano);
      ["todo", "progress", "done"].forEach((status) => {
        if (Array.isArray(podaci[status])) {
          podaci[status].forEach((tekst) => napraviKanbanZadatak(tekst, status));
        }
      });
      return;
    } catch (err) {
      console.error("Greška pri učitavanju Kanban ploče:", err);
    }
  }

  // Početni primjeri zadataka pri prvom otvaranju
  napraviKanbanZadatak("Završiti Kanban ploču", "todo");
  napraviKanbanZadatak("Pripremiti README i GitHub push", "progress");
  napraviKanbanZadatak("Postaviti Whiteboard i Visual Board", "done");
})();
// --- Akvarijum logika ---
const aqTank = document.getElementById("aqTank");
const aqWaterOverlay = document.getElementById("aqWaterOverlay");
const aqAddFishBtn = document.getElementById("aqAddFishBtn");
const aqAddPlantBtn = document.getElementById("aqAddPlantBtn");
const aqAddBubbleBtn = document.getElementById("aqAddBubbleBtn");
const aqWaterColor = document.getElementById("aqWaterColor");
const aqSaveBtn = document.getElementById("aqSaveBtn");
const aqPngBtn = document.getElementById("aqPngBtn");
const aqClearBtn = document.getElementById("aqClearBtn");

const AQ_STORAGE_KEY = "ipi_aquarium_v1";
const aqRibe = ["🐠", "🐡", "🐟", "🦈", "🐬"];
const aqBiljke = ["🌿", "🪸", "🪨", "🌱"];
const aqMjehurici = ["🫧", "💧"];

let aqFishIdx = 0;
let aqPlantIdx = 0;
let aqBubbleIdx = 0;
let aqAktivniElement = null;
let aqOffsetX = 0;
let aqOffsetY = 0;

function napraviAqElement({ ikona, naziv = "", x = 60, y = 70 }) {
  if (!aqTank) return;

  const el = document.createElement("div");
  el.className = "aq-item";
  el.dataset.ikona = ikona;
  el.dataset.naziv = naziv;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;

  const ikonaSpan = document.createElement("span");
  ikonaSpan.textContent = ikona;
  el.appendChild(ikonaSpan);

  if (naziv) {
    const nazivSpan = document.createElement("span");
    nazivSpan.className = "aq-label";
    nazivSpan.textContent = naziv;
    el.appendChild(nazivSpan);
  }

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "aq-delete";
  delBtn.title = "Ukloni";
  delBtn.textContent = "×";
  delBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    el.remove();
  });
  el.appendChild(delBtn);

  el.addEventListener("mousedown", (e) => {
    if (e.target === delBtn) return;
    aqAktivniElement = el;
    const rect = el.getBoundingClientRect();
    aqOffsetX = e.clientX - rect.left;
    aqOffsetY = e.clientY - rect.top;
  });

  aqTank.appendChild(el);
}

document.addEventListener("mousemove", (e) => {
  if (!aqAktivniElement || !aqTank) return;
  const tankRect = aqTank.getBoundingClientRect();
  const maxX = Math.max(0, aqTank.clientWidth - aqAktivniElement.offsetWidth);
  const maxY = Math.max(0, aqTank.clientHeight - aqAktivniElement.offsetHeight - 20);

  let noviX = e.clientX - tankRect.left - aqOffsetX;
  let noviY = e.clientY - tankRect.top - aqOffsetY;

  noviX = Math.max(0, Math.min(noviX, maxX));
  noviY = Math.max(0, Math.min(noviY, maxY));

  aqAktivniElement.style.left = `${noviX}px`;
  aqAktivniElement.style.top = `${noviY}px`;
});

document.addEventListener("mouseup", () => {
  aqAktivniElement = null;
});

aqAddFishBtn?.addEventListener("click", () => {
  const izabranaRiba = document.getElementById("aqFishSelect")?.value;
  const ikona = izabranaRiba || aqRibe[aqFishIdx % aqRibe.length];
  aqFishIdx++;
  napraviAqElement({
    ikona,
    naziv: `Ribica ${aqFishIdx}`,
    x: 40 + ((aqFishIdx * 48) % 260),
    y: 45 + ((aqFishIdx * 34) % 180),
  });
});
aqAddPlantBtn?.addEventListener("click", () => {
  const ikona = aqBiljke[aqPlantIdx % aqBiljke.length];
  aqPlantIdx++;
  napraviAqElement({
    ikona,
    naziv: aqPlantIdx % 2 === 0 ? "Koralj" : "Alga",
    x: 50 + ((aqPlantIdx * 65) % 300),
    y: 230 + ((aqPlantIdx * 15) % 70),
  });
});

aqAddBubbleBtn?.addEventListener("click", () => {
  const ikona = aqMjehurici[aqBubbleIdx % aqMjehurici.length];
  aqBubbleIdx++;
  napraviAqElement({
    ikona,
    naziv: "",
    x: 90 + ((aqBubbleIdx * 42) % 320),
    y: 30 + ((aqBubbleIdx * 28) % 140),
  });
});

aqWaterColor?.addEventListener("change", () => {
  if (aqWaterOverlay) {
    aqWaterOverlay.style.background = aqWaterColor.value;
  }
});

aqSaveBtn?.addEventListener("click", () => {
  if (!aqTank) return;
  const tankRect = aqTank.getBoundingClientRect();
  const stavke = Array.from(aqTank.querySelectorAll(".aq-item")).map((el) => {
    const rect = el.getBoundingClientRect();
    return {
      ikona: el.dataset.ikona || "🐠",
      naziv: el.dataset.naziv || "",
      x: Math.round(rect.left - tankRect.left),
      y: Math.round(rect.top - tankRect.top),
    };
  });

  localStorage.setItem(
    AQ_STORAGE_KEY,
    JSON.stringify({
      bojaVode: aqWaterColor?.value || "rgba(14, 165, 233, 0.28)",
      stavke,
    })
  );
  alert("Stanje akvarijuma je sačuvano.");
});

aqPngBtn?.addEventListener("click", async () => {
  if (!aqTank || !window.html2canvas) {
    alert("PNG izvoz nije dostupan u ovom trenutku.");
    return;
  }
  const platno = await window.html2canvas(aqTank);
  const a = document.createElement("a");
  a.href = platno.toDataURL("image/png");
  a.download = "akvarijum.png";
  a.click();
});

aqClearBtn?.addEventListener("click", () => {
  if (!aqTank) return;
  aqTank.querySelectorAll(".aq-item").forEach((el) => el.remove());
  localStorage.removeItem(AQ_STORAGE_KEY);
});

(function ucitajAqIzStorage() {
  const sacuvano = localStorage.getItem(AQ_STORAGE_KEY);
  if (!aqTank) return;

  if (sacuvano) {
    try {
      const podaci = JSON.parse(sacuvano);
      if (podaci.bojaVode && aqWaterColor && aqWaterOverlay) {
        aqWaterColor.value = podaci.bojaVode;
        aqWaterOverlay.style.background = podaci.bojaVode;
      }
      if (Array.isArray(podaci.stavke)) {
        podaci.stavke.forEach((stavka) => napraviAqElement(stavka));
        return;
      }
    } catch (err) {
      console.error("Greška pri učitavanju akvarijuma:", err);
    }
  }

  // Početni izgled akvarijuma pri prvom otvaranju
  napraviAqElement({ ikona: "🐠", naziv: "Nemo", x: 90, y: 80 });
  napraviAqElement({ ikona: "🐡", naziv: "Napuhača", x: 240, y: 120 });
  napraviAqElement({ ikona: "🌿", naziv: "Alga", x: 70, y: 265 });
  napraviAqElement({ ikona: "🪸", naziv: "Koralj", x: 310, y: 270 });
})();


// --- Bingo Challenge logika ---
const bingoTable = document.getElementById("bingoTable");
const bingoResetBtn = document.getElementById("bingoResetBtn");
const bingoStatusBanner = document.getElementById("bingoStatusBanner");
const BINGO_STORAGE_KEY = "ipi_bingo_v1";

const BINGO_WIN_LINES = [
  // Redovi
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8, 9],
  [10, 11, 12, 13, 14],
  [15, 16, 17, 18, 19],
  [20, 21, 22, 23, 24],
  // Kolone
  [0, 5, 10, 15, 20],
  [1, 6, 11, 16, 21],
  [2, 7, 12, 17, 22],
  [3, 8, 13, 18, 23],
  [4, 9, 14, 19, 24],
  // Dijagonale
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
];

function provjeriBingoPobjedu() {
  if (!bingoTable || !bingoStatusBanner) return;
  const celije = Array.from(bingoTable.querySelectorAll("td"));
  const imaBingo = BINGO_WIN_LINES.some((linija) =>
    linija.every((idx) => celije[idx]?.classList.contains("marked"))
  );
  bingoStatusBanner.classList.toggle("hidden", !imaBingo);
}

function sacuvajBingoStanje() {
  if (!bingoTable) return;
  const stanje = {};
  bingoTable.querySelectorAll("td").forEach((td) => {
    const idx = td.dataset.cell;
    if (td.classList.contains("bingo-free")) return;
    if (td.classList.contains("marked")) {
      stanje[idx] = td.dataset.initials || "✓";
    }
  });
  localStorage.setItem(BINGO_STORAGE_KEY, JSON.stringify(stanje));
}

function oznaciBingoCeliju(td, inicijali) {
  td.classList.add("marked");
  td.dataset.initials = inicijali;

  let badge = td.querySelector(".bingo-initials");
  if (!badge) {
    badge = document.createElement("span");
    badge.className = "bingo-initials";
    td.appendChild(badge);
  }
  badge.textContent = `Potpis: ${inicijali}`;
}

function ocistiBingoCeliju(td) {
  td.classList.remove("marked");
  delete td.dataset.initials;
  td.querySelector(".bingo-initials")?.remove();
}

if (bingoTable) {
  const celije = bingoTable.querySelectorAll("td");

  celije.forEach((td) => {
    td.addEventListener("click", () => {
      if (td.classList.contains("bingo-free")) return;

      if (td.classList.contains("marked")) {
        ocistiBingoCeliju(td);
        sacuvajBingoStanje();
        provjeriBingoPobjedu();
        return;
      }

      const unos = prompt("Unesite inicijale kolege (najviše 2 puta ista osoba):", "");
      if (unos === null) return;
      const inicijali = (unos.trim() || "✓").toUpperCase();

      // Provjera pravila: ista osoba najviše 2 puta na kartici
      if (inicijali !== "✓") {
        const brojPonavljanja = Array.from(celije).filter(
          (c) => (c.dataset.initials || "").toUpperCase() === inicijali
        ).length;
        if (brojPonavljanja >= 2) {
          alert(`Osoba sa inicijalima "${inicijali}" je već upisana 2 puta na ovu Bingo karticu.`);
          return;
        }
      }

      oznaciBingoCeliju(td, inicijali);
      sacuvajBingoStanje();
      provjeriBingoPobjedu();
    });
  });

  // Učitaj sačuvano stanje iz localStorage
  const sacuvano = localStorage.getItem(BINGO_STORAGE_KEY);
  if (sacuvano) {
    try {
      const stanje = JSON.parse(sacuvano);
      Object.entries(stanje).forEach(([idx, inicijali]) => {
        const td = bingoTable.querySelector(`td[data-cell="${idx}"]`);
        if (td && !td.classList.contains("bingo-free")) {
          oznaciBingoCeliju(td, inicijali);
        }
      });
      provjeriBingoPobjedu();
    } catch (err) {
      console.error("Greška pri učitavanju Bingo stanja:", err);
    }
  }
}

bingoResetBtn?.addEventListener("click", () => {
  if (!bingoTable) return;
  bingoTable.querySelectorAll("td").forEach((td) => {
    if (!td.classList.contains("bingo-free")) {
      ocistiBingoCeliju(td);
    }
  });
  localStorage.removeItem(BINGO_STORAGE_KEY);
  provjeriBingoPobjedu();
});


// --- Student Quiz logika ---
const quizForm = document.getElementById("quizForm");
const quizCheckBtn = document.getElementById("quizCheckBtn");
const quizResetBtn = document.getElementById("quizResetBtn");
const quizResultBox = document.getElementById("quizResultBox");
const QUIZ_STORAGE_KEY = "ipi_quiz_v1";

const QUIZ_ANSWERS = {
  q1: ["a"],
  q2: ["ul", "ol", "li"],
  q3: ["img"],
  q4: ["href", "src", "alt"],
  q5: ["href_attr"],
};

function ocistiVizuelneOznakeKviza() {
  if (!quizForm) return;
  quizForm.querySelectorAll(".quiz-question").forEach((card) => {
    card.classList.remove("correct", "incorrect");
  });
}

function sacuvajStanjeKviza(bodovi, ukupno) {
  if (!quizForm) return;
  const odgovori = {};
  Object.keys(QUIZ_ANSWERS).forEach((qName) => {
    const oznaceni = Array.from(
      quizForm.querySelectorAll(`input[name="${qName}"]:checked`)
    ).map((el) => el.value);
    odgovori[qName] = oznaceni;
  });

  localStorage.setItem(
    QUIZ_STORAGE_KEY,
    JSON.stringify({ odgovori, bodovi, ukupno })
  );
}

function provjeriKviz(sacuvaj = true) {
  if (!quizForm || !quizResultBox) return;
  ocistiVizuelneOznakeKviza();

  let bodovi = 0;
  const pitanja = Object.keys(QUIZ_ANSWERS);

  pitanja.forEach((qName) => {
    const tacni = [...QUIZ_ANSWERS[qName]].sort();
    const izabrani = Array.from(
      quizForm.querySelectorAll(`input[name="${qName}"]:checked`)
    )
      .map((el) => el.value)
      .sort();

    const kartica = quizForm.querySelector(`.quiz-question[data-question="${qName}"]`);
    const jeTacno =
      tacni.length === izabrani.length &&
      tacni.every((val, idx) => val === izabrani[idx]);

    if (jeTacno) {
      bodovi += 1;
      kartica?.classList.add("correct");
    } else {
      kartica?.classList.add("incorrect");
    }
  });

  quizResultBox.textContent = `Rezultat: ${bodovi} / ${pitanja.length} tačnih pitanja.`;
  quizResultBox.classList.remove("hidden");

  if (sacuvaj) {
    sacuvajStanjeKviza(bodovi, pitanja.length);
  }
}

quizCheckBtn?.addEventListener("click", () => {
  provjeriKviz(true);
});

quizResetBtn?.addEventListener("click", () => {
  if (!quizForm) return;
  quizForm.reset();
  ocistiVizuelneOznakeKviza();
  localStorage.removeItem(QUIZ_STORAGE_KEY);
  if (quizResultBox) {
    quizResultBox.textContent = "";
    quizResultBox.classList.add("hidden");
  }
});

if (quizForm) {
  const sacuvanoKviza = localStorage.getItem(QUIZ_STORAGE_KEY);
  if (sacuvanoKviza) {
    try {
      const podaci = JSON.parse(sacuvanoKviza);
      if (podaci.odgovori) {
        Object.entries(podaci.odgovori).forEach(([qName, vrijednosti]) => {
          vrijednosti.forEach((val) => {
            const input = quizForm.querySelector(
              `input[name="${qName}"][value="${val}"]`
            );
            if (input) input.checked = true;
          });
        });
      }
      if (typeof podaci.bodovi === "number" && typeof podaci.ukupno === "number") {
        provjeriKviz(false);
      }
    } catch (err) {
      console.error("Greška pri učitavanju kviza:", err);
    }
  }
}