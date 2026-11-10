const { parse } = require('@babel/core');
const traverse = require('@babel/traverse').default;
const fs = require('fs');
const path = require('path');

// List of directories to skip
const skipDirs = new Set(['node_modules', '.expo', 'android', 'ios', 'gh-pages']);

// List of global identifiers to ignore
const globals = new Set([
  'console', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval',
  'fetch', 'Promise', 'JSON', 'Math', 'Date', 'Number', 'String', 'Array',
  'Object', 'Map', 'Set', 'Error', 'URL', 'FormData', 'Blob', 'FileReader',
  'require', 'module', 'exports', 'process', '__DEV__', 'global', 'globalThis',
  'undefined', 'NaN', 'Infinity', 'alert', '__filename'
]);

// Function to check if a file should be skipped
function shouldSkip(filePath) {
  const relative = path.relative(projectRoot, filePath);
  const parts = relative.split(path.sep);
  return parts.some(part => skipDirs.has(part));
}

// Collect all js/jsx/ts/tsx files, handling permission errors
function collectFiles(dir, files = []) {
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (shouldSkip(fullPath)) {
        continue;
      }
      if (entry.isDirectory()) {
        collectFiles(fullPath, files);
      } else {
        const ext = path.extname(entry.name);
        if (['.js', '.jsx', '.ts', '.tsx'].includes(ext)) {
          files.push(fullPath);
        }
      }
    }
  } catch (err) {
    if (err.code === 'EPERM') {
      // Skip directories we cannot read
      return;
    }
    throw err;
  }
}

// Determine project root: two levels up from this script (scripts/check-undefined.js)
const scriptDir = path.dirname(__filename);
const projectRoot = path.resolve(scriptDir, '..');

const files = [];
collectFiles(projectRoot, files);
let foundUndefined = false;

for (const filePath of files) {
  try {
    const source = fs.readFileSync(filePath, 'utf8');
    const ast = parse(source, {
      sourceFileName: filePath,
      presets: [require('babel-preset-expo')],
      sourceType: 'module',
    });

    traverse(ast, {
      Identifier(babelPath) {
        const node = babelPath.node;
        if (node.name === 'undefined' || globals.has(node.name)) {
          return;
        }
        // Skip if it's an object property key
        const parent = babelPath.parent;
        if (
          parent &&
          (parent.type === 'ObjectProperty' || parent.type === 'ObjectMethod') &&
          parent.key === node
        ) {
          return;
        }
        // Skip if it's a JSX attribute name
        if (
          parent &&
          parent.type === 'JSXAttribute' &&
          parent.name === node
        ) {
          return;
        }
        // Skip if it's a class method key
        if (
          parent &&
          parent.type === 'ClassMethod' &&
          parent.key === node
        ) {
          return;
        }
        // Skip if it's a property access (e.g., obj.prop)
        if (
          parent &&
          (parent.type === 'MemberExpression' || parent.type === 'OptionalMemberExpression') &&
          parent.property === node
        ) {
          return;
        }
        // Skip if it's a property of a super? Not needed.
        const scope = babelPath.scope;
        // Check if the identifier is bound in any scope
        if (!scope.hasBinding(node.name)) {
          // It's not declared or imported
          // Make path relative to project root for cleaner output
          const relativePath = path.relative(projectRoot, filePath);
          console.log(`${relativePath}:${node.loc.start.line}:${node.name}`);
          foundUndefined = true;
        }
      },
    });
  } catch (err) {
    console.error(`Error processing ${filePath}: ${err.message}`);
  }
}

if (foundUndefined) {
  process.exit(1);
} else {
  console.log('0 problems');
  process.exit(0);
}