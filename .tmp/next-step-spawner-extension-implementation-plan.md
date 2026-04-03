# Next Step Spawner Extension Implementation Plan

Date: 2026-04-03

## Objective

Build a VS Code extension that turns structured follow-up tasks produced by an agentic workflow into launchable new chat sessions.

The extension must:

- detect machine-readable next-step payloads emitted by Copilot workflow responses
- store and display pending next steps in VS Code
- let the user launch a selected next step into a fresh chat session
- support configurable LLM selection and configurable repeat-cycle depth
- include automated tests and a dedicated test agent used to validate the extension behavior
- ship a README that includes the exact bootstrap prompt users should run in a target repository to make its workflow emit compatible next-step payloads

This plan is intended to be copied directly into the new extension repository as the implementation source of truth.

## Product Summary

The extension creates a practical bridge between:

1. an existing agentic workflow that ends with recommended next tasks
2. a reliable machine-readable next-step contract
3. a VS Code UX that lets the user continue work in a fresh chat session instead of manually copying prompts

The extension should not depend on fragile parsing of visible prose such as `Natural next steps:` bullets. It should rely on structured output emitted by the workflow in a stable fenced block or persisted sidecar file.

## Core Outcome

After a repository workflow completes, the user should be able to:

1. open a `Next Steps` view or Quick Pick
2. see the extracted tasks from the last workflow run
3. choose one
4. open a fresh chat session for that task
5. optionally run a bounded repeat cycle where the extension re-invokes its planning or verification logic before marking the step complete

## Constraints And Assumptions

1. Use public VS Code extension APIs wherever possible.
2. Treat documented commands like `workbench.action.chat.open` and `workbench.action.chat.newChat` as supported.
3. Do not rely on undocumented Copilot internals for the MVP.
4. Assume there is no supported public API that guarantees arbitrary prompt injection and submission into built-in Copilot Chat. The MVP must therefore support a fallback launch strategy.
5. Prefer deterministic structured data extraction over transcript prose parsing.
6. Keep the extension usable even when the target repository has no existing `.github` customizations.

## Scope

### In scope

- VS Code extension written in TypeScript
- command palette commands
- tree view for pending next steps
- extraction of structured next-step payloads from workflow output artifacts
- configurable launch strategy
- configurable LLM selection metadata for extension-owned repeat-cycle logic
- configurable repeat-cycle maximum iteration count
- automated tests
- sample test workspace and dedicated test agent
- README bootstrap prompt for target repositories

### Out of scope for MVP

- modifying Copilot's built-in chat transcript UI
- guaranteed auto-submit of arbitrary prompts into built-in Chat when no supported API exists
- cloud sync of next-step state across machines
- full telemetry backend
- marketplace publishing pipeline beyond standard packaging validation

## User Stories

1. As a developer, I want my workflow's next steps collected automatically so I do not manually copy follow-up prompts.
2. As a developer, I want to start a fresh chat for a chosen next step so the new work begins with a clean context window.
3. As a workflow author, I want a stable output contract so the extension does not depend on model phrasing.
4. As a repository owner, I want to configure which LLM metadata the extension uses for its own repeat cycle.
5. As a repository owner, I want to limit how many times the extension repeats a cycle so automation stays bounded.
6. As a maintainer, I want tests that cover extraction, storage, launch orchestration, configuration, and failure modes.
7. As a maintainer, I want a dedicated test agent that can generate deterministic workflow output used to test the extension end to end.

## Functional Requirements

### FR1: Structured next-step ingestion

The extension must ingest a payload shaped like this:

```json
{
  "version": 1,
  "sourceSessionId": "session-123",
  "sourceAgent": "Delivery Coordinator",
  "generatedAt": "2026-04-03T12:00:00.000Z",
  "steps": [
    {
      "id": "wire-rider-auth",
      "title": "Wire rider app to auth endpoints",
      "agent": "Delivery Coordinator",
      "prompt": "Implement the next approved step: wire the rider app to the auth endpoints, move profile creation behind authenticated account setup, keep changes API-first, and validate changed scope.",
      "send": true,
      "priority": 1,
      "tags": ["rider", "auth", "api-client"],
      "files": ["apps/rider-mobile/**", "packages/api-client/**"]
    }
  ]
}
```

### FR2: Payload extraction

The extension must support two input modes:

1. `transcript-json-block`
   - read a structured fenced block such as ```` ```next-steps-json ```` from a transcript or text artifact
2. `sidecar-file`
   - read a JSON file written by a hook or script

The extension should prefer `sidecar-file` when available because it is simpler to validate and test.

### FR3: Persistence

The extension must persist normalized next-step state in workspace storage and support:

- pending
- launched
- completed
- dismissed
- failed

### FR4: VS Code surface

The extension must provide:

- a `Next Steps` tree view
- a status bar indicator when pending steps exist
- command palette actions to refresh, spawn, complete, dismiss, and inspect a step
- a details panel or markdown preview command for the selected step

### FR5: Fresh chat launch

The extension must open a fresh chat session before starting a selected next step.

MVP launch sequence:

1. execute `workbench.action.chat.open`
2. execute `workbench.action.chat.newChat`
3. invoke the configured launch adapter

### FR6: Launch adapters

The extension must abstract chat launch behind adapters:

1. `ClipboardFallbackAdapter`
   - copies generated prompt to the clipboard
   - opens a new chat session
   - shows a notification telling the user to paste and submit
2. `PromptFileAdapter`
   - generates a temporary prompt file and opens it for execution
   - uses this when a supported prompt execution path is available or chosen by the user
3. `ExperimentalCommandAdapter`
   - reserved for later if a stable command path emerges
   - disabled by default

### FR7: Configurable LLM metadata

The extension must allow the user to configure which LLM metadata it uses for its own internal repeat cycle.

This does not mean replacing Copilot Chat itself. It means the extension's own planning, validation, or re-check loop must read a setting that declares the preferred model selection or routing metadata.

### FR8: Configurable repeat-cycle maximum

The extension must allow the user to configure how many times it will repeat its internal cycle for a step.

Default: `1`

Allowed range: `0` to `10`

Where:

- `0` means no extension-owned repeat cycle, only launch the step
- `1+` means the extension may repeat a bounded validate or continue loop according to its future automation capabilities

### FR9: README bootstrap prompt

The extension repository README must include an exact prompt users can run in a target repository to make the workflow emit compatible next-step payloads.

### FR10: Test agent

The extension repository must include a dedicated test agent definition that can:

- emit deterministic compatible payloads
- generate success and failure fixtures
- exercise repeat-cycle paths
- help validate extraction and launch workflows in a sample workspace

## Non-Functional Requirements

1. Determinism: structured payload validation must not depend on free-form wording.
2. Reliability: malformed payloads must fail safely and not corrupt stored state.
3. Debuggability: the extension must log extraction and launch decisions to an output channel.
4. Minimal privilege: do not execute shell commands unless the user explicitly enables advanced integration.
5. Portability: the extension must work on Windows, macOS, and Linux.
6. Testability: extraction, validation, storage, prompt generation, and adapter selection must be unit-testable without requiring live Copilot interaction.

## Architecture

### High-level design

The extension consists of six layers:

1. `contracts`
   - JSON schema and TypeScript types for next-step payloads and settings
2. `ingestion`
   - file watchers and parsers for sidecar files and transcript blocks
3. `state`
   - normalization, persistence, state transitions, and deduplication
4. `ui`
   - tree data provider, commands, status bar, notifications, output channel
5. `launch`
   - prompt generation and adapter-based new-chat launch behavior
6. `testing`
   - sample workspace, fixtures, and test agent assets

### Recommended repository structure

```text
.
├─ package.json
├─ README.md
├─ tsconfig.json
├─ .vscodeignore
├─ .vscode-test.mjs
├─ src/
│  ├─ extension.ts
│  ├─ commands/
│  │  ├─ refreshNextSteps.ts
│  │  ├─ spawnSelectedStep.ts
│  │  ├─ completeStep.ts
│  │  ├─ dismissStep.ts
│  │  └─ inspectStep.ts
│  ├─ config/
│  │  ├─ settings.ts
│  │  └─ defaults.ts
│  ├─ contracts/
│  │  ├─ nextStep.ts
│  │  ├─ settings.ts
│  │  └─ schema.ts
│  ├─ ingest/
│  │  ├─ ingestController.ts
│  │  ├─ sidecarWatcher.ts
│  │  ├─ transcriptParser.ts
│  │  └─ payloadValidator.ts
│  ├─ launch/
│  │  ├─ launchController.ts
│  │  ├─ adapters/
│  │  │  ├─ clipboardFallbackAdapter.ts
│  │  │  ├─ promptFileAdapter.ts
│  │  │  └─ experimentalCommandAdapter.ts
│  │  └─ promptBuilder.ts
│  ├─ state/
│  │  ├─ nextStepStore.ts
│  │  ├─ stateMachine.ts
│  │  └─ dedupe.ts
│  ├─ ui/
│  │  ├─ nextStepsTreeProvider.ts
│  │  ├─ statusBar.ts
│  │  ├─ outputChannel.ts
│  │  └─ markdownPreview.ts
│  └─ util/
│     ├─ paths.ts
│     ├─ time.ts
│     └─ errors.ts
├─ resources/
│  ├─ icon.png
│  └─ next-step.schema.json
├─ test/
│  ├─ fixtures/
│  │  ├─ valid-payload.json
│  │  ├─ invalid-payload-missing-agent.json
│  │  ├─ transcript-with-json-block.md
│  │  └─ transcript-without-json-block.md
│  ├─ unit/
│  │  ├─ payloadValidator.test.ts
│  │  ├─ transcriptParser.test.ts
│  │  ├─ promptBuilder.test.ts
│  │  ├─ nextStepStore.test.ts
│  │  └─ launchController.test.ts
│  ├─ integration/
│  │  ├─ extension.activation.test.ts
│  │  ├─ treeView.test.ts
│  │  ├─ commands.spawn.test.ts
│  │  └─ settings.test.ts
│  ├─ e2e/
│  │  ├─ sampleWorkspace/
│  │  │  ├─ .github/
│  │  │  │  ├─ agents/
│  │  │  │  │  └─ next-step-test-agent.agent.md
│  │  │  │  └─ prompts/
│  │  │  │     └─ emit-next-step-fixture.prompt.md
│  │  │  ├─ .next-step-spawner/
│  │  │  │  └─ latest.json
│  │  │  └─ README.md
│  │  └─ nextStepWorkflow.test.ts
│  └─ helpers/
│     ├─ fakeContext.ts
│     ├─ fakeClipboard.ts
│     └─ workspaceHarness.ts
└─ scripts/
   ├─ build.mjs
   ├─ package.mjs
   └─ generate-fixtures.mjs
```

## Configuration Model

### Extension settings

Use a dedicated configuration namespace such as `nextStepSpawner`.

Required settings:

```json
{
  "nextStepSpawner.ingest.mode": "sidecar-file",
  "nextStepSpawner.ingest.path": ".next-step-spawner/latest.json",
  "nextStepSpawner.launch.adapter": "clipboardFallback",
  "nextStepSpawner.launch.autoMarkLaunched": true,
  "nextStepSpawner.repeatCycle.maxIterations": 1,
  "nextStepSpawner.repeatCycle.enabled": true,
  "nextStepSpawner.llm.vendor": "copilot",
  "nextStepSpawner.llm.family": "gpt-5.4",
  "nextStepSpawner.llm.model": "GPT-5.4",
  "nextStepSpawner.debug.enableOutputChannel": true
}
```

### Setting semantics

1. `nextStepSpawner.ingest.mode`
   - enum: `sidecar-file`, `transcript-json-block`
2. `nextStepSpawner.ingest.path`
   - relative path from workspace root
3. `nextStepSpawner.launch.adapter`
   - enum: `clipboardFallback`, `promptFile`, `experimentalCommand`
4. `nextStepSpawner.repeatCycle.enabled`
   - boolean
5. `nextStepSpawner.repeatCycle.maxIterations`
   - integer from `0` to `10`
6. `nextStepSpawner.llm.vendor`
   - free text or enum, default `copilot`
7. `nextStepSpawner.llm.family`
   - logical model family
8. `nextStepSpawner.llm.model`
   - display string used in extension-owned execution metadata
9. `nextStepSpawner.debug.enableOutputChannel`
   - boolean

### Repeat-cycle behavior

The extension's repeat-cycle controller must use the configured maximum strictly.

Pseudo-flow:

1. launch step
2. if repeat cycle disabled, stop
3. if enabled, iterate up to `maxIterations`
4. at each iteration, run the configured extension-owned check or prompt-generation step
5. stop immediately on success, user cancel, or hard failure
6. persist iteration count in state

MVP implementation can keep repeat-cycle execution lightweight and local, for example:

- regenerate refined prompt
- re-check step completeness markers
- produce follow-up recommendation metadata

The plan should not assume fully autonomous code execution in version 1.

## Data Contracts

### Payload schema requirements

Required top-level fields:

- `version`
- `sourceSessionId`
- `sourceAgent`
- `generatedAt`
- `steps`

Required per-step fields:

- `id`
- `title`
- `agent`
- `prompt`

Optional per-step fields:

- `send`
- `priority`
- `tags`
- `files`
- `planFile`
- `model`
- `repeatHint`

Validation rules:

1. reject unknown major schema versions
2. reject empty `steps`
3. reject duplicate `id` values within one payload
4. reject blank `prompt`
5. cap `steps.length` at `10`
6. cap prompt length at `8000` characters
7. normalize missing optional fields to defaults

## Command Design

Contribute these commands:

1. `nextStepSpawner.refresh`
   - re-read the configured source and refresh state
2. `nextStepSpawner.spawnSelected`
   - spawn the selected step into a new chat session
3. `nextStepSpawner.spawnById`
   - helpful for tests and automation
4. `nextStepSpawner.complete`
   - mark a launched step complete
5. `nextStepSpawner.dismiss`
   - dismiss a step
6. `nextStepSpawner.inspect`
   - open a markdown view with the full generated prompt and metadata
7. `nextStepSpawner.clearCompleted`
   - remove completed items from the store
8. `nextStepSpawner.openOutput`
   - show debug logs

## UI Design

### Tree view

Tree item label:

- step title

Description:

- source agent or tags

Context values:

- `pending`
- `launched`
- `completed`
- `failed`

Tree item tooltip should include:

- source session
- priority
- tags
- prompt preview
- iteration count

### Status bar

Display examples:

- `Next Steps: 3`
- `Next Steps: 1 failed`

Click action should open the tree view or Quick Pick.

### Output channel

Log:

- ingestion path decisions
- schema validation failures
- deduping decisions
- launch adapter used
- repeat-cycle iterations
- state transitions

## Extension Launch Strategy

### Prompt generation

Every step must be transformed into a consistent launch prompt.

Prompt template:

```text
Continue from the previous workflow's approved next step.

Task:
<step title>

Execution requirements:
<step prompt>

Context:
- Source session: <sourceSessionId>
- Source agent: <sourceAgent>
- Selected agent: <step.agent>

Repository instructions:
- Follow the repository's existing Copilot instructions and workflow conventions.
- Use additive changes where possible.
- Validate the changed scope before marking the step complete.
```

### Adapter selection rules

1. if configured adapter is `clipboardFallback`, always use it
2. if configured adapter is `promptFile`, verify the prompt-file path or generation flow is available, else fall back with a warning
3. if configured adapter is `experimentalCommand`, require an explicit feature flag and warn that behavior is not guaranteed stable

## Dedicated Test Agent

### Purpose

The extension repository must include a dedicated test agent whose only job is to produce deterministic next-step outputs for fixture generation and sample-workspace validation.

### Agent file

Create a workspace custom agent file in the sample workspace:

`test/e2e/sampleWorkspace/.github/agents/next-step-test-agent.agent.md`

### Test agent responsibilities

1. emit a valid `next-steps-json` fenced block
2. emit a malformed payload when requested
3. emit multiple steps with different priorities
4. emit repeat-cycle metadata when requested
5. avoid making code edits
6. keep output deterministic and concise

### Suggested test agent frontmatter

```markdown
---
name: 'Next Step Test Agent'
description: 'Emits deterministic next-step payloads used to test the next-step-spawner extension.'
tools: ['search', 'codebase']
user-invocable: true
---
```

### Suggested test agent body

```markdown
You are a deterministic test agent for the next-step-spawner extension.

When asked for a valid fixture, return:
- a short human-readable summary
- a fenced block named `next-steps-json`
- a payload that matches schema version 1 exactly

When asked for an invalid fixture, intentionally violate exactly one schema rule and describe which rule was violated.

Do not edit files. Do not call tools unless the request explicitly requires context lookup.
```

## Test Strategy

Use three layers of tests.

### 1. Unit tests

Test pure logic without launching VS Code:

- payload validation
- transcript parsing
- deduplication rules
- prompt generation
- adapter selection logic
- settings parsing
- state transitions

### 2. Integration tests

Run inside the VS Code Extension Host using `@vscode/test-cli` and `@vscode/test-electron`.

Cover:

- extension activation
- command registration
- tree provider refresh
- reading configured ingest paths
- clipboard fallback behavior
- workspace state persistence
- status bar visibility rules

### 3. End-to-end sample-workspace tests

Use a sample workspace with fixture files and the dedicated test agent.

Cover:

- sidecar ingestion from `latest.json`
- transcript ingestion from a markdown fixture
- launching a step opens new chat command chain
- failed schema validation leaves prior good state untouched
- repeat-cycle count is honored
- README prompt can produce a compatible payload in a sample target workflow

## Testing Tooling

### Recommended stack

- TypeScript
- Mocha for VS Code integration tests
- `@vscode/test-cli`
- `@vscode/test-electron`
- `assert` or `chai` for assertions
- `esbuild` or `tsup` for packaging if desired, but avoid complexity unless needed

### Package scripts

Recommended scripts:

```json
{
  "scripts": {
    "build": "tsc -p ./",
    "watch": "tsc -watch -p ./",
    "lint": "eslint .",
    "test": "vscode-test",
    "test:unit": "mocha out/test/unit/**/*.test.js",
    "test:integration": "vscode-test --label integration",
    "test:e2e": "vscode-test --label e2e",
    "package": "vsce package",
    "validate": "npm run build && npm run test && npm run package -- --no-dependencies"
  }
}
```

### `.vscode-test.mjs`

Define separate labeled runs:

1. `integration`
2. `e2e`

Open the sample workspace for e2e runs and use `--disable-extensions` where practical.

## Failure Modes To Test

1. configured ingest file does not exist
2. ingest file exists but contains malformed JSON
3. transcript exists but lacks a fenced `next-steps-json` block
4. payload contains duplicate step IDs
5. payload uses unsupported schema version
6. user selects `experimentalCommand` adapter when feature flag is off
7. clipboard API is unavailable
8. repeat-cycle max iterations is set below zero or above allowed max
9. pending step is re-ingested with changed content and same ID
10. launched step is dismissed while repeat cycle is in progress

## Security And Safety

1. Do not execute shell commands from payload content.
2. Treat payload prompt text as untrusted input for display purposes.
3. Escape markdown when rendering previews where needed.
4. Require explicit user action before launching any step.
5. Keep experimental adapters behind feature flags.
6. Do not read outside the configured workspace unless the user explicitly picks a file.

## README Requirements

The extension README must include these sections:

1. What the extension does
2. Supported workflow integration modes
3. Settings reference
4. Launch adapter behavior and limitations
5. Testing instructions
6. Sample target repository setup
7. Exact workflow bootstrap prompt

## Exact README Bootstrap Prompt

Include this exact prompt in the README so users can paste it into a target repository chat session:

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

## Phase Plan

## Phase 0: Repository bootstrap

### Goal

Create the extension scaffold and test harness.

### Tasks

1. scaffold TypeScript VS Code extension
2. configure build, lint, packaging, and test scripts
3. add `.vscode-test.mjs`
4. create sample workspace and fixtures
5. define configuration schema in `package.json`

### Exit criteria

- extension activates in dev host
- test command runs at least one integration test
- packaging succeeds locally

## Phase 1: Contracts And State

### Goal

Implement payload schema, validation, state model, and persistence.

### Tasks

1. define TypeScript types and JSON schema
2. implement payload validator
3. implement store and state machine
4. add unit tests for all validation and state transitions

### Exit criteria

- invalid payloads are rejected safely
- valid payloads persist and survive reload
- unit tests pass

## Phase 2: Ingestion

### Goal

Implement file and transcript ingestion.

### Tasks

1. implement sidecar file watcher and loader
2. implement transcript parser for fenced block extraction
3. normalize payloads into store state
4. add tests for ingestion success and failure paths

### Exit criteria

- refresh command can load pending steps from both sources
- malformed inputs do not crash the extension

## Phase 3: UI And Commands

### Goal

Expose pending steps in the editor.

### Tasks

1. implement tree data provider
2. implement status bar item
3. register commands
4. implement markdown inspector
5. add integration tests for command registration and tree refresh

### Exit criteria

- user can inspect and manage steps from VS Code UI

## Phase 4: Launch Adapters

### Goal

Implement fresh-chat launch orchestration.

### Tasks

1. implement prompt builder
2. implement clipboard fallback adapter
3. implement prompt file adapter
4. add adapter selection and fallback logic
5. add tests for launch sequencing and failure modes

### Exit criteria

- selected step opens a fresh chat session and surfaces the generated prompt

## Phase 5: Repeat Cycle And LLM Settings

### Goal

Add bounded extension-owned repeat-cycle behavior and configurable LLM metadata.

### Tasks

1. implement settings reader and validator
2. implement repeat-cycle controller with max iteration enforcement
3. persist iteration history
4. add tests for `0`, `1`, and upper-bound behavior

### Exit criteria

- repeat cycle respects settings exactly
- no unbounded loops are possible

## Phase 6: Test Agent And E2E Validation

### Goal

Add deterministic test assets that validate the whole flow.

### Tasks

1. create dedicated test agent file in sample workspace
2. create prompt fixture that asks the agent for valid and invalid payloads
3. wire sample workspace to generate compatible sidecar data
4. add e2e tests against the sample workspace

### Exit criteria

- extension behavior is verifiable without a real product repository

## Phase 7: README And Release Readiness

### Goal

Document installation, target-repo setup, and test execution.

### Tasks

1. write README with the required sections
2. include the exact bootstrap prompt above
3. document supported adapters and limitations
4. document how to run all test layers
5. document how to build and package the extension

### Exit criteria

- a new user can install the extension, prepare a repository, and test the flow from README alone

## Development Loop

For each phase, use this loop:

1. plan the slice precisely
2. implement the minimum coherent set of files
3. run unit or integration tests for the slice
4. fix failures
5. rerun tests
6. continue only when the slice exit criteria pass

## Acceptance Criteria

The extension is ready for first release when all of the following are true:

1. valid payloads appear in the `Next Steps` view
2. invalid payloads fail safely and log useful diagnostics
3. selecting a step opens a fresh chat session
4. the generated prompt is accessible through the configured adapter
5. repeat-cycle max iteration settings are enforced exactly
6. LLM metadata settings are readable and used consistently in extension-owned flows
7. unit, integration, and e2e tests pass
8. the sample test agent can generate fixtures compatible with the schema
9. the README contains the exact bootstrap prompt and complete setup instructions

## Recommended First Release Cut

Version `0.1.0` should include:

- sidecar file ingestion
- transcript fenced-block parsing
- tree view and commands
- clipboard fallback launch adapter
- configurable LLM metadata settings
- configurable repeat-cycle max iterations
- unit and integration tests
- sample workspace and deterministic test agent
- README with bootstrap prompt

Defer these to later versions:

- richer prompt-file launch automation
- experimental direct command adapters
- telemetry dashboards
- cross-workspace synchronization

## Deliverables Checklist

1. extension source scaffold
2. configuration schema
3. payload schema file
4. tree view and commands
5. launch adapter abstraction
6. clipboard fallback adapter
7. repeat-cycle controller
8. unit tests
9. integration tests
10. e2e sample workspace tests
11. dedicated test agent
12. README with exact bootstrap prompt
13. packaging validation

## Final Note

The key design decision is to make the workflow emit structured next-step data as a first-class contract. If the extension tries to infer tasks from prose, the implementation will be brittle from day one. The new repository should therefore treat the schema, the README bootstrap prompt, and the sample test agent as core product assets rather than secondary documentation.
