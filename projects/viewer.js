(() => {
  const source = new URL(document.currentScript.src);
  const base = new URL("previews/", source);

  function tableFor(name, { widths, rows, styles }) {
    const table = document.createElement("table");
    table.setAttribute("aria-label", name);
    const cols = document.createElement("colgroup");
    const total = widths.reduce((a, b) => a + b);
    for (const width of widths) {
      const col = document.createElement("col");
      col.style.width = width / total * 100 + "%";
      cols.append(col);
    }
    table.append(cols);
    for (const cells of rows) {
      const row = table.insertRow();
      cells.forEach(([value, span, style], index) => {
        const cell = document.createElement(index ? "td" : "th");
        cell.textContent = value;
        cell.setAttribute("colspan", span);
        Object.assign(cell.style, styles[style]);
        if (name === "Model" && styles[style].backgroundColor) cell.style.color ||= "var(--ink)";
        row.append(cell);
      });
    }
    return table;
  }

  function display(root, sheets, selected, dialog) {
    root.innerHTML = `
      <div class="sheet-tools">
        <div class="sheet-options"></div>
        <div class="sheet-actions">
          ${dialog ? '<button data-fit="sheet">Whole sheet</button><button data-fit="width">Fit width</button><button aria-label="Zoom out">−</button><output></output><button aria-label="Zoom in">+</button>' : ''}
          <button class="sheet-toggle">${dialog ? "Close" : "Full screen"}</button>
        </div>
      </div>
      <div class="sheet-scroll" tabindex="0" role="region"></div>`;
    const area = root.querySelector(".sheet-scroll");
    const options = root.querySelector(".sheet-options");
    const toggle = root.querySelector(".sheet-toggle");

    let refresh;
    function select(name) {
      selected = name;
      for (const button of options.children) {
        button.setAttribute("aria-pressed", button.textContent === name);
      }
      area.setAttribute("aria-label", name + " worksheet");
      if (dialog) {
        const frame = document.createElement("div");
        const pages = document.createElement("div");
        frame.className = "sheet-frame";
        pages.className = "sheet-pages";
        const sheet = sheets[name];
        const split = name === "Model" ? sheet.rows.findIndex(row =>
          row.length === 1 && row[0][0].includes("Full Synergies")) : -1;
        // Compare the two merger scenarios side by side on wide screens.
        const parts = split > 0 ? [sheet.rows.slice(0, split), sheet.rows.slice(split)] : [sheet.rows];
        for (const rows of parts) pages.append(tableFor(name, { ...sheet, rows }));
        frame.append(pages);
        area.replaceChildren(frame);
        refresh?.();
      } else {
        area.replaceChildren(tableFor(name, sheets[name]));
      }
      area.scrollTo(0, 0);
    }

    for (const name of Object.keys(sheets)) {
      const button = document.createElement("button");
      button.textContent = name;
      button.onclick = () => select(name);
      options.append(button);
    }
    select(selected);

    if (dialog) {
      toggle.onclick = () => root.close(selected);
      const [whole, width, minus, plus] = root.querySelectorAll(".sheet-actions button");
      let mode = "sheet";
      let scale = 1;
      refresh = () => {
        if (!area.clientWidth) return;
        const frame = area.firstElementChild;
        const pages = frame.firstElementChild;
        const available = area.clientWidth - 24;
        if (mode) {
          pages.classList.toggle("compare", mode === "sheet" && available > area.clientHeight);
          scale = available / pages.offsetWidth;
          if (mode === "sheet") scale = Math.min(scale, (area.clientHeight - 24) / pages.offsetHeight);
        }
        pages.style.transform = "scale(" + scale + ")";
        frame.style.width = Math.floor(pages.offsetWidth * scale) + "px";
        frame.style.height = Math.floor(pages.offsetHeight * scale) + "px";
        root.querySelector("output").textContent = Math.round(scale * 100) + "%";
        whole.setAttribute("aria-pressed", mode === "sheet");
        width.setAttribute("aria-pressed", mode === "width");
        minus.disabled = scale <= 0.1;
        plus.disabled = scale >= 3;
      };
      for (const button of [whole, width]) {
        button.onclick = () => {
          mode = button.dataset.fit;
          refresh();
          area.scrollTo(0, 0);
        };
      }
      function zoom(factor) {
        mode = "";
        const old = scale;
        scale = Math.min(3, Math.max(0.1, scale * factor));
        refresh();
        area.scrollTo(area.scrollLeft * scale / old, area.scrollTop * scale / old);
      }
      minus.onclick = () => zoom(0.8);
      plus.onclick = () => zoom(1.25);
      const observer = new ResizeObserver(refresh);
      observer.observe(area);
      root.addEventListener("close", () => observer.disconnect());
      return;
    }

    function enlarge() {
      const modal = document.createElement("dialog");
      modal.className = "model-viewer";
      modal.setAttribute("aria-label", root.getAttribute("aria-label"));
      document.body.append(modal);
      display(modal, sheets, selected, true);
      modal.onclose = () => {
        select(modal.querySelector('.sheet-options [aria-pressed="true"]').textContent);
        modal.remove();
        document.documentElement.classList.remove("sheet-open");
        toggle.focus({ preventScroll: true });
      };
      modal.showModal();
      document.documentElement.classList.add("sheet-open");
    }
    toggle.setAttribute("aria-haspopup", "dialog");
    toggle.onclick = enlarge;
    area.onclick = () => {
      if (window.getSelection().isCollapsed) enlarge();
    };
  }

  async function load(root) {
    try {
      const response = await fetch(new URL(root.dataset.model + ".json" + source.search, base));
      if (!response.ok) throw new Error(response.status);
      const sheets = await response.json();
      display(root, sheets, Object.keys(sheets)[0], false);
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
