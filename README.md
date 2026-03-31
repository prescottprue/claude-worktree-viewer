# Claude Worktree Viewer

A macOS desktop app for viewing [Claude Code](https://claude.ai/code) git worktrees — built with Tauri, React, and TypeScript.

Surfaces the worktrees Claude creates at `<repo>/.claude/worktrees/<name>/` in a [GitHub Desktop](https://desktop.github.com/)-style interface, with automatic linking to the Claude sessions and plans that created them.

## Features

- **Worktree list** — all Claude worktrees for a repo with status badges
- **Branch Diff** — changes vs base branch (default, like a PR diff)
- **Changes** — uncommitted working tree changes
- **Sessions** — auto-linked Claude sessions with confidence indicators
- **Plans** — rendered markdown plan viewer
- **Settings** — multiple Claude accounts, configurable repo paths

## Getting Started

```bash
npm install
npm run tauri dev
```

On first launch, a setup wizard configures where to find your Claude data directory and git repositories.

## Stack

| Layer | Choice |
|---|---|
| Desktop shell | Tauri 2.x |
| Frontend | React 18 + TypeScript |
| Styling | Tailwind CSS v4 |
| State | Zustand |
| Git (Rust) | git2 crate |
| FS watching | notify crate |

## Requirements

- [Rust](https://rustup.rs/)
- Node.js 18+
- macOS 11+
