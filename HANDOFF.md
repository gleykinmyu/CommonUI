# CommonUI handoff · 0.9.3

**Status — paused between integrations.** Resume when a consuming application needs a component. The current baseline is a Svelte 5 source package, a self-contained playground and tests. Version 1.0 remains a target. There is no background service to keep running.

## First session back

1. Read the [API index](API.md), [design guide](DESIGN.md) and [change log](CHANGELOG.md). Check the consuming application's framework, build chain, deployment limits and device state model.
2. Run the playground. Start at Device for command feedback, Files for management and selection, Studio for audio routing or Operator for monitoring. The standalone HTML also accepts `#catalog`, `#studio`, `#mixer` and `#operator`.
3. Pick one existing screen. Record its current behavior with synthetic inputs and add a failing regression test for the missing capability. Try composing the existing controls first.
4. Test the installed package in the consumer. Pin a reviewed commit SHA or install a local tarball. Keep the application adapter in the consumer. Bring back a minimal reusable example and its tests.

## Rebuild and verify

Use Node.js 22.12+ and npm with the committed lockfile. The default browser tests expect Microsoft Edge. For another Chromium browser, configure BROWSER_CHANNEL or BROWSER_PATH as described in the [README](README.md).

```sh
npm ci
npm run check
npm test
npm run test:consumer
```

- `npm test` checks the package manifest, settings, themes, alarms, builds, imports, browser scenarios and accessibility. It creates `dist/demo/index.html`. For a demo-only rebuild use `npm run demo`.
- `npm run test:consumer` packs the current source and installs it in separate temporary applications. Run it again after changing exports or dependencies.
- Run `npm run test:browser` with ENGINE set to firefox and webkit after the builds. The [browser instructions](README.md#browser-and-accessibility-checks) cover Playwright installation and native Safari.
- To check migration, retain a previous standalone HTML outside the checkout and run `node tests/upgrade.mjs <previous-html-path>` after building the new demo.
- `npm pack --ignore-scripts` generates an installable archive. The package remains private to npm. Generated archives, dependencies and screenshots stay outside Git.

## What is working

| Area | Entry points and boundaries |
|---|---|
| Appearance and persistence | ThemeProvider, states.css and appearance.ts separate style, palette, mode and density. Keep v1 themes, v2 appearances, archives, migrations and storage namespaces compatible. Use the file adapter only in Node. |
| Files and editor | FileBrowser shares navigation across manage and pick modes. Mutating actions belong to the host. Workspace, ItemTree, PropertyInspector, history and CommandPalette compose the editor. |
| Playback and monitoring | AudioPlayer owns local playback. PlayerDeck and MediaTransport support controlled views. Studio connects routing, meters, strips and launch pads to simulated inputs or one browser audio destination. |
| Device feedback | RequestButton accepts a contextKey. Change it when switching devices or sessions, even if the button stays enabled. Late responses cannot complete a replacement request. Keep request confirmation separate from measured state. |
| Operator | ProcessReading, TrendChart and AlarmList accept external data. Missing values break trends. Acknowledgement and recovery are independent. The example log is volatile and pauses sampling when the page is hidden. |

The reference build exposes 49 components, 80 runtime exports including those components, and 28 named types. The baseline passed clean installation, type checking, Edge, Firefox and Playwright WebKit scenarios, 34 automated accessibility scans per engine, installation on Svelte 5.20.0 and 5.63.1, and saved theme/draft migration.

Native Safari on macOS and manual screen-reader checks are still open. Windows WebKit exercised the audio-unavailable path. Edge and Firefox exercised stereo PCM. The demo uses synthetic device data and optional local audio. It does not validate a physical device, a network audio backend or a production alarm archive.

## Proposed path to 1.0

**0.9.4 — start with device feedback when needed.** Try two local integrations, one discrete output and one media endpoint. Model the requested value, actual value, last valid sample, pending action and session identity separately. Distinguish a lost device connection from a connected device with a failed peripheral. Check repeated identical commands, stale responses after reconnect, disabled controls, timeouts and independent channels. Measure the incremental bundle cost of each integration. Avoid importing media code into a simple device screen.

**0.9.5 — forms and interaction contracts.** Validate draft, apply, cancel and retry semantics in two settings views. A late save must not erase newer edits. Extend optional labels and test long translations. Keep live preview and final commit distinct. If a consumer requires press-and-hold, prototype cancellation on pointer loss, keyboard release, blur, page hide and unmount using simulation. Device guarantees belong in the controller.

**1.0 candidate — freeze the validated surface.** Require two working consumers, an upgrade and rollback rehearsal, verified package contents, current installation instructions, manual accessibility review and native Safari validation. Review distribution terms before release. Defer presets, transfer progress, custom property editors and new domain widgets until a concrete application demonstrates the need.

## Public repository boundary

Keep reusable code, synthetic examples and tests here. Keep project names, captures, operational addresses, credentials, private design reviews and device-specific integrations in their own workspaces. Never use a production endpoint as a test fixture.
