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
    sha256: 786165afb6959e8c1967e560992ad69037d93d8397b00a0274a5043c462d79cf
    entrypoint: fleet-transfer-plugin
  - os: darwin
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-darwin-arm64
    sha256: 00d7bc4ae7e1279997df06e47e12923aa847d12798b7eed0fd9a68456d0fa72b
    entrypoint: fleet-transfer-plugin
  - os: linux
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-linux-amd64
    sha256: cf75221e54e94988e7530ba8b2bf20f81b940999478a934d5ae714013c6e11bb
    entrypoint: fleet-transfer-plugin
  - os: linux
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-linux-arm64
    sha256: 896a6aa875df106199b3b13325afaedfbb5ae52717f9333df2440abf9637668b
    entrypoint: fleet-transfer-plugin
  - os: windows
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-windows-amd64.exe
    sha256: 6e772b205b9858533c08465f1e55ef0db6de8ce3c35233f128c1d7e0a17dcf44
    entrypoint: fleet-transfer-plugin.exe
  - os: windows
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-windows-arm64.exe
    sha256: bdbbd6811037a795c6835be5c1d75fc8ebac351c00cd055bdffa4925e7645c36
    entrypoint: fleet-transfer-plugin.exe
---

# Fleet Transfer

`fleet.transfer` is the official file-system adapter for Fleet's direct-only
file transfer path. Fleet core authenticates the account and endpoints, signs a
short-lived direct-session ticket, and requires one-time approval on both
devices. The plugin then reads or writes one regular file through the generic
bounded `fleet.plugin.peer.v1` ABI.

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
