import http from 'k6/http';
import { check, sleep } from 'k6';

// stages - naik bertahap
export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 50 },
    { duration: '1m', target: 100 },
    { duration: '1m', target: 200 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<5000'],
    http_req_failed: ['rate<0.1'],
  },
};

const files = ['1kb.txt', '100kb.txt', '1mb.txt', '10mb.txt'];

export default function () {
  const file = files[Math.floor(Math.random() * files.length)];
  const url = `http://localhost:3001/download/${file}`;
  
  const res = http.get(url);
  
  check(res, {
    'status is 200': (r) => r.status === 200,
    'response has body': (r) => r.body.length > 0,
  });
  
  sleep(0.5);
}

// Little's Law calculation
export function handleSummary(data) {
  const avgDuration = data.metrics.http_req_duration.values.avg / 1000;
  const throughput = data.metrics.http_reqs.values.rate;
  const concurrency = throughput * avgDuration;
  
  console.log('\n=== LITTLE\'S LAW ANALYSIS ===');
  console.log(`Throughput (λ): ${throughput.toFixed(2)} req/s`);
  console.log(`Avg Latency (W): ${avgDuration.toFixed(2)} s`);
  console.log(`Concurrency (L): ${concurrency.toFixed(2)}`);
  console.log(`Formula: L = λ × W`);
  console.log(`Verification: ${concurrency.toFixed(2)} = ${throughput.toFixed(2)} × ${avgDuration.toFixed(2)}`);
  
  return {
    'stdout': JSON.stringify(data, null, 2),
  };
}
