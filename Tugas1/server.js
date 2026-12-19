const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;

// endpoint download
app.get('/download/:filename', (req, res) => {
  const filename = req.params.filename;
  const filepath = path.join(__dirname, 'files', filename);
  
  if (!fs.existsSync(filepath)) {
    return res.status(404).send('File not found');
  }
  
  res.download(filepath);
});

// health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Files endpoint: http://localhost:${PORT}/download/:filename`);
});
