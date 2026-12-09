// chart/chart.js  (chart branch)
// Interactive chart: one dot per country, trade against income per worker.
// main.js calls renderChart(root, data) once data/countries.json and
// data/estimates.json are loaded.

window.renderChart = function (root, data) {
  "use strict";
  root.innerHTML =
    '<p class="todo">Chart goes here (chart branch, chart/chart.js). ' +
    data.countries.length + ' countries are loaded.</p>';
};
