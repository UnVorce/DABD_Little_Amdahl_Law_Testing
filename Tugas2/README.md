# Tugas 2: Amdahl's Law (Multi-Node + Load Balancer)

Demonstrasi bahwa **speedup terbatas karena serial bottleneck** (Nginx).

## Amdahl's Law
```
Speedup = 1 / ((1 - p) + p/n)
```
- **p**: Porsi paralel
- **n**: Jumlah nodes (3 nodes)
- **(1-p)**: Porsi serial (Nginx bottleneck)

## Architecture
```
[Load Test] → [Nginx :8080] → [Node1 :3001]
                            → [Node2 :3002]
                            → [Node3 :3003]
```

## Quick Start

### 1. Start All (3 nodes + Nginx)
```bash
docker-compose up -d
```

### 2. Verify
```bash
docker-compose ps
curl http://localhost:8080/health
```

### 3. Install Testing Tool

**Option A: K6 (Recommended - No Admin)**
```powershell
# Download K6
curl -L https://github.com/grafana/k6/releases/download/v0.52.0/k6-v0.52.0-windows-amd64.zip -o k6.zip

# Extract
Expand-Archive k6.zip -DestinationPath .

# Test
.\k6.exe run load-test.js
```

**Option B: Apache Benchmark**
- Install XAMPP: https://www.apachefriends.org/download.html
- Test: `C:\xampp\apache\bin\ab.exe -n 1000 -c 100 http://localhost:8080/download/10mb.txt`

### 4. Run Load Test

**Using K6**:
```bash
.\k6.exe run load-test.js
```

**Using Apache Benchmark**:
```bash
# Stress test dengan file 10MB
C:\xampp\apache\bin\ab.exe -n 1000 -c 100 http://localhost:8080/download/10mb.txt
```

### 5. Monitor
```bash
docker stats
docker-compose logs -f
```

### 6. Stop
```bash
docker-compose down
```

## Expected Results

### Comparison dengan Tugas 1

| Metric | Single Node | Multi-Node (3x) | Speedup |
|--------|-------------|-----------------|---------|
| Throughput | ~10 req/s | ~25 req/s | **2.5x** |
| Max Load | Crash at 50 | Stable at 200+ | Better |

### Key Finding

**Speedup hanya 2.5x, bukan 3x!**

Kenapa?
- ❌ **Nginx = serial bottleneck** - semua request lewat 1 pintu
- ❌ **Network overhead** - routing delay
- ❌ **Diminishing returns** - menambah node tidak linear

## Kesimpulan

1. **Multi-node lebih baik** dari single node
2. **Speedup terbatas** oleh serial portion (Nginx)
3. **Tidak linear** - 3 nodes ≠ 3x faster
4. **Amdahl's Law terbukti** - serial bottleneck limits scaling

## Files

- `server.js` - API server (multi-instance)
- `nginx-docker.conf` - Nginx load balancer config
- `load-test.js` - K6 load test script
- `docker-compose.yml` - Docker orchestration (3 nodes + Nginx)

## Endpoints

- Load Balancer: `http://localhost:8080`
- Node1: Internal only (via Nginx)
- Node2: Internal only (via Nginx)
- Node3: Internal only (via Nginx)
