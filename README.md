# Next Step Spawner

Next Step Spawner is a VS Code extension that turns structured follow-up tasks emitted by an agentic workflow into launchable fresh chat sessions. It reads a deterministic payload, stores normalized next-step state in workspace storage, shows the results in a `Next Steps` view, and lets you launch a chosen step into a new Copilot Chat session with a bounded extension-owned repeat cycle.

## What The Extension Does

- ingests structured next-step payloads from a sidecar JSON file or a fenced `next-steps-json` transcript block
- persists step state as `pending`, `launched`, `completed`, `dismissed`, or `failed`
- shows steps in a tree view and a status bar indicator
- opens a fresh chat session before surfacing the selected prompt
- supports configurable launch adapters, LLM metadata, and repeat-cycle limits

## Supported Workflow Integration Modes

### `sidecar-file`

Reads a JSON file from the configured workspace-relative path. This is the preferred mode for reliability and testing.

### `transcript-json-block`

Reads a text or markdown artifact and extracts the first fenced block named `next-steps-json`.

## Installation

1. Run `npm install`.
2. Run `npm run build`.
3. Run `npm run package`.
4. Install the generated `.vsix` file in VS Code through `Extensions: Install from VSIX...`.

## Settings Reference

```json
{
  "nextStepSpawner.ingest.mode": "sidecar-file",
  "nextStepSpawner.ingest.path": ".next-step-spawner/latest.json",
  "nextStepSpawner.launch.adapter": "clipboardFallback",
  "nextStepSpawner.launch.autoMarkLaunched": true,
  "nextStepSpawner.launch.enableExperimentalCommand": false,
  "nextStepSpawner.launch.experimentalCommandId": "",
  "nextStepSpawner.repeatCycle.enabled": true,
  "nextStepSpawner.repeatCycle.maxIterations": 1,
  "nextStepSpawner.llm.vendor": "copilot",
  "nextStepSpawner.llm.family": "gpt-5.4",
  "nextStepSpawner.llm.model": "GPT-5.4",
  "nextStepSpawner.debug.enableOutputChannel": true
}
```

## Launch Adapter Behavior And Limitations

### `clipboardFallback`

Always available. The extension copies the generated prompt to the clipboard after opening a fresh chat session.

### `promptFile`

Writes the prompt into extension storage and opens the file in the editor. This is useful when you want a stable prompt artifact or clipboard-less workflows.

### `experimentalCommand`

Disabled by default. This requires both `nextStepSpawner.launch.enableExperimentalCommand` and `nextStepSpawner.launch.experimentalCommandId`. It is reserved for stable future command paths and falls back to the clipboard adapter when disabled.

## Usage

1. Configure the repository to emit a compatible payload.
2. Run `Next Step Spawner: Refresh Next Steps` or save the configured ingest file.
3. Open the `Next Steps` view in Explorer.
4. Choose `Spawn Selected Step` from the tree item or command palette.
5. Paste the clipboard prompt or use the generated prompt file, depending on the configured adapter.

## Testing Instructions

- `npm test` runs the fast unit suite for local development.
- `npm run test:unit` runs the same unit suite explicitly.
- `npm run test:integration` runs extension-host integration tests.
- `npm run test:e2e` runs the sample-workspace extension-host workflow tests.
- `npm run test:all` runs unit, integration, and e2e in sequence.

If the local VS Code installation is mid-update, the extension-host suites can fail before test execution starts with `Code is currently being updated`. In that case, run `npm test` for the local dev loop and rerun `npm run test:integration` or `npm run test:e2e` after the VS Code update lock clears.

## Build And Package

- `npm run build` compiles the extension and tests.
- `npm run lint` runs ESLint.
- `npm run package` builds a local `.vsix` package.
- `npm run validate` runs lint, tests, and packaging.

## Sample Target Repository Setup

The repository consuming this extension should write either:

- a sidecar JSON file such as `.next-step-spawner/latest.json`
- a transcript or text artifact containing a fenced `next-steps-json` block

If the target repository already has `.github` workflow customizations, update them minimally and consistently with the existing setup.

## Exact Workflow Bootstrap Prompt

Use this exact prompt in the target repository:

```text
Set up this repository's Copilot workflow so that every task-completion response includes both:

1. A short human-readable section titled `Natural next steps`
2. A machine-readable fenced JSON block titled `next-steps-json`

Requirements for the `next-steps-json` block:

- It must be valid JSON.
- It must follow this schema:
  {
    "version": 1,
    "sourceSessionId": "<session-id-if-available>",
    "sourceAgent": "<current-agent-name>",
    "generatedAt": "<ISO timestamp>",
    "steps": [
      {
        "id": "<stable-kebab-case-id>",
        "title": "<short next step title>",
        "agent": "<recommended agent name>",
        "prompt": "<full follow-up prompt to execute in a fresh chat session>",
        "send": true,
        "priority": 1,
        "tags": ["<optional-tag>"],
        "files": ["<optional-glob-or-path>"]
      }
    ]
  }

Behavior requirements:

- Do not try to infer steps from generic boilerplate.
- Only emit next steps when there is a concrete, actionable follow-up.
- Keep the visible `Natural next steps` section short.
- Keep the JSON payload authoritative if the visible text and JSON ever differ.
- Limit to at most 5 next steps.
- Make each `prompt` ready to run in a new chat session without relying on the previous session context.
- When there are no meaningful next steps, omit both sections.

If this repository already has `.github` workflow customizations, update them minimally and consistently with the existing setup.
```

## Test Agent

The repository includes a deterministic test agent at `test/e2e/sampleWorkspace/.github/agents/next-step-test-agent.agent.md`. It emits valid and intentionally malformed fixtures used by the end-to-end tests.

## Notes

- The MVP relies on structured output, not prose parsing heuristics.
- The extension does not execute shell commands from payload content.
- Invalid payloads fail safely and do not overwrite prior good state.