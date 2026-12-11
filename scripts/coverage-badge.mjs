import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_LCOV_PATH = "coverage/lcov.info";
const OUTPUT_DIR = "coverage/site";
const BADGE_PATH = path.join(OUTPUT_DIR, "badges", "coverage.svg");
const REPORT_PATH = path.join(OUTPUT_DIR, "index.html");

/**
 * Parse un fichier LCOV et agrège les métriques par fichier et globales.
 * @param {string} lcovContent
 */
export function parseLcov(lcovContent) {
  const files = [];
  let current = null;

  for (const rawLine of lcovContent.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith("SF:")) {
      current = {
        file: normalizeFilePath(line.slice(3)),
        linesFound: 0,
        linesHit: 0,
        daFound: 0,
        daHit: 0,
        hasExplicitLines: false,
        funcsFound: 0,
        funcsHit: 0,
        branchesFound: 0,
        branchesHit: 0,
      };
    } else if (!current) {
      continue;
    } else if (line.startsWith("DA:")) {
      const [, hitsStr] = line.slice(3).split(",");
      const hits = Number(hitsStr);
      current.daFound += 1;
      if (hits > 0) current.daHit += 1;
    } else if (line.startsWith("LF:")) {
      current.linesFound = Number(line.slice(3)) || 0;
      current.hasExplicitLines = true;
    } else if (line.startsWith("LH:")) {
      current.linesHit = Number(line.slice(3)) || 0;
      current.hasExplicitLines = true;
    } else if (line.startsWith("FNF:")) {
      current.funcsFound = Number(line.slice(4)) || 0;
    } else if (line.startsWith("FNH:")) {
      current.funcsHit = Number(line.slice(4)) || 0;
    } else if (line.startsWith("BRF:")) {
      current.branchesFound = Number(line.slice(4)) || 0;
    } else if (line.startsWith("BRH:")) {
      current.branchesHit = Number(line.slice(4)) || 0;
    } else if (line === "end_of_record") {
      if (!current.hasExplicitLines) {
        current.linesFound = current.daFound;
        current.linesHit = current.daHit;
      }
      files.push({
        file: current.file,
        linesFound: current.linesFound,
        linesHit: current.linesHit,
        funcsFound: current.funcsFound,
        funcsHit: current.funcsHit,
        branchesFound: current.branchesFound,
        branchesHit: current.branchesHit,
      });
      current = null;
    }
  }

  const totals = files.reduce(
    (acc, item) => ({
      linesFound: acc.linesFound + item.linesFound,
      linesHit: acc.linesHit + item.linesHit,
      funcsFound: acc.funcsFound + item.funcsFound,
      funcsHit: acc.funcsHit + item.funcsHit,
      branchesFound: acc.branchesFound + item.branchesFound,
      branchesHit: acc.branchesHit + item.branchesHit,
    }),
    {
      linesFound: 0,
      linesHit: 0,
      funcsFound: 0,
      funcsHit: 0,
      branchesFound: 0,
      branchesHit: 0,
    }
  );

  return { files, totals };
}

function normalizeFilePath(filePath) {
  const posix = filePath.replaceAll("\\", "/");
  const cwd = process.cwd().replaceAll("\\", "/").replace(/\/$/, "");
  if (posix.startsWith(`${cwd}/`)) {
    return posix.slice(cwd.length + 1);
  }
  return posix;
}

function calcPercent(hit, found) {
  if (found <= 0) return 0;
  return (hit / found) * 100;
}

function formatPercent(pct) {
  const rounded = Math.round(pct * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

function pickBadgeColor(pct) {
  if (pct >= 90) return "#4c1";
  if (pct >= 80) return "#97ca00";
  if (pct >= 70) return "#a4a61d";
  if (pct >= 60) return "#dfb317";
  if (pct >= 50) return "#fe7d37";
  return "#e05d44";
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Génère un badge SVG autonome (sans service externe).
 * @param {number} coveragePct
 */
export function renderCoverageBadgeSvg(coveragePct) {
  const label = "coverage";
  const value = formatPercent(coveragePct);
  const color = pickBadgeColor(coveragePct);
  const leftWidth = 62;
  const rightWidth = Math.max(46, value.length * 7 + 14);
  const totalWidth = leftWidth + rightWidth;
  const leftCenter = (leftWidth / 2) * 10;
  const rightCenter = (leftWidth + rightWidth / 2) * 10;
  const ariaLabel = escapeXml(`${label}: ${value}`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${ariaLabel}">
  <title>${ariaLabel}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalWidth}" height="20" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftWidth}" height="20" fill="#555"/>
    <rect x="${leftWidth}" width="${rightWidth}" height="20" fill="${color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110">
    <text aria-hidden="true" x="${leftCenter}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)">${label}</text>
    <text x="${leftCenter}" y="140" transform="scale(.1)">${label}</text>
    <text aria-hidden="true" x="${rightCenter}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)">${escapeXml(value)}</text>
    <text x="${rightCenter}" y="140" transform="scale(.1)">${escapeXml(value)}</text>
  </g>
</svg>
`;
}

/**
 * Génère un rapport HTML autonome consultable via GitHub Pages.
 * @param {{ files: Array<any>, totals: any }} summary
 */
export function renderCoverageHtml(summary) {
  const { files, totals } = summary;
  const linePct = calcPercent(totals.linesHit, totals.linesFound);
  const funcPct = calcPercent(totals.funcsHit, totals.funcsFound);
  const branchPct = calcPercent(totals.branchesHit, totals.branchesFound);
  const sha = process.env.GITHUB_SHA ? process.env.GITHUB_SHA.slice(0, 7) : "local";
  const generatedAt = new Date().toISOString();

  const rows = files
    .map((item) => {
      const pct = calcPercent(item.linesHit, item.linesFound);
      const color = pickBadgeColor(pct);
      return `      <tr>
        <td><code>${escapeXml(item.file)}</code></td>
        <td>${item.linesHit} / ${item.linesFound} (${formatPercent(pct)})</td>
        <td><div class="bar"><span style="width:${Math.min(100, pct).toFixed(1)}%;background:${color}"></span></div></td>
        <td>${item.funcsHit} / ${item.funcsFound} (${formatPercent(calcPercent(item.funcsHit, item.funcsFound))})</td>
        <td>${item.branchesHit} / ${item.branchesFound} (${formatPercent(calcPercent(item.branchesHit, item.branchesFound))})</td>
      </tr>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Couverture des tests — CubeSat 3U Station Sol</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 2rem auto; max-width: 900px; padding: 0 1rem; color: #1f2937; }
      h1 { margin-bottom: 0.25rem; }
      .meta { color: #6b7280; font-size: 0.9rem; margin-bottom: 1.5rem; }
      .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
      .card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 1rem; background: #f9fafb; }
      .card strong { display: block; font-size: 1.5rem; margin-top: 0.25rem; }
      table { width: 100%; border-collapse: collapse; }
      th, td { text-align: left; padding: 0.65rem 0.5rem; border-bottom: 1px solid #e5e7eb; font-size: 0.95rem; }
      .bar { width: 120px; height: 10px; background: #e5e7eb; border-radius: 999px; overflow: hidden; }
      .bar > span { display: block; height: 100%; }
    </style>
  </head>
  <body>
    <h1>Couverture des tests — Station Sol CubeSat 3U</h1>
    <p class="meta">Commit : <code>${escapeXml(sha)}</code> · Généré le ${escapeXml(generatedAt)} · <img src="./badges/coverage.svg" alt="coverage badge" style="vertical-align:middle" /></p>
    <section class="cards">
      <div class="card">Lignes<strong>${formatPercent(linePct)}</strong><small>${totals.linesHit} / ${totals.linesFound}</small></div>
      <div class="card">Fonctions<strong>${formatPercent(funcPct)}</strong><small>${totals.funcsHit} / ${totals.funcsFound}</small></div>
      <div class="card">Branches<strong>${formatPercent(branchPct)}</strong><small>${totals.branchesHit} / ${totals.branchesFound}</small></div>
    </section>
    <table>
      <thead>
        <tr><th>Fichier</th><th>Lignes</th><th>Barre</th><th>Fonctions</th><th>Branches</th></tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </body>
</html>
`;
}

function main() {
  const lcovPath = process.argv[2] || DEFAULT_LCOV_PATH;
  if (!fs.existsSync(lcovPath)) {
    console.error(`Fichier LCOV introuvable : ${lcovPath}`);
    process.exit(1);
  }

  const lcovContent = fs.readFileSync(lcovPath, "utf8");
  const summary = parseLcov(lcovContent);
  if (summary.files.length === 0) {
    console.error(`Aucune donnée de couverture trouvée dans ${lcovPath}`);
    process.exit(1);
  }

  const linePct = calcPercent(summary.totals.linesHit, summary.totals.linesFound);
  const funcPct = calcPercent(summary.totals.funcsHit, summary.totals.funcsFound);
  const branchPct = calcPercent(summary.totals.branchesHit, summary.totals.branchesFound);

  fs.mkdirSync(path.dirname(BADGE_PATH), { recursive: true });
  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(BADGE_PATH, renderCoverageBadgeSvg(linePct), "utf8");
  fs.writeFileSync(REPORT_PATH, renderCoverageHtml(summary), "utf8");

  const summaryLine = `Couverture lignes : ${formatPercent(linePct)} (${summary.totals.linesHit}/${summary.totals.linesFound}) | fonctions : ${formatPercent(funcPct)} | branches : ${formatPercent(branchPct)}`;
  console.log(summaryLine);
  console.log(`Badge généré : ${BADGE_PATH}`);
  console.log(`Rapport généré : ${REPORT_PATH}`);

  if (process.env.GITHUB_STEP_SUMMARY) {
    const md = [
      "### Couverture des tests unitaires",
      "",
      `- **Lignes** : ${formatPercent(linePct)} (${summary.totals.linesHit}/${summary.totals.linesFound})`,
      `- **Fonctions** : ${formatPercent(funcPct)} (${summary.totals.funcsHit}/${summary.totals.funcsFound})`,
      `- **Branches** : ${formatPercent(branchPct)} (${summary.totals.branchesHit}/${summary.totals.branchesFound})`,
      "",
    ].join("\n");
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md, "utf8");
  }
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main();
}
