# Fleet official plugin registry

This public MIT repository is the source of truth for plugins curated by Fleet.
Each plugin is one Markdown file under [`plugins/`](plugins/): YAML front matter
contains machine-readable metadata, while the Markdown body explains the plugin
to people.

The generated [`registry.json`](registry.json) is consumed as a pinned build
snapshot by Fleet Hub, Fleet Tool, and the Fleet plugins page. Fleet never asks
GitHub for a mutable manifest while an install request is running.

## Add a plugin

1. Copy an existing file in `plugins/` and give it a unique lowercase id.
2. Follow [`SCHEMA.md`](SCHEMA.md).
3. Run `npm install && npm run build`.
4. Commit both the Markdown source and the generated `registry.json`.

A curated entry may be listed with `installable: false`. Remote installation is
enabled only after Fleet publishes fixed release artifacts and records every
SHA-256 digest. Install, removal, task execution, and peer sessions follow the
target Agent's device permit: `off` refuses, `ask` prompts locally, and
`allow` authorizes without a second plugin click.

## Trust model

- The Markdown files are the review surface.
- `registry.json` is deterministic generated output.
- Fleet pins a registry commit in its own repository.
- Installable artifacts must be HTTPS GitHub Release assets owned by the Fleet
  distribution account and must include a SHA-256 digest.
- Fleet Agent independently validates the manifest, platform, source URL, size,
  and digest before replacing a plugin binary.

## Runtime declarations

Entries without runtime metadata remain legacy one-shot `task` plugins. New
entries may explicitly declare `task` action specs or the generic `peer`
runtime. Peer declarations are fail-closed: the registry accepts only
`fleet.plugin.peer.v1`, `direct_ordered`, `both_once`, and exact role-to-action
references. Plugin-specific transfer or ACP fields stay inside plugin DATA and
never become registry or Fleet core schema.
