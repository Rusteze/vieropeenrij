import fs from "node:fs/promises";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const csvPath = path.join(root, "data", "swow-nl.template.csv");

function parseCsvLine(line) {
  const values = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      values.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  values.push(current);
  return values;
}

function normalizeResponse(input) {
  return input
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .slice(0, 50);
}

function calculateStats(rows) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (total <= 0) {
    return { entropyNorm: 1, topShare: 0 };
  }

  let entropy = 0;
  for (const row of rows) {
    const p = row.count / total;
    entropy += -p * Math.log2(p);
  }

  const maxEntropy = Math.log2(rows.length || 1) || 1;
  const entropyNorm = maxEntropy > 0 ? entropy / maxEntropy : 1;
  const topShare = Math.max(...rows.map((row) => row.count)) / total;
  return { entropyNorm, topShare };
}

async function run() {
  const raw = await fs.readFile(csvPath, "utf8");
  const lines = raw.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) {
    throw new Error("CSV bevat geen data.");
  }

  const [headerCue, headerResponse, headerCount] = parseCsvLine(lines[0]).map((x) =>
    x.trim().toLowerCase(),
  );
  if (headerCue !== "cue" || headerResponse !== "response" || headerCount !== "count") {
    throw new Error("CSV header moet exact zijn: cue,response,count");
  }

  const cueMap = new Map();
  const aggregateRows = [];

  for (const line of lines.slice(1)) {
    const [cueRaw, responseRaw, countRaw] = parseCsvLine(line);
    const cue = (cueRaw ?? "").trim();
    const response = (responseRaw ?? "").trim();
    const count = Number.parseInt((countRaw ?? "").trim(), 10);

    if (!cue || !response || !Number.isFinite(count) || count <= 0) continue;

    const cueKey = cue.toLowerCase();
    if (!cueMap.has(cueKey)) cueMap.set(cueKey, cue);

    aggregateRows.push({
      cueKey,
      responseRaw: response,
      responseNorm: normalizeResponse(response),
      count,
    });
  }

  if (cueMap.size === 0 || aggregateRows.length === 0) {
    throw new Error("Geen geldige cue/response regels gevonden.");
  }

  const rowsByCue = new Map();
  for (const row of aggregateRows) {
    const list = rowsByCue.get(row.cueKey) ?? [];
    list.push(row);
    rowsByCue.set(row.cueKey, list);
  }

  const cueScores = [...rowsByCue.entries()].map(([cueKey, rows]) => {
    const { entropyNorm, topShare } = calculateStats(rows);
    return {
      cueKey,
      entropyNorm,
      topShare,
      // Lage score = makkelijker, hoge score = moeilijker.
      difficultyScore: entropyNorm - topShare,
    };
  });

  const sortedScores = [...cueScores].sort(
    (a, b) => a.difficultyScore - b.difficultyScore,
  );
  const easyCutoff = sortedScores[Math.floor(sortedScores.length * 0.4)]?.difficultyScore ?? 0;
  const hardCutoff = sortedScores[Math.floor(sortedScores.length * 0.75)]?.difficultyScore ?? 0;

  const cueValueRows = [...cueMap.values()].map(
    (cue) => `('${cue.replace(/'/g, "''")}')`,
  );
  const cueInsertStatements = [];
  const cueChunkSize = 200;
  for (let i = 0; i < cueValueRows.length; i += cueChunkSize) {
    const chunk = cueValueRows.slice(i, i + cueChunkSize).join(",\n");
    cueInsertStatements.push(`INSERT OR IGNORE INTO cues (word) VALUES\n${chunk};`);
  }

  const aggregateValueRows = aggregateRows.map(
    (row) =>
      `((SELECT id FROM cues WHERE lower(word) = '${row.cueKey.replace(/'/g, "''")}'), ` +
      `'${row.responseRaw.replace(/'/g, "''")}', ` +
      `'${row.responseNorm.replace(/'/g, "''")}', ` +
      `${row.count})`,
  );

  const chunkSize = 50;
  const aggregateInsertStatements = [];
  for (let i = 0; i < aggregateValueRows.length; i += chunkSize) {
    const chunk = aggregateValueRows.slice(i, i + chunkSize).join(",\n");
    aggregateInsertStatements.push(
      `INSERT INTO cue_aggregates (cue_id, response_raw, response_norm, count) VALUES
${chunk}
ON CONFLICT(cue_id, response_norm) DO UPDATE SET
  response_raw = excluded.response_raw,
  count = excluded.count;`,
    );
  }

  const execute = (command) => {
    execSync(
      `npx wrangler d1 execute vier_op_een_rij_db --local --config wrangler.api.toml --command "${command.replace(/"/g, '\\"')}"`,
      { stdio: "pipe" },
    );
  };

  execute("DELETE FROM cue_aggregates;");

  for (const statement of cueInsertStatements) {
    execute(statement);
  }

  let done = 0;
  for (const statement of aggregateInsertStatements) {
    execute(statement);
    done += 1;
    if (done % 100 === 0) {
      console.log(`Aggregates verwerkt: ${done}/${aggregateInsertStatements.length}`);
    }
  }

  const difficultyUpdateStatements = cueScores.map((score) => {
    const bucket =
      score.difficultyScore <= easyCutoff
        ? "easy"
        : score.difficultyScore >= hardCutoff
          ? "hard"
          : "medium";
    return `UPDATE cues
SET entropy_score = ${score.entropyNorm.toFixed(8)},
    top_share = ${score.topShare.toFixed(8)},
    difficulty_bucket = '${bucket}'
WHERE lower(word) = '${score.cueKey.replace(/'/g, "''")}';`;
  });

  let updated = 0;
  for (const statement of difficultyUpdateStatements) {
    execute(statement);
    updated += 1;
    if (updated % 1000 === 0) {
      console.log(`Moeilijkheid geclassificeerd: ${updated}/${difficultyUpdateStatements.length}`);
    }
  }

  console.log(
    `Seed voltooid: ${cueMap.size} cues, ${aggregateRows.length} aggregaatregels, ${cueScores.length} moeilijkheidsprofielen`,
  );
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
