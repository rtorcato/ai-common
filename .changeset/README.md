# Changesets

This repo uses [Changesets](https://github.com/changesets/changesets) for
versioning `@rtorcato/ai-common`.

When you make a change that should be released, add a changeset:

```bash
pnpm changeset
```

Pick the bump type (patch/minor/major) and write a short summary. The changeset
file is committed with your PR. Publishing is not wired up yet; see ROADMAP.md.
