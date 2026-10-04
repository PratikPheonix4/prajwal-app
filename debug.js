const fs = require('fs');
const path = require('path');

const getFiles = (dir) => {
  if (!fs.existsSync(dir)) {
    console.log(`Directory does not exist: ${dir}`);
    return [];
  }

  const stats = fs.statSync(dir);
  if (stats.isFile()) {
    const ext = path.extname(dir);
    console.log(`File: ${dir}, ext: ${ext}`);
    if (['.js', '.jsx', '.ts', '.tsx'].includes(ext)) {
      return [dir];
    }
    return [];
  }

  console.log(`Reading directory: ${dir}`);
  const files = [];
  const items = fs.readdirSync(dir);
  console.log(`Items in ${dir}:`, items);

  for (const item of items) {
    // Skip excluded directories
    if (item === 'node_modules' || item === '.expo' || item === 'android' || item === 'ios' || item === '.git' || item === '.cls' || item === 'gh-pages') {
      console.log(`Skipping: ${item}`);
      continue;
    }

    const fullPath = path.join(dir, item);
    console.log(`Recursing into: ${fullPath}`);
    files.push(...getFiles(fullPath));
  }

  return files;
};

const pathsToCheck = [
  '/c/Users/prate/setu/screens',
  '/c/Users/prate/setu/App.js'
];

const filesToCheck = [];
for (const pathToCheck of pathsToCheck) {
  console.log(`Checking path: ${pathToCheck}`);
  filesToCheck.push(...getFiles(pathToCheck));
}

console.log(`Found files:`, filesToCheck);