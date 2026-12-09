// chart/chart.js  (chart branch)
// Interactive chart: one dot per country, trade against income per worker in 1985.
// Controls: which trade measure (actual or predicted by geography), which
// countries (all 150, the 98 with good data, without Luxembourg and Singapore),
// and a search box that highlights one country.
// Data: data/countries.json and data/estimates.json (built by analysis/build_site_data.R).

window.renderChart = function (root, data) {
  "use strict";

  const SAMPLES = {
    all:   { label: "All 150 countries", keep: () => true },
    s98:   { label: "98 countries with good data", keep: (c) => c.in98 },
    noout: { label: "Without Luxembourg and Singapore", keep: (c) => !c.outlier },
  };
  const VIEWS = {
    actual: { label: "Actual trade", field: "trade",
              axis: "Trade as a share of GDP (%)" },
    geo:    { label: "Trade predicted by geography", field: "geo_trade",
              axis: "Trade share predicted by geography alone (%)" },
  };
  const state = { view: "actual", sample: "all", find: "" };

  // ---------- helpers ----------
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const money = (v) => "$" + Math.round(v).toLocaleString("en-US");
  const pct = (v, d = 1) => (v >= 0 ? "+" : "") + v.toFixed(d) + "%";
  const pct10 = (b) => 100 * (Math.exp(0.10 * b) - 1);

  function segmented(label, options, key) {
    const g = el("div", "control-group");
    const id = "lbl-" + key;
    const l = el("span", "control-label", label);
    l.id = id;
    const seg = el("div", "segmented");
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-labelledby", id);
    Object.entries(options).forEach(([k, o]) => {
      const b = el("button", null, o.label);
      b.type = "button";
      b.dataset.key = k;
      b.setAttribute("aria-pressed", String(state[key] === k));
      b.addEventListener("click", () => {
        state[key] = k;
        seg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.key === k)));
        draw();
      });
      seg.appendChild(b);
    });
    g.append(l, seg);
    return g;
  }

  // ---------- layout ----------
  root.innerHTML = "";
  const controls = el("div", "controls");
  controls.appendChild(segmented("Trade measure", VIEWS, "view"));
  controls.appendChild(segmented("Countries", SAMPLES, "sample"));

  const findGroup = el("div", "control-group");
  const findLabel = el("label", "control-label", "Find a country");
  findLabel.htmlFor = "find-country";
  const find = el("input");
  find.type = "search";
  find.id = "find-country";
  find.placeholder = "e.g. Switzerland";
  find.setAttribute("list", "country-list");
  find.autocomplete = "off";
  const list = el("datalist");
  list.id = "country-list";
  data.countries.forEach((c) => { const o = el("option"); o.value = c.country; list.appendChild(o); });
  find.addEventListener("input", () => { state.find = find.value.trim().toLowerCase(); draw(); });
  findGroup.append(findLabel, find, list);
  controls.appendChild(findGroup);

  const plot = el("div");
  plot.style.width = "100%";
  const caption = el("p", null);
  caption.style.cssText = "font-size:.85rem;color:var(--ink-3);margin:6px 0 14px";
  caption.textContent = "Each dot is a country in 1985. Hover over a dot to see the country. " +
    "The vertical axis grows in multiples, so very poor and very rich countries fit on one chart. " +
    "The line shows the average relationship among the countries shown.";

  const readout = el("div");
  readout.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px";

  const tableBox = el("details");
  tableBox.style.marginTop = "14px";
  const tableSum = el("summary", null, "Show the data as a table");
  tableSum.style.cssText = "cursor:pointer;color:var(--accent);font-size:.9rem";
  const tableWrap = el("div");
  tableWrap.style.cssText = "max-height:320px;overflow:auto;margin-top:8px";
  tableBox.append(tableSum, tableWrap);

  root.append(controls, plot, caption, readout, tableBox);

  // ---------- drawing ----------
  function tile(title, value, sub) {
    const t = el("div");
    t.style.cssText = "background:var(--surface-2);border-radius:8px;padding:12px 14px";
    const a = el("div", null, title);
    a.style.cssText = "font-size:.82rem;color:var(--ink-3);font-weight:600";
    const b = el("div", null, value);
    b.style.cssText = "font-size:1.6rem;font-weight:700;line-height:1.3;margin:2px 0";
    const c = el("div", null, sub);
    c.style.cssText = "font-size:.82rem;color:var(--ink-2)";
    t.append(a, b, c);
    return t;
  }

  function drawReadout() {
    const e = data.estimates[state.sample];
    readout.innerHTML = "";
    const range = (b, se) => "Rough 95% range: " + pct(pct10(b - 1.96 * se), 0) + " to " + pct(pct10(b + 1.96 * se), 0);
    readout.append(
      tile("Simple comparison of countries", pct(e.pct10_ols) + " income",
           "for 10 percentage points more trade, comparing countries of the same size. " + range(e.b_ols, e.se_ols)),
      tile("Using only trade caused by geography", pct(e.pct10_iv) + " income",
           "for 10 percentage points more trade. This is the paper's main method. " + range(e.b_iv, e.se_iv))
    );
    const note = el("p", null, "Based on " + e.n + " countries. Both numbers hold country size fixed, so they can differ from the line in the chart.");
    note.style.cssText = "grid-column:1/-1;font-size:.8rem;color:var(--ink-3);margin:0";
    readout.appendChild(note);
  }

  function drawTable(rows, field) {
    tableWrap.innerHTML = "";
    const t = el("table");
    const head = el("tr");
    [["Country", ""], [VIEWS[state.view].label + " (%)", "num"], ["Income per worker", "num"]].forEach(([h, c]) => head.appendChild(el("th", c, h)));
    const thead = el("thead"); thead.appendChild(head);
    const tbody = el("tbody");
    rows.slice().sort((a, b) => b.income - a.income).forEach((r) => {
      const tr = el("tr");
      tr.append(el("td", null, r.country), el("td", "num", r[field].toFixed(1)), el("td", "num", money(r.income)));
      tbody.appendChild(tr);
    });
    t.append(thead, tbody);
    tableWrap.appendChild(t);
  }

  function draw() {
    const view = VIEWS[state.view];
    const rows = data.countries.filter(SAMPLES[state.sample].keep);
    const x = (r) => r[view.field];
    const normal = rows.filter((r) => !r.outlier);
    const out = rows.filter((r) => r.outlier);
    const hit = state.find ? rows.find((r) => r.country.toLowerCase() === state.find) ||
                             rows.find((r) => r.country.toLowerCase().startsWith(state.find)) : null;

    // Trend line: least squares of log income on the trade measure.
    const n = rows.length;
    const mx = rows.reduce((s, r) => s + x(r), 0) / n;
    const my = rows.reduce((s, r) => s + Math.log(r.income), 0) / n;
    let sxy = 0, sxx = 0;
    rows.forEach((r) => { sxy += (x(r) - mx) * (Math.log(r.income) - my); sxx += (x(r) - mx) ** 2; });
    const slope = sxy / sxx, icpt = my - slope * mx;
    const xs = rows.map(x);
    const x0 = Math.min(...xs), x1 = Math.max(...xs);

    const ink = css("--ink"), ink3 = css("--ink-3"), grid = css("--hairline"), axis = css("--axis"),
          ring = css("--ring"), s1 = css("--series-1"), s2 = css("--series-2"), trend = css("--trend");

    const hover = "<b>%{customdata[0]}</b><br>" + view.label + ": %{x:.1f}% of GDP<br>Income per worker: $%{y:,.0f}<extra></extra>";
    const pts = (arr, name, color, labels) => ({
      type: "scatter", mode: labels ? "markers+text" : "markers", name,
      x: arr.map(x), y: arr.map((r) => r.income),
      customdata: arr.map((r) => [r.country]),
      text: labels ? arr.map((r) => r.country) : undefined,
      textposition: labels ? arr.map((r) => (r.country === "Singapore" ? "top left" : "top center")) : undefined,
      textfont: { color: ink, size: 12 },
      marker: { size: root.clientWidth < 560 ? 8 : 10, color: color, opacity: 0.85, line: { width: 1.5, color: ring } },
      hovertemplate: hover, cliponaxis: false,
    });

    const traces = [
      { type: "scatter", mode: "lines", name: "Average relationship",
        x: [x0, x1], y: [Math.exp(icpt + slope * x0), Math.exp(icpt + slope * x1)],
        line: { color: trend, width: 2 }, hoverinfo: "skip" },
      pts(normal, "Countries", s1, false),
    ];
    if (out.length) traces.push(pts(out, "Luxembourg and Singapore", s2, true));
    if (hit) {
      traces.push({
        type: "scatter", mode: "markers+text", name: hit.country, showlegend: false,
        x: [x(hit)], y: [hit.income], customdata: [[hit.country]], text: [hit.country],
        textposition: "top center", textfont: { color: ink, size: 13 },
        marker: { size: 16, color: "rgba(0,0,0,0)", line: { width: 2.5, color: ink } },
        hovertemplate: hover, cliponaxis: false,
      });
    }

    const small = root.clientWidth < 560;
    const layout = {
      height: small ? 480 : 470,
      margin: { l: small ? 58 : 70, r: 16, t: 8, b: 56 },
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      font: { family: css("--font") || "system-ui, sans-serif", color: ink3, size: 12 },
      showlegend: true,
      legend: { orientation: "h", x: 0, y: -0.2, xanchor: "left", yanchor: "top", font: { color: ink3 } },
      hovermode: "closest",
      hoverlabel: { bgcolor: css("--surface"), bordercolor: axis, font: { color: ink, size: 13 } },
      xaxis: { title: { text: view.axis, font: { size: 12 } }, gridcolor: grid, zeroline: false,
               linecolor: axis, ticksuffix: "%", rangemode: "tozero" },
      yaxis: { type: "log", title: { text: "Income per worker, 1985 (US $)", font: { size: 12 } },
               gridcolor: grid, linecolor: axis, zeroline: false,
               tickvals: [500, 1000, 2000, 5000, 10000, 20000, 40000],
               ticktext: ["$500", "$1k", "$2k", "$5k", "$10k", "$20k", "$40k"] },
    };
    layout.margin.b = small ? 130 : 90;
    layout.legend.y = small ? -0.22 : -0.2;

    Plotly.react(plot, traces, layout, { displayModeBar: false, responsive: true });
    drawReadout();
    drawTable(rows, view.field);
  }

  draw();
  // Redraw when the reader switches between light and dark mode.
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);
};
