import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { describe, expect, it } from "vitest";

const repoRoot = new URL("..", import.meta.url).pathname;
const repoRootNoSlash = repoRoot.replace(/\/$/, "");
const injectScript = path.join(repoRoot, "scripts", "inject-env.sh");
const grokCodeScript = path.join(repoRoot, "scripts", "grok-code");

async function makeFakeBin({ tmp, envContent = "SIMPLEWORK_FAKE_SECRET=from-gpg\n" } = {}) {
  const bin = path.join(tmp, "bin");
  await mkdir(bin, { recursive: true });
  const gpg = path.join(bin, "gpg");
  await writeFile(
    gpg,
    `#!/bin/sh
while [ "$#" -gt 0 ]; do
  if [ "$1" = "--output" ]; then
    shift
    out="$1"
  fi
  shift || exit 1
done
if [ -n "\${FAKE_GPG_OUTPUT_LOG:-}" ]; then
  if [ -n "\${out:-}" ]; then
    printf '%s\n' "$out" > "$FAKE_GPG_OUTPUT_LOG"
  else
    printf 'stdout\n' > "$FAKE_GPG_OUTPUT_LOG"
  fi
fi
if [ -n "\${out:-}" ]; then
  cat > "$out" <<'EOF'
${envContent}EOF
else
  cat <<'EOF'
${envContent}EOF
fi
`,
    { mode: 0o755 },
  );
  return bin;
}

function run(command, args, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: options.cwd ?? repoRoot,
      env: { ...process.env, ...options.env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}

describe("inject-env.sh", () => {
  it("removes the decrypted temp env file before executing the child command", async () => {
    const tmp = await mkdtemp(path.join(tmpdir(), "simplework-inject-test-"));
    const fakeBin = await makeFakeBin({ tmp });
    const marker = path.join(tmp, "marker");
    const outputLog = path.join(tmp, "gpg-output-path");

    const result = await run(
      "bash",
      [
        injectScript,
        "sh",
        "-c",
        `printf '%s\\n' "$SIMPLEWORK_FAKE_SECRET" > ${JSON.stringify(marker)}`,
      ],
      { env: { PATH: `${fakeBin}:${process.env.PATH ?? ""}`, FAKE_GPG_OUTPUT_LOG: outputLog } },
    );

    expect(result.code).toBe(0);
    const secret = (await readFile(marker, "utf8")).trim();
    const tempPath = (await readFile(outputLog, "utf8")).trim();
    expect(secret).toBe("from-gpg");
    expect(tempPath).not.toBe("");
    expect(existsSync(tempPath)).toBe(false);
  });
});

describe("grok-code", () => {
  it("injects env, scopes HOME, and still forwards args to the Grok binary", async () => {
    const tmp = await mkdtemp(path.join(tmpdir(), "simplework-grok-code-test-"));
    const fakeBin = await makeFakeBin({ tmp });
    const fakeGrok = path.join(tmp, "grok");
    const output = path.join(tmp, "grok-output");
    await writeFile(
      fakeGrok,
      `#!/bin/sh\nprintf 'secret=%s\\nhome=%s\\nargs=%s\\n' \"$SIMPLEWORK_FAKE_SECRET\" \"$HOME\" \"$*\" > ${JSON.stringify(output)}\n`,
      { mode: 0o755 },
    );

    const result = await run("bash", [grokCodeScript, "--model", "test-model"], {
      cwd: repoRoot,
      env: {
        PATH: `${fakeBin}:${process.env.PATH ?? ""}`,
        GROK_BIN_OVERRIDE: fakeGrok,
      },
    });

    expect(result.code).toBe(0);
    const text = await readFile(output, "utf8");
    expect(text).toContain("secret=from-gpg");
    expect(text).toContain(`home=${repoRootNoSlash}`);
    expect(text).toContain("args=--model test-model");
  });
});
