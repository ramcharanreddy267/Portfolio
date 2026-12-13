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
          ${dialog ? '<button aria-label="Zoom out">−</button><output></output><button aria-label="Zoom in">+</button>' : ''}
          <button class="sheet-toggle">${dialog ? "Close" : "Full screen"}</button>
        </div>
      </div>
      <div class="sheet-scroll" tabindex="0" role="region"></div>`;
    const area = root.querySelector(".sheet-scroll");
    const options = root.querySelector(".sheet-options");
    const toggle = root.querySelector(".sheet-toggle");

    function select(name) {
      selected = name;
      for (const button of options.children) {
        button.setAttribute("aria-pressed", button.textContent === name);
      }
      area.setAttribute("aria-label", name + " worksheet");
      area.replaceChildren(tableFor(name, sheets[name]));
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
      const [minus, plus] = root.querySelectorAll(".sheet-actions button");
      let zoom = 100;
      function resize(value) {
        zoom = value;
        area.style.setProperty("--zoom", value / 100);
        root.querySelector("output").textContent = value + "%";
        minus.disabled = value <= 75;
        plus.disabled = value >= 250;
      }
      minus.onclick = () => resize(zoom - 25);
      plus.onclick = () => resize(zoom + 25);
      resize(zoom);
      return;
    }

    function enlarge() {
      const modal = document.createElement("dialog");
      modal.className = "model-viewer";
      modal.setAttribute("aria-label", root.getAttribute("aria-label"));
      document.body.append(modal);
      display(modal, sheets, selected, true);
      modal.onclose = () => {
        select(modal.querySelector('[aria-pressed="true"]').textContent);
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
