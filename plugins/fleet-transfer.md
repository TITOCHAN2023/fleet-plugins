---
schema_version: 1
id: fleet.transfer
order: 20
name: Fleet Transfer
version: 0.2.1
publisher: Fleet Official
license: MIT
repository: https://github.com/TITOCHAN2023/fleet-transfer-plugin
homepage: https://github.com/TITOCHAN2023/fleet-transfer-plugin
categories:
  - File Transfer
  - P2P
  - Security
description:
  en: Send one file directly between two approved Fleet endpoints without relaying file bytes through the Hub.
  zh: 在两个已确认的 Fleet 端点之间直接传输单个文件，文件字节不经过 Hub 中转。
installable: true
runtime: peer
actions:
  - prepare_source
  - prepare_target
approval_actions:
  - prepare_source
  - prepare_target
action_specs:
  prepare_source: {runtime: peer, role: source}
  prepare_target: {runtime: peer, role: target}
peer_protocols:
  - id: fleet.transfer.v2
    abi: fleet.plugin.peer.v1
    transport: direct_ordered
    approval: both_once
    roles: {source: prepare_source, target: prepare_target}
artifacts:
  - os: darwin
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-darwin-amd64
    sha256: 7a73ce06e68d333204b220110c977165ca195b4d7a711a5354202b042f7bb99f
    entrypoint: fleet-transfer-plugin
  - os: darwin
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-darwin-arm64
    sha256: 582fdccac164ce3b4b9536e726e54dfa50dba56a26d7ce1bdf336ff2a9e6d507
    entrypoint: fleet-transfer-plugin
  - os: linux
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-linux-amd64
    sha256: 61147e82db62f54b1fd4083fb48a8178282699d1cf55e6fafaf2ab74994b14cb
    entrypoint: fleet-transfer-plugin
  - os: linux
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-linux-arm64
    sha256: 08146a7cbbeb4d762ef2a953cd66d78434fd7ecee2fddcd180da1d8b58beca5c
    entrypoint: fleet-transfer-plugin
  - os: windows
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-windows-amd64.exe
    sha256: 163634279ddd567ceaa9648ca5c18975632b960a83e7671bfe82b012e044a1ff
    entrypoint: fleet-transfer-plugin.exe
  - os: windows
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-windows-arm64.exe
    sha256: 344023be934cd6a5fb3e11844b27aa322de208fccc17e19f902046d38e097848
    entrypoint: fleet-transfer-plugin.exe
---

# Fleet Transfer

`fleet.transfer` is the official file-system adapter for Fleet's direct-only
file transfer path. Fleet core authenticates the account and endpoints, signs a
short-lived direct-session ticket, and requires one local authorization
decision on each endpoint. A device Agent applies its permit: `off` refuses,
`ask` prompts locally, and `allow` authorizes without another plugin click.
The plugin then reads or writes one regular file through the generic bounded
`fleet.plugin.peer.v1` ABI.

File bytes use a dedicated reliable WebRTC DataChannel. The Worker and Durable
Object carry only authentication, signaling, status, and short-lived tickets.
If a direct connection cannot be established, the transfer fails instead of
falling back to WebSocket, Worker, R2, TURN, or another relay.

Version 0.2.1 keeps manifest, chunk/hash, resume, acknowledgement, and commit
inside the two plugin endpoints' private `fleet.transfer.v2` DATA protocol.
Fleet core preserves opaque DATA frame boundaries and does not understand file
transfer. One file, SHA-256 integrity, verified resume checkpoints, safe
cancellation, no-clobber publication, and idempotent completion retry backed by
a transfer-bound local receipt are supported. Directories, symbolic links,
special files, overwrite, and cross-account transfer remain excluded.
Both endpoints enforce a 10 GiB default local file-size limit. The target also
keeps 1 GiB free by default and rechecks capacity while receiving; operators
may override either byte limit through the plugin process environment.
