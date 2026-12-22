// Each page is rendered from the original PDF at build time. Only the current
// page is loaded. The text alternative uses the same page index as the image.
(() => {
  const section = document.querySelector("#report");
  const reader = section.querySelector(".reader");
  const dialog = section.querySelector("dialog");
  const paper = reader.querySelector(".paper");
  const page = reader.querySelector("select");
  const details = reader.querySelector("details");
  const transcript = reader.querySelector(".transcript");
  const status = reader.querySelector(".reader-status");
  const image = paper.querySelector("img");
  const controls = Object.fromEntries(
    [...reader.querySelectorAll("button")].map((b) => [b.dataset.action, b]),
  );
  const url = () => "reports/" + section.dataset.report + "/" + page.value;
  const total = page.options.length;
  let zoom = 1;
  let initialSize = true;
  function resize(factor) {
    const oldWidth = image.clientWidth;
    const x = paper.scrollLeft + paper.clientWidth / 2;
    const y = paper.scrollTop + paper.clientHeight / 2;
    zoom = Math.max(1, Math.min(4, factor));
    paper.toggleAttribute("data-fit", zoom === 1);
    image.style.width = Math.round(Math.min(900, paper.clientWidth) * zoom) + "px";
    controls.fit.textContent = Math.round(zoom * 100) + "%";
    controls.fit.setAttribute("aria-label", controls.fit.textContent + " · Fit width");
    controls.out.disabled = zoom === 1;
    controls.in.disabled = zoom === 4;
    // The first layout may still be measuring the lazy image placeholder.
    // Preserve the reader's centre only on subsequent resizes or zooms.
    if (initialSize) {
      initialSize = false;
      paper.scrollTo(0, 0);
    } else if (oldWidth && image.complete && image.naturalWidth) {
      const ratio = image.clientWidth / oldWidth;
      paper.scrollTo(zoom === 1 ? 0 : x * ratio - paper.clientWidth / 2, y * ratio - paper.clientHeight / 2);
    }
  }
  new ResizeObserver(() => resize(zoom)).observe(paper);
  controls.in.onclick = () => resize(zoom + 0.25);
  controls.out.onclick = () => resize(zoom - 0.25);
  controls.fit.onclick = () => resize(1);
  async function loadText() {
    if (!details.open) return;
    const source = url();
    transcript.textContent = "Loading page text…";
    try {
      const response = await fetch(source + ".txt");
      if (!response.ok) throw new Error();
      const content = await response.text();
      if (source === url()) transcript.textContent = content;
    } catch {
      if (source === url()) transcript.textContent = "Page text is unavailable.";
    }
  }
  details.ontoggle = loadText;
  image.onload = () => (status.textContent = "");
  image.onerror = () => (status.textContent = "This page could not load. Please refresh the page.");
  function show(index) {
    if (index < 1 || index > total) return;
    page.value = index;
    controls.prev.disabled = index === 1;
    controls.next.disabled = index === total;
    status.textContent = "Loading page " + index + "…";
    image.alt = "Report page " + index + " of " + total;
    image.src = url() + ".webp";
    paper.scrollTo(0, 0);
    loadText();
  }
  controls.prev.onclick = () => show(Number(page.value) - 1);
  controls.next.onclick = () => show(Number(page.value) + 1);
  page.onchange = () => show(Number(page.value));
  paper.onkeydown = (e) => {
    if (zoom !== 1) return;
    if (e.key === "ArrowRight") controls.next.click();
    if (e.key === "ArrowLeft") controls.prev.click();
  };
  // At fit width a deliberate horizontal swipe turns a page. Native scrolling
  // and panning retain control for vertical gestures, pinch and zoomed pages.
  let start;
  paper.addEventListener(
    "touchstart",
    (event) => {
      start = event.touches.length === 1 && zoom === 1 ? event.touches[0] : null;
    },
    { passive: true },
  );
  paper.addEventListener("touchcancel", () => (start = null), { passive: true });
  paper.addEventListener(
    "touchend",
    (event) => {
      if (!start || zoom !== 1) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(54, 2 * Math.abs(dy))) show(Number(page.value) + (dx < 0 ? 1 : -1));
    },
    { passive: true },
  );
  controls.expand.onclick = () => {
    if (dialog.open) {
      dialog.close();
      return;
    }
    dialog.append(reader);
    controls.expand.textContent = "Close";
    dialog.showModal();
    controls.expand.focus({ preventScroll: true });
  };
  dialog.onclose = () => {
    section.insertBefore(reader, dialog);
    controls.expand.textContent = "Expand";
    controls.expand.focus({ preventScroll: true });
  };
})();
