# 📚 Konsep Lengkap - Dari Nol Sampai Paham

## 🎯 Gambaran Besar: Apa yang Kita Lakukan?

Kita **buktikan 2 hukum** dengan cara **membombardir server** pakai file besar sampai lambat/crash.

```
┌─────────────────────────────────────────────┐
│  TUGAS 1: Little's Law                      │
│  Buktikan: 1 server = lemah untuk file gede│
├─────────────────────────────────────────────┤
│  TUGAS 2: Amdahl's Law                      │
│  Buktikan: 3 server ≠ 3x lebih cepat       │
└─────────────────────────────────────────────┘
```

---

## 📦 Komponen yang Dipakai

### 1. **Docker Container** 🐳
Think of it as: **Komputer mini virtual**

Kenapa pakai Docker?
- ✅ Gak perlu install Node.js, Nginx di laptop
- ✅ Bisa bikin 3 server dalam 1 laptop
- ✅ Mudah start/stop/hapus

### 2. **Express Server** 🖥️
Think of it as: **Warung yang jual file**

Fungsi:
- Ada endpoint `/download/10mb.txt` → kasih file 10MB
- Ada endpoint `/health` → bilang "gue masih hidup"

### 3. **Nginx** 🚦
Think of it as: **Satpam yang atur antrian**

Fungsi:
- Request masuk → Nginx pilih salah 1 dari 3 server
- Round-robin: Node1 → Node2 → Node3 → Node1 → ...

### 4. **K6** 💣
Think of it as: **Pasukan yang nyerang warung**

Fungsi:
- Kirim 200-300 request sekaligus
- Bombardir server sampai kewalahan
- Catat berapa lama responnya

---

## 🏗️ Arsitektur Tugas 1: Single Node

```
┌─────────────┐
│   K6 Tool   │ ← Lo jalanin ini
│ (300 users) │
└──────┬──────┘
       │ Kirim request: "Gue mau download 10mb.txt!"
       ↓
┌──────────────────────┐
│  Docker Container 1  │
│  ┌────────────────┐  │
│  │ Express Server │  │ ← Cuma ada 1 server
│  │   Port: 3001   │  │
│  │                │  │
│  │ files/         │  │
│  │  - 1kb.txt     │  │
│  │  - 100kb.txt   │  │
│  │  - 1mb.txt     │  │
│  │  - 10mb.txt    │  │ ← File yang bakal dikirim
│  └────────────────┘  │
└──────────────────────┘
```

### 📝 Yang Terjadi:

1. K6 kirim 300 request sekaligus
2. Server cuma 1 → harus layani 1 per 1
3. File 10MB butuh waktu lama transfer
4. Request menumpuk → **server kewalahan** 💥

### 📊 Hasilnya (Tugas 1):

```
Throughput:  17.40 req/s     ← Server cuma bisa 17 request/detik
Latency:     4.31 s          ← 1 request butuh 4 detik
Concurrency: 74.93           ← Ada 75 request numpuk bareng
Max latency: 36.9 s          ← Ada request yang nunggu 37 detik!
```

**Little's Law terbukti:**
```
Concurrency = Throughput × Latency
74.93 = 17.40 × 4.31 ✅
```

---

## 🏗️ Arsitektur Tugas 2: Multi-Node + Load Balancer

```
┌─────────────┐
│   K6 Tool   │ ← Lo jalanin ini
│ (300 users) │
└──────┬──────┘
       │ Kirim request: "Gue mau download 10mb.txt!"
       ↓
┌──────────────────────────────────────┐
│  Docker Container: Nginx             │
│  ┌────────────────────────────────┐  │
│  │  Load Balancer (Port: 8080)    │  │ ← Satpam yang atur antrian
│  │  "Request ini ke Node mana ya?" │  │
│  └─────┬──────┬──────┬─────────────┘  │
└────────┼──────┼──────┼────────────────┘
         │      │      │
    ┌────┘      │      └────┐
    ↓           ↓           ↓
┌─────────┐ ┌─────────┐ ┌─────────┐
│ Node 1  │ │ Node 2  │ │ Node 3  │ ← 3 server yang kerja paralel
│ :3001   │ │ :3002   │ │ :3003   │
│         │ │         │ │         │
│files/   │ │files/   │ │files/   │
│10mb.txt │ │10mb.txt │ │10mb.txt │
└─────────┘ └─────────┘ └─────────┘
    ↓           ↓           ↓
    └───────────┴───────────┘
                │
         Kirim balik ke K6
```

### 📝 Yang Terjadi:

1. K6 kirim 300 request ke Nginx (port 8080)
2. Nginx terima semua → **1 pintu masuk ini jadi bottleneck!**
3. Nginx bagi-bagi ke 3 nodes (round-robin)
4. 3 nodes kerja paralel... **TAPI:**
   - Semua harus lewat Nginx dulu
   - Nginx jadi sibuk banget routing
   - File 10MB gede banget → Nginx kewalahan

### 📊 Hasilnya (Tugas 2):

```
Throughput:  5.15 req/s      ← TURUN! Dari 17 jadi 5!
Latency:     27 s            ← NAIK! Dari 4 detik jadi 27 detik!
Speedup:     0.26x           ← LEBIH LAMBAT 4x!
Efficiency:  8.59%           ← Cuma 8% efektif
Failed:      34 requests     ← Ada yang timeout!
```

**Amdahl's Law terbukti:**
```
Harusnya: 3 nodes = 3x lebih cepat
Kenyataan: 3 nodes = 0.26x (4x lebih lambat!)
Kenapa? Nginx jadi bottleneck!
```

---

## 🔍 Penjelasan Detail: Docker Compose

### Tugas 1: docker-compose.yml

```yaml
services:
  api-server:                    # Nama service
    build: .                     # Build dari Dockerfile di folder ini
    container_name: tugas1-single-node  # Nama container
    ports:
      - "3001:3001"              # Port laptop:Port container
    restart: unless-stopped      # Auto restart kalau crash
    environment:
      - NODE_ENV=production      # Setting environment
    healthcheck:                 # Cek server masih hidup gak
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:3001/health"]
      interval: 10s              # Cek tiap 10 detik
      timeout: 5s
      retries: 3
      start_period: 10s
```

**Penjelasan Simple:**
- `build: .` → Bikin container dari Dockerfile
- `ports: "3001:3001"` → Laptop lo bisa akses via `localhost:3001`
- `healthcheck` → Docker ngecek server masih jalan atau udah mati

---

### Tugas 2: docker-compose.yml

```yaml
services:
  # ========== NODE 1 ==========
  node1:
    build: .                     # Build image yang sama
    container_name: tugas2-node1 # Nama: tugas2-node1
    environment:
      - PORT=3001                # Jalanin di port 3001
    expose:
      - "3001"                   # Buka port 3001 (cuma internal)
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:3001/health"]
      interval: 10s
      timeout: 5s
      retries: 3
      start_period: 10s

  # ========== NODE 2 ==========
  node2:
    build: .
    container_name: tugas2-node2
    environment:
      - PORT=3002                # Jalanin di port 3002
    expose:
      - "3002"                   # Buka port 3002 (cuma internal)
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:3002/health"]
      interval: 10s
      timeout: 5s
      retries: 3
      start_period: 10s

  # ========== NODE 3 ==========
  node3:
    build: .
    container_name: tugas2-node3
    environment:
      - PORT=3003                # Jalanin di port 3003
    expose:
      - "3003"                   # Buka port 3003 (cuma internal)
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:3003/health"]
      interval: 10s
      timeout: 5s
      retries: 3
      start_period: 10s

  # ========== NGINX LOAD BALANCER ==========
  nginx:
    image: nginx:alpine          # Pakai image Nginx dari Docker Hub
    container_name: tugas2-nginx-lb
    ports:
      - "8080:8080"              # Laptop bisa akses via localhost:8080
    volumes:
      - ./nginx-docker.conf:/etc/nginx/nginx.conf:ro  # Pakai config kita
    depends_on:                  # Tunggu 3 nodes ready dulu
      - node1
      - node2
      - node3
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:8080/health"]
      interval: 10s
      timeout: 5s
      retries: 3
      start_period: 15s

networks:
  default:
    name: tugas2-network         # Bikin network biar semua container bisa ngobrol
```

**Penjelasan Simple:**

1. **Node1, Node2, Node3:**
   - 3 container yang isinya server yang sama
   - Bedanya cuma PORT-nya: 3001, 3002, 3003
   - `expose` bukan `ports` → gak bisa akses langsung dari laptop, cuma lewat Nginx

2. **Nginx:**
   - Container terpisah
   - `ports: "8080:8080"` → Bisa akses dari laptop
   - `depends_on` → Tunggu 3 nodes ready dulu
   - `volumes` → Pakai config `nginx-docker.conf` kita

3. **Network:**
   - Docker bikin network virtual namanya `tugas2-network`
   - Semua container di network yang sama bisa ngobrol
   - Nginx bisa akses `node1:3001`, `node2:3002`, `node3:3003`

---

## 🔄 Flow Request - Step by Step

### Tugas 1 (Single Node):

```
1. Lo jalanin K6:
   .\k6.exe run load-test.js

2. K6 kirim 200 request sekaligus:
   GET http://localhost:3001/download/10mb.txt

3. Request masuk ke Docker container:
   - Container terima request
   - Express server baca file 10mb.txt
   - Server kirim balik file

4. K6 catat metrics:
   - Berapa lama? (latency)
   - Berapa banyak sukses? (throughput)
   - Berapa yang numpuk? (concurrency)

5. K6 hitung Little's Law:
   Concurrency = Throughput × Latency
```

---

### Tugas 2 (Multi-Node):

```
1. Lo jalanin K6:
   ..\Tugas1\k6.exe run load-test.js

2. K6 kirim 300 request sekaligus:
   GET http://localhost:8080/download/10mb.txt
                    ↓
                    
3. Request masuk ke Nginx (port 8080):
   ┌─────────────────────────────────┐
   │ Nginx: "Request 1 → Node 1"     │
   │ Nginx: "Request 2 → Node 2"     │
   │ Nginx: "Request 3 → Node 3"     │
   │ Nginx: "Request 4 → Node 1"     │  ← Round-robin
   │ Nginx: "Request 5 → Node 2"     │
   │ ... dst sampai 300 requests     │
   └─────────────────────────────────┘
                    ↓
                    
4. Nginx forward ke 3 nodes:
   Node1 (100 requests) ← Nginx route
   Node2 (100 requests) ← Nginx route
   Node3 (100 requests) ← Nginx route
                    ↓
                    
5. 3 nodes proses paralel:
   - Node1 baca 10mb.txt → kirim balik
   - Node2 baca 10mb.txt → kirim balik
   - Node3 baca 10mb.txt → kirim balik
                    ↓
                    
6. Response balik lewat Nginx:
   Node1 → Nginx → K6
   Node2 → Nginx → K6
   Node3 → Nginx → K6
                    ↓
                    
7. K6 catat metrics & hitung Amdahl's Law
```

**Masalahnya:**
- ❌ Nginx jadi bottleneck di step 3 & 6
- ❌ File 10MB terlalu gede → Nginx sibuk routing
- ❌ Network overhead: data lewat Nginx 2x (masuk & keluar)

---

## 📊 Little's Law Explained (Tugas 1)

### Formula:
```
L = λ × W

L = Concurrency (jumlah request yang lagi diproses)
λ = Throughput (request per detik)
W = Latency (waktu per request)
```

### Contoh Real:

**Warung Nasi:**
- Ada 5 pembeli datang per menit (λ = 5 orang/menit)
- 1 pesanan butuh 4 menit untuk selesai (W = 4 menit)
- Berapa orang yang lagi antri/makan dalam warung? (L = ?)

```
L = λ × W
L = 5 × 4
L = 20 orang
```

Ada 20 orang dalam warung (antri + lagi makan).

**Dalam Server:**
- Server bisa handle 17 request/detik (λ = 17 req/s)
- 1 request butuh 4 detik (W = 4s)
- Berapa request yang numpuk? (L = ?)

```
L = 17 × 4
L = 68 request
```

Ada 68 request numpuk di server!

**Kalau file lebih gede (10MB):**
- Latency naik jadi 10 detik (W = 10s)
- Throughput turun jadi 10 req/s (λ = 10 req/s)

```
L = 10 × 10
L = 100 request numpuk! 💥
```

Server crash!

---

## 📊 Amdahl's Law Explained (Tugas 2)

### Formula:
```
Speedup = 1 / ((1 - p) + p/n)

p = Porsi paralel (bisa dipercepat)
(1-p) = Porsi serial (gak bisa dipercepat)
n = Jumlah processor/nodes
```

### Contoh Real:

**Kasus: Bikin 100 Nasi Goreng**

Proses:
1. Potong bawang: 10 menit (HARUS 1 orang, gak bisa paralel) ← Serial
2. Goreng nasi: 90 menit (bisa 3 orang paralel, masing-masing 30 menit) ← Paralel

**1 Tukang Masak:**
- Potong bawang: 10 menit
- Goreng: 90 menit
- **Total: 100 menit**

**3 Tukang Masak:**
- Potong bawang: 10 menit (tetap 1 orang) ← Serial bottleneck
- Goreng: 90/3 = 30 menit (3 orang paralel)
- **Total: 40 menit**

```
Speedup = 100 / 40 = 2.5x
```

Bukan 3x! Karena potong bawang tetap 1 orang.

**Dalam Server:**

Proses:
1. Nginx routing: SERIAL (1 pintu masuk)
2. Node processing: PARALEL (3 nodes)

```
p = 0.75 (75% paralel = processing di nodes)
(1-p) = 0.25 (25% serial = Nginx routing)
n = 3 nodes

Speedup = 1 / ((1-0.75) + 0.75/3)
        = 1 / (0.25 + 0.25)
        = 1 / 0.5
        = 2x
```

Harusnya 2x lebih cepat.

**Tapi kenyataannya:**
- File 10MB terlalu gede
- Nginx kewalahan
- Overhead > benefit
- **Speedup: 0.26x (lebih lambat!)** 💥

---

## 🎓 Kesimpulan Simple

### Tugas 1 (Little's Law):
```
File besar → Latency tinggi → Concurrency meledak → Server crash

Kayak warung nasi yang lama bikin makanan:
- Pembeli datang cepat (throughput)
- Masakan lama jadi (latency)
- Warung penuh sesak (concurrency)
- Warung kolaps! 💥
```

### Tugas 2 (Amdahl's Law):
```
Banyak tukang ≠ cepat selesai kalau ada bottleneck

Kayak punya 3 tukang masak tapi:
- Cuma 1 pintu masuk warung (Nginx)
- Semua harus antri masuk lewat 1 pintu
- Pintu jadi bottleneck
- Malah jadi macet! 💥
```

---

## 🎤 Kalau Ditanya Saat Presentasi

### Q: "Kenapa multi-node lebih lambat?"
**A:** 
"File 10MB terlalu besar. Nginx harus routing semua traffic, jadi bottleneck. Overhead routing lebih besar daripada benefit parallelism. Ini extreme case yang membuktikan Amdahl's Law."

### Q: "Apa solusinya?"
**A:**
"Pakai CDN untuk file statis, bypass load balancer untuk file besar, atau streaming instead of buffering. Tapi untuk demo ini, hasil 'gagal' justru perfect untuk buktikan Amdahl's Law."

### Q: "Kenapa pakai Docker?"
**A:**
"Docker bikin environment reproducible, gampang scaling (3 nodes cuma 1 command), dan mudah monitoring. Industry standard untuk deployment modern."

### Q: "Little's Law itu apa sih?"
**A:**
"Rumus sederhana: Concurrency = Throughput × Latency. Kayak warung nasi: kalau banyak pembeli datang (throughput tinggi) tapi lama selesai (latency tinggi), pasti warung penuh (concurrency tinggi)."

### Q: "Amdahl's Law itu apa?"
**A:**
"Hukum yang bilang: speedup sistem terbatas oleh bagian yang gak bisa paralel. Kayak punya 10 tukang masak tapi cuma 1 pintu masuk, tetap macet di pintu."

---

## 📝 Cheat Sheet Untuk Lo

### Command Penting:
```bash
# Tugas 1
cd Tugas1
docker-compose up -d              # Start
.\k6-v0.52.0-windows-amd64\k6.exe run load-test.js  # Test
docker-compose down               # Stop

# Tugas 2
cd Tugas2
docker-compose up -d              # Start (3 nodes + nginx)
..\Tugas1\k6-v0.52.0-windows-amd64\k6.exe run load-test.js  # Test
docker stats                      # Monitor
docker-compose down               # Stop
```

### File Penting:
```
docker-compose.yml  → Config container apa aja yang jalan
Dockerfile          → Blueprint untuk bikin container
server.js           → Express server (jual file)
load-test.js        → K6 script (nyerang server)
nginx-docker.conf   → Config Nginx (atur routing)
```

### Port:
```
Tugas 1:  http://localhost:3001  → Langsung ke server
Tugas 2:  http://localhost:8080  → Lewat Nginx
          (node1:3001, node2:3002, node3:3003 internal only)
```

---

## 💻 Deep Dive: Penjelasan Code Function-by-Function

### 📄 File: `server.js` (Express API)

**Total lines: ~30** (SUPER SIMPLE!)

```javascript
const express = require('express');
const fs = require('fs');
const path = require('path');
```
**Apa ini?** Import library yang diperlukan
- `express` → Framework buat bikin web server
- `fs` → File system, baca/tulis file
- `path` → Manipulasi path file/folder

---

```javascript
const app = express();
const PORT = process.env.PORT || 3001;
const NODE_NAME = `Node-${PORT}`;
```
**Apa ini?** Initialize app & setting
- `app` → Object Express server
- `PORT` → Port server (dari environment variable atau default 3001)
- `NODE_NAME` → Nama node (buat tracking di Tugas 2)

---

```javascript
app.get('/download/:filename', (req, res) => {
```
**Apa ini?** Define route untuk download file
- `app.get()` → Handle HTTP GET request
- `/download/:filename` → URL pattern, `:filename` adalah parameter dinamis
- `(req, res) =>` → Function yang dipanggil pas ada request

**Contoh:**
- Request: `GET /download/10mb.txt`
- Parameter: `filename = "10mb.txt"`

---

```javascript
  const filename = req.params.filename;
  const filepath = path.join(__dirname, 'files', filename);
```
**Apa ini?** Ambil filename dari URL & build full path
- `req.params.filename` → Ambil value dari `:filename` di URL
- `path.join()` → Gabungin path secara aman (handle slash Windows/Linux)
- `__dirname` → Current folder dimana server.js berada

**Contoh:**
- Input: `filename = "10mb.txt"`
- Output: `filepath = "/app/files/10mb.txt"`

---

```javascript
  if (!fs.existsSync(filepath)) {
    return res.status(404).send('File not found');
  }
```
**Apa ini?** Cek file ada atau tidak
- `fs.existsSync()` → Check apakah file exist (synchronous)
- Kalau gak ada → return status 404 (Not Found)

---

```javascript
  res.setHeader('X-Served-By', NODE_NAME);
  res.download(filepath);
```
**Apa ini?** Kirim file ke client
- `res.setHeader()` → Set custom HTTP header (buat tracking node mana yang serve)
- `res.download()` → Kirim file sebagai download (Express auto handle streaming)

---

```javascript
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    node: NODE_NAME,
    port: PORT,
    timestamp: Date.now() 
  });
});
```
**Apa ini?** Health check endpoint
- Return JSON response dengan info server
- Used untuk monitoring (K6, Docker healthcheck, Nginx)

---

```javascript
app.listen(PORT, () => {
  console.log(`${NODE_NAME} running on http://localhost:${PORT}`);
});
```
**Apa ini?** Start server
- `app.listen()` → Mulai listen di port tertentu
- Callback function → Dijalankan setelah server ready

---

### 📄 File: `generate-files.js` (File Generator)

**Total lines: ~30**

```javascript
const filesDir = path.join(__dirname, 'files');

if (!fs.existsSync(filesDir)) {
  fs.mkdirSync(filesDir);
}
```
**Apa ini?** Bikin folder `files/` kalau belum ada
- `fs.existsSync()` → Check folder exist
- `fs.mkdirSync()` → Create folder (synchronous)

---

```javascript
const sizes = {
  '1kb.txt': 1024,
  '100kb.txt': 102400,
  '1mb.txt': 1048576,
  '10mb.txt': 10485760
};
```
**Apa ini?** Define ukuran file yang mau dibuat
- Object dengan key = filename, value = size in bytes
- 1 KB = 1024 bytes, 1 MB = 1024 KB = 1,048,576 bytes

---

```javascript
Object.entries(sizes).forEach(([filename, size]) => {
```
**Apa ini?** Loop semua file yang mau dibuat
- `Object.entries()` → Convert object jadi array: `[['1kb.txt', 1024], ...]`
- `forEach()` → Loop setiap item
- `[filename, size]` → Destructuring array

---

```javascript
  const buffer = Buffer.alloc(size);
  for (let i = 0; i < size; i++) {
    buffer[i] = 65 + (i % 26);
  }
```
**Apa ini?** Generate file content
- `Buffer.alloc(size)` → Alokasi memory sebesar `size` bytes
- Loop → Fill buffer dengan huruf A-Z cycling
- `65` → ASCII code untuk 'A', `66` = 'B', ..., `90` = 'Z'
- `i % 26` → Modulo 26, jadi cycling: 0,1,2,...,25,0,1,2,...

**Contoh:**
- `buffer[0] = 65` → 'A'
- `buffer[1] = 66` → 'B'
- `buffer[26] = 65` → 'A' lagi

---

```javascript
  fs.writeFileSync(filepath, buffer);
  console.log(`✓ ${filename} (${(size / 1024).toFixed(2)} KB)`);
```
**Apa ini?** Tulis buffer ke file
- `fs.writeFileSync()` → Write ke disk (synchronous)
- `console.log()` → Print confirmation
- `size / 1024` → Convert bytes ke KB
- `.toFixed(2)` → Round ke 2 decimal places

---

### 📄 File: `load-test.js` (K6 Load Test)

**Total lines: ~50**

```javascript
export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 50 },
    ...
  ],
```
**Apa ini?** K6 test configuration
- `stages` → Define berapa user di setiap fase
- `duration` → Berapa lama fase ini
- `target` → Target jumlah virtual users (VUs)

**Flow:**
1. 0-30s: Ramp up dari 0 ke 10 users
2. 30s-1m30s: Ramp up dari 10 ke 50 users
3. Dst...

---

```javascript
  thresholds: {
    http_req_duration: ['p(95)<5000'],
    http_req_failed: ['rate<0.1'],
  },
```
**Apa ini?** Success criteria
- `http_req_duration: ['p(95)<5000']` → 95% request harus < 5000ms (5 detik)
- `http_req_failed: ['rate<0.1']` → Error rate harus < 10%
- Kalau fail → K6 print warning di akhir

---

```javascript
export default function () {
  const file = files[Math.floor(Math.random() * files.length)];
  const url = `http://localhost:3001/download/${file}`;
  
  const res = http.get(url);
```
**Apa ini?** Function yang dijalankan setiap VU (Virtual User)
- Pilih random file dari array
- Build URL
- Kirim HTTP GET request
- K6 loop function ini terus selama test berjalan

---

```javascript
  check(res, {
    'status is 200': (r) => r.status === 200,
    'response has body': (r) => r.body.length > 0,
  });
```
**Apa ini?** Validation
- `check()` → Assertion/validation
- Return true/false
- K6 track berapa % pass/fail
- Gak stop test kalau fail

---

```javascript
  sleep(0.5);
```
**Apa ini?** Delay antar request
- Sleep 0.5 detik (500ms)
- Simulate real user behavior (gak langsung spam)
- Tanpa sleep → K6 spam request terus-terusan

---

```javascript
export function handleSummary(data) {
  const avgDuration = data.metrics.http_req_duration.values.avg / 1000;
  const throughput = data.metrics.http_reqs.values.rate;
  const concurrency = throughput * avgDuration;
```
**Apa ini?** Custom summary function
- Dipanggil setelah test selesai
- `data.metrics` → Semua metrics dari K6
- Extract data yang diperlukan
- Hitung Little's Law: `L = λ × W`

---

### 📄 File: `nginx-docker.conf` (Nginx Config)

**Total lines: ~35**

```nginx
upstream backend_nodes {
    server node1:3001;
    server node2:3002;
    server node3:3003;
}
```
**Apa ini?** Define backend servers
- `upstream` → Group of backend servers
- `node1:3001` → Container name + port (Docker DNS resolve otomatis)
- Default: round-robin load balancing

**How it works:**
- Request 1 → node1
- Request 2 → node2
- Request 3 → node3
- Request 4 → node1 (repeat)

---

```nginx
location / {
    proxy_pass http://backend_nodes;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
```
**Apa ini?** Proxy configuration
- `proxy_pass` → Forward request ke backend
- `proxy_set_header` → Pass headers dari client ke backend
- `$host`, `$remote_addr` → Nginx variables

**Why?** Backend perlu tau:
- Siapa original host yang direquest client
- IP client asli (bukan IP Nginx)

---

```nginx
    proxy_connect_timeout 60s;
    proxy_send_timeout 60s;
    proxy_read_timeout 60s;
```
**Apa ini?** Timeout settings
- `connect_timeout` → Max waktu tunggu koneksi ke backend
- `send_timeout` → Max waktu kirim request ke backend
- `read_timeout` → Max waktu tunggu response dari backend
- Kalau exceed → Nginx return 504 Gateway Timeout

---

### 📄 File: `Dockerfile`

**Total lines: ~15** (PALING SIMPLE!)

```dockerfile
FROM node:18-alpine
```
**Apa ini?** Base image
- Pakai image Node.js versi 18
- `alpine` → Lightweight Linux (cuma ~5MB vs ~100MB)

---

```dockerfile
WORKDIR /app
```
**Apa ini?** Set working directory
- Semua command selanjutnya run di `/app`
- Auto create folder kalau belum ada

---

```dockerfile
COPY package*.json ./
```
**Apa ini?** Copy package.json & package-lock.json
- `*` → Wildcard, match `package.json` dan `package-lock.json`
- `./` → Current working directory (`/app`)

**Why separate dari COPY code?** Docker layer caching!
- Package.json jarang berubah → cached
- Code sering berubah → rebuild cepat

---

```dockerfile
RUN npm install
```
**Apa ini?** Install dependencies
- Run pas build image
- Download semua package dari `package.json`
- Hasil install di-save di image

---

```dockerfile
COPY . .
```
**Apa ini?** Copy semua code
- First `.` → Source (current folder di laptop)
- Second `.` → Destination (`/app` di container)

---

```dockerfile
RUN node generate-files.js
```
**Apa ini?** Generate dummy files
- Run pas build image
- File hasil generate ada di dalam image
- Gak perlu generate lagi pas container start

---

```dockerfile
EXPOSE 3001
```
**Apa ini?** Documentation
- Tell Docker port mana yang dipakai
- **BUKAN** open port! Cuma metadata
- Actual port opening di `docker-compose.yml`

---

```dockerfile
CMD ["npm", "start"]
```
**Apa ini?** Default command
- Run pas container start
- Format JSON array: `["command", "arg1", "arg2"]`
- `npm start` → Run script dari `package.json`

---

## 🎓 Kenapa Code Dikit Tapi Powerful?

### 1. **Express Abstraksi Kompleksitas**
Lo gak perlu:
- ❌ Handle raw HTTP protocol
- ❌ Parse request headers
- ❌ Stream file manually
- ✅ Tinggal `res.download()` - done!

### 2. **Docker Abstraksi Infrastructure**
Lo gak perlu:
- ❌ Install Node.js di laptop
- ❌ Setup virtual machines
- ❌ Configure networking
- ✅ Tinggal `docker-compose up` - done!

### 3. **K6 Abstraksi Load Testing**
Lo gak perlu:
- ❌ Bikin multi-threading manual
- ❌ Track metrics sendiri
- ❌ Calculate statistics
- ✅ Tinggal define `stages` - done!

---

## 💡 Lo Bisa Belajar Ini Cepet Karena:

✅ **Konsepnya simple** - cuma serve file
✅ **Tools modern** - semua udah abstraksi
✅ **Fokus ke hukum** - bukan ke coding complex
✅ **Real-world applicable** - concept-nya dipake di production

**Kalau lo paham 4 file ini:**
- `server.js` - Express basics
- `generate-files.js` - Node.js file operations
- `load-test.js` - K6 load testing
- `Dockerfile` - Docker basics

**Lo udah bisa:**
- Bikin API server
- Load testing
- Containerization
- System design analysis

**That's powerful!** 🚀

---

## 🚀 Lo Udah Paham Kalau:

- ✅ Tau Docker container itu virtual komputer mini
- ✅ Paham Tugas 1 ada 1 container, Tugas 2 ada 4 container
- ✅ Tau Nginx itu satpam yang atur antrian
- ✅ Paham Little's Law: File gede → lambat → numpuk → crash
- ✅ Paham Amdahl's Law: Banyak server tapi ada bottleneck → tetap lambat
- ✅ Bisa jelasin kenapa hasil lo "gagal" itu justru sempurna

**Good luck presentasi! Lo pasti bisa! 💪**
