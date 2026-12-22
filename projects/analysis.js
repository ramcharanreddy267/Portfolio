// Read-only financial statements and the base-case comparison chart use
// saved Excel results. The separate scenario controls never overwrite them.
(async () => {
  const key = document.querySelector("#report").dataset.report;
  const select = document.querySelector("#worksheets select");
  const box = document.querySelector(".tablebox");
  const output = document.querySelector(".formula");
  const series = document.querySelector(".series");
  const point = document.querySelector(".point");
  const format = (n, d = 2) =>
    n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  let tables;
  try {
    const response = await fetch("tables/" + key + ".json");
    if (!response.ok) throw new Error();
    tables = await response.json();
  } catch {
    box.textContent = series.textContent = "Could not load model data. Please reload.";
    return;
  }
  function showTable(index) {
    const { sheet, title, rows } = tables[index];
    const table = document.createElement("table");
    table.setAttribute("aria-label", title);
    const head = table.createTHead(),
      body = table.createTBody();
    const note =
      sheet === "Precedent Transactions"
        ? "Deal EV in USD millions, except Altran in EUR millions."
        : sheet === "Income"
          ? "R&D is included in operating costs."
          : sheet === "Drivers"
            ? "Investment yield uses current investments only."
            : "";
    output.textContent = sheet + " · " + title + "  " + note;
    rows.forEach((row, r) => {
      const tr = (r ? body : head).insertRow();
      const group = r && !row.slice(1).some(Boolean);
      row.forEach((entry, c) => {
        if (group && c) return;
        const th = !r || !c;
        const cell = document.createElement(th ? "th" : "td");
        if (th) cell.scope = r ? "row" : "col";
        if (group) {
          cell.colSpan = row.length;
          cell.className = "subhead";
        }
        tr.append(cell);
        if (!entry) {
          cell.textContent = "—";
          return;
        }
        const { value, unit, formula, cell: addr } = entry;
        const label =
          typeof value === "number"
            ? unit === "%"
              ? format(value * 100) + "%"
              : format(
                  Math.abs(value) < 1e-8 ? 0 : value,
                  Number.isInteger(value)
                    ? 0
                    : (sheet === "Capital" && addr === "B6") || (sheet === "DCF" && addr.endsWith("18"))
                      ? 3
                      : 2,
                )
            : value;
        if (!th && typeof value === "string") cell.className = "explain";
        if (!formula || th) {
          cell.textContent = label;
          return;
        }
        const btn = document.createElement("button");
        btn.textContent = label;
        btn.title = "Inspect " + sheet + " " + addr;
        btn.onclick = () => {
          box.querySelector(".chosen")?.classList.remove("chosen");
          btn.classList.add("chosen");
          output.textContent = sheet + "!" + addr + "   " + formula;
        };
        cell.append(btn);
      });
    });
    box.replaceChildren(table);
    box.scrollTo(0, 0);
  }
  tables.forEach((t, i) => select.add(new Option(t.title, i)));
  select.onchange = () => showTable(select.selectedIndex);
  showTable(0);
  if (location.hash === "#report") document.querySelector("#report").scrollIntoView({ behavior: "instant" });

  // Read the summary sheet by cell reference so chart and table stay aligned.
  const values = Object.fromEntries(
    tables[0].rows
      .flat()
      .filter(Boolean)
      .map((c) => [c.cell, c.value]),
  );
  const [labels, metrics, points] = {
    merger: [
      ["Year 1", "Year 2", "Run rate"],
      ["Realised", "Break-even"],
      [..."BCE"].map((c) => [values[c + 6], values[c + 7]]),
    ],
    valuation: [
      ["Market", "DCF", "EV/Sales", "EV/EBITDA", "P/E", "Deals"],
      ["Price"],
      [3, 4, 5, 6, 7, 8].map((r) => [values["E" + r]]),
    ],
    paints: [
      [..."BCDEFGH"].map((c) => values[c + 4]),
      ["Operating cash flow", "Free cash flow"],
      [..."BCDEFGH"].map((c) => [values[c + 13], values[c + 15]]),
    ],
  }[key];
  const peak = Math.max(...points.flat());
  const legend = document.createElement("div");
  legend.className = "legend";
  metrics.forEach((m) => {
    const item = document.createElement("span");
    item.textContent = m;
    legend.append(item);
  });
  if (metrics.length > 1) series.before(legend);
  function highlight(i) {
    [...series.children].forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    point.textContent = series.children[i].getAttribute("aria-label");
  }
  points.forEach((group, i) => {
    const b = document.createElement("button");
    const label = labels[i];
    b.setAttribute(
      "aria-label",
      label +
        " · " +
        group.map((v, j) => metrics[j] + " ₹" + format(v) + (key === "valuation" ? "" : " cr")).join(" · "),
    );
    const bars = document.createElement("span");
    group.forEach((v) => {
      const bar = document.createElement("i");
      bar.style.height = (100 * v) / peak + "%";
      bars.append(bar);
    });
    b.append(bars);
    if (label.startsWith("EV/")) {
      const caption = document.createElement("span");
      caption.className = "multiple-label";
      caption.append("EV/", document.createElement("wbr"), label.slice(3));
      b.append(caption);
    } else {
      b.append(label);
    }
    b.onfocus = b.onclick = () => highlight(i);
    b.onpointerenter = (e) => {
      if (e.pointerType === "mouse") highlight(i);
    };
    series.append(b);
  });
  highlight(key === "valuation" ? 1 : points.length - 1);
})();
