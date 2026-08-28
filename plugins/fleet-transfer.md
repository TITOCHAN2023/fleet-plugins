---
schema_version: 1
id: fleet.transfer
order: 20
name: Fleet Transfer
version: 0.1.0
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
actions:
  - prepare_source
  - prepare_target
approval_actions:
  - prepare_source
  - prepare_target
artifacts:
  - os: darwin
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.1.0/fleet-transfer-plugin-darwin-amd64
    sha256: 21211158c601f220ef86e4a07fc974ede8fbbde07f8530468686344e2a560787
    entrypoint: fleet-transfer-plugin
  - os: darwin
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.1.0/fleet-transfer-plugin-darwin-arm64
    sha256: 373e244de889c50006a1e2a3cba1e35e8ad44d34da598549221b0eef338d8c2a
    entrypoint: fleet-transfer-plugin
  - os: linux
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.1.0/fleet-transfer-plugin-linux-amd64
    sha256: 69b8e13be62945ce296ab91d6a1e457056bd1a09ceb9ed0d0c806ef3c28bc9e7
    entrypoint: fleet-transfer-plugin
  - os: linux
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.1.0/fleet-transfer-plugin-linux-arm64
    sha256: 013fb415dcf2e30f87925a2d5f10cce5d530d7ee5785ecb7863e22e64b812f68
    entrypoint: fleet-transfer-plugin
  - os: windows
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.1.0/fleet-transfer-plugin-windows-amd64.exe
    sha256: 16c0f3ca8be21069aa56fd9b539874cd79f871c7e93baafb24bad6cfec901de5
    entrypoint: fleet-transfer-plugin.exe
  - os: windows
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-transfer-plugin/releases/download/v0.1.0/fleet-transfer-plugin-windows-arm64.exe
    sha256: fa38c6e2324d4feae8b0158841fcf08a8a8ba3edace9270256a09caba85564e9
    entrypoint: fleet-transfer-plugin.exe
---

# Fleet Transfer

`fleet.transfer` is the official file-system adapter for Fleet's direct-only
file transfer path. Fleet core authenticates the account and endpoints, signs a
short-lived WebRTC ticket, and requires explicit approval on both devices. The
plugin then reads or writes one regular file through a bounded streaming ABI.

File bytes use a dedicated reliable WebRTC DataChannel. The Worker and Durable
Object carry only authentication, signaling, status, and short-lived tickets.
If a direct connection cannot be established, the transfer fails instead of
falling back to WebSocket, Worker, R2, TURN, or another relay.

Version 0.1.0 supports one file, SHA-256 integrity, verified resume checkpoints,
safe cancellation, and no-clobber publication. Directories, symbolic links,
special files, overwrite, and cross-account transfer are deliberately excluded.
