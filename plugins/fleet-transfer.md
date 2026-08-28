---
schema_version: 1
id: fleet.transfer
order: 20
name: Fleet Transfer
version: 0.2.0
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
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.0/fleet-transfer-plugin-darwin-amd64
    sha256: dfe2097fa45654845c7b0642890023751f49558f60143abc193614d199caea48
    entrypoint: fleet-transfer-plugin
  - os: darwin
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.0/fleet-transfer-plugin-darwin-arm64
    sha256: 2436b1d927d79eb4888c0c6b250043b25ae7c397ac47cd7b5c1ef1e1e9bc10bf
    entrypoint: fleet-transfer-plugin
  - os: linux
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.0/fleet-transfer-plugin-linux-amd64
    sha256: 5f1b3f5c020d01b2c6ee1db26572acc8041760bff63ad86c317854db7d0001e4
    entrypoint: fleet-transfer-plugin
  - os: linux
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.0/fleet-transfer-plugin-linux-arm64
    sha256: c5c2f8cc8477bea7669f642cf3bb663ccd57cfb38f067035c4c55608b547eba7
    entrypoint: fleet-transfer-plugin
  - os: windows
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.0/fleet-transfer-plugin-windows-amd64.exe
    sha256: 61ee3a4519632985fc95e0e78b4b96e91182bae2ea207aea109eed06f1b3ab4e
    entrypoint: fleet-transfer-plugin.exe
  - os: windows
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.2.0/fleet-transfer-plugin-windows-arm64.exe
    sha256: 788b74c4a7e9af8da74022d1ae018ec2801ba13522ad0742e9ef26cc7c0ebc9b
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

Version 0.2.0 keeps manifest, chunk/hash, resume, acknowledgement, and commit
inside the two plugin endpoints' private `fleet.transfer.v2` DATA protocol.
Fleet core preserves opaque DATA frame boundaries and does not understand file
transfer. One file, SHA-256 integrity, verified resume checkpoints, safe
cancellation, and no-clobber publication are supported. Directories, symbolic
links, special files, overwrite, and cross-account transfer remain excluded.
