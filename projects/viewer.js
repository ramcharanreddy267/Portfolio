(() => {
  const script = new URL(document.currentScript.src);
  const asset = path => new URL("previews/" + path + script.search, script);

  function display(root, sheets, initial, modal = false) {
    root.innerHTML = `
      <div class="sheet-tools">
        <select aria-label="Worksheet"></select>
        ${modal ? `<div class="sheet-actions">
          <button data-fit="width">Fit width</button>
          <button data-fit="screen">Fit screen</button>
          <button aria-label="Zoom out">−</button><output></output>
          <button aria-label="Zoom in">+</button>
        </div><a download>Download Excel</a>` : ""}
        <button class="sheet-toggle">${modal ? "Close" : "View Full Model"}</button>
      </div>
      <div class="sheet-scroll" tabindex="0" role="region"><img alt=""></div>`;
    const select = root.querySelector("select");
    const toggle = root.querySelector(".sheet-toggle");
    const area = root.querySelector(".sheet-scroll");
    const image = area.querySelector("img");
    const label = root.getAttribute("aria-label");
    let mode = "read";
    let scale = 1;

    function resize() {
      if (!modal || !image.naturalWidth || !area.clientWidth) return;
      const width = area.clientWidth / image.naturalWidth;
      if (mode === "read") scale = Math.max(width, 0.45);
      if (mode === "width") scale = width;
      if (mode === "screen") scale = Math.min(width, area.clientHeight / image.naturalHeight);
      image.style.width = Math.floor(image.naturalWidth * scale) + "px";
      root.querySelector("output").textContent = Math.round(scale * 100) + "%";
      root.querySelectorAll("[data-fit]").forEach(button =>
        button.setAttribute("aria-pressed", button.dataset.fit === mode));
    }

    function choose(name) {
      select.value = name;
      area.setAttribute("aria-label", name + " preview");
      image.alt = label + " — " + name;
      image.src = asset(sheets[name]);
      area.scrollTo(0, 0);
    }
    for (const name of Object.keys(sheets)) select.add(new Option(name, name));
    select.onchange = () => choose(select.value);
    image.onload = resize;
    image.onerror = () => { image.alt = "Preview unavailable. Download Excel to review this worksheet."; };
    choose(initial);

    if (modal) {
      root.querySelector("a").href = new URL(root.dataset.model + ".xlsx", script);
      toggle.onclick = () => root.close();
      const [width, screen, minus, plus] = root.querySelectorAll(".sheet-actions button");
      function fit(value) {
        mode = value;
        resize();
        area.scrollTo(0, 0);
      }
      width.onclick = () => fit("width");
      screen.onclick = () => fit("screen");
      function zoom(factor) {
        const previous = scale;
        scale = Math.min(3, Math.max(0.025, scale * factor));
        mode = "manual";
        resize();
        area.scrollTo(area.scrollLeft * scale / previous, area.scrollTop * scale / previous);
      }
      minus.onclick = () => zoom(0.8);
      plus.onclick = () => zoom(1.25);
      const observer = new ResizeObserver(resize);
      observer.observe(area);
      root.addEventListener("close", () => observer.disconnect());
      return;
    }

    function enlarge() {
      const dialog = document.createElement("dialog");
      dialog.className = "model-viewer";
      dialog.dataset.model = root.dataset.model;
      dialog.setAttribute("aria-label", label);
      document.body.append(dialog);
      display(dialog, sheets, select.value, true);
      dialog.onclose = () => {
        const name = dialog.querySelector("select").value;
        if (name !== select.value) choose(name);
        dialog.remove();
        document.documentElement.classList.remove("sheet-open");
        toggle.focus({ preventScroll: true });
      };
      dialog.showModal();
      document.documentElement.classList.add("sheet-open");
    }
    toggle.setAttribute("aria-haspopup", "dialog");
    toggle.onclick = enlarge;
    image.onclick = enlarge;
  }

  async function load(root) {
    try {
      const response = await fetch(asset(root.dataset.model + ".json"));
      if (!response.ok) throw new Error(response.status);
      const sheets = await response.json();
      display(root, sheets, sheets.Sensitivity ? "Sensitivity" : Object.keys(sheets)[0]);
    } catch {
      root.textContent = "Preview unavailable. Download Excel to view the model.";
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      load(entry.target);
    }
  }, { rootMargin: "500px" });
  document.querySelectorAll("[data-model]").forEach(root => observer.observe(root));
})();
