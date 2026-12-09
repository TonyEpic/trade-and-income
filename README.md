# Does trade make countries richer?

Interactive website about Frankel and Romer (1999), "Does Trade Cause Growth?",
*American Economic Review* 89(3). Problem Set 4, Empirical Methods, UZH, HS 2026.

The full replication (data, R code, report tables) is in
[davidstjnvc/frankel-romer-replication](https://github.com/davidstjnvc/frankel-romer-replication).
This repository only has the website and the small script that turns our
results into the data files the website reads.

## Who does what

Everybody has **one branch** and **one file or folder**. Only change your own
file, so nobody can break anyone else's part.

| Part | Branch | Your file(s) | What goes there |
|---|---|---|---|
| Chart | `chart` | `chart/chart.js` | Interactive chart (done) |
| Results table | `table` | `table/table.js` | Interactive table of the extension results |
| Exam questions | `questions` | `content/questions.md` | Three exam-style questions with answers |
| Summary and text | `text` | `content/text/*.md` | Title, summary box, headlines and all short texts |

Everything else (`index.html`, `assets/`, `data/`) is shared. If you think
something there needs to change, ask in the group first.

**Deadline: Thursday 10 December**, your part pushed to your branch and a pull
request opened.

## How to work with your branch

`main` is the live website. Nobody pushes to `main` directly. You work on your
branch and open a pull request, and Toni merges it.

### Option A: directly on github.com (no git needed)

1. On the repository page, click the branch dropdown (it says `main`) and pick
   your branch.
2. Open your file and click the pencil icon to edit it.
3. Click **Commit changes**, write a short message, and keep
   "Commit directly to the `your-branch` branch" selected.
4. When your part is finished, go to **Pull requests → New pull request**, pick
   `base: main` and `compare: your-branch`, and click **Create pull request**.

### Option B: with git

```bash
git clone https://github.com/TonyEpic/trade-and-income.git
cd trade-and-income
git checkout table          # your branch: chart, table, questions or text
# ... edit your file ...
git add table/table.js
git commit -m "Add results table"
git push
```

Then open the pull request on github.com as in step 4 above.

## See the site on your computer

The page loads its texts and data with JavaScript, so opening `index.html`
by double-click does not work. From the repository folder run:

```bash
python3 -m http.server
```

and open <http://localhost:8000>. Refresh the page after every change.

## Instructions for each part

### Summary and text (`text` branch)

- Each box on the page is one Markdown file in `content/text/`, in page order:
  `00_header` (title), `01_summary` (summary box), `02_question`, `03_method`,
  `04_findings` (above the chart), `05_robustness` (above the table),
  `06_exam_intro`, `07_takeaway`, `08_footer`.
- The first line `## ...` of each file is the headline of that section. The
  suggested headlines are only a start, change them if you have better ones.
- Text inside `[[double brackets]]` shows as a grey placeholder box. Replace
  all of them with real text.
- Write for a general reader: no Greek letters, no "IV" or "OLS" without
  explaining them, short sentences, one concrete example per section.
- `00_header.md` already has the title and our names. Change the title if you like.

### Exam questions (`questions` branch)

- Format in `content/questions.md`: each question starts with
  `## Question 1: Title`, then the question text, then a line `### Answer`,
  then the answer. The answer is hidden until the reader clicks "Show answer".
- Three questions that get harder, like the mock exam, and that challenge the
  paper's assumptions (bias of OLS, exclusion restriction and latitude, weak
  instrument).
- You can use Markdown: **bold**, lists, and simple math written in words.

### Results table (`table` branch)

- `table/table.js` has a function `renderTable(root, data)`. The comment at the
  top lists every field in `data.extension` (all numbers from Table 2 of our
  report: IV and OLS estimates, HC3 standard errors, first-stage F, AR sets).
- Requirement: some dynamic element, for example checkboxes for latitude,
  continents and institutions, and a switch between 150 and 98 countries,
  that update the numbers.
- Reuse the CSS classes from the chart (`controls`, `control-group`,
  `segmented`) so both look the same. See `chart/chart.js` for an example.
- Keep it readable for a general audience: the main number can be
  "% more income for 10 points more trade" (`pct10_iv`), with the details
  (standard errors, F, AR set) in smaller text.

### Chart (`chart` branch)

Done. One dot per country, with switches for actual vs. geography-predicted
trade and for the sample (all 150, 98 countries, without Luxembourg and
Singapore), a country search, and the matching estimates below the chart.

## Folder structure

```
index.html                 page layout (shared)
assets/style.css           colours and styles (shared)
assets/main.js             loads texts, data, chart, table and questions (shared)
chart/chart.js             chart
table/table.js             results table
content/text/*.md          title, summary and section texts
content/questions.md       exam questions
data/*.json                data the site reads (do not edit by hand)
analysis/build_site_data.R builds data/*.json from our replication results
analysis/input/            copies of the replication outputs it uses
```

## Data

`data/*.json` is created by

```bash
Rscript analysis/build_site_data.R
```

from two outputs of the replication repository (`data/derived/fr_extension.csv`
and `output/tables/extension_results.csv`, after running its
`code/00_master.R`). Needs R with AER, sandwich, lmtest and jsonlite.

## Hosting

Live site: <https://tonyepic.github.io/trade-and-income/>


The site is served by GitHub Pages from the root of `main`
(Settings → Pages → Deploy from a branch → `main` / `root`). Every merge into
`main` updates the live site within a minute or two.
