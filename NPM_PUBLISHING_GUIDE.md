# NPM Publishing Guide

This document provides step-by-step instructions for publishing the `@yourplatform/proctor` package to npm and how users can install it.

---

## Step 1: Prepare Your NPM Account

### Create an NPM Account (if you don't have one)
1. Visit [npmjs.com](https://www.npmjs.com)
2. Click "Sign Up"
3. Create account with email, username, and password
4. Verify your email

### Configure Scoped Package Organization
Since this is a **scoped package** (`@yourplatform/proctor`), you have two options:

**Option A: Create an Organization (Recommended)**
1. Go to [npmjs.com/org/create](https://www.npmjs.com/org/create)
2. Create organization: `yourplatform`
3. Add members and configure access

**Option B: Link to Personal Account**
- Scoped packages under personal accounts start with your npm username, e.g., `@username/proctor`

---

## Step 2: Authenticate NPM Locally

```bash
npm login
```

Enter your NPM username, password, and email (the one you registered with).

Verify authentication:
```bash
npm whoami
```

---

## Step 3: Update Package Metadata

Ensure `package.json` is correctly configured:

```json
{
  "name": "@yourplatform/proctor",
  "version": "0.1.0",
  "license": "MIT",
  "author": "Your Platform",
  "repository": {
    "type": "git",
    "url": "https://github.com/yourplatform/proctor-sdk.git"
  },
  "keywords": ["proctor", "exam-monitoring", "ai-detection"],
  "files": ["app", "public", "next.config.ts", "tsconfig.json", "postcss.config.mjs", "tailwind.config.ts"]
}
```

**Key Points:**
- `name`: Must match your scoped organization (`@yourplatform/proctor`)
- `version`: Follows [semantic versioning](https://semver.org/) (MAJOR.MINOR.PATCH)
- `files`: Only specified files/directories are included in the package
- Remove `"private": true` if present

---

## Step 4: Build & Test Locally

### Build the Project
```bash
npm run build
```

### Run Tests (if applicable)
```bash
npm run lint
```

### Test Installation Locally
```bash
npm pack
```

This creates a `.tgz` file. You can extract and test it:
```bash
tar -tzf yourplatform-proctor-0.1.0.tgz
```

---

## Step 5: Publish to NPM

### First-Time Publication

```bash
npm publish --access public
```

**Flags:**
- `--access public`: Makes scoped package publicly available (required for scoped packages)
- Omit this flag for private/paid accounts

### Check Your Package

Visit: `https://www.npmjs.com/package/@yourplatform/proctor`

---

## Step 6: Update Version & Publish Updates

### Update Version
```bash
# Patch version (0.1.0 → 0.1.1)
npm version patch

# Minor version (0.1.0 → 0.2.0)
npm version minor

# Major version (0.1.0 → 1.0.0)
npm version major
```

### Publish Update
```bash
npm publish
```

---

## Installation for Users

### Via npm
```bash
npm install @yourplatform/proctor
```

### Via yarn
```bash
yarn add @yourplatform/proctor
```

### Via pnpm
```bash
pnpm add @yourplatform/proctor
```

---

## Usage in Another Project

After installation, users can import from the package:

```typescript
import { useProctorSession } from '@yourplatform/proctor'
import type { ProctorConfig, DetectionState } from '@yourplatform/proctor'

// Use the hook
const MyApp = () => {
  const session = useProctorSession()
  // ...
}
```

---

## Troubleshooting

### "403 Forbidden" Error
- Ensure you're logged in: `npm whoami`
- Verify organization access: `npm access list teams`
- Check package name matches scope

### "You do not have permission" Error
- Confirm you're a member of the `@yourplatform` organization
- Add yourself: `npm access grant read-write @yourplatform username`

### Package Not Found After Publishing
- NPM may cache; wait 5-10 minutes
- Verify at: `https://www.npmjs.com/package/@yourplatform/proctor`
- Check package version: `npm view @yourplatform/proctor versions`

### Registry Issues
- Use default registry: `npm set registry https://registry.npmjs.org/`
- Check registry: `npm config get registry`

---

## Managing Versions

### View All Versions
```bash
npm view @yourplatform/proctor versions
```

### Install Specific Version
```bash
npm install @yourplatform/proctor@0.1.0
```

### Install Latest
```bash
npm install @yourplatform/proctor@latest
```

---

## Deprecating Old Versions

If a version has bugs, mark it as deprecated:

```bash
npm deprecate @yourplatform/proctor@0.1.0 "Version 0.1.0 has a critical bug. Use 0.1.1 instead."
```

---

## Adding Release Notes

Create a `CHANGELOG.md` in the repository:

```markdown
# Changelog

## [0.2.0] - 2026-05-20
### Added
- Multiple voice detection improvements
- Better error messages

### Fixed
- Face detection accuracy issues

## [0.1.0] - 2026-05-19
### Initial Release
- Core proctoring functionality
- Face, gaze, and voice detection
```

---

## Best Practices

1. **Semantic Versioning**: Follow MAJOR.MINOR.PATCH
2. **Clear Descriptions**: Add detailed package metadata
3. **Documentation**: Keep README and examples updated
4. **Testing**: Test before each publish
5. **Git Tags**: Tag releases in git:
   ```bash
   git tag v0.1.0
   git push origin v0.1.0
   ```

6. **README**: Link to the package:
   ```markdown
   [![npm version](https://badge.fury.io/js/@yourplatform%2Fproctor.svg)](https://www.npmjs.com/package/@yourplatform/proctor)
   ```

---

## Additional Resources

- [NPM Publishing Guide](https://docs.npmjs.com/packages-and-modules/contributing-packages-to-the-registry)
- [Scoped Packages](https://docs.npmjs.com/creating-and-publishing-scoped-public-packages)
- [Semantic Versioning](https://semver.org/)
- [package.json Reference](https://docs.npmjs.com/cli/v8/configuring-npm/package-json)

---

## Quick Reference Commands

```bash
# Login
npm login

# Check authentication
npm whoami

# Build
npm run build

# Lint
npm run lint

# Package locally
npm pack

# Publish (first time with --access public for scoped packages)
npm publish --access public

# Update version and publish
npm version patch && npm publish

# View package info
npm view @yourplatform/proctor

# Install in another project
npm install @yourplatform/proctor
```

---

**Your package is now ready for public use!** 🎉
