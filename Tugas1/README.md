# Tugas 1: Little's Law (Single Node)

Demonstrasi bahwa **file besar menyebabkan latency tinggi → concurrency meledak → server crash**.

## Little's Law
```
L = λ × W
Concurrency = Throughput × Latency
```

## Quick Start

### 1. Start Server
```bash
docker-compose up -d
```

### 2. Install Testing Tool

**Option A: K6 (Recommended - No Admin)**
```powershell
# Download K6
curl -L https://github.com/grafana/k6/releases/download/v0.52.0/k6-v0.52.0-windows-amd64.zip -o k6.zip

# Extract (Windows 11 built-in)
Expand-Archive k6.zip -DestinationPath .

# Test
.\k6.exe run load-test.js
```

**Option B: Apache Benchmark**
- Install XAMPP: https://www.apachefriends.org/download.html
- Test: `C:\xampp\apache\bin\ab.exe -n 1000 -c 50 http://localhost:3001/download/1kb.txt`

**Option C: Manual Test (No Install)**
```powershell
# File kecil (fast)
Measure-Command { curl http://localhost:3001/download/1kb.txt -o test.txt }

# File besar (slow)
Measure-Command { curl http://localhost:3001/download/10mb.txt -o test.txt }
```

### 3. Run Load Test

**Using K6**:
```bash
.\k6.exe run load-test.js
```

**Using Apache Benchmark**:
```bash
# File kecil - OK
C:\xampp\apache\bin\ab.exe -n 1000 -c 50 http://localhost:3001/download/1kb.txt

# File besar - CRASH!
C:\xampp\apache\bin\ab.exe -n 100 -c 50 http://localhost:3001/download/10mb.txt
```

### 4. Stop
```bash
docker-compose down
```

## Expected Results

| File Size | Result |
|-----------|--------|
| 1KB | ✅ Fast, high throughput |
| 100KB | ✅ Still OK |
| 1MB | ⚠️ Slower |
| 10MB | ❌ **CRASH/SLOW** - Latency tinggi, server kewalahan |

## Kesimpulan

File 10MB menyebabkan:
- **Latency naik** drastis (transfer lama)
- **Throughput turun** (server lambat)
- **Concurrency meledak** (banyak request menumpuk)
- **Server crash** atau error rate tinggi

Ini membuktikan **single node tidak scalable** untuk beban besar.

## Files

- `server.js` - API server
- `generate-files.js` - Generate dummy files
- `load-test.js` - K6 load test script
- `Dockerfile` & `docker-compose.yml` - Docker config

## Endpoints

- `GET /download/:filename` - Download file
- `GET /health` - Health check
