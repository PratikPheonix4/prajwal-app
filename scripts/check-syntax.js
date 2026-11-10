const { parse } = require('@babel/core');
const traverse = require('@babel/traverse').default;
const fs = require('fs');
const path = require('path');

// List of directories to skip
const skipDirs = new Set(['node_modules', '.expo', 'android', 'ios', 'gh-pages']);

// List of global identifiers to ignore for JSX check (same as before)
const globals = new Set([
  'console', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval',
  'fetch', 'Promise', 'JSON', 'Math', 'Date', 'Number', 'String', 'Array',
  'Object', 'Map', 'Set', 'Error', 'URL', 'FormData', 'Blob', 'FileReader',
  'require', 'module', 'exports', 'process', '__DEV__', 'global', 'globalThis',
  'undefined', 'NaN', 'Infinity', 'alert', '__filename', '__dirname'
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

// Determine project root: two levels up from this script (scripts/check-syntax.js)
const scriptDir = path.dirname(__filename);
const projectRoot = path.resolve(scriptDir, '..');

// Cache for parsed modules to avoid re-parsing
const moduleCache = new Map();

// Get the exports of a module (named and default)
function getModuleExports(filePath) {
  if (moduleCache.has(filePath)) {
    return moduleCache.get(filePath);
  }
  try {
    const source = fs.readFileSync(filePath, 'utf8');
    const ast = parse(source, {
      sourceFileName: filePath,
      presets: [require('babel-preset-expo')],
      sourceType: 'module',
    });
    const namedExports = new Set();
    let hasDefaultExport = false;
    traverse(ast, {
      ExportNamedDeclaration(nodePath) {
        const node = nodePath.node;
        if (node.source) {
          // Export from another module - we ignore for simplicity
          return;
        }
        if (node.declaration) {
          // Export Declaration: export const foo = ...
          if (node.declaration.id) {
            if (node.declaration.id.type === 'Identifier') {
              namedExports.add(node.declaration.id.name);
            } else if (node.declaration.id.type === 'TSInterfaceDeclaration') {
              // TODO: handle TS interface
            }
          } else if (node.declaration.declarations) {
            // VariableDeclaration
            node.declaration.declarations.forEach(decl => {
              if (decl.id.type === 'Identifier') {
                namedExports.add(decl.id.name);
              }
            });
          }
        } else if (node.specifiers) {
          // Export Specifier: export { foo, bar };
          node.specifiers.forEach(spec => {
            const exported = spec.exported || spec.local;
            if (exported.type === 'Identifier') {
              namedExports.add(exported.name);
            }
          });
        }
      },
      ExportDefaultDeclaration(nodePath) {
        hasDefaultExport = true;
      },
    });
    const result = { namedExports, hasDefaultExport };
    moduleCache.set(filePath, result);
    return result;
  } catch (err) {
    // If we cannot parse, assume no exports
    return { namedExports: new Set(), hasDefaultExport: false };
  }
}

// Resolve a module path similar to Node.js require.resolve
function resolveModule(source, importerPath) {
  // If it's a core Node module, we can't check exports easily; return null to skip
  if (!source.startsWith('.') && !source.startsWith('/')) {
    // Might be a package name or built-in module
    try {
      // Try to resolve using Node's module resolution
      const resolved = require.resolve(source, { paths: [path.dirname(importerPath)] });
      return resolved;
    } catch (e) {
      // Not found
      return null;
    }
  }
  // Relative path
  let resolvedPath = path.resolve(path.dirname(importerPath), source);
  // First, check if the path itself exists (could be a file with extension)
  if (fs.existsSync(resolvedPath)) {
    return resolvedPath;
  }
  // Try adding extensions
  const extensions = ['.js', '.jsx', '.ts', '.tsx', '.json'];
  for (const ext of extensions) {
    const candidate = resolvedPath + ext;
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  // Try directory index
  for (const ext of extensions) {
    const candidate = path.join(resolvedPath, 'index' + ext);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

const files = [];
collectFiles(projectRoot, files);
let foundProblems = false;

for (const filePath of files) {
  try {
    const source = fs.readFileSync(filePath, 'utf8');
    const ast = parse(source, {
      sourceFileName: filePath,
      presets: [require('babel-preset-expo')],
      sourceType: 'module',
    });

    traverse(ast, {
      ImportDeclaration(nodePath) {
        const node = nodePath.node;
        const sourceValue = node.source.value;
        // Skip if it's a type-only import (Flow/TS) - we assume not needed
        if (node.importKind === 'type' || node.importKind === 'typeof') {
          return;
        }
        // Skip if no specifiers (side-effect import)
        if (node.specifiers.length === 0) {
          return;
        }
        // Resolve the module
        const resolved = resolveModule(sourceValue, filePath);
        if (!resolved) {
          console.log(`${filePath}:${node.loc.start.line}:Cannot resolve module '${sourceValue}'`);
          foundProblems = true;
          return;
        }
        // For relative imports, check named/default exports
        const isRelative = sourceValue.startsWith('.');
        if (isRelative) {
          // Check each imported specifier
          node.specifiers.forEach(spec => {
            if (spec.type === 'ImportSpecifier') {
              // Named import: import { foo } from 'mod';
              const importedName = spec.imported.name; // the name as used in the source
              const localName = spec.local.name; // the alias or same name
              // We need to check if the exported name exists in the module
              const exports = getModuleExports(resolved);
              if (!exports.namedExports.has(importedName)) {
                console.log(`${filePath}:${node.loc.start.line}:Named import '${importedName}' not found in module '${sourceValue}'`);
                foundProblems = true;
              }
            } else if (spec.type === 'ImportDefaultSpecifier') {
              // Default import: import foo from 'mod';
              const exports = getModuleExports(resolved);
              if (!exports.hasDefaultExport) {
                console.log(`${filePath}:${node.loc.start.line}:Default import from module '${sourceValue}' does not have a default export`);
                foundProblems = true;
              }
            } else if (spec.type === 'ImportNamespaceSpecifier') {
              // Namespace import: import * as foo from 'mod';
              // We cannot easily check if the namespace export exists; assume it's okay.
            }
          });
        }
        // For non-relative imports, we only know the module resolves; we skip export checks.
      },
      JSXIdentifier(nodePath) {
        const node = nodePath.node;
        // Check if this JSXIdentifier is the tag name of a JSX element
        const parent = nodePath.parent;
        let isTagName = false;
        if (parent.type === 'JSXOpeningElement' && parent.name === node) {
          isTagName = true;
        } else if (parent.type === 'JSXClosingElement' && parent.name === node) {
          isTagName = true;
        }
        if (!isTagName) {
          // Not a tag name (likely an attribute name), ignore
          return;
        }
        // Skip if it's a known global or intrinsic component that is always available? We'll rely on scope.
        // Check if the identifier is bound in any scope
        const scope = nodePath.scope;
        if (scope.hasBinding(node.name)) {
          return;
        }
        // Not bound -> undefined identifier used as JSX tag
        console.log(`${filePath}:${node.loc.start.line}:JSX component '${node.name}' is not imported or defined`);
        foundProblems = true;
      },
    });
  } catch (err) {
    console.error(`Error processing ${filePath}: ${err.message}`);
  }
}

if (foundProblems) {
  process.exit(1);
} else {
  console.log('0 problems');
  process.exit(0);
}