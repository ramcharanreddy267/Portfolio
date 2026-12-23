(() => {
  const root = document.querySelector(".simulation");
  const format = (x, d = 2) =>
    x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const money = (x) => "₹" + format(x);
  const pct = (x) => format(x * 100) + "%";
  const fraction = (x) => x / 100;
  const reference = 72792.2 / 15.645;
  // Slider values are in the units shown on screen. Map display rounding back
  // to the precise spreadsheet inputs before evaluating a scenario.
  const cases = [
    {
      controls: [
        ["Annual synergies", 0, 416.03, 0.01, 269.31, (x) => money(x) + " cr"],
        ["Stock funding", 0, 100, 1, 100, (x) => x + "% stock · " + (100 - x) + "% debt"],
      ],
      calculate(amount, stock) {
        const results = merger(amount === 269.31 ? annualSynergies : amount, fraction(stock));
        return {
          metrics: [
            ["Year 1 EPS", results[0].eps, money],
            ["Run-rate EPS", results[2].eps, money],
          ],
          bars: results.map(({ eps, impact }, i) => ({
            label: ["Year 1", "Year 2", "Run rate"][i],
            value: impact,
            text: pct(impact),
            detail: pct(impact) + " vs standalone · " + money(eps) + " per share",
          })),
        };
      },
    },
    {
      controls: [
        ["WACC", 11.51, 15.51, 0.01, 13.51, (x) => format(x) + "%"],
        ["Terminal growth", 4, 6, 0.5, 5, (x) => format(x, 1) + "%"],
      ],
      calculate(rate, growth) {
        const wacc = baseWacc + (Math.round(rate * 100) - 1351) / 10000;
        const bars = [4, 4.5, 5, 5.5, 6].map((g) => {
          const value = dcf(wacc, fraction(g));
          return {
            label: format(g, 1) + "%",
            value,
            text: money(value),
            selected: g === growth,
            detail: money(value) + " per share · " + pct(value / reference - 1) + " vs reference",
          };
        });
        const price = bars.find((b) => b.selected).value;
        return {
          metrics: [
            ["DCF per share", price, money],
            ["vs March 2026", price / reference - 1, pct],
          ],
          bars,
        };
      },
    },
    {
      controls: [
        ["H2 FY27 sales growth", 5.1, 17.4, 0.1, 10, (x) => format(x, 1) + "%"],
        ["FY27 EBITDA margin", 15.6, 18.85, 0.01, 17.64, (x) => format(x) + "%"],
      ],
      calculate(growth, margin) {
        const years = paints(fraction(growth), margin === 17.64 ? baseMargin : fraction(margin));
        return {
          metrics: [
            ["FY27 revenue · cr", years[0].revenue, money],
            ["FY27 EBITDA · cr", years[0].ebitda, money],
          ],
          bars: years.map(({ revenue, ebitda }, i) => ({
            label: "FY" + (27 + i) + "E",
            value: ebitda,
            text: format(ebitda),
            detail: format(ebitda) + " cr EBITDA · " + money(revenue) + " cr revenue",
          })),
        };
      },
    },
  ];
  const { controls, calculate } = cases[root.dataset.case];
  const baseline = calculate(...controls.map((control) => control[4]));
  const periods = root.querySelector(".periods");
  function change(value, initial, render) {
    const percentage = render === pct;
    const difference = (value - initial) * (percentage ? 100 : 1);
    const amount = Math.abs(difference);
    const sign = difference > 0 ? "+" : difference < 0 ? "−" : "";
    const digits = amount && amount < 0.005 ? 4 : 2;
    const text = (percentage ? "" : "₹") + format(amount, digits) + (percentage ? " pp" : "");
    return `<span class="delta">${sign}${text} <span>vs default</span></span>`;
  }
  const ranges = root.querySelector(".ranges");
  const chart = root.querySelector(".chart");
  const hint = root.querySelector(".inspect");
  const instruction = hint.textContent;
  const inputs = controls.map(([name, min, max, step, initial], i) => {
    const id = "assumption-" + i;
    ranges.insertAdjacentHTML(
      "beforeend",
      `
      <div class="field">
        <div class="row"><label for="${id}">${name}</label><output for="${id}"></output></div>
        <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${initial}">
      </div>`,
    );
    const input = document.getElementById(id);
    input.oninput = update;
    return input;
  });

  function inspect(button) {
    for (const bar of chart.children) bar.classList.toggle("inspected", bar === button);
    hint.textContent = button ? button.dataset.detail : instruction;
    hint.classList.toggle("shown", !!button);
  }
  function addBar() {
    const button = document.createElement("button");
    button.innerHTML = '<span></span> <span class="track"><i></i></span><strong></strong>';
    button.onpointerenter = (e) => {
      if (e.pointerType === "mouse") inspect(button);
    };
    button.onpointerleave = (e) => {
      if (e.pointerType === "mouse") inspect(null);
    };
    button.onclick = button.onfocus = () => inspect(button);
    button.onblur = () => inspect(null);
    chart.append(button);
    return button;
  }
  document.addEventListener("pointerdown", (e) => {
    if (!chart.contains(e.target)) inspect(null);
  });
  // Add the currently selected inputs to the comparison points from the
  // source reports. Every value uses the very same function as the chart.
  const matrix = document.querySelector(".matrix");
  const grids = [
    {
      rows: [0, 269.31, 280.37, 416.03],
      cols: [0, 50, 100],
      axis: "₹ cr / stock",
      row: (x) => format(x),
      col: (x) => x + "%",
      value: (x, y) => merger(x === 269.31 ? annualSynergies : x, y / 100)[2].impact,
      display: pct,
    },
    {
      rows: [11.51, 12.51, 13.51, 14.51, 15.51],
      cols: [4, 4.5, 5, 5.5, 6],
      axis: "WACC / g",
      row: (x) => format(x) + "%",
      col: (x) => format(x, 1) + "%",
      value: (x, y) => dcf(baseWacc + (Math.round(x * 100) - 1351) / 10000, y / 100),
      display: money,
    },
    {
      rows: [5.1, 10, 17.4],
      cols: [15.6, 17.64, 18.2, 18.85],
      axis: "Growth / margin",
      row: (x) => format(x, 1) + "%",
      col: (x) => format(x) + "%",
      value: (x, y) => paints(x / 100, y === 17.64 ? baseMargin : y / 100)[0].ebitda,
      display: money,
    },
  ];
  const grid = grids[root.dataset.case];
  const withCurrent = (list, value) => [...new Set([...list, value])].sort((a, b) => a - b);
  function renderGrid([x, y]) {
    const rows = withCurrent(grid.rows, x);
    const cols = withCurrent(grid.cols, y);
    const numbers = rows.map((a) => cols.map((b) => grid.value(a, b)));
    const low = Math.min(...numbers.flat());
    const span = Math.max(...numbers.flat()) - low;
    const focused = matrix.contains(document.activeElement);
    matrix.style.setProperty("--rows", rows.length);
    matrix.innerHTML = `<table><thead><tr><th scope="col">${grid.axis}</th>${cols.map((b) => '<th scope="col">' + grid.col(b) + "</th>").join("")}</tr></thead>
    <tbody>${rows
      .map(
        (a, i) =>
          `<tr><th scope="row">${grid.row(a)}</th>${cols
            .map((b, j) => {
              const v = numbers[i][j];
              return `<td><button data-a="${a}" data-b="${b}" aria-pressed="${x === a && y === b}" style="--shade:${0.03 + (0.2 * (v - low)) / span}">${grid.display(v)}</button></td>`;
            })
            .join("")}</tr>`,
      )
      .join("")}</tbody></table>`;
    if (focused) matrix.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }

  // Keep the active cell clear of the frozen axes without moving the page.
  function revealCell() {
    const current = matrix.querySelector('[aria-pressed="true"]');
    if (!current || !matrix.clientWidth) return;
    const cell = current.getBoundingClientRect();
    const axes = matrix.querySelector("th").getBoundingClientRect();
    const frame = matrix.getBoundingClientRect();
    if (cell.left < axes.right) matrix.scrollLeft += cell.left - axes.right;
    else if (cell.right > frame.left + matrix.clientWidth)
      matrix.scrollLeft += cell.right - frame.left - matrix.clientWidth;
    if (cell.top < axes.bottom) matrix.scrollTop += cell.top - axes.bottom;
    else if (cell.bottom > frame.top + matrix.clientHeight)
      matrix.scrollTop += cell.bottom - frame.top - matrix.clientHeight;
  }
  matrix.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    inputs[0].value = button.dataset.a;
    inputs[1].value = button.dataset.b;
    update();
  };

  function update() {
    const values = inputs.map((input, i) => {
      const x = input.valueAsNumber;
      const text = controls[i][5](x);
      input.parentElement.querySelector("output").textContent = text;
      input.setAttribute("aria-valuetext", text);
      input.style.setProperty("--fill", (100 * (x - input.min)) / (input.max - input.min) + "%");
      return x;
    });
    renderGrid(values);
    const { metrics, bars } = calculate(...values);
    root.querySelector(".numbers").innerHTML = metrics
      .map(([label, value, render], i) =>
        `<div><span>${label}</span><strong>${render(value)}</strong>${change(value, baseline.metrics[i][1], render)}</div>`,
      )
      .join("");
    if (periods) {
      periods.innerHTML = bars
        .map(({ label, value, text }, i) =>
          `<div>${label}<b>${text}</b>${change(value, baseline.bars[i].value, pct)}</div>`,
        )
        .join("");
    }
    const low = Math.min(0, ...bars.map((b) => b.value));
    const high = Math.max(0, ...bars.map((b) => b.value));
    const span = high - low || 1;
    chart.style.setProperty("--zero", (-low / span) * 100 + "%");
    bars.forEach((bar, i) => {
      const el = chart.children[i] || addBar();
      el.dataset.detail = bar.label + " " + bar.detail;
      el.setAttribute("aria-label", el.dataset.detail);
      el.classList.toggle("selected", !!bar.selected);
      el.firstElementChild.textContent = bar.label;
      el.lastElementChild.textContent = bar.text;
      const fill = el.querySelector("i");
      fill.style.left = ((Math.min(0, bar.value) - low) / span) * 100 + "%";
      fill.style.width = (Math.abs(bar.value) / span) * 100 + "%";
    });
    inspect(null);
    revealCell();
  }
  root.querySelector(".reset").onclick = () => {
    inputs.forEach((input) => (input.value = input.defaultValue));
    update();
  };
  root.hidden = false;
  update();
  new ResizeObserver(revealCell).observe(matrix);
})();
