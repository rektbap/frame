// Metro config for the Expo app inside the npm-workspaces monorepo.
//
// `@frame/core` is published as TypeScript source (no build step) with a
// subpath exports map: { "./*": "./src/*.ts" }. For `import ... from
// "@frame/core/tokens"` to resolve in React Native, Metro must (1) watch the
// repo root so it sees packages/core, (2) know about both the app's and the
// root's node_modules, and (3) honor the package.json "exports" field.
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);

// 1. Watch the whole monorepo so changes in packages/core are picked up.
config.watchFolders = [monorepoRoot];

// 2. Resolve modules from the app first, then the hoisted root node_modules.
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(monorepoRoot, "node_modules"),
];

// 3. Resolve @frame/core's "exports" subpaths (./tokens -> ./src/tokens.ts).
config.resolver.unstable_enablePackageExports = true;

module.exports = config;
