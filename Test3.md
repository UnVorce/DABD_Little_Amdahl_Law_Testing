# VIDEO SCRIPT (5 MENIT)
## DEMO LOAD TESTING - LITTLE'S LAW & AMDAHL'S LAW

---

## 🎬 TIMELINE

| Time | Section | Duration |
|------|---------|----------|
| 0:00-0:30 | Intro | 30s |
| 0:30-1:30 | Overview & Architecture | 1m |
| 1:30-3:00 | Live Demo (Tugas 2) | 1m 30s |
| 3:00-4:30 | Results Analysis | 1m 30s |
| 4:30-5:00 | Conclusion | 30s |

---

## 📝 FULL SCRIPT

### 0:00-0:30 | INTRO (30s)

**[Screen: Title slide atau desktop]**

> "Hai, nama gue Darell. Ini demo tugas Load Testing untuk membuktikan dua hukum fundamental: Little's Law dan Amdahl's Law.
> 
> Little's Law itu L = lambda times W - hubungan antara concurrency, throughput, dan latency.
> 
> Amdahl's Law itu tentang limitation dari horizontal scaling - kenapa adding more servers tidak selalu bikin sistem lebih cepat.
> 
> Gue bakal demo Tugas 2 yang nunjukin case extreme dimana 3-node cluster itu actually LEBIH LAMBAT dari single node."

---

### 0:30-1:30 | OVERVIEW & ARCHITECTURE (1m)

**[Screen: Buka VSCode atau show diagram]**

> "Oke, quick overview arsitektur yang gue pakai.
> 
> **[Tunjuk folder struktur]**
> 
> Gue punya 2 tugas:
> - Tugas 1: Single node Express server, file random 1KB sampai 10MB
> - Tugas 2: 3-node cluster dengan Nginx load balancer, fixed 10MB file
> 
> **[Buka docker-compose.yml Tugas2]**
> 
> Di Tugas 2 ini gue pakai 4 containers:
> - 1 Nginx load balancer di port 8080
> - 3 backend nodes: Node1, Node2, Node3 di port 3001, 3002, 3003
> 
> Nginx pakai round-robin algorithm - jadi request 1 ke Node1, request 2 ke Node2, request 3 ke Node3, terus repeat.
> 
> **[Buka nginx-docker.conf - highlight upstream]**
> 
> Ini config Nginx - lihat, ada upstream backend_nodes dengan 3 servers.
> 
> **[Buka load-test.js Tugas2]**
> 
> Load test pakai K6 dengan 300 concurrent virtual users, target ke file 10MB. Stages-nya dari 50 VUs ramp up sampai 300 VUs di peak, total 4 menit."

---

### 1:30-3:00 | LIVE DEMO (1m 30s)

**[Screen: Terminal]**

> "Oke, let's run this.
> 
> **[Ketik: cd Tugas2]**
> 
> Pertama, gue start semua containers.
> 
> **[Ketik: docker-compose up -d]**
> 
> **[Tunggu sebentar]**
> 
> Done. Check semua running.
> 
> **[Ketik: docker-compose ps]**
> 
> Good - 4 containers running: nginx-lb, node1, node2, node3.
> 
> **[Split terminal atau buka terminal baru]**
> 
> Di terminal kedua gue bakal monitor resource usage real-time pakai docker stats.
> 
> **[Terminal 2: docker stats]**
> 
> Lihat CPU dan network I/O tiap container.
> 
> **[Kembali ke Terminal 1]**
> 
> Sekarang run load test.
> 
> **[Ketik: ..\Tugas1\k6-v0.52.0-windows-amd64\k6.exe run load-test.js]**
> 
> **[K6 mulai running]**
> 
> Oke, K6 sekarang nge-generate 300 concurrent users hitting server dengan file 10MB.
> 
> **[Pindah ke Terminal 2 - tunjuk docker stats]**
> 
> Perhatikan di sini - Nginx CPU usage naik, network I/O juga naik significant. Node-node juga kerja tapi Nginx paling tinggi.
> 
> **[Wait sambil ngomong]**
> 
> Ini yang interesting - meskipun gue punya 3 backend nodes, tapi semua traffic harus lewat Nginx dulu. Jadi Nginx jadi bottleneck.
> 
> **[K6 selesai - show summary]**
> 
> Done. Sekarang lihat hasilnya."

---

### 3:00-4:30 | RESULTS ANALYSIS (1m 30s)

**[Screen: K6 output atau pindah ke notepad/browser dengan results]**

> "Oke, ini hasil yang menarik.
> 
> **[Highlight metrics]**
> 
> Throughput: 5.15 request per second.
> Average latency: 27 detik.
> 
> Sekarang compare dengan Tugas 1 - single node:
> - Single node: 17.40 req/s
> - Multi-node: 5.15 req/s
> 
> Speedup = 5.15 dibagi 17.40 = 0.26x
> 
> Artinya multi-node itu 4 kali LEBIH LAMBAT dari single node!
> 
> **[Show docker stats results atau screenshot]**
> 
> Dari docker stats tadi, lihat:
> - Nginx CPU: 9.70% - paling tinggi
> - Nginx network I/O: 7.61GB received, 7.14GB sent
> - Nodes cuma 5-6% CPU
> 
> **[Jelaskan]**
> 
> Kenapa ini terjadi? Karena data flow-nya:
> 
> Client → Nginx → Node → Nginx → Client
> 
> File 10MB harus lewat Nginx DUA KALI:
> 1. Incoming: client ke Nginx
> 2. Outgoing: node ke Nginx terus ke client
> 
> Jadi Nginx handle 20MB per request, sementara node cuma 10MB.
> 
> **[Apply Amdahl's Law]**
> 
> Kalau gue breakdown dengan Amdahl's Law:
> - Serial portion (Nginx): 61% dari total processing time
> - Parallel portion (Nodes): 39%
> 
> Rumus Amdahl: Speedup = 1 dibagi ((1 minus p) plus (p dibagi n))
> 
> Dengan p = 0.39 dan n = 3:
> Speedup theoretical = 1.35x
> 
> Tapi actual speedup gue cuma 0.26x - jauh lebih buruk karena overhead dari networking, buffering, dan memory contention.
> 
> Ini perfect example extreme case dari Amdahl's Law - ketika overhead melebihi benefit, adding nodes malah bikin performa worse."

---

### 4:30-5:00 | CONCLUSION (30s)

**[Screen: Kembali ke desktop atau summary slide]**

> "Jadi conclusion-nya:
> 
> **1. Little's Law terbukti** - di Tugas 1, L equals lambda times W dengan error cuma 0.11%.
> 
> **2. Amdahl's Law terbukti** - di Tugas 2, multi-node dengan serial bottleneck bisa LEBIH LAMBAT dari single node.
> 
> **3. Key lesson**: Horizontal scaling bukan solusi universal. Kalau ada serial bottleneck yang dominan - seperti load balancer untuk large files - adding nodes malah counterproductive.
> 
> **[Optional: cleanup]**
> 
> Terakhir, cleanup:
> 
> **[Ketik: docker-compose down]**
> 
> Done. Thanks!"

**[End screen]**

---

## 🎯 TIPS RECORDING

### Preparation
- [ ] Clear desktop (tutup app yang gak perlu)
- [ ] Zoom terminal font (biar keliatan jelas)
- [ ] Browser dengan results screenshot ready (backup kalau K6 error)
- [ ] Practice 1-2x dulu biar smooth

### During Recording
- [ ] **Speak clearly, gak terburu-buru**
- [ ] **Pause 1-2 detik** setiap ganti screen/terminal
- [ ] **Highlight/circle** important metrics pakai mouse
- [ ] **Slow down** pas jelasin formula

### If K6 Takes Too Long
> "While ini running, let me explain apa yang terjadi di background..."
> 
> Atau potong video, tambahin text overlay "4 minutes later" terus langsung ke results.

### Backup Plan
Kalau demo gagal:
1. Pause recording
2. Show screenshot/previous results
3. Continue explanation

---

## 📊 KEY NUMBERS TO MEMORIZE

| Metric | Tugas 1 | Tugas 2 |
|--------|---------|---------|
| Throughput | **17.40** req/s | **5.15** req/s |
| Latency | **4.31** s | **27** s |
| Speedup | - | **0.26x** |
| Nginx CPU | - | **9.70%** |
| Serial % | - | **61%** |

**Formula:**
- Little's Law: **L = λ × W**
- Amdahl's Law: **Speedup = 1 / ((1-p) + p/n)**

---

## 🎬 ALTERNATIVE: SUPER QUICK VERSION (3 MIN)

Kalau mau lebih cepat:

**0:00-0:20** - Intro (skip detail, langsung "Demo Tugas 2 - 3 nodes lebih lambat dari 1 node")  
**0:20-0:50** - Show architecture (cuma highlight docker-compose)  
**0:50-2:00** - Demo (langsung run, minimize waiting)  
**2:00-2:50** - Results (fokus ke speedup 0.26x dan Nginx bottleneck)  
**2:50-3:00** - Conclusion (1 sentence)

---

## 📌 OPENING ALTERNATIVES

**Casual:**
> "Yo, gue Darell. Ini demo load testing yang counterintuitive - 3 servers lebih lambat dari 1 server. Let's see why."

**Formal:**
> "Selamat pagi/siang. Demo kali ini membahas Little's Law dan Amdahl's Law menggunakan containerized architecture dengan Docker."

**Confident:**
> "Gue bakal prove kenapa horizontal scaling bukan always the answer. Watch this."

---

## 🎥 VISUAL FLOW

```
Desktop
  ↓
VSCode (show structure)
  ↓
docker-compose.yml (show 4 containers)
  ↓
nginx-docker.conf (show upstream)
  ↓
Terminal split screen:
  - Left: docker-compose up → K6 run
  - Right: docker stats (monitoring)
  ↓
K6 results (highlight metrics)
  ↓
Compare with Tugas 1 results
  ↓
Explain Amdahl's Law
  ↓
Conclusion → docker-compose down
```

---

**GOOD LUCK! 🚀**
