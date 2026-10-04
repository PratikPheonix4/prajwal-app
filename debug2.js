const fs = require('fs');
const path = require('path');

const baseDir = '/c/Users/prate/setu';
const pathsToCheck = [
  `${baseDir}/App.js`,
  `${baseDir}/index.js`,
  `${baseDir}/screens`,
  `${baseDir}/components`,
  `${baseDir}/context`,
  `${baseDir}/src`
];

console.log('Checking paths:');
for (const p of pathsToCheck) {
  const exists = fs.existsSync(p);
  console.log(`  ${p}: ${exists ? 'EXISTS' : 'MISSING'}`);

  if (exists) {
    const stats = fs.statSync(p);
    console.log(`    Is file: ${stats.isFile()}, Is directory: ${stats.isDirectory()}`);
  }
}

const getFiles = (dir) => {
  console.log(`\ngetFiles called with: ${dir}`);
  console.log(`  Exists: ${fs.existsSync(dir)}`);

  if (!fs.existsSync(dir)) {
    console.log(`  Directory does not exist: ${dir}`);
    return [];
  }

  const stats = fs.statSync(dir);
  console.log(`  Stats: isFile=${stats.isFile()}, isDirectory=${stats.isDirectory()}`);

  if (stats.isFile()) {
    const ext = path.extname(dir);
    console.log(`  File extension: ${ext}`);
    if (['.js', '.jsx', '.ts', '.tsx'].includes(ext)) {
      console.log(`  Returning file: ${dir}`);
      return [dir];
    }
    console.log(`  Not a target file type`);
    return [];
  }

  console.log(`  Reading directory contents...`);
  const files = [];
  try {
    const items = fs.readdirSync(dir);
    console.log(`  Items found: ${items.length}`);
    console.log(`  First 10 items: ${items.slice(0, 10).join(', ')}`);

    for (const item of items) {
      // Skip excluded directories
      if (item === 'node_modules' || item === '.expo' || item === 'android' || item === 'ios' || item === '.git' || item === '.cls' || item === 'gh-pages') {
        continue;
      }

      const fullPath = path.join(dir, item);
      console.log(`    Recursing into: ${fullPath}`);
      const subFiles = getFiles(fullPath);
      if (subFiles.length > 0) {
        console.log(`    Found ${subFiles.length} files in subdirectory`);
      }
      files.push(...subFiles);
    }
  } catch (e) {
    console.log(`  Error reading directory: ${e.message}`);
  }

  return files;
};

const filesToCheck = [];
for (const pathToCheck of pathsToCheck) {
  console.log(`\n=== Processing path: ${pathToCheck} ===`);
  const files = getFiles(pathToCheck);
  console.log(`=== Found ${files.length} files for this path ===`);
  filesToCheck.push(...files);
}

console.log(`\n\nFINAL RESULT: Found ${filesToCheck.length} total files`);
if (filesToCheck.length > 0) {
  console.log('First 10 files:');
  for (let i = 0; i < Math.min(10, filesToCheck.length); i++) {
    console.log(`  ${filesToCheck[i]}`);
  }
}