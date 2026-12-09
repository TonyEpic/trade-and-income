// table/table.js  (table branch)
// Interactive results table: how the effect of trade on income changes when
// we add controls (latitude, continents, institutions) or drop Luxembourg and
// Singapore. Replace the placeholder below with your table.
//
// main.js calls renderTable(root, data) once the data is loaded.
//   root            the empty box on the page (<div id="table">)
//   data.extension  all extension results, one object per specification,
//                   exactly the numbers of Table 2 in our report:
//     sample            "all" (150 countries) or "s98" (98 countries)
//     spec              1-9, same numbering as Table 2
//     label             e.g. "+ Latitude"
//     latitude, continents, institutions, drop_lux_sgp, ajr_sample   true/false
//     n                 number of countries
//     b_iv, se_iv, p_iv       IV estimate, HC3 standard error, p-value
//     b_ols, se_ols, p_ols    same for OLS
//     pct10_iv, pct10_ols     % more income for 10 points more trade
//     first_stage_F           HC3 first-stage F
//     ar_text                 Anderson-Rubin 95% set in words, e.g. "[-15.2, 3.6]"
//     ar_excludes_zero        true if the AR test rejects "no effect" at 5%
//   data.countries, data.estimates  also available if you need them
//
// Tips:
//  - Build the controls with the same classes as the chart, so it looks the same:
//    <div class="controls"><div class="control-group"><span class="control-label">..</span>
//    <div class="segmented"><button aria-pressed="true">..</button></div></div></div>
//    Checkboxes are fine too.
//  - Use textContent (not innerHTML) when you put numbers or labels into the page.
//  - Test locally with:  python3 -m http.server  and open http://localhost:8000

window.renderTable = function (root, data) {
  "use strict";
  root.innerHTML =
    '<p class="todo">Table goes here (table branch, table/table.js). ' +
    'The data is already loaded: ' + data.extension.length + ' specifications in data.extension.</p>';
};
