const express = require('express');
const fs = require('fs');
const path = require('path');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3001;
const NODE_NAME = `Node-${PORT}`;

// endpoint download
app.get('/download/:filename', (req, res) => {
  const filename = req.params.filename;
  const filepath = path.join(__dirname, 'files', filename);
  
  if (!fs.existsSync(filepath)) {
    return res.status(404).send('File not found');
  }
  
  // header buat tracking node mana
  res.setHeader('X-Served-By', NODE_NAME);
  res.download(filepath);
});

// health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    node: NODE_NAME,
    port: PORT,
    timestamp: Date.now() 
  });
});

app.listen(PORT, () => {
  console.log(`${NODE_NAME} running on http://localhost:${PORT}`);
  console.log(`Files endpoint: http://localhost:${PORT}/download/:filename`);
});
