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

test("actions are lowercase ASCII and __proto__ cannot become a registry key", () => {
  for (const action of ["Run", "run/task", "run task", "运行", "__proto__"]) {
    const directory = fixture();
    try {
      mutate(directory, "fleet-acp.md", (source) => source.replaceAll("configure", action));
      const result = build(directory);
      assert.notEqual(result.status, 0, `${action} unexpectedly passed`);
      assert.match(result.stderr, /lowercase ASCII|__proto__/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
});

test("repository is one exact Fleet-owned GitHub path without URL decorations", () => {
  for (const repository of [
    "https://github.com/TITOCHAN2023/fleet-acp-plugin?ref=main",
    "https://github.com/TITOCHAN2023/fleet-acp-plugin#readme",
    "https://github.com/TITOCHAN2023/fleet-acp-plugin/releases",
    "https://github.com/TITOCHAN2023/fleet-acp-plugin/",
    "https://github.com/TITOCHAN2023/_invalid",
  ]) {
    const directory = fixture();
    try {
      mutate(directory, "fleet-acp.md", (source) => source.replace(
        "repository: https://github.com/TITOCHAN2023/fleet-acp-plugin",
        `repository: ${repository}`,
      ));
      const result = build(directory);
      assert.notEqual(result.status, 0, `${repository} unexpectedly passed`);
      assert.match(result.stderr, /repository must be exactly/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
});

test("entrypoint is a real basename and version uses the Agent character set", () => {
  for (const entrypoint of ["''", ".", "..", "bin/plugin", "bin\\\\plugin"]) {
    const directory = fixture();
    try {
      mutate(directory, "fleet-acp.md", (source) => source.replace(
        "entrypoint: fleet-acp-plugin",
        `entrypoint: ${entrypoint}`,
      ));
      const result = build(directory);
      assert.notEqual(result.status, 0, `${entrypoint} unexpectedly passed`);
      assert.match(result.stderr, /invalid entrypoint|non-empty string/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }

  const valid = fixture();
  try {
    mutate(valid, "fleet-acp.md", (source) => source.replaceAll("0.1.2", "1.0.0_RC+1"));
    const result = build(valid);
    assert.equal(result.status, 0, result.stderr || result.stdout);
  } finally {
    rmSync(valid, { recursive: true, force: true });
  }

  for (const version of ["1/2", "1 2", "版本1"]) {
    const directory = fixture();
    try {
      mutate(directory, "fleet-acp.md", (source) => source.replace(
        "version: 0.1.2",
        `version: ${version}`,
      ));
      const result = build(directory);
      assert.notEqual(result.status, 0, `${version} unexpectedly passed`);
      assert.match(result.stderr, /version must use/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
});

test("top-level runtime defines the peer capability envelope for hybrid actions", () => {
  const rejected = fixture();
  try {
    mutate(rejected, "fleet-transfer.md", (source) => source.replace(
      "runtime: peer",
      "runtime: task",
    ));
    const result = build(rejected);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /task runtime cannot declare peer/);
  } finally {
    rmSync(rejected, { recursive: true, force: true });
  }

  const accepted = fixture();
  try {
    mutate(accepted, "fleet-transfer.md", (source) => source
      .replace("  - prepare_target\napproval_actions:", "  - prepare_target\n  - inspect\napproval_actions:")
      .replace("  prepare_target: {runtime: peer, role: target}\npeer_protocols:", "  prepare_target: {runtime: peer, role: target}\n  inspect: {runtime: task}\npeer_protocols:"));
    const result = build(accepted);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const registry = JSON.parse(readFileSync(join(accepted, "registry.json"), "utf8"));
    const transfer = registry.plugins.find((plugin) => plugin.id === "fleet.transfer");
    assert.equal(transfer.runtime, "peer");
    assert.deepEqual(transfer.action_specs.inspect, { runtime: "task" });
  } finally {
    rmSync(accepted, { recursive: true, force: true });
  }
});
