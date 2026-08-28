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
    sha256: d1dff3751118726150a6fbb6dbb4330f0a607fc8ca24224acc7f2ee7becaf224
    entrypoint: fleet-transfer-plugin
  - os: darwin
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-darwin-arm64
    sha256: 8a4f4b783ef127d1fca6153bd909323fd0dbfea31f7b2bcb329892122b1a089a
    entrypoint: fleet-transfer-plugin
  - os: linux
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-linux-amd64
    sha256: 46ce171f74daf3f078868f900e54e4247bb39a1b2606826f0d04908e4f0af2f8
    entrypoint: fleet-transfer-plugin
  - os: linux
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-linux-arm64
    sha256: 09ed68709a78ae405cd93297e39d5f07d143fff6597a9a70e6f8b70c40aedd58
    entrypoint: fleet-transfer-plugin
  - os: windows
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-windows-amd64.exe
    sha256: 8daf3012730b5c9a5807f1b50626be281835213827777d13663fb41d6bf23997
    entrypoint: fleet-transfer-plugin.exe
  - os: windows
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.1/fleet-transfer-plugin-windows-arm64.exe
    sha256: ebe63200e831e12c50d7a63560f25bd1b86d4ddd7501756bafb9b14459075d3b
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
