import assert from "node:assert/strict";
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function fixture() {
  const directory = mkdtempSync(join(tmpdir(), "fleet-plugins-schema-"));
  mkdirSync(join(directory, "scripts"));
  cpSync(join(ROOT, "scripts", "build.mjs"), join(directory, "scripts", "build.mjs"));
  cpSync(join(ROOT, "plugins"), join(directory, "plugins"), { recursive: true });
  cpSync(join(ROOT, "node_modules"), join(directory, "node_modules"), { recursive: true });
  return directory;
}

function build(directory) {
  return spawnSync(process.execPath, ["scripts/build.mjs"], { cwd: directory, encoding: "utf8" });
}

function mutate(directory, name, transform) {
  const file = join(directory, "plugins", name);
  const source = readFileSync(file, "utf8");
  const changed = transform(source);
  assert.notEqual(changed, source, "fixture mutation must change the source");
  writeFileSync(file, changed);
}

test("legacy metadata defaults to the task runtime", () => {
  const directory = fixture();
  try {
    mutate(directory, "fleet-acp.md", (source) => source
      .replace("runtime: task\n", "")
      .replace(/action_specs:\n  configure: \{runtime: task\}\n  profiles: \{runtime: task\}\n  delegate: \{runtime: task\}\n/, ""));
    const result = build(directory);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const registry = JSON.parse(readFileSync(join(directory, "registry.json"), "utf8"));
    const acp = registry.plugins.find((plugin) => plugin.id === "fleet.acp");
    assert.equal(acp.runtime, "task");
    assert.deepEqual(acp.action_specs, {});
    assert.deepEqual(acp.peer_protocols, []);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("unknown action-spec fields fail closed", () => {
  const directory = fixture();
  try {
    mutate(directory, "fleet-transfer.md", (source) => source.replace(
      "prepare_source: {runtime: peer, role: source}",
      "prepare_source: {runtime: peer, role: source, chunk_size: 32768}",
    ));
    const result = build(directory);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /contains unsupported field/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("peer roles must exactly match declared peer actions", () => {
  const directory = fixture();
  try {
    mutate(directory, "fleet-transfer.md", (source) => source.replace(
      "roles: {source: prepare_source, target: prepare_target}",
      "roles: {source: prepare_target, target: prepare_source}",
    ));
    const result = build(directory);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /must match a peer action_spec/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("peer action specs reject roles outside source and target", () => {
  const directory = fixture();
  try {
    mutate(directory, "fleet-transfer.md", (source) => source
      .replace("actions:\n  - prepare_source\n  - prepare_target", "actions:\n  - prepare_source\n  - prepare_target\n  - prepare_observer")
      .replace("  - prepare_target\napproval_actions:", "  - prepare_target\n  - prepare_observer\napproval_actions:")
      .replace("  prepare_target: {runtime: peer, role: target}\npeer_protocols:", "  prepare_target: {runtime: peer, role: target}\n  prepare_observer: {runtime: peer, role: observer}\npeer_protocols:")
      .replace("roles: {source: prepare_source, target: prepare_target}", "roles: {source: prepare_source, target: prepare_target, observer: prepare_observer}"));
    const result = build(directory);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /role must be source or target/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("peer protocols reject extra logical roles", () => {
  const directory = fixture();
  try {
    mutate(directory, "fleet-transfer.md", (source) => source.replace(
      "roles: {source: prepare_source, target: prepare_target}",
      "roles: {source: prepare_source, target: prepare_target, observer: prepare_source}",
    ));
    const result = build(directory);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /contains unsupported field/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("peer protocols require both source and target roles", () => {
  const directory = fixture();
  try {
    mutate(directory, "fleet-transfer.md", (source) => source.replace(
      "roles: {source: prepare_source, target: prepare_target}",
      "roles: {source: prepare_source}",
    ));
    const result = build(directory);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /must contain exactly source and target/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
