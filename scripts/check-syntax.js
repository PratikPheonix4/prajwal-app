const babel = require('@babel/core');
const fs = require('fs');
const path = require('path');

// Base directory - using Windows path format that works
const baseDir = 'C:/Users/prate/setu';

// Change working directory to baseDir so babel can find presets
process.chdir(baseDir);

// Files and directories to check - only include ones that exist
const pathsToCheck = [
  'App.js',
  'index.js',
  'screens',
  'components',
  'context',
  'src'
];

// Filter to only existing paths
const existingPaths = pathsToCheck.filter(pathToCheck => fs.existsSync(pathToCheck));

// Get all .js, .jsx, .ts, .tsx files
const getFiles = (dir) => {
  if (!fs.existsSync(dir)) return [];

  const stats = fs.statSync(dir);
  if (stats.isFile()) {
    const ext = path.extname(dir);
    if (['.js', '.jsx', '.ts', '.tsx'].includes(ext)) {
      return [dir];
    }
    return [];
  }

  const files = [];
  const items = fs.readdirSync(dir);

  for (const item of items) {
    // Skip excluded directories
    if (item === 'node_modules' || item === '.expo' || item === 'android' || item === 'ios' || item === '.git' || item === '.cls' || item === 'gh-pages') {
      continue;
    }

    const fullPath = path.join(dir, item);
    files.push(...getFiles(fullPath));
  }

  return files;
};

// Collect all files to check
const filesToCheck = [];
for (const pathToCheck of existingPaths) {
  filesToCheck.push(...getFiles(pathToCheck));
}

// Convert to absolute paths for error reporting
const absoluteFilesToCheck = filesToCheck.map(file => path.resolve(baseDir, file));

console.log(`Checking ${absoluteFilesToCheck.length} files for syntax errors...\n`);

let errorCount = 0;

// Babel options for Expo/React Native
const babelOptions = {
  presets: ['babel-preset-expo'],
  sourceType: 'module'
};

// Check each file
for (let i = 0; i < filesToCheck.length; i++) {
  const file = filesToCheck[i];
  const absoluteFile = absoluteFilesToCheck[i];

  try {
    const code = fs.readFileSync(file, 'utf8');
    babel.transformSync(code, { ...babelOptions, filename: file });
    // If no exception, file is valid
  } catch (err) {
    errorCount++;
    console.error(`❌ ${absoluteFile}`);
    if (err.loc) {
      console.error(`   Line ${err.loc.line}, Column ${err.loc.column}: ${err.message}\n`);
    } else {
      console.error(`   ${err.message}\n`);
    }
  }
}

console.log(`\nSyntax check complete: ${errorCount} errors found`);
process.exit(errorCount > 0 ? 1 : 0);