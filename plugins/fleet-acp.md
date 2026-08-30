---
schema_version: 1
id: fleet.acp
order: 10
name: Fleet ACP
version: 0.1.2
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
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.2/fleet-acp-plugin-darwin-amd64
    sha256: 1d65934218e65bb270465badef5ca0797ad2a3d3a7b3ecd3804053b795543e01
    entrypoint: fleet-acp-plugin
  - os: darwin
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.2/fleet-acp-plugin-darwin-arm64
    sha256: 5d3dbcb5951ec911cbf84cb57541d4c14e7111d520376f3ac8914abf6a63f42f
    entrypoint: fleet-acp-plugin
  - os: linux
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.2/fleet-acp-plugin-linux-amd64
    sha256: a0ccffbaee0caf03ab78e6846cb40bb552d5a40ffaddb5ff6ca1ab2cac10c049
    entrypoint: fleet-acp-plugin
  - os: linux
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.2/fleet-acp-plugin-linux-arm64
    sha256: b5c672cb26b2a3a8fcdf7a3bdf3b32208f3b07dff2110b4baf85b1732c270530
    entrypoint: fleet-acp-plugin
  - os: windows
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.2/fleet-acp-plugin-windows-amd64.exe
    sha256: 19a7f6f5c31e2fb666134014ad96561d3ee5a796d130fd02d3a428092f7097fc
    entrypoint: fleet-acp-plugin.exe
  - os: windows
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-acp-plugin/releases/download/v0.1.2/fleet-acp-plugin-windows-arm64.exe
    sha256: f624b94c35a7b86cd057464281025000a115f9ca71f0365a5ca0d12dc717df9f
    entrypoint: fleet-acp-plugin.exe
---

# Fleet ACP

Fleet ACP is an MIT-licensed bridge between Fleet and Agent Client Protocol v1.
The remote machine owns its ACP-compatible agent, account, model, and API keys.
The plugin only initializes that local process, creates a session, delegates a
prompt, and returns streamed output through the existing Fleet task ticket.
Version 0.1.2 keeps this one-shot task ABI while enforcing hard request,
configuration, ACP frame, update-count, and collected-output limits. It drains
stderr without unbounded retention and propagates shutdown into nested ACP
process groups before forcefully cleaning up the delegated process tree.

Install it by asking an AI connected to Fleet Tool to call `install_plugin` with
`plugin_id` set to `fleet.acp`. The target Agent applies its device permit:
`off` refuses, `ask` prompts locally, and `allow` installs without a second
plugin confirmation. Release and executable SHA-256 checks remain mandatory.
