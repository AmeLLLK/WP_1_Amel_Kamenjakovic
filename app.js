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