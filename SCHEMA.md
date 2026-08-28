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
actions: []
approval_actions: []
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
| `actions` | Plugin protocol actions exposed after installation. |
| `approval_actions` | Actions that always require local device approval, even when the general device permit is `allow`. Must be a subset of `actions`; omitted means `[]`. |
| `artifacts` | Fixed platform binaries for an installable entry. |

The Markdown body is required and may contain longer usage notes. Unknown front
matter fields fail validation so misspellings cannot silently disappear.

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
