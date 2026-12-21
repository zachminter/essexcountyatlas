/*
  Two things for the site's figures.

  1. Every chart and figure image (images/...) opens larger when clicked, or
     with Enter or Space when focused. The enlarged view is a <dialog>; it
     closes on Escape or a click anywhere.

  2. A story chapter may carry a figure meant to sit beside the map rather
     than in the text card: <div class="side-figure" hidden>...</div> in the
     chapter's text. While that chapter is the active one, its figure shows in
     a panel on the right of the screen.

  Loaded on every page with
    <script type="module" src="js/figures.js"></script>
*/

// ---- 1. Click to enlarge -------------------------------------------------------------------
const dialog = document.createElement("dialog");
dialog.className = "figure-zoom";
dialog.setAttribute("aria-label", "Enlarged figure");
dialog.innerHTML = '<img alt=""><p class="figure-zoom-hint">Press Esc or click to close</p>';
document.body.append(dialog);
const big = dialog.querySelector("img");
dialog.addEventListener("click", () => dialog.close());

const isFigure = (el) => el instanceof HTMLImageElement && /(^|\/)images\//.test(el.getAttribute("src") || "")
  && !dialog.contains(el);

function open(img) {
  big.src = img.currentSrc || img.src;
  big.alt = img.alt;
  dialog.showModal();
}

function prepare(root) {
  for (const img of root.querySelectorAll("img")) {
    if (!isFigure(img) || img.dataset.zoom) continue;
    img.dataset.zoom = "1";
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", `Enlarge: ${img.alt || "figure"}`);
  }
}
document.addEventListener("click", (e) => { if (isFigure(e.target)) { e.preventDefault(); open(e.target); } });
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && isFigure(e.target)) { e.preventDefault(); open(e.target); }
});

// ---- 2. Figures beside the map -------------------------------------------------------------
const side = document.createElement("aside");
side.className = "side-figure-panel";
side.setAttribute("aria-live", "polite");
document.body.append(side);
let shown = null;

function sync() {
  const active = document.querySelector(".scrolly-chapter.is-active");
  const fig = active && active.querySelector(".side-figure");
  if (fig === shown) return;
  shown = fig;
  if (fig) {
    side.innerHTML = fig.innerHTML;
    prepare(side);
    requestAnimationFrame(() => side.classList.add("is-open"));
  } else {
    side.classList.remove("is-open");
  }
}

// Stories render their chapters after this runs: watch for them, and for the active chapter.
let queued = false;
new MutationObserver(() => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; prepare(document); sync(); });
})
  .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
prepare(document);
sync();
