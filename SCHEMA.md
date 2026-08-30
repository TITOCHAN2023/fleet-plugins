# Plugin Markdown schema

Every `plugins/*.md` file starts with YAML front matter and ends with a normal
Markdown body.

```yaml
---
schema_version: 1
id: example.plugin
order: 100
name: Example Plugin
version: 1.0.0
publisher: Example Publisher
license: MIT
repository: https://github.com/example/example-plugin
homepage: https://github.com/example/example-plugin
categories: [Automation]
description:
  en: One short English sentence.
  zh: 一句简短中文介绍。
installable: false
runtime: task
actions: []
approval_actions: []
action_specs: {}
peer_protocols: []
artifacts: []
---
```

## Required fields

| Field | Meaning |
|---|---|
| `schema_version` | Registry schema. Currently `1`. |
| `id` | Stable lowercase id matching `[a-z0-9._-]+`. |
| `order` | Integer display order. Ties are sorted by id. |
| `name` | Display name. |
| `version` | Curated upstream or distribution version. |
| `publisher` | Publisher shown to users. |
| `license` | SPDX-style open-source license id. |
| `repository` | Public HTTPS GitHub source repository. |
| `homepage` | Public HTTPS project page. |
| `categories` | One or more short category labels. |
| `description.en`, `description.zh` | Short card text in both languages. |
| `installable` | Whether Fleet Tool may ask Fleet Agent to install it. |
| `runtime` | Optional `task` or `peer`; omitted entries are normalized to legacy `task`. |
| `actions` | Plugin protocol actions exposed after installation. |
| `approval_actions` | Schema-v1 compatibility metadata retained for older consumers. It cannot override the device permit. Must be a subset of `actions`; omitted means `[]`. |
| `action_specs` | Optional mapping covering every action. Each value contains only `runtime`; peer actions also require their exact `role`. Omitted legacy entries normalize to `{}`. |
| `peer_protocols` | Optional list of generic peer protocol declarations. Omitted entries normalize to `[]`. |
| `artifacts` | Fixed platform binaries for an installable entry. |

The Markdown body is required and may contain longer usage notes. Unknown front
matter fields fail validation so misspellings cannot silently disappear.

## Peer runtime

A peer plugin declares its exact generic ABI, ordered direct transport,
one local authorization decision on each endpoint, and a role-to-action mapping:

```yaml
runtime: peer
actions: [prepare_source, prepare_target]
action_specs:
  prepare_source: {runtime: peer, role: source}
  prepare_target: {runtime: peer, role: target}
peer_protocols:
  - id: fleet.transfer.v2
    abi: fleet.plugin.peer.v1
    transport: direct_ordered
    approval: both_once
    roles: {source: prepare_source, target: prepare_target}
```

The only accepted peer ABI, transport, and approval values are exactly those in
the example. Peer ABI v1 has exactly two logical roles, `source` and `target`;
other or missing roles fail validation. Every declared action spec must
reference an action, every peer action must be referenced once by its matching
role, and unknown nested fields fail validation. Business fields such as
manifests, chunks, hashes, resume offsets, and ACP methods do not belong in this
registry schema.

`both_once` means that each endpoint completes one local authorization
decision for the session. A Fleet Agent applies its device permit: `off`
refuses, `ask` prompts locally, and `allow` authorizes without another
plugin click. A resumed round reuses that session decision.

## Installable entries

An installable entry must use `publisher: Fleet Official`, a Fleet-controlled
distribution repository, and at least one artifact:

```yaml
artifacts:
  - os: linux
    arch: amd64
    url: https://github.com/TITOCHAN2023/example/releases/download/v1.0.0/example-linux-amd64
    sha256: 64-lowercase-hex-characters
    entrypoint: example
```

Supported OS values are `darwin`, `linux`, and `windows`; supported architectures
are `amd64` and `arm64`. An `(os, arch)` pair may appear only once.
