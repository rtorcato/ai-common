# Security Policy

## Supported Versions

`@rtorcato/ai-common` has not been published yet. Once it is, only the latest release receives security fixes.

## Reporting a Vulnerability

Please report vulnerabilities privately rather than in a public issue:

1. **GitHub**: open a private security advisory from the repository's Security tab ("Report a vulnerability").
2. **Issue**: for a non-sensitive hardening suggestion, a regular GitHub issue is fine.

### What to Include

- **Description**: a clear description of the vulnerability
- **Steps to Reproduce**: detailed steps to reproduce the issue
- **Impact**: potential impact and affected versions
- **Suggested Fix**: if you have ideas for remediation

### Response Timeline

- **Initial Response**: within 48 hours
- **Status Update**: within 5 business days
- **Resolution**: depends on severity and complexity

## Security Practices

- **Minimal runtime dependencies.** The scaffold ships none. Provider SDKs, when they arrive, will be optional peer dependencies you install only for the modules you import.
- **No secrets in the repo.** API keys for AI providers are read from the caller's environment or passed in by the caller; the library never stores or logs them. Never commit a `.env` file or a key.
- **Automated updates.** Dependabot keeps npm dependencies and GitHub Actions current, and every Action is pinned to a commit SHA.
- **CI security.** CodeQL scans every PR and runs weekly.

## Known Security Considerations

1. **Model output is untrusted input.** Validate structured output and tool-call arguments before acting on them.
2. **Cost and rate limits are the caller's responsibility.** Cost tracking reports usage; it does not stop a runaway loop.
3. **Prompts and responses can contain personal data.** Don't log them by default.

Thank you for helping keep `@rtorcato/ai-common` secure!
