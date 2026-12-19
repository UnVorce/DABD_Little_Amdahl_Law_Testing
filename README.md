# Load Testing Project - Little's Law & Amdahl's Law

Demonstrasi dua hukum fundamental dalam sistem terdistribusi.

## 📋 Tugas

### Tugas 1: Little's Law (Single Node)
Membuktikan `L = λ × W` dengan membombardir 1 server menggunakan file berukuran besar hingga crash.

### Tugas 2: Amdahl's Law (Multi-Node + Load Balancer)
Membuktikan speedup terbatas karena serial bottleneck (Nginx) meskipun ada 3 nodes.

## 🚀 Prerequisites

**Docker Desktop** - Install dari https://www.docker.com/products/docker-desktop/

**Testing Tool** (pilih salah satu):
- K6: https://k6.io/docs/get-started/installation/
- Apache Benchmark: Sudah include di Apache/XAMPP

## 📁 Project Structure

```
1/
├── Tugas1/              # Single Node
│   ├── server.js
│   ├── load-test.js
│   ├── docker-compose.yml
│   └── README.md
│
└── Tugas2/              # Multi-Node + Load Balancer
    ├── server.js
    ├── nginx-docker.conf
    ├── load-test.js
    ├── docker-compose.yml
    └── README.md
```

## ⚡ Quick Start

### Tugas 1
```bash
cd Tugas1
docker-compose up -d
k6 run load-test.js
docker-compose down
```

### Tugas 2
```bash
cd Tugas2
docker-compose up -d
k6 run load-test.js
docker stats
docker-compose down
```

## 📊 What To Observe

### Tugas 1: Little's Law
- File 1KB → Fast ✅
- File 10MB → **Crash/Slow** ❌
- Buktikan: **Concurrency = Throughput × Latency**

### Tugas 2: Amdahl's Law
- Single node: ~10 req/s
- Multi-node (3x): ~25 req/s
- Speedup: **2.5x bukan 3x!** (Nginx bottleneck)

## 🔧 Common Commands

```bash
# Start
docker-compose up -d

# Check status
docker-compose ps
docker stats

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

## ⚠️ Troubleshooting

### Error: "unable to connect to docker API" atau "pipe/dockerDesktopLinuxEngine"

**Solution:** Docker Desktop belum running!

1. **Start Docker Desktop** dari Start Menu
2. Tunggu sampai status indicator di system tray jadi **hijau** (running)
3. Verify dengan: `docker --version`
4. Try again: `docker-compose up -d`

### Error: Port already in use

```bash
# Windows - cari & kill process
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

### Error: Build fails

```bash
# Clean & rebuild
docker-compose down
docker system prune -f
docker-compose up -d --build
```

## 📝 For Your Report

Capture these:
1. **Screenshots** - Test results (K6/AB output)
2. **Tables** - Throughput, latency, concurrency comparison
3. **Docker stats** - Resource usage
4. **Conclusion** - Why single node fails, why 3 nodes ≠ 3x speedup

## 💡 Key Takeaways

**Little's Law (Tugas 1)**:
- File besar = latency tinggi
- Latency tinggi = concurrency meledak
- Concurrency meledak = server crash
- Single node **tidak scalable**

**Amdahl's Law (Tugas 2)**:
- Multi-node **lebih baik** tapi tidak linear
- Nginx = **serial bottleneck**
- 3 nodes hanya menghasilkan ~2.5x speedup
- Ada **batas maksimal** scaling

---

Good luck! 🚀
