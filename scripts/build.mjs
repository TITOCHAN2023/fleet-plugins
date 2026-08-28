import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PLUGINS_DIR = join(ROOT, "plugins");
const OUT = join(ROOT, "registry.json");
const CHECK = process.argv.includes("--check");
const ID = /^[a-z0-9][a-z0-9._-]{0,79}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const ALLOWED_FIELDS = new Set([
  "schema_version", "id", "order", "name", "version", "publisher", "license",
  "repository", "homepage", "categories", "description", "installable", "actions", "approval_actions", "artifacts",
]);
const OS = new Set(["darwin", "linux", "windows"]);
const ARCH = new Set(["amd64", "arm64"]);

function fail(file, message) {
  throw new Error(`${relative(ROOT, file)}: ${message}`);
}

function nonEmptyString(file, value, field) {
  if (typeof value !== "string" || !value.trim()) fail(file, `${field} must be a non-empty string`);
  return value.trim();
}

function httpsUrl(file, value, field, host) {
  const text = nonEmptyString(file, value, field);
  let url;
  try { url = new URL(text); } catch { fail(file, `${field} must be a valid URL`); }
  if (url.protocol !== "https:" || (host && url.hostname !== host)) fail(file, `${field} must be HTTPS${host ? ` on ${host}` : ""}`);
  return text;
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

function validateArtifact(file, artifact, seen) {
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
  if (!parsed.pathname.startsWith("/TITOCHAN2023/") || !parsed.pathname.includes("/releases/download/")) fail(file, `artifact ${platform} must be a Fleet-controlled GitHub Release asset`);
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
  const repository = httpsUrl(file, meta.repository, "repository", "github.com");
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
  const actions = meta.actions.map((value, index) => nonEmptyString(file, value, `actions.${index}`));
  if (new Set(actions).size !== actions.length) fail(file, "actions must be unique");
  const rawApprovalActions = meta.approval_actions ?? [];
  if (!Array.isArray(rawApprovalActions)) fail(file, "approval_actions must be a list");
  const approvalActions = rawApprovalActions.map((value, index) => nonEmptyString(file, value, `approval_actions.${index}`));
  if (new Set(approvalActions).size !== approvalActions.length) fail(file, "approval_actions must be unique");
  if (approvalActions.some((action) => !actions.includes(action))) fail(file, "approval_actions must be a subset of actions");
  if (!Array.isArray(meta.artifacts)) fail(file, "artifacts must be a list");
  const seenPlatforms = new Set();
  const artifacts = meta.artifacts.map((artifact) => validateArtifact(file, artifact, seenPlatforms));
  if (meta.installable) {
    if (meta.publisher !== "Fleet Official") fail(file, "installable entries must use publisher Fleet Official");
    if (!new URL(repository).pathname.startsWith("/TITOCHAN2023/")) fail(file, "installable entries must use a Fleet-controlled distribution repository");
    if (!actions.length || !artifacts.length) fail(file, "installable entries require actions and artifacts");
  } else if (artifacts.length) {
    fail(file, "non-installable entries cannot publish artifacts");
  }
  return {
    schema_version: 1,
    id,
    order: meta.order,
    name: nonEmptyString(file, meta.name, "name"),
    version: nonEmptyString(file, meta.version, "version"),
    publisher: nonEmptyString(file, meta.publisher, "publisher"),
    license: nonEmptyString(file, meta.license, "license"),
    repository,
    homepage,
    categories,
    description,
    installable: meta.installable,
    actions,
    approval_actions: approvalActions,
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
