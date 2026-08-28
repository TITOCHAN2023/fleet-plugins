import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PLUGINS_DIR = join(ROOT, "plugins");
const OUT = join(ROOT, "registry.json");
const CHECK = process.argv.includes("--check");
const ID = /^[a-z0-9][a-z0-9._-]{0,79}$/;
const ACTION = /^[a-z0-9._-]{1,80}$/;
const VERSION = /^[0-9A-Za-z._+-]{1,80}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const ALLOWED_FIELDS = new Set([
  "schema_version", "id", "order", "name", "version", "publisher", "license",
  "repository", "homepage", "categories", "description", "installable", "runtime", "actions", "approval_actions",
  "action_specs", "peer_protocols", "artifacts",
]);
const OS = new Set(["darwin", "linux", "windows"]);
const ARCH = new Set(["amd64", "arm64"]);
const RUNTIME = new Set(["task", "peer"]);
const PEER_ABI = new Set(["fleet.plugin.peer.v1"]);
const PEER_TRANSPORT = new Set(["direct_ordered"]);
const PEER_APPROVAL = new Set(["both_once"]);
const PEER_ROLES = new Set(["source", "target"]);

function fail(file, message) {
  throw new Error(`${relative(ROOT, file)}: ${message}`);
}

function nonEmptyString(file, value, field) {
  if (typeof value !== "string" || !value.trim()) fail(file, `${field} must be a non-empty string`);
  return value.trim();
}

function exactKeys(file, value, allowed, field) {
  const unknown = Object.keys(value).filter((key) => !allowed.includes(key));
  if (unknown.length) fail(file, `${field} contains unsupported field(s): ${unknown.join(", ")}`);
}

function httpsUrl(file, value, field, host) {
  const text = nonEmptyString(file, value, field);
  let url;
  try { url = new URL(text); } catch { fail(file, `${field} must be a valid URL`); }
  if (url.protocol !== "https:" || (host && url.hostname !== host)) fail(file, `${field} must be HTTPS${host ? ` on ${host}` : ""}`);
  return text;
}

function actionName(file, value, field) {
  const action = nonEmptyString(file, value, field);
  if (!ACTION.test(action) || action === "__proto__") {
    fail(file, `${field} must use lowercase ASCII [a-z0-9._-] and must not be __proto__`);
  }
  return action;
}

function pluginVersion(file, value) {
  const version = nonEmptyString(file, value, "version");
  if (!VERSION.test(version)) {
    fail(file, "version must use 1-80 ASCII letters, digits, dot, underscore, plus, or hyphen");
  }
  return version;
}

function officialRepository(file, value) {
  const repository = nonEmptyString(file, value, "repository");
  const match = repository.match(
    /^https:\/\/github\.com\/TITOCHAN2023\/([a-z0-9][a-z0-9._-]{0,79})$/,
  );
  if (!match || !ID.test(match[1])) {
    fail(file, "repository must be exactly https://github.com/TITOCHAN2023/<valid-id>");
  }
  return repository;
}

function parseMarkdown(file) {
  const source = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
  const match = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) fail(file, "expected YAML front matter at the start of the file");
  let meta;
  try { meta = parse(match[1], { uniqueKeys: true }); } catch (error) { fail(file, `invalid YAML: ${error.message}`); }
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) fail(file, "front matter must be a mapping");
  const unknown = Object.keys(meta).filter((key) => !ALLOWED_FIELDS.has(key));
  if (unknown.length) fail(file, `unknown field(s): ${unknown.join(", ")}`);
  const body = match[2].trim();
  if (!body) fail(file, "Markdown body is required");
  return { meta, body };
}

function validateArtifact(file, artifact, seen, repository, version) {
  if (!artifact || typeof artifact !== "object" || Array.isArray(artifact)) fail(file, "each artifact must be a mapping");
  const keys = Object.keys(artifact);
  const expected = ["os", "arch", "url", "sha256", "entrypoint"];
  if (keys.some((key) => !expected.includes(key)) || expected.some((key) => !(key in artifact))) fail(file, "artifact fields must be os, arch, url, sha256, and entrypoint");
  if (!OS.has(artifact.os) || !ARCH.has(artifact.arch)) fail(file, `unsupported artifact platform ${artifact.os}/${artifact.arch}`);
  const platform = `${artifact.os}/${artifact.arch}`;
  if (seen.has(platform)) fail(file, `duplicate artifact platform ${platform}`);
  seen.add(platform);
  const url = httpsUrl(file, artifact.url, `artifacts.${platform}.url`, "github.com");
  const parsed = new URL(url);
  const repositoryPath = new URL(repository).pathname.replace(/\/$/, "");
  const releasePrefix = `${repositoryPath}/releases/download/v${version}/`;
  const filename = parsed.pathname.slice(releasePrefix.length);
  if (
    parsed.username ||
    parsed.password ||
    parsed.port ||
    parsed.search ||
    parsed.hash ||
    !parsed.pathname.startsWith(releasePrefix) ||
    !filename ||
    filename.includes("/")
  ) fail(file, `artifact ${platform} must come from this plugin repository and v${version}`);
  if (!SHA256.test(artifact.sha256)) fail(file, `artifact ${platform} has an invalid SHA-256`);
  const entrypoint = nonEmptyString(file, artifact.entrypoint, `artifacts.${platform}.entrypoint`);
  if (entrypoint.includes("/") || entrypoint.includes("\\") || entrypoint === "." || entrypoint === "..") fail(file, `artifact ${platform} has an invalid entrypoint`);
  return { os: artifact.os, arch: artifact.arch, url, sha256: artifact.sha256, entrypoint };
}

function validate(file) {
  const { meta, body } = parseMarkdown(file);
  if (meta.schema_version !== 1) fail(file, "schema_version must be 1");
  const id = nonEmptyString(file, meta.id, "id");
  if (!ID.test(id)) fail(file, "id must match [a-z0-9._-]+ and be at most 80 characters");
  if (!Number.isInteger(meta.order)) fail(file, "order must be an integer");
  const repository = officialRepository(file, meta.repository);
  const homepage = httpsUrl(file, meta.homepage, "homepage");
  if (!Array.isArray(meta.categories) || !meta.categories.length) fail(file, "categories must be a non-empty list");
  const categories = meta.categories.map((value, index) => nonEmptyString(file, value, `categories.${index}`));
  if (!meta.description || typeof meta.description !== "object" || Array.isArray(meta.description)) fail(file, "description must contain en and zh");
  const description = {
    en: nonEmptyString(file, meta.description.en, "description.en"),
    zh: nonEmptyString(file, meta.description.zh, "description.zh"),
  };
  if (Object.keys(meta.description).some((key) => key !== "en" && key !== "zh")) fail(file, "description only supports en and zh");
  if (typeof meta.installable !== "boolean") fail(file, "installable must be true or false");
  if (!Array.isArray(meta.actions)) fail(file, "actions must be a list");
  const actions = meta.actions.map((value, index) => actionName(file, value, `actions.${index}`));
  if (new Set(actions).size !== actions.length) fail(file, "actions must be unique");
  const runtime = meta.runtime === undefined ? "task" : nonEmptyString(file, meta.runtime, "runtime");
  if (!RUNTIME.has(runtime)) fail(file, "runtime must be task or peer");
  const rawActionSpecs = meta.action_specs ?? {};
  if (!rawActionSpecs || typeof rawActionSpecs !== "object" || Array.isArray(rawActionSpecs)) fail(file, "action_specs must be a mapping");
  const actionSpecs = {};
  const specEntries = Object.entries(rawActionSpecs);
  if (specEntries.length && specEntries.length !== actions.length) fail(file, "action_specs must describe every declared action or be omitted");
  for (const [action, spec] of specEntries) {
    const field = `action_specs.${action}`;
    actionName(file, action, field);
    if (!actions.includes(action)) fail(file, `${field} refers to an undeclared action`);
    if (!spec || typeof spec !== "object" || Array.isArray(spec)) fail(file, `${field} must be a mapping`);
    exactKeys(file, spec, ["runtime", "role"], field);
    const actionRuntime = nonEmptyString(file, spec.runtime, `${field}.runtime`);
    if (!RUNTIME.has(actionRuntime)) fail(file, `${field}.runtime must be task or peer`);
    if (actionRuntime === "peer") {
      const role = nonEmptyString(file, spec.role, `${field}.role`);
      if (!PEER_ROLES.has(role)) fail(file, `${field}.role must be source or target`);
      actionSpecs[action] = { runtime: actionRuntime, role };
    } else {
      if (spec.role !== undefined) fail(file, `${field}.role is only valid for peer actions`);
      actionSpecs[action] = { runtime: actionRuntime };
    }
  }
  const rawPeerProtocols = meta.peer_protocols ?? [];
  if (!Array.isArray(rawPeerProtocols)) fail(file, "peer_protocols must be a list");
  const protocolIds = new Set();
  const referencedPeerActions = new Set();
  const peerProtocols = rawPeerProtocols.map((protocol, index) => {
    const field = `peer_protocols.${index}`;
    if (!protocol || typeof protocol !== "object" || Array.isArray(protocol)) fail(file, `${field} must be a mapping`);
    exactKeys(file, protocol, ["id", "abi", "transport", "approval", "roles"], field);
    const id = nonEmptyString(file, protocol.id, `${field}.id`);
    if (!ID.test(id) || protocolIds.has(id)) fail(file, `${field}.id is invalid or duplicated`);
    protocolIds.add(id);
    const abi = nonEmptyString(file, protocol.abi, `${field}.abi`);
    const transport = nonEmptyString(file, protocol.transport, `${field}.transport`);
    const approval = nonEmptyString(file, protocol.approval, `${field}.approval`);
    if (!PEER_ABI.has(abi)) fail(file, `${field}.abi is unsupported`);
    if (!PEER_TRANSPORT.has(transport)) fail(file, `${field}.transport is unsupported`);
    if (!PEER_APPROVAL.has(approval)) fail(file, `${field}.approval is unsupported`);
    if (!protocol.roles || typeof protocol.roles !== "object" || Array.isArray(protocol.roles)) fail(file, `${field}.roles must be a mapping`);
    exactKeys(file, protocol.roles, [...PEER_ROLES], `${field}.roles`);
    if ([...PEER_ROLES].some((role) => !(role in protocol.roles))) fail(file, `${field}.roles must contain exactly source and target`);
    const roles = {};
    for (const [role, actionValue] of Object.entries(protocol.roles)) {
      const action = nonEmptyString(file, actionValue, `${field}.roles.${role}`);
      if (!actions.includes(action)) fail(file, `${field}.roles.${role} refers to an undeclared action`);
      const spec = actionSpecs[action];
      if (!spec || spec.runtime !== "peer" || spec.role !== role) fail(file, `${field}.roles.${role} must match a peer action_spec`);
      if (referencedPeerActions.has(action)) fail(file, `${field}.roles references peer action ${action} more than once`);
      referencedPeerActions.add(action);
      roles[role] = action;
    }
    return { id, abi, transport, approval, roles };
  });
  for (const [action, spec] of Object.entries(actionSpecs)) {
    if (spec.runtime === "peer" && !referencedPeerActions.has(action)) fail(file, `action_specs.${action} is not referenced by a peer protocol role`);
  }
  if (runtime === "task" && (peerProtocols.length || Object.values(actionSpecs).some((spec) => spec.runtime === "peer"))) {
    fail(file, "task runtime cannot declare peer actions or peer_protocols");
  }
  if (runtime === "peer" && !peerProtocols.length) fail(file, "peer runtime requires peer_protocols");
  const rawApprovalActions = meta.approval_actions ?? [];
  if (!Array.isArray(rawApprovalActions)) fail(file, "approval_actions must be a list");
  const approvalActions = rawApprovalActions.map((value, index) => actionName(file, value, `approval_actions.${index}`));
  if (new Set(approvalActions).size !== approvalActions.length) fail(file, "approval_actions must be unique");
  if (approvalActions.some((action) => !actions.includes(action))) fail(file, "approval_actions must be a subset of actions");
  if (!Array.isArray(meta.artifacts)) fail(file, "artifacts must be a list");
  const version = pluginVersion(file, meta.version);
  const seenPlatforms = new Set();
  const artifacts = meta.artifacts.map((artifact) => validateArtifact(file, artifact, seenPlatforms, repository, version));
  if (meta.installable) {
    if (meta.publisher !== "Fleet Official") fail(file, "installable entries must use publisher Fleet Official");
    if (!actions.length || !artifacts.length) fail(file, "installable entries require actions and artifacts");
  } else if (artifacts.length) {
    fail(file, "non-installable entries cannot publish artifacts");
  }
  return {
    schema_version: 1,
    id,
    order: meta.order,
    name: nonEmptyString(file, meta.name, "name"),
    version,
    publisher: nonEmptyString(file, meta.publisher, "publisher"),
    license: nonEmptyString(file, meta.license, "license"),
    repository,
    homepage,
    categories,
    description,
    installable: meta.installable,
    runtime,
    actions,
    approval_actions: approvalActions,
    action_specs: actionSpecs,
    peer_protocols: peerProtocols,
    artifacts,
    source_file: relative(ROOT, file),
    body,
  };
}

const files = readdirSync(PLUGINS_DIR)
  .filter((name) => name.endsWith(".md"))
  .sort()
  .map((name) => join(PLUGINS_DIR, name));
if (!files.length) throw new Error("plugins/ must contain at least one Markdown file");

const plugins = files.map(validate).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
const ids = new Set();
for (const plugin of plugins) {
  if (ids.has(plugin.id)) fail(join(ROOT, plugin.source_file), `duplicate plugin id ${plugin.id}`);
  ids.add(plugin.id);
}
const output = `${JSON.stringify({ schema_version: 1, plugins }, null, 2)}\n`;

if (CHECK) {
  let current = "";
  try { current = readFileSync(OUT, "utf8"); } catch {}
  if (current !== output) throw new Error("registry.json is stale; run npm run build");
  console.log(`registry.json is current (${plugins.length} plugin${plugins.length === 1 ? "" : "s"})`);
} else {
  writeFileSync(OUT, output);
  console.log(`wrote registry.json (${plugins.length} plugin${plugins.length === 1 ? "" : "s"})`);
}
