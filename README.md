# codex-context-mode

Minimal prototype of a Context Mode style integration for Codex CLI.

## What it does

- saves compact checkpoints per project
- lets Codex recover relevant checkpoints later
- works as an MCP server, without relying on hooks

## Included tools

- `ctx_checkpoint`: save a compact progress snapshot
- `ctx_resume`: search previous checkpoints for the current project

## Why this is the first step

Codex CLI does not offer the same hook surface used by Claude-focused versions of Context Mode.
So the first useful version for Codex is MCP-first:

1. save explicit checkpoints
2. recover them later
3. add smarter indexing and routing after that

## Install shape

Register the server in `~/.codex/config.toml` using [`configs/config.toml`](./configs/config.toml) as the template.

Also copy [`configs/AGENTS.md`](./configs/AGENTS.md) into your project as `AGENTS.md` if you want Codex instructed to use these tools.
