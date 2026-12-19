import http from 'k6/http';
import { check, sleep } from 'k6';

// stages - aggressive
export const options = {
  stages: [
    { duration: '30s', target: 50 },
    { duration: '1m', target: 100 },
    { duration: '1m', target: 200 },
    { duration: '1m', target: 300 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<8000'],
    http_req_failed: ['rate<0.05'],
  },
};

export default function () {
  const url = `http://localhost:8080/download/10mb.txt`;
  
  const res = http.get(url);
  
  check(res, {
    'status is 200': (r) => r.status === 200,
    'response has body': (r) => r.body.length > 0,
    'served by node': (r) => r.headers['X-Served-By'] !== undefined,
  });
  
  sleep(0.3);
}

// Amdahl's Law calculation
export function handleSummary(data) {
  const throughput = data.metrics.http_reqs.values.rate;
  const avgDuration = data.metrics.http_req_duration.values.avg / 1000;
  
  const singleNodeThroughput = 20; // ganti sesuai hasil tugas1
  const speedup = throughput / singleNodeThroughput;
  const numNodes = 3;
  
  console.log('\n=== AMDAHL\'S LAW ANALYSIS ===');
  console.log(`Single Node Throughput: ${singleNodeThroughput} req/s`);
  console.log(`Multi-Node Throughput: ${throughput.toFixed(2)} req/s`);
  console.log(`Speedup: ${speedup.toFixed(2)}x`);
  console.log(`Number of Nodes: ${numNodes}`);
  console.log(`Theoretical Max (linear): ${numNodes}x`);
  console.log(`Actual Speedup: ${speedup.toFixed(2)}x`);
  console.log(`Efficiency: ${((speedup / numNodes) * 100).toFixed(2)}%`);
  console.log('\nAmdahl\'s Law: Speedup terbatas karena Nginx (serial bottleneck)');
  
  return {
    'stdout': JSON.stringify(data, null, 2),
  };
}
