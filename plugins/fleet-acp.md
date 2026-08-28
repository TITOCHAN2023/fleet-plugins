---
schema_version: 1
id: fleet.acp
order: 10
name: Fleet ACP
version: 0.1.1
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
runtime: task
actions:
  - configure
  - profiles
  - delegate
action_specs:
  configure: {runtime: task}
  profiles: {runtime: task}
  delegate: {runtime: task}
artifacts:
  - os: darwin
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.1/fleet-acp-plugin-darwin-amd64
    sha256: 25ab86abbcd5e889f29531ba95a63730ba5798f9404d3508da526461bd1244bb
    entrypoint: fleet-acp-plugin
  - os: darwin
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.1/fleet-acp-plugin-darwin-arm64
    sha256: 1a08c3e723ebe373b70f19ccfdfb98bc82ab4c64097f56a499d8c2be55b40142
    entrypoint: fleet-acp-plugin
  - os: linux
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.1/fleet-acp-plugin-linux-amd64
    sha256: 069f76b0d09eaa85c3f7f4fee6e4429feb21f7b01a513fcfd1b1b1621c1eb582
    entrypoint: fleet-acp-plugin
  - os: linux
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.1/fleet-acp-plugin-linux-arm64
    sha256: 3303af62d35c39bf456387dd1e01dfa033657e5c2e4d9327ed92c49e1939d4e1
    entrypoint: fleet-acp-plugin
  - os: windows
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.1/fleet-acp-plugin-windows-amd64.exe
    sha256: c1f47c9a121ad41f660d2334a43dd8db996f29647bade893991bcf750d035c3f
    entrypoint: fleet-acp-plugin.exe
  - os: windows
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.1/fleet-acp-plugin-windows-arm64.exe
    sha256: ece2feabe67807a08680fbbbefe02cb5ff85c4fbc29adf6c411bce54a04e6775
    entrypoint: fleet-acp-plugin.exe
---

# Fleet ACP

Fleet ACP is an MIT-licensed bridge between Fleet and Agent Client Protocol v1.
The remote machine owns its ACP-compatible agent, account, model, and API keys.
The plugin only initializes that local process, creates a session, delegates a
prompt, and returns streamed output through the existing Fleet task ticket.
Version 0.1.1 keeps this one-shot task ABI while enforcing hard request,
configuration, ACP frame, update-count, and collected-output limits, and cleans
up the delegated process tree on cancellation.

Install it by asking an AI connected to Fleet Tool to call `install_plugin` with
`plugin_id` set to `fleet.acp`. Software changes always require confirmation on
the target device.
