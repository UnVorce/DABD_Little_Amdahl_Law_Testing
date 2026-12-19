# PPT Outline - Load Testing: Little's Law & Amdahl's Law

## Slide Structure (10-12 slides, ~10 menit presentasi)

---

### Slide 1: Title
**Load Testing Demo**
**Demonstrasi Little's Law & Amdahl's Law**

Nama: [Muhammad Darell Hylmi]
Kelas: [A]
Mata Kuliah: Desain Aplikasi

---

### Slide 2: Agenda
**What We'll Cover:**
1. ✅ Setup & Architecture
2. ✅ Tugas 1: Little's Law
3. ✅ Tugas 2: Amdahl's Law
4. ✅ Results & Analysis
5. ✅ Conclusions

---

### Slide 3: Tech Stack
**Tools & Technologies:**

| Component | Technology |
|-----------|-----------|
| API Server | Node.js + Express |
| Load Balancer | Nginx |
| Containerization | Docker + Docker Compose |
| Load Testing | K6 |
| Test Files | 1KB, 100KB, 1MB, 10MB |

**Why Docker?**
- Reproducible environment
- Easy scaling (3 nodes in seconds)
- Resource monitoring

---

### Slide 4: Tugas 1 - Architecture
**Little's Law: Single Node Architecture**

```
[K6 Load Testing Tool]
         ↓
[Single Node Server :3001]
         ↓
[File: 1KB → 100KB → 1MB → 10MB]
```

**Goal:** Prove `L = λ × W`
- L (Concurrency)
- λ (Throughput) 
- W (Latency)

---

### Slide 5: Tugas 1 - Test Results
**Little's Law Validation**

| Metric | Value |
|--------|-------|
| Throughput (λ) | 17.40 req/s |
| Avg Latency (W) | 4.31 s |
| **Concurrency (L)** | **74.93** |
| Max Latency | 36.9 s |
| Failed Requests | 0 (but slow!) |

**Formula Verification:**
```
L = λ × W
74.93 = 17.40 × 4.31 ✅
```

**Screenshot:** K6 output showing metrics

---

### Slide 6: Tugas 1 - Analysis
**Key Findings:**

📈 **File Size Impact:**
- 1KB: Fast ✅
- 100KB: OK ✅
- 1MB: Slower ⚠️
- 10MB: Very Slow ❌

📊 **Little's Law Proven:**
- Larger files → Higher latency
- Higher latency → More concurrent requests
- System saturated at high concurrency

⚠️ **Threshold Exceeded:**
- 95% of requests > 5 seconds
- Single node cannot scale

---

### Slide 7: Tugas 2 - Architecture
**Amdahl's Law: Multi-Node + Load Balancer**

```
[K6 Load Testing Tool]
         ↓
[Nginx Load Balancer :8080] ← Serial Bottleneck
         ↓
    ┌────┼────┐
    ↓    ↓    ↓
[Node-1][Node-2][Node-3]
 :3001   :3002   :3003
```

**Goal:** Prove speedup is limited by serial portion (Nginx)

**Formula:**
```
Speedup = 1 / ((1-p) + p/n)
```

---

### Slide 8: Tugas 2 - Test Results
**Amdahl's Law: The Unexpected Result**

| Metric | Single Node | Multi-Node (3x) | Expected |
|--------|-------------|-----------------|----------|
| Throughput | 17.40 req/s | **5.15 req/s** | ~52 req/s |
| Avg Latency | 4.31 s | **27 s** | ~1.4 s |
| Speedup | 1.0x | **0.26x** | 3.0x |
| Efficiency | 100% | **8.59%** | 100% |
| Failed Requests | 0 | 34 | 0 |

**🔴 Multi-node is 4x SLOWER!**

**Screenshot:** K6 output + Docker stats

---

### Slide 9: Tugas 2 - Why Multi-Node Failed?
**Root Cause Analysis:**

🔴 **Serial Bottleneck (Nginx):**
- CPU: 9.70% (highest)
- All traffic routed through 1 gateway
- Network saturation: 7.6GB transferred

🔴 **10MB File Size:**
- Too large for efficient load balancing
- Transfer overhead > parallel benefit

🔴 **Coordination Overhead:**
- Routing decision time
- Connection pooling limits
- Network latency between containers

**Screenshot:** Docker stats showing Nginx bottleneck

---

### Slide 10: Amdahl's Law Visualization
**Diminishing Returns**

```
Speedup Chart:
          │
    3.0x  ├─────────────────── Theoretical (Linear)
          │                  /
    2.5x  │               /
          │            /    
    2.0x  │         /──────── Amdahl's Law (p=0.75)
          │       /
    1.0x  ├────●
          │
    0.26x ├─●  ← Our Result (Extreme case!)
          │
          └─────────────────────────
            1     2     3    Nodes
```

**Key Insight:**
- With large files + high load: overhead > benefit
- Serial bottleneck (Nginx) dominates performance
- Adding more nodes can make things worse!

---

### Slide 11: Conclusions
**What We Proved:**

✅ **Little's Law (Tugas 1):**
- File size directly impacts latency
- High latency causes concurrency explosion
- Single node has hard limits
- Formula verified: L = λ × W

✅ **Amdahl's Law (Tugas 2):**
- Speedup is limited by serial portion
- 3 nodes ≠ 3x faster (got 0.26x!)
- Nginx bottleneck dominates with large files
- Overhead can exceed parallelism benefits

🎯 **Real-World Lesson:**
- More servers ≠ better performance
- Architecture matters more than raw resources
- Bottlenecks must be identified and eliminated

---

### Slide 12: Recommendations & Q&A
**How to Improve Performance?**

💡 **For File Serving:**
1. Use CDN (CloudFront, CloudFlare)
2. Object storage (S3, MinIO)
3. Caching layer (Redis, Varnish)
4. Stream files instead of buffering
5. Multiple load balancers
6. Direct node access for large files

💡 **For This System:**
- Bypass Nginx for large files
- Add caching
- Use connection pooling
- Optimize Nginx config (buffer sizes)

---

**Questions?**

---

## 📸 Required Screenshots

1. ✅ **Tugas 1 K6 Output** - showing Little's Law calculation
2. ✅ **Tugas 2 K6 Output** - showing 0.26x speedup
3. ✅ **Docker Stats** - showing Nginx bottleneck (9.70% CPU, high traffic)
4. ✅ **Architecture Diagrams** - simple boxes & arrows
5. 📊 **Optional:** Table comparing results side-by-side

---

## 🎤 Presentation Tips

### Opening (1 menit):
"Hari ini saya akan demo load testing untuk membuktikan 2 hukum fundamental: Little's Law dan Amdahl's Law. Yang menarik, hasilnya menunjukkan bahwa menambah server justru bisa membuat sistem lebih lambat."

### Middle (7 menit):
- Slide 3-10: Jelaskan architecture, test, results
- Focus di hasil Tugas 2 yang "gagal" - ini justru bukti terbaik!

### Closing (2 menit):
"Jadi kesimpulannya, scaling bukan sekedar menambah server. Bottleneck harus diidentifikasi dulu. Dalam kasus ini, Nginx jadi bottleneck yang sangat dominan dengan file besar."

---

## 💡 Talking Points

### Kalau Ditanya: "Kenapa Multi-node Lebih Lambat?"
**Jawab:**
1. Nginx bottleneck - semua request lewat 1 pintu
2. File 10MB terlalu besar - overhead routing > benefit
3. Network saturation - 7.6GB data lewat Nginx
4. Ini extreme case yang membuktikan Amdahl's Law

### Kalau Ditanya: "Solusinya?"
**Jawab:**
1. CDN untuk file statis
2. Direct node access bypass LB
3. Caching layer
4. Streaming instead of buffering
5. Multiple load balancers

### Kalau Ditanya: "Kenapa Pakai Docker?"
**Jawab:**
1. Reproducible - jalan di mana aja
2. Easy scaling - 1 command untuk 3 nodes
3. Resource monitoring built-in
4. Industry standard

---

## 🎨 Design Tips

- **Keep it simple** - white background, minimal text
- **Use icons** - 🚀 ✅ ❌ 📊 untuk visual appeal
- **Highlight numbers** - bold & large untuk metrics penting
- **Color code:**
  - Green ✅ untuk success
  - Red ❌ untuk failures/bottlenecks
  - Yellow ⚠️ untuk warnings
- **Diagrams:** Simple boxes & arrows, no fancy stuff

---

Good luck with your presentation! 🚀
