// table/table.js  (table branch)
// Interactive results table: how the effect of trade on income changes when
// we add controls (latitude, continents, institutions) or drop Luxembourg and
// Singapore. Numbers are exactly those of Table 2 in our report.
//
// main.js calls renderTable(root, data) once the data is loaded.
//   root            the empty box on the page (<div id="table">)
//   data.extension  all extension results, one object per specification:
//     sample            "all" (150 countries) or "s98" (98 countries)
//     spec              1-9, same numbering as Table 2
//     label             e.g. "+ Latitude"
//     latitude, continents, institutions, drop_lux_sgp, ajr_sample   true/false
//     n                 number of countries
//     b_iv, se_iv, p_iv       IV estimate, HC3 standard error, p-value
//     b_ols, se_ols, p_ols    same for OLS
//     pct10_iv, pct10_ols     % more income for 10 points more trade
//     first_stage_F           HC3 first-stage F
//     ar_lo, ar_hi, ar_type   Anderson-Rubin 95% set ("bounded", "two rays", "whole line")
//     ar_text                 the same set in words, e.g. "[-15.2, 3.6]"
//     ar_excludes_zero        true if the AR test rejects "no effect" at 5%
//
// What the reader can do:
//  - switch between all 150 countries and the 98 with good data,
//  - tick what else we take into account (distance from the equator,
//    continent, quality of institutions) and which countries we use,
//  - or click any row of the full table.
// The highlighted card shows the main number in plain words, with the
// technical details (standard errors, F, Anderson-Rubin set) in small text.

window.renderTable = function (root, data) {
  "use strict";

  const SAMPLES = {
    all: { label: "All 150 countries" },
    s98: { label: "98 countries with good data" },
  };
  const CONTROLS = [
    { key: "latitude", label: "Distance from the equator",
      hint: "Climate and tropical diseases differ with latitude." },
    { key: "continents", label: "Continent",
      hint: "Compares countries only with others on the same continent." },
    { key: "institutions", label: "Quality of institutions",
      hint: "Protection against expropriation (Acemoglu, Johnson and Robinson, 2001)." },
  ];
  const SAMPLE_FLAGS = [
    { key: "ajr_sample", label: "Only countries with institutions data",
      hint: "118 of the 150 (89 of the 98) countries." },
    { key: "drop_lux_sgp", label: "Leave out Luxembourg and Singapore",
      hint: "The two countries that trade by far the most." },
  ];
  // Plain-language names for the nine versions (same numbering as Table 2).
  const LABELS = {
    1: "Baseline (as in the paper)",
    2: "+ Distance from the equator",
    3: "+ Continent",
    4: "+ Equator distance and continent",
    5: "Baseline, only countries with institutions data",
    6: "+ Institutions",
    7: "+ All three",
    8: "Baseline, without Luxembourg and Singapore",
    9: "+ All three, without Luxembourg and Singapore",
  };
  const labelOf = (r) => LABELS[r.spec] || r.label;
  const FLAGS = ["latitude", "continents", "institutions", "ajr_sample", "drop_lux_sgp"];
  const WEAK_F = 10;

  const state = { sample: "all" };
  FLAGS.forEach((f) => { state[f] = false; });

  // ---------- helpers ----------
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const pct10 = (b) => 100 * (Math.exp(0.10 * b) - 1);
  const pct = (v, d = 1) => {
    if (v > 10000) return "more than +10,000%";
    const s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    return (v < 0 ? "−" : "+") + s + "%";
  };
  const num = (v, d = 2) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(d);
  const pval = (p) => (p < 0.001 ? "p < 0.001" : "p = " + p.toFixed(3));
  const matches = (r) => r.sample === state.sample && FLAGS.every((f) => r[f] === state[f]);
  const specsOf = (sample) => data.extension.filter((r) => r.sample === sample).sort((a, b) => a.spec - b.spec);

  // The Anderson-Rubin set in plain words, in "% more income for 10 points more trade".
  function arWords(r) {
    if (r.ar_type === "bounded")
      return "between " + pct(pct10(r.ar_lo), 0) + " and " + pct(pct10(r.ar_hi), 0);
    if (r.ar_type === "two rays")
      return "anything except values between " + pct(pct10(r.ar_lo), 0) + " and " + pct(pct10(r.ar_hi), 0);
    if (r.ar_type === "whole line") return "any value at all";
    return r.ar_text;
  }

  // Scoped styles (only for this box), built on the shared colour tokens.
  const style = el("style");
  style.textContent = `
    .rt-checks { display:flex; flex-direction:column; gap:4px; }
    .rt-check { display:flex; align-items:flex-start; gap:7px; font-size:.88rem; color:var(--ink-2); cursor:pointer; line-height:1.35; }
    .rt-check input { accent-color:var(--accent); margin:2px 0 0; width:15px; height:15px; flex:none; cursor:pointer; }
    .rt-check.is-disabled { cursor:default; }
    .rt-check small { display:block; color:var(--ink-3); font-size:.76rem; }
    .rt-card { background:var(--surface-2); border-radius:8px; padding:14px 16px; margin:4px 0 16px; }
    .rt-card-title { font-size:.82rem; color:var(--ink-3); font-weight:600; margin:0 0 6px; }
    .rt-main { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:10px 20px; }
    .rt-big { font-size:1.9rem; font-weight:700; line-height:1.2; }
    .rt-mid { font-size:1.3rem; font-weight:700; line-height:1.25; color:var(--ink-2); }
    .rt-sub { font-size:.84rem; color:var(--ink-2); line-height:1.4; }
    .rt-verdict { margin:12px 0 0; padding:9px 12px; border-radius:6px; font-size:.9rem; line-height:1.45;
                  background:var(--surface); border-left:4px solid var(--axis); }
    .rt-verdict.is-yes { border-left-color:var(--accent); }
    .rt-verdict.is-weak { border-left-color:var(--series-2); }
    .rt-details { margin:10px 0 0; font-size:.78rem; color:var(--ink-3); line-height:1.5; }
    .rt-linkbtn { font:inherit; background:none; border:0; padding:0; color:var(--accent); cursor:pointer; text-align:left; text-decoration:underline; text-underline-offset:2px; }
    .rt-linkbtn:focus-visible { outline:2px solid var(--accent); outline-offset:1px; }
    .rt-scroll { overflow-x:auto; }
    .rt-table { min-width:620px; }
    .rt-table th { font-size:.78rem; color:var(--ink-3); font-weight:600; vertical-align:bottom; line-height:1.3; }
    .rt-table td { vertical-align:top; }
    .rt-table tbody tr { cursor:pointer; }
    .rt-table tbody tr:hover { background:var(--surface-2); }
    .rt-table tr.is-selected, .rt-table tr.is-selected:hover { background:var(--accent-soft); }
    .rt-table tr.is-selected td:first-child { box-shadow:inset 3px 0 0 var(--accent); }
    .rt-table .rt-small { display:block; font-size:.74rem; color:var(--ink-3); }
    .rt-tag { display:inline-block; font-size:.7rem; font-weight:600; border-radius:4px; padding:0 5px; margin-left:4px;
              color:var(--series-2); border:1px solid currentColor; vertical-align:1px; }
    .rt-yes { color:var(--accent); font-weight:600; }
    .rt-note { font-size:.78rem; color:var(--ink-3); margin:10px 0 0; line-height:1.5; }
  `;

  // ---------- controls ----------
  root.innerHTML = "";
  root.appendChild(style);
  const controls = el("div", "controls");

  // Sample switch (same look as the chart).
  const sampleGroup = el("div", "control-group");
  const sampleLabel = el("span", "control-label", "Countries");
  sampleLabel.id = "rt-lbl-sample";
  const seg = el("div", "segmented");
  seg.setAttribute("role", "group");
  seg.setAttribute("aria-labelledby", "rt-lbl-sample");
  Object.entries(SAMPLES).forEach(([k, o]) => {
    const b = el("button", null, o.label);
    b.type = "button";
    b.dataset.key = k;
    b.addEventListener("click", () => { state.sample = k; draw(); });
    seg.appendChild(b);
  });
  sampleGroup.append(sampleLabel, seg);

  const boxes = {};
  function checkGroup(title, items) {
    const g = el("div", "control-group");
    const id = "rt-lbl-" + items[0].key;
    const l = el("span", "control-label", title);
    l.id = id;
    const wrap = el("div", "rt-checks");
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-labelledby", id);
    items.forEach((it) => {
      const lab = el("label", "rt-check");
      const box = el("input");
      box.type = "checkbox";
      box.addEventListener("change", () => {
        state[it.key] = box.checked;
        // Institutions data exists only for some countries.
        if (it.key === "institutions" && box.checked) state.ajr_sample = true;
        draw();
      });
      const txt = el("span", null, it.label);
      txt.appendChild(el("small", null, it.hint));
      lab.append(box, txt);
      wrap.appendChild(lab);
      boxes[it.key] = { box, lab };
    });
    g.append(l, wrap);
    return g;
  }

  controls.append(
    sampleGroup,
    checkGroup("Also take into account", CONTROLS),
    checkGroup("Which countries", SAMPLE_FLAGS)
  );

  const card = el("div", "rt-card");
  card.setAttribute("aria-live", "polite");

  const tableTitle = el("p", "rt-card-title", "All nine versions we estimated (click a row to see it above)");
  const scroll = el("div", "rt-scroll");
  const note = el("p", "rt-note",
    "Effect = % more income per worker for 10 percentage points more trade (as a share of GDP), " +
    "holding country size fixed. Small numbers below each effect: the estimate and its standard error " +
    "(robust, HC3). “Strength of geography” is the first-stage F statistic: below 10, geography " +
    "predicts trade only weakly, and the usual standard errors become unreliable. “Rules out no " +
    "effect?” uses the Anderson-Rubin test, which stays valid even when geography is a weak predictor. " +
    "Rows 5 to 9 use only the countries with institutions data.");

  root.append(controls, card, tableTitle, scroll, note);

  // ---------- drawing ----------
  function drawControls() {
    seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.key === state.sample)));
    FLAGS.forEach((f) => { boxes[f].box.checked = state[f]; });
    const locked = state.institutions;
    boxes.ajr_sample.box.disabled = locked;
    boxes.ajr_sample.lab.classList.toggle("is-disabled", locked);
    boxes.ajr_sample.lab.title = locked ? "Needed when institutions are taken into account" : "";
  }

  function closest() {
    // The estimated version that differs from the ticked boxes in the fewest places.
    let best = null, bestD = Infinity;
    specsOf(state.sample).forEach((r) => {
      const d = FLAGS.reduce((s, f) => s + (r[f] !== state[f] ? 1 : 0), 0);
      if (d < bestD) { best = r; bestD = d; }
    });
    return best;
  }

  function select(r) {
    FLAGS.forEach((f) => { state[f] = r[f]; });
    state.sample = r.sample;
    draw();
  }

  function drawCard(r) {
    card.innerHTML = "";
    if (!r) {
      card.appendChild(el("p", "rt-card-title", "Not estimated"));
      const p = el("p", "rt-sub", "We did not estimate this exact combination. ");
      p.style.margin = "0";
      const near = closest();
      if (near) {
        const b = el("button", "rt-linkbtn", "Show the closest one: (" + near.spec + ") " + labelOf(near));
        b.type = "button";
        b.addEventListener("click", () => select(near));
        p.appendChild(b);
        p.appendChild(document.createTextNode(", or pick a row in the table below."));
      }
      card.appendChild(p);
      return;
    }

    card.appendChild(el("p", "rt-card-title",
      "(" + r.spec + ") " + labelOf(r) + " · " + r.n + " countries"));

    const main = el("div", "rt-main");
    const a = el("div");
    a.append(el("div", "rt-big", pct(r.pct10_iv) + " income"),
             el("div", "rt-sub", "for 10 percentage points more trade, using only the part of trade " +
                                 "that geography explains (the paper's main method)."));
    const b = el("div");
    b.append(el("div", "rt-mid", pct(r.pct10_ols)),
             el("div", "rt-sub", "Simple comparison of countries with more and less trade, for reference."));
    main.append(a, b);
    card.appendChild(main);

    const weak = r.first_stage_F < WEAK_F;
    const clearPos = r.ar_excludes_zero && r.ar_type === "bounded" && r.ar_lo > 0;
    const v = el("div", "rt-verdict" + (clearPos ? " is-yes" : weak ? " is-weak" : ""));
    let text;
    if (clearPos) {
      text = "Clear effect: the plausible range (" + arWords(r) + ") lies entirely above zero.";
    } else if (r.ar_excludes_zero) {
      text = "Zero is ruled out, but the plausible range is " + arWords(r) +
             ", so we learn very little about how big the effect is.";
    } else {
      text = "No clear effect: the plausible range is " + arWords(r) +
             ", which includes zero. We cannot rule out that trade does nothing to income.";
    }
    if (weak) {
      const strength = "geography predicts trade only weakly here (strength " + r.first_stage_F.toFixed(1) +
                       ", rule of thumb: at least 10)";
      text += clearPos
        ? " Note: " + strength + ", so the big number above is imprecise, but this range comes from a test " +
          "that stays reliable in that case."
        : " Careful: " + strength + ", so the big number above is shaky.";
    }
    v.textContent = text;
    card.appendChild(v);

    card.appendChild(el("p", "rt-details",
      "Details. Geography method (IV): " + num(r.b_iv) + ", standard error " + num(r.se_iv) + ", " + pval(r.p_iv) +
      ". Simple comparison (OLS): " + num(r.b_ols) + ", standard error " + num(r.se_ols) + ", " + pval(r.p_ols) +
      ". First-stage F: " + r.first_stage_F.toFixed(1) +
      ". Anderson-Rubin 95% set for the coefficient: " + r.ar_text + ". Standard errors are robust (HC3)."));
  }

  function drawTable(current) {
    scroll.innerHTML = "";
    const t = el("table", "rt-table");
    const thead = el("thead");
    const head = el("tr");
    [["", ""], ["What we take into account", ""], ["Countries", "num"],
     ["Effect, geography method", "num"], ["Effect, simple comparison", "num"],
     ["Strength of geography (F)", "num"], ["Rules out no effect?", ""]]
      .forEach(([h, c]) => head.appendChild(el("th", c, h)));
    thead.appendChild(head);

    const tbody = el("tbody");
    specsOf(state.sample).forEach((r) => {
      const tr = el("tr", r === current ? "is-selected" : null);
      if (r === current) tr.setAttribute("aria-current", "true");

      const specCell = el("td", "num", "(" + r.spec + ")");
      const labelCell = el("td");
      const btn = el("button", "rt-linkbtn", labelOf(r));
      btn.type = "button";
      btn.addEventListener("click", (e) => { e.stopPropagation(); select(r); });
      labelCell.appendChild(btn);

      const ivCell = el("td", "num", pct(r.pct10_iv));
      ivCell.appendChild(el("span", "rt-small", num(r.b_iv) + " (" + num(r.se_iv) + ")"));
      const olsCell = el("td", "num", pct(r.pct10_ols));
      olsCell.appendChild(el("span", "rt-small", num(r.b_ols) + " (" + num(r.se_ols) + ")"));

      const fCell = el("td", "num", r.first_stage_F.toFixed(1));
      if (r.first_stage_F < WEAK_F) fCell.appendChild(el("span", "rt-tag", "weak"));

      const arCell = el("td", r.ar_excludes_zero ? "rt-yes" : null, r.ar_excludes_zero ? "Yes" : "No");
      arCell.appendChild(el("span", "rt-small", r.ar_text));

      tr.append(specCell, labelCell, el("td", "num", String(r.n)), ivCell, olsCell, fCell, arCell);
      tr.addEventListener("click", () => select(r));
      tbody.appendChild(tr);
    });
    t.append(thead, tbody);
    scroll.appendChild(t);
  }

  function draw() {
    const current = data.extension.find(matches) || null;
    drawControls();
    drawCard(current);
    drawTable(current);
  }

  draw();
};