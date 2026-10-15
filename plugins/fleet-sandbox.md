---
schema_version: 1
id: fleet.sandbox
order: 30
name: Fleet Sandbox
version: 0.1.0
publisher: Fleet Official
license: MIT
repository: https://github.com/TITOCHAN2023/fleet-sandbox-plugin
homepage: https://github.com/TITOCHAN2023/fleet-sandbox-plugin
categories:
  - Sandbox
  - Device
  - Security
description:
  en: Run one command in a native sandbox on the device and keep the workspace there.
  zh: 在设备本机沙箱里执行一条命令，工作区留在这台机器上。
installable: true
runtime: task
actions:
  - ui
  - probe
  - config
  - configure
  - run
  - inspect
  - diff
  - list
  - export
  - encrypt_storage
  - discard
approval_actions: []
action_specs:
  ui: {runtime: task}
  probe: {runtime: task}
  config: {runtime: task}
  configure: {runtime: task}
  run: {runtime: task}
  inspect: {runtime: task}
  diff: {runtime: task}
  list: {runtime: task}
  export: {runtime: task}
  encrypt_storage: {runtime: task}
  discard: {runtime: task}
artifacts:
  - os: darwin
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-sandbox-plugin/releases/download/v0.1.0/fleet-sandbox-plugin-darwin-amd64
    sha256: d57f58df9e7f9b9472117f6432255149d93868128f14791798b88001e6842f2e
    entrypoint: fleet-sandbox-plugin
  - os: darwin
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-sandbox-plugin/releases/download/v0.1.0/fleet-sandbox-plugin-darwin-arm64
    sha256: ddb34154f58d1674a0ea9e376231f09cd2cf398eae65aeb341c09bf3fcb9ca7b
    entrypoint: fleet-sandbox-plugin
  - os: linux
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-sandbox-plugin/releases/download/v0.1.0/fleet-sandbox-plugin-linux-amd64
    sha256: cf65b295a54e7c3de62ae48fd6633a2f23745c905ed68375de5b9475ec605172
    entrypoint: fleet-sandbox-plugin
  - os: linux
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-sandbox-plugin/releases/download/v0.1.0/fleet-sandbox-plugin-linux-arm64
    sha256: 419147762cd4a1978513f3d5ec84952e74cb616168f4ce8eee2aa23c1c938d77
    entrypoint: fleet-sandbox-plugin
  - os: windows
    arch: amd64
    url: https://github.com/TITOCHAN2023/fleet-sandbox-plugin/releases/download/v0.1.0/fleet-sandbox-plugin-windows-amd64.exe
    sha256: d16b17941c53d8a13e539537a561ed592e378c347dcc1f852528e2669696c59f
    entrypoint: fleet-sandbox-plugin.exe
  - os: windows
    arch: arm64
    url: https://github.com/TITOCHAN2023/fleet-sandbox-plugin/releases/download/v0.1.0/fleet-sandbox-plugin-windows-arm64.exe
    sha256: 5a677538e82133a3fb1d9d782937872ce6647bb5255455dbc280ff6148fff53a
    entrypoint: fleet-sandbox-plugin.exe
---

# Fleet Sandbox

`fleet.sandbox` runs one command inside a native sandbox on the Fleet device.
The workspace stays on that machine. Hub authentication and the task ticket stay
on the existing Fleet path; this plugin does not receive Fleet or model
credentials.

Linux uses Landlock, seccomp, and namespaces when the kernel provides them.
Windows ships an AppContainer and Job Object build that has not been executed
on Windows. macOS uses the experimental Seatbelt launcher, without a signed
App Sandbox helper or Endpoint Security / Network Extension entitlement.

The device page lists workspaces and can configure, run, inspect, diff, export,
or discard one workspace. Writes still follow the device permit.

Install it by asking an AI connected to Fleet Tool to call `install_plugin` with
`plugin_id` set to `fleet.sandbox`. Software changes always require confirmation
on the target device.
