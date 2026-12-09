// main.js: loads everything into the page. You normally do not need to edit it.
//  1. Fills every element with a data-md="..." attribute with that Markdown file.
//  2. Loads the data in data/*.json.
//  3. Calls renderChart() from chart/chart.js and renderTable() from table/table.js.
//  4. Builds the exam questions from content/questions.md.
// If one part has an error, only that box shows an error; the rest still loads.

(function () {
  "use strict";

  function showError(el, what, err) {
    el.innerHTML = "";
    const box = document.createElement("div");
    box.className = "load-error";
    box.textContent = "Could not load " + what + ": " + (err && err.message ? err.message : err) +
      (location.protocol === "file:" ? " (open the site through a local server, see README.md)" : "");
    el.appendChild(box);
    console.error(what, err);
  }

  async function fetchText(path) {
    const res = await fetch(path, { cache: "no-cache" });
    if (!res.ok) throw new Error(path + " returned " + res.status);
    return res.text();
  }
  async function fetchJSON(path) { return JSON.parse(await fetchText(path)); }

  // Markdown -> HTML. Text inside [[double brackets]] is shown as a grey
  // placeholder box, so unfinished parts are easy to spot on the live site.
  function md(text) {
    const html = marked.parse(text);
    return html.replace(/<p>\[\[([\s\S]*?)\]\]<\/p>/g, '<p class="todo">$1</p>')
               .replace(/\[\[([\s\S]*?)\]\]/g, '<span class="todo">$1</span>');
  }

  async function loadMarkdownSlots() {
    const slots = document.querySelectorAll("[data-md]");
    await Promise.all(Array.from(slots).map(async (el) => {
      const path = el.getAttribute("data-md");
      try { el.innerHTML = md(await fetchText(path)); }
      catch (e) { showError(el, path, e); }
    }));
  }

  // content/questions.md: every "## " heading starts a question, and a line
  // "### Answer" separates the question from its answer.
  function buildQuestions(text) {
    const wrap = document.getElementById("questions");
    wrap.innerHTML = "";
    const blocks = text.split(/^##\s+/m).slice(1);
    blocks.forEach((block, i) => {
      const nl = block.indexOf("\n");
      const title = (nl === -1 ? block : block.slice(0, nl)).trim();
      const body = nl === -1 ? "" : block.slice(nl + 1);
      const parts = body.split(/^###\s*Answer\s*$/mi);

      const card = document.createElement("article");
      card.className = "question";
      const h = document.createElement("h3");
      h.innerHTML = md(title).replace(/^<p[^>]*>|<\/p>\s*$/g, "");
      card.appendChild(h);
      const q = document.createElement("div");
      q.innerHTML = md(parts[0] || "");
      card.appendChild(q);

      if (parts.length > 1) {
        const det = document.createElement("details");
        const sum = document.createElement("summary");
        sum.textContent = "Show answer";
        det.appendChild(sum);
        det.addEventListener("toggle", () => { sum.textContent = det.open ? "Hide answer" : "Show answer"; });
        const a = document.createElement("div");
        a.className = "answer";
        a.innerHTML = md(parts.slice(1).join("\n"));
        det.appendChild(a);
        card.appendChild(det);
      }
      wrap.appendChild(card);
    });
  }

  async function run() {
    const mdDone = loadMarkdownSlots();

    let data = null;
    try {
      const [countries, estimates, extension] = await Promise.all([
        fetchJSON("data/countries.json"),
        fetchJSON("data/estimates.json"),
        fetchJSON("data/extension.json"),
      ]);
      data = { countries, estimates, extension };
    } catch (e) {
      showError(document.getElementById("chart"), "data", e);
    }

    if (data) {
      const chartEl = document.getElementById("chart");
      try { window.renderChart(chartEl, data); } catch (e) { showError(chartEl, "chart (chart/chart.js)", e); }
      const tableEl = document.getElementById("table");
      try { window.renderTable(tableEl, data); } catch (e) { showError(tableEl, "table (table/table.js)", e); }
    }

    try { buildQuestions(await fetchText("content/questions.md")); }
    catch (e) { showError(document.getElementById("questions"), "content/questions.md", e); }

    await mdDone;
  }

  document.addEventListener("DOMContentLoaded", run);
})();
