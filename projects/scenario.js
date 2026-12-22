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
            ["Year 1 EPS", money(results[0].eps)],
            ["Run-rate EPS", money(results[2].eps)],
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
            ["DCF per share", money(price)],
            ["vs March 2026", pct(price / reference - 1)],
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
            ["FY27 revenue · cr", money(years[0].revenue)],
            ["FY27 EBITDA · cr", money(years[0].ebitda)],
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
  function update() {
    const values = inputs.map((input, i) => {
      const x = input.valueAsNumber;
      const text = controls[i][5](x);
      input.parentElement.querySelector("output").textContent = text;
      input.setAttribute("aria-valuetext", text);
      input.style.setProperty("--fill", (100 * (x - input.min)) / (input.max - input.min) + "%");
      return x;
    });
    const { metrics, bars } = calculate(...values);
    root.querySelector(".numbers").innerHTML = metrics
      .map(([label, value]) => `<div>${label}<strong>${value}</strong></div>`)
      .join("");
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
  }
  root.querySelector(".reset").onclick = () => {
    inputs.forEach((input) => (input.value = input.defaultValue));
    update();
  };
  update();
  root.hidden = false;
})();
