# Contributing

Thanks for helping improve `docs-to-context`.

## Before You Start

- Use Node.js 20 or newer.
- Read [`README.md`](./README.md) for CLI usage and current limitations.
- Check open issues and pull requests before starting overlapping work.

## Development Workflow

1. Fork or branch from the latest default branch state.
2. Keep changes focused; avoid unrelated refactors.
3. Add or update tests when behavior changes.
4. Run `npm test` before opening a pull request.
5. Run `npm pack --dry-run` when changing package contents, docs linked from the README, or publish metadata.

## Pull Request Notes

- Describe the user-facing change and any packaging or release impact.
- Include updated docs when flags, file support, or workflows change.
- If you add a new release note or policy file, link it from the README when appropriate.
