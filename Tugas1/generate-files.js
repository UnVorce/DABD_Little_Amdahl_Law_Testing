const fs = require('fs');
const path = require('path');

const filesDir = path.join(__dirname, 'files');

// folder 'files' kalo blom ada
if (!fs.existsSync(filesDir)) {
  fs.mkdirSync(filesDir);
}

// ukuran yg diperluin
const sizes = {
  '1kb.txt': 1024,
  '100kb.txt': 102400,
  '1mb.txt': 1048576,
  '10mb.txt': 10485760
};

console.log('Generating dummy files...\n');

Object.entries(sizes).forEach(([filename, size]) => {
  const filepath = path.join(filesDir, filename);
  
  // huruf A-Z cycling (65 = 'A')
  const buffer = Buffer.alloc(size);
  for (let i = 0; i < size; i++) {
    buffer[i] = 65 + (i % 26);
  }
  
  fs.writeFileSync(filepath, buffer);
  console.log(`✓ ${filename} (${(size / 1024).toFixed(2)} KB)`);
});

console.log('\nAll files generated successfully!');
