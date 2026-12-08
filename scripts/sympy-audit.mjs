// Bundle the DeltaMu corpus and either print it or pipe it into the SymPy verifier.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

function parseArgs(argv) {
  let seedCount = 20;
  let verify = false;
  const extra = [];
  for (const arg of argv) {
    if (arg === "--verify") {
      verify = true;
    } else if (arg.startsWith("--seeds=")) {
      const parsed = Number(arg.slice("--seeds=".length));
      if (!Number.isInteger(parsed) || parsed < 1) {
        throw new Error(`Invalid --seeds value: ${arg}`);
      }
      seedCount = parsed;
    } else {
      extra.push(arg);
    }
  }
  return { seedCount, verify, extra };
}

function writeAll(stream, text) {
  return new Promise((resolve, reject) => {
    const done = () => {
      stream.end(() => resolve());
    };
    stream.once("error", reject);
    if (stream.write(text, "utf8")) done();
    else stream.once("drain", done);
  });
}

async function loadCorpus(seedCount) {
  const dir = mkdtempSync(join(tmpdir(), "deltamu-sympy-"));
  const outfile = join(dir, "sympy-corpus.mjs");
  try {
    await esbuild.build({
      absWorkingDir: root,
      entryPoints: ["src/features/deltamu/sympyCorpus.ts"],
      bundle: true,
      format: "esm",
      platform: "node",
      outfile,
      logLevel: "silent",
      alias: { "@": join(root, "src") },
    });
    const loaded = await import(pathToFileURL(outfile).href);
    const seeds = [];
    for (let index = 1; index <= seedCount; index += 1) seeds.push(index);
    const rows = loaded.buildSympyCorpus(seeds);
    return {
      generatedAt: new Date().toISOString(),
      seedCount,
      rowCount: rows.length,
      rows,
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function runVerifier(payload, extra) {
  const python =
    process.env.DELTAMU_SYMPY_PYTHON ||
    join(homedir(), ".deltamu-sympy", "bin", "python");
  const script = join(root, "scripts", "sympy_verify.py");
  return new Promise((resolve, reject) => {
    const child = spawn(python, [script, ...extra], {
      cwd: root,
      stdio: ["pipe", "inherit", "inherit"],
    });
    child.once("error", reject);
    child.once("close", (code) => resolve(code ?? 1));
    writeAll(child.stdin, JSON.stringify(payload)).catch((error) => {
      child.kill();
      reject(error);
    });
  });
}

async function main() {
  const { seedCount, verify, extra } = parseArgs(process.argv.slice(2));
  const payload = await loadCorpus(seedCount);
  if (!verify) {
    await new Promise((resolve, reject) => {
      process.stdout.write(`${JSON.stringify(payload)}\n`, (error) => {
        if (!error || error.code === "EPIPE") resolve();
        else reject(error);
      });
    });
    return;
  }
  const code = await runVerifier(payload, extra);
  process.exit(code);
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exit(1);
});
