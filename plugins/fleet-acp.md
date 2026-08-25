---
schema_version: 1
id: fleet.acp
order: 10
name: Fleet ACP
version: 0.1.0
publisher: Fleet Official
license: MIT
repository: https://github.com/TITOCHAN2023/fleet-acp-plugin
homepage: https://github.com/TITOCHAN2023/fleet-acp-plugin
categories:
  - Agent
  - ACP
  - Coding
description:
  en: Delegate a task to any Agent Client Protocol v1 coding agent installed on the remote machine.
  zh: 把任务交给远端机器上已经安装的任意 Agent Client Protocol v1 编码 Agent。
installable: true
actions:
  - configure
  - profiles
  - delegate
artifacts:
  - os: darwin
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.0/fleet-acp-plugin-darwin-amd64
    sha256: f1ca6f8db552703dc86965bddccfcfe95f6a8fb60700cc58940668e26a641f48
    entrypoint: fleet-acp-plugin
  - os: darwin
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.0/fleet-acp-plugin-darwin-arm64
    sha256: 3112a1f9cc23bcc0df33fb40b58ba3894099417f228284bc20046d3ef9f27cec
    entrypoint: fleet-acp-plugin
  - os: linux
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.0/fleet-acp-plugin-linux-amd64
    sha256: 6f5a7a128f7b66ceb8acea1c6286b5242846a499431f80912e24e4d18503642a
    entrypoint: fleet-acp-plugin
  - os: linux
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.0/fleet-acp-plugin-linux-arm64
    sha256: b8e6f4db282b4751d36796d026fa2801fae0f25b063737b4d1d7d90a322bfc08
    entrypoint: fleet-acp-plugin
  - os: windows
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.0/fleet-acp-plugin-windows-amd64.exe
    sha256: 35bfd07b5cb4fae8e7b913347fdc282748b0fcef840461b8b163402bbe5e38ee
    entrypoint: fleet-acp-plugin.exe
  - os: windows
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.0/fleet-acp-plugin-windows-arm64.exe
    sha256: ff1f17171bd367e3111f09cb8f6096f8484fd71e63f6c52277cf15e554a40b18
    entrypoint: fleet-acp-plugin.exe
---

# Fleet ACP

Fleet ACP is an MIT-licensed bridge between Fleet and Agent Client Protocol v1.
The remote machine owns its ACP-compatible agent, account, model, and API keys.
The plugin only initializes that local process, creates a session, delegates a
prompt, and returns streamed output through the existing Fleet task ticket.

Install it by asking an AI connected to Fleet Tool to call `install_plugin` with
`plugin_id` set to `fleet.acp`. Software changes always require confirmation on
the target device.

