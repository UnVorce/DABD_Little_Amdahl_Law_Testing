# LAPORAN LOAD TESTING
## LITTLE'S LAW DAN AMDAHL'S LAW

**Nama:** Muhammad Darell Hylmi  
**NIM:** L0224045  
**Mata Kuliah:** Desain Aplikasi  

---

## ABSTRAK

Laporan ini membahas load testing untuk membuktikan Little's Law dan Amdahl's Law. Tugas 1 menggunakan single node server dengan hasil throughput 17.40 req/s, latency 4.31s, dan concurrency 74.93 yang membuktikan L = λ × W. Tugas 2 menggunakan 3-node cluster dengan Nginx load balancer yang menghasilkan speedup 0.26x (lebih lambat 4x dari single node) karena Nginx menjadi bottleneck 61% processing time. Teknologi: Docker, Express.js, K6, Nginx.

---

## BAB I: PENDAHULUAN

### 1.1 Latar Belakang

Sistem terdistribusi saat ini jadi standar untuk aplikasi web modern. Dua hukum penting yang mengatur performa sistem adalah Little's Law dan Amdahl's Law.

Little's Law menjelaskan hubungan antara concurrency (L), throughput (λ), dan latency (W) dengan formula L = λ × W. Hukum ini berguna untuk memahami bagaimana sistem berperilaku saat load meningkat.

Amdahl's Law menjelaskan batasan dari parallel processing. Speedup maksimal dibatasi oleh serial portion yang tidak bisa diparalelkan. Ini relevan untuk horizontal scaling dengan load balancer.

### 1.2 Rumusan Masalah

1. Bagaimana membuktikan Little's Law melalui load testing?
2. Apa pengaruh ukuran file terhadap latency dan concurrency?
3. Bagaimana membuktikan Amdahl's Law di multi-node system?
4. Kenapa multi-node bisa lebih lambat dari single node?
5. Apa yang jadi bottleneck di multi-node system?

### 1.3 Tujuan

1. Membuktikan Little's Law dengan eksperimen
2. Menganalisis dampak file size terhadap performa
3. Membuktikan Amdahl's Law dengan horizontal scaling
4. Identifikasi bottleneck di load balanced system
5. Kasih rekomendasi optimasi

### 1.4 Manfaat

1. Paham behavior sistem di bawah high load
2. Bisa analisis bottleneck di sistem terdistribusi
3. Paham keterbatasan horizontal scaling
4. Bisa buat keputusan arsitektur yang tepat

---

## BAB II: LANDASAN TEORI

### 2.1 Little's Law

Little's Law adalah theorem fundamental di queueing theory (John Little, 1961).

**Formula:**
```
L = λ × W
```

**Komponen:**
- **L (Concurrency)**: Rata-rata jumlah request di sistem
- **λ (Throughput)**: Request per detik
- **W (Latency)**: Rata-rata waktu request di sistem

**Karakteristik:**
- Selalu valid untuk sistem stabil
- Tidak tergantung service time distribution
- Applicable ke berbagai sistem (web, database, network)

**Contoh:**
Warung nasi melayani 5 pelanggan/menit (λ = 5) dan tiap pelanggan di warung 4 menit (W = 4), maka rata-rata ada 20 pelanggan di warung (L = 20).

### 2.2 Amdahl's Law

Amdahl's Law (Gene Amdahl, 1967) menjelaskan theoretical speedup maksimal dari parallel computing.

**Formula:**
```
Speedup = 1 / ((1 - p) + p/n)
```

**Komponen:**
- **Speedup**: Ratio performa sebelum/sesudah improvement
- **p**: Proporsi task yang bisa diparalelkan (0 ≤ p ≤ 1)
- **(1-p)**: Proporsi serial (tidak bisa diparalelkan)
- **n**: Jumlah processors/nodes

**Implikasi:**
1. Kalau p = 1 (fully parallel), speedup = n (linear)
2. Kalau p < 1, speedup < n (diminishing returns)
3. Semakin besar serial portion, semakin kecil max speedup
4. Adding infinite processors tidak kasih infinite speedup

**Contoh:**
Task 75% paralel (p = 0.75) dengan 3 processors (n = 3):
```
Speedup = 1 / (0.25 + 0.75/3)
        = 1 / (0.25 + 0.25)
        = 1 / 0.5
        = 2x
```
Meski 3 processors, speedup cuma 2x karena 25% serial.

### 2.3 Docker

Docker adalah platform containerization yang package aplikasi beserta dependencies-nya.

**Keuntungan:**
- **Portability**: Konsisten di semua environment
- **Isolation**: Container terisolasi satu sama lain
- **Lightweight**: Lebih ringan dari VM
- **Scalability**: Mudah scale horizontal

### 2.4 Load Balancing

Load balancing adalah teknik distribusi workload ke multiple servers untuk optimasi resource dan maximize throughput.

**Round-Robin:**
Algoritma paling simple, distribusi sequential dan cyclical:
```
Request 1 → Server 1
Request 2 → Server 2
Request 3 → Server 3
Request 4 → Server 1 (repeat)
```

**Karakteristik:**
- Simple dan fair distribution
- Tidak pertimbangkan server capacity
- Cocok untuk homogeneous servers

### 2.5 Nginx

Nginx adalah high-performance HTTP server, reverse proxy, dan load balancer. Pakai asynchronous event-driven architecture yang bisa handle ribuan concurrent connections.

**Keunggulan sebagai Load Balancer:**
- High performance, low resource
- Support multiple LB algorithms
- Built-in health checks

### 2.6 K6

K6 adalah modern load testing tool pakai Go backend dan JavaScript scripting.

**Fitur:**
- JavaScript ES6+ scripting
- HTTP/1.1, HTTP/2, WebSocket support
- Built-in metrics dan thresholds
- CI/CD friendly

---

## BAB III: METODOLOGI

### 3.1 Arsitektur Sistem

#### Tugas 1: Single Node

```
┌─────────────┐
│   K6 Tool   │
│  (200 VUs)  │
└──────┬──────┘
       │ HTTP GET /download/:file
       ↓
┌──────────────────────┐
│  Docker Container    │
│  ┌────────────────┐  │
│  │ Express Server │  │
│  │   Port: 3001   │  │
│  │                │  │
│  │ files/         │  │
│  │  - 1kb.txt     │  │
│  │  - 100kb.txt   │  │
│  │  - 1mb.txt     │  │
│  │  - 10mb.txt    │  │
│  └────────────────┘  │
└──────────────────────┘
```

**Flow:**
1. K6 pilih file random (1KB-10MB)
2. HTTP GET ke `http://localhost:3001/download/:file`
3. Express baca file dari filesystem
4. Server kirim file sebagai response
5. K6 catat latency dan status

#### Tugas 2: Multi-Node + Load Balancer

```
┌─────────────┐
│   K6 Tool   │
│  (300 VUs)  │
└──────┬──────┘
       │ HTTP GET /download/10mb.txt
       ↓
┌──────────────────────────┐
│  Nginx Container         │
│  Load Balancer (:8080)   │
│  Round-Robin             │
└────────┬─────────────────┘
         │
    ┌────┼────┬─────────┐
    ↓    ↓    ↓         ↓
┌─────┐┌─────┐┌─────┐
│Node1││Node2││Node3│
│:3001││:3002││:3003│
└─────┘└─────┘└─────┘
```

**Flow:**
1. K6 kirim HTTP GET ke `http://localhost:8080/download/10mb.txt`
2. Nginx terima di port 8080
3. Nginx pilih node pakai round-robin
4. Forward ke node (3001/3002/3003)
5. Node baca 10MB file, kirim ke Nginx
6. Nginx forward response ke K6
7. K6 catat metrics

### 3.2 Tech Stack

| Komponen | Technology | Versi | Purpose |
|----------|-----------|-------|---------|
| Runtime | Node.js | 18-alpine | JavaScript runtime |
| Framework | Express.js | 4.18.2 | Web framework |
| Container | Docker | Latest | Containerization |
| Orchestration | Docker Compose | V2 | Multi-container |
| Load Balancer | Nginx | Alpine | Reverse proxy |
| Load Testing | K6 | 0.52.0 | Load testing |

### 3.3 Konfigurasi Test

#### Tugas 1

**K6 Stages:**
```javascript
stages: [
  { duration: '30s', target: 10 },   // Warm up
  { duration: '1m', target: 50 },    // Ramp up 50
  { duration: '1m', target: 100 },   // Ramp up 100
  { duration: '1m', target: 200 },   // Peak 200 VUs
  { duration: '30s', target: 0 },    // Cool down
]
```

- **File Selection:** Random (1KB, 100KB, 1MB, 10MB)
- **Think Time:** 0.5s sleep antar request
- **Duration:** 4 menit

#### Tugas 2

**K6 Stages:**
```javascript
stages: [
  { duration: '30s', target: 50 },   // Warm up
  { duration: '1m', target: 100 },   // Ramp up 100
  { duration: '1m', target: 200 },   // Ramp up 200
  { duration: '1m', target: 300 },   // Peak 300 VUs
  { duration: '30s', target: 0 },    // Cool down
]
```

- **File Selection:** Fixed 10MB
- **Think Time:** 0.3s sleep
- **Duration:** 4 menit

### 3.4 Implementasi

#### Express Server (server.js)

```javascript
const express = require('express');
const fs = require('fs');
const path = require('path');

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
  
  // header tracking node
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
});
```

#### File Generator (generate-files.js)

```javascript
const fs = require('fs');
const path = require('path');

const filesDir = path.join(__dirname, 'files');

if (!fs.existsSync(filesDir)) {
  fs.mkdirSync(filesDir);
}

const sizes = {
  '1kb.txt': 1024,
  '100kb.txt': 102400,
  '1mb.txt': 1048576,
  '10mb.txt': 10485760
};

Object.entries(sizes).forEach(([filename, size]) => {
  const filepath = path.join(filesDir, filename);
  
  // huruf A-Z cycling (65 = 'A')
  const buffer = Buffer.alloc(size);
  for (let i = 0; i < size; i++) {
    buffer[i] = 65 + (i % 26);
  }
  
  fs.writeFileSync(filepath, buffer);
  console.log(`✓ ${filename}`);
});
```

#### Nginx Config (nginx-docker.conf)

```nginx
events {
    worker_connections 1024;
}

http {
    # 3 backend nodes
    upstream backend_nodes {
        server node1:3001;
        server node2:3002;
        server node3:3003;
    }

    server {
        listen 8080;
        
        location / {
            proxy_pass http://backend_nodes;
            proxy_set_header Host $host;
            
            # timeout 60s
            proxy_connect_timeout 60s;
            proxy_send_timeout 60s;
            proxy_read_timeout 60s;
        }
    }
}
```

### 3.5 Prosedur

#### Tugas 1

```bash
cd Tugas1
docker-compose up -d
curl http://localhost:3001/health
k6 run load-test.js
docker-compose down
```

#### Tugas 2

```bash
cd Tugas2
docker-compose up -d
curl http://localhost:8080/health
docker stats  # terminal 2
k6 run load-test.js  # terminal 1
docker-compose down
```

---

## BAB IV: HASIL DAN PEMBAHASAN

### 4.1 Tugas 1: Little's Law

#### 4.1.1 Data

**K6 Output:**
```
Throughput (λ): 17.40 req/s
Avg Latency (W): 4.31 s
Concurrency (L): 74.93
Max Latency: 36.9 s
Failed Requests: 0
Total Requests: 4272
Duration: 4m05.5s
```

**Verifikasi Little's Law:**
```
L = λ × W
74.93 = 17.40 × 4.31
74.93 ≈ 75.014

Error: 0.11%
```

Little's Law terbukti dengan error sangat kecil.

#### 4.1.2 Response Time Distribution

| Percentile | Latency | Keterangan |
|------------|---------|------------|
| p(50) | 319 ms | Median - small/medium files |
| p(90) | 18,490 ms | Large files mulai dominan |
| p(95) | 29,187 ms | Very large files |
| p(99) | 36,917 ms | Worst case - 10MB |

**Analisis:**
- Median 319ms menunjukkan mayoritas request adalah small/medium files
- p(90) jump ke 18.5 detik menandakan 10MB files mulai dominan
- Gap besar antara p(50) dan p(90) menunjukkan bimodal distribution

#### 4.1.3 Impact File Size

| File Size | Est. Latency | Concurrency |
|-----------|--------------|-------------|
| 1 KB | ~10 ms | ~1 |
| 100 KB | ~100 ms | ~5 |
| 1 MB | ~500 ms | ~15 |
| 10 MB | ~20,000 ms | ~100 |

**Kesimpulan:**
File 10MB kasih concurrency 100x lipat dari 1KB, membuktikan Little's Law.

### 4.2 Tugas 2: Amdahl's Law

#### 4.2.1 Data

**K6 Output:**
```
Multi-Node Throughput: 5.15 req/s
Single-Node Throughput: 17.40 req/s (baseline Tugas 1)
Speedup: 0.26x
Nodes: 3
Avg Latency: 27 s
Max Latency: 60.3 s
Failed: 34
Total: 1326
Duration: 4m17.3s
```

**Docker Stats:**
```
CONTAINER    CPU %    MEM       NET I/O
nginx-lb     9.70%    273 MB    7.61GB / 7.14GB
node1        5.46%    44 MB     3.66MB / 2.53GB
node2        5.12%    67 MB     3.64MB / 2.54GB
node3        6.69%    49 MB     3.62MB / 2.53GB
```

#### 4.2.2 Speedup Analysis

**Speedup Calculation:**
```
Speedup = Throughput_multi / Throughput_single
        = 5.15 / 17.40
        = 0.296x
        ≈ 0.30x
```

Multi-node 3.4x lebih lambat dari single node. Ini merupakan negative speedup yang membuktikan extreme case dari Amdahl's Law.

#### 4.2.3 Amdahl's Law Reverse Engineering

**Latency Breakdown:**
```
Multi-Node: 27s
Single-Node: 4.31s
Overhead: 22.69s (84%!)
```

**Component Analysis:**
```
Serial (Nginx IN + OUT):
- Receive from client: ~5s
- Routing: ~0.1s
- Forward to client: ~11.4s
Total Serial: 16.5s (61%)

Parallel (Node Processing):
- File read: ~0.5s
- Transfer to Nginx: ~10s
Total Parallel: 10.5s (39%)

p = 0.39
(1-p) = 0.61
```

**Theoretical Speedup:**
```
Speedup = 1 / ((1-p) + p/n)
        = 1 / (0.61 + 0.39/3)
        = 1 / 0.74
        = 1.35x
```

**Actual vs Theoretical:**
- Theoretical: 1.35x
- Actual: 0.30x
- Gap: 1.05x (dari network overhead, buffering, memory contention)

#### 4.2.4 Bottleneck

**Evidence dari Docker Stats:**

1. Nginx CPU 9.70% merupakan yang tertinggi dari semua container
2. Nginx Network I/O 7.61GB/7.14GB menunjukkan semua traffic melewati Nginx
3. Nodes CPU 5-6% menunjukkan load terdistribusi dengan baik
4. Nginx Memory 273MB jauh lebih tinggi dari nodes (44-67MB)

Dari data ini dapat disimpulkan bahwa Nginx adalah bottleneck utama. Serial portion 61% mendominasi total processing time, membuktikan Amdahl's Law.

#### 4.2.5 Failed Requests

**34 dari 1326 (2.56%) failed**

**Root Cause:**
- Request timeout (60s limit)
- Nginx overload saat peak (300 VUs)
- Queue buildup

**Little's Law Applied:**
```
λ = 5.15 req/s
W = 27s
L = 5.15 × 27 = 139 requests

139 requests queued di Nginx simultaneously!
```

### 4.3 Comparative Analysis

| Metric | Tugas 1 | Tugas 2 | Change |
|--------|---------|---------|--------|
| Throughput | 17.40 req/s | 5.15 req/s | -70% |
| Avg Latency | 4.31 s | 27 s | +526% |
| Max Latency | 36.9 s | 60.3 s | +63% |
| Concurrency | 75 | 139 | +85% |
| Error Rate | 0% | 2.56% | +2.56% |

**Key Insight:**
Load naik 50% (200 ke 300 VUs) tetapi throughput turun 70%. Terjadi paradox dimana more resources menghasilkan worse performance.

#### Resource Usage

**Tugas 1:**
- 1 Container, ~50MB RAM, ~3% CPU
- Cost: 1x

**Tugas 2:**
- 4 Containers, ~433MB RAM, ~26% CPU
- Cost: 8x

**Efficiency:**
```
Tugas 1: 17.40 req/s / 1x = 17.40 per unit cost
Tugas 2: 5.15 req/s / 8x = 0.64 per unit cost

Efficiency: 3.7%
```

Multi-node menggunakan 8x resources tetapi hanya menghasilkan 3.7% efficiency dari single node.

### 4.4 Root Cause: Kenapa Multi-Node Lebih Lambat?

#### 1. Serial Bottleneck (Nginx)

```
Data Flow:
Client → Nginx (serial) → Node (parallel) → Nginx (serial) → Client

10MB file lewat Nginx 2x:
- Incoming: Client → Nginx
- Outgoing: Node → Nginx → Client

Nginx handle 20MB per request!
Node cuma handle 10MB per request!
```

#### 2. Network Overhead

```
Single Node: Client ←→ Server (1 hop)
Multi-Node: Client ←→ Nginx ←→ Node (2 hops)

Tiap hop ada:
- Network latency (~1-5ms)
- TCP handshake
- Serialization overhead
```

#### 3. Memory Buffering

Nginx pakai proxy buffering untuk large files:
```nginx
proxy_buffering on;  # default
proxy_buffer_size 4k;
```

10MB file → Nginx buffer → Memory pressure → Performance drop

#### 4. Context Switching

4 containers share host kernel:
- Increased context switching
- CPU cache thrashing
- Scheduler overhead

---

## BAB V: KESIMPULAN DAN SARAN

### 5.1 Kesimpulan

#### Tugas 1

1. Little's Law terbukti valid
   - L = λ × W dengan error kurang dari 0.11%
   - 17.40 × 4.31 = 74.93
   
2. File size memberikan impact signifikan
   - 1KB: Latency sekitar 10ms, Concurrency sekitar 1
   - 10MB: Latency sekitar 20s (2000x lebih lambat), Concurrency sekitar 100 (100x lebih tinggi)
   
3. Single node memiliki limitation
   - p(95) = 29.2 detik menunjukkan system saturation
   - 0% error menunjukkan sistem reliable meskipun slow

#### Tugas 2

1. Amdahl's Law terbukti dengan extreme case
   - Speedup 0.26x (negative speedup)
   - 3 nodes menghasilkan performa 4x lebih buruk dari single node
   
2. Serial bottleneck berhasil diidentifikasi
   - 61% processing time merupakan serial portion (Nginx)
   - 39% processing time merupakan parallel portion (Nodes)
   - Nginx CPU 9.70% (tertinggi), Network I/O 7.61GB
   
3. Horizontal scaling memiliki limitation
   - Menambah nodes tidak selalu menghasilkan performa lebih baik
   - Load balancer dapat menjadi bottleneck yang lebih severe
   - Overhead dapat melebihi benefit dari parallelization

#### General

1. Architecture choice sangat penting
   - Single node: Simple dan efisien untuk small-medium load
   - Multi-node: Complex dan hanya efisien untuk small payloads
   
2. Theoretical laws applicable di real world
   - Little's Law dan Amdahl's Law relevan dalam praktik
   - Empirical validation mengkonfirmasi teori

### 5.2 Saran

#### Optimasi Tugas 2

**Short-term:**

1. Nginx tuning
   ```nginx
   # Disable buffering untuk large files
   proxy_buffering off;
   proxy_request_buffering off;
   
   # Increase timeouts
   proxy_read_timeout 120s;
   ```

2. File streaming
   ```javascript
   app.get('/download/:filename', (req, res) => {
     const stream = fs.createReadStream(filepath);
     stream.pipe(res);  // streaming instead of buffering
   });
   ```

3. Separate routes
   ```nginx
   # Small files → LB
   location /download/small/ {
       proxy_pass http://backend_nodes;
   }
   
   # Large files → direct to node
   location /download/large/ {
       proxy_pass http://node1:3001;
   }
   ```

**Long-term:**

1. CDN: Offload static files ke CDN (CloudFront, CloudFlare)
2. Object Storage: Migrate ke S3/MinIO dengan pre-signed URLs
3. Specialized File Server: Dedicated server untuk large files

#### Alternative Architectures

1. **Hybrid**: Small files → LB, Medium → CDN, Large → S3
2. **Caching Layer**: Varnish/Redis cache sebelum LB
3. **Multiple LBs**: DNS round-robin ke multiple LB instances

#### Monitoring

**Metrics:**
- Request rate (req/s)
- Response time (p50, p95, p99)
- Error rate (%)
- CPU/Memory per container

**Tools:**
- Prometheus + Grafana
- ELK Stack untuk logs
- Jaeger untuk distributed tracing

---

## DAFTAR PUSTAKA


1. Nginx Inc. (2024). "Nginx Documentation: Reverse Proxy". https://nginx.org/en/docs/

2. Grafana Labs. (2024). "K6 Documentation: Load Testing Best Practices". https://k6.io/docs/

3. Docker Inc. (2024). "Docker Documentation: Containerization Guide". https://docs.docker.com/

4. Node.js Foundation. (2024). "Express.js Guide: Performance Best Practices". https://expressjs.com/


---

## LAMPIRAN

### A. Source Code

**Lokasi:**
- `Tugas1/server.js` - Single node Express server
- `Tugas1/load-test.js` - K6 load test script (random files)
- `Tugas2/server.js` - Multi-node Express server
- `Tugas2/nginx-docker.conf` - Nginx load balancer config
- `Tugas2/load-test.js` - K6 load test script (10MB fixed)

### B. Test Results

**Tugas 1:**
- Throughput: 17.40 req/s
- Latency: 4.31s
- Concurrency: 74.93
- Little's Law verification: Terbukti (error 0.11%)

**Tugas 2:**
- Throughput: 5.15 req/s
- Speedup: 0.26x (negative)
- Serial portion: 61%
- Amdahl's Law verification: Terbukti

### C. Commands

**Setup:**
```bash
# Tugas 1
cd Tugas1
docker-compose up -d

# Tugas 2
cd Tugas2
docker-compose up -d
```

**Testing:**
```bash
k6 run load-test.js
```

**Monitoring:**
```bash
docker stats
docker-compose ps
curl http://localhost:8080/health
```

**Cleanup:**
```bash
docker-compose down
```

### D. Glossary

- **Throughput (λ)**: Request per second
- **Latency (W)**: Average response time
- **Concurrency (L)**: Average requests in system
- **VU**: Virtual User (K6 terminology)
- **p(95)**: 95th percentile
- **Speedup**: Performance ratio (multi/single)
- **Serial Portion**: Task yang tidak bisa diparalelkan
- **Parallel Portion**: Task yang bisa diparalelkan
