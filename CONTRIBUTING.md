# Contributing to ai-common

Thanks for your interest. This is a tree-shakeable TypeScript library of building blocks for AI apps; contributions of any size are welcome.

## Prerequisites

- Node.js (see `engines` in `package.json`)
- pnpm (via Corepack or installed globally)
- git

## Setup

```bash
git clone https://github.com/rtorcato/ai-common.git
cd ai-common
pnpm install
```

## Workflow

1. **One branch and PR per issue.** Branch from `main` and name it `feat/<topic>`, `fix/<topic>`, `docs/<topic>`, or `chore/<topic>`. Don't batch unrelated changes.
2. **Make your change.**
3. **Verify locally** before pushing:
   ```bash
   pnpm verify
   ```
   This runs typecheck, Biome, and the test suite. `pnpm check:fix` auto-formats.
4. **Commit using Conventional Commits** (`pnpm commit` gives a guided prompt). Husky runs typecheck and Biome on every commit.
5. **Open a PR against `main`.** The PR title must be a Conventional Commit: PRs are squash-merged. If the PR changes `@rtorcato/ai-common` for users, add a changeset (see Releases).

## Adding a new module

Every new module in `src/` is a folder with an `index.ts` and an `index.test.ts`, and must also be registered as a named subpath in the `exports` field of `package.json` (e.g. `"./streaming"`), or it cannot be imported. There is no root export, on purpose.

## Style

Tabs, single quotes, semicolons only as needed, 100-character lines. Enforced by Biome.

## Releases

Releases use [Changesets](https://github.com/changesets/changesets). Never bump the version in `package.json` or tag by hand.

Add a changeset for any user-facing change: `pnpm changeset`. Pick the bump (patch/minor/major) and commit the file under `.changeset/` with your PR.

`.github/workflows/release.yml` does the rest. A push to `main` with pending changesets opens or updates the "Version Packages" PR and publishes nothing. Merging that PR is the release: the `publish` job waits for the repository owner to approve the `release` environment, then publishes to npm with OIDC trusted publishing (no npm token).

## License

By contributing, you agree your contributions are licensed under the [MIT License](LICENSE).
