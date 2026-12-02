# 📊 Router Benchmark Report

> Generated: Wed, 02 Dec 2026 18:21:45 GMT

The following benchmarks compare Reminist against other high-performance routers like Memoirist, Rou3, and Radix-Way.

> Lower latency is better. Higher throughput is better.

### Route Addition Test

This test measures the performance of adding a large set of routes to the router instance.

| Task Name | Latency avg (ns) | Throughput avg (ops/s) |
| :--- | :--- | :--- |
| **Reminist: Route Addition Test** | **5424.89** | **216,529** |
| Memoirist: Route Addition Test | 6937.52 | 163,772 |
| Rou3: Route Addition Test | 12539.99 | 88,918 |
| Radix-way: Route Addition Test | 12456.75 | 87,978 |


### Find Test (Static)

This test measures lookup performance for static routes.

| Task Name | Latency avg (ns) | Throughput avg (ops/s) |
| :--- | :--- | :--- |
| Radix-way: Find (Static) | 38.10 | 27,134,687 |
| Rou3: Find (Static) | 40.24 | 25,609,071 |
| **Reminist: Find (Static)** | **57.38** | **22,504,239** |
| Memoirist: Find (Static) | 96.86 | 12,233,292 |


### Find Test (Dynamic & Wildcard)

This test measures lookup performance for routes with dynamic parameters or wildcards.

| Task Name | Latency avg (ns) | Throughput avg (ops/s) |
| :--- | :--- | :--- |
| Memoirist: Find (Dynamic & Wildcard) | 90.18 | 11,823,938 |
| Rou3: Find (Dynamic & Wildcard) | 111.66 | 10,179,537 |
| Radix-way: Find (Dynamic & Wildcard) | 116.81 | 9,712,759 |
| **Reminist: Find (Dynamic & Wildcard)** | **216.22** | **5,296,790** |


### Find Test (Distinct Paths)

This test looks up a different path on every call, as real traffic on `/event/:id/comments` does, so nothing remembered from an earlier call can help.

| Task Name | Latency avg (ns) | Throughput avg (ops/s) |
| :--- | :--- | :--- |
| Memoirist: Find (Distinct Paths) | 174.53 | 7,243,506 |
| Radix-way: Find (Distinct Paths) | 240.24 | 5,637,200 |
| **Reminist: Find (Distinct Paths)** | **401.28** | **3,267,192** |
| Rou3: Find (Distinct Paths) | 470.73 | 2,685,215 |


### Find Test (Non-Existent)

This test measures performance when searching for a route that does not exist.

| Task Name | Latency avg (ns) | Throughput avg (ops/s) |
| :--- | :--- | :--- |
| Radix-way: Find (Non-Existent) | 61.33 | 18,507,101 |
| Memoirist: Find (Non-Existent) | 58.96 | 17,239,564 |
| Rou3: Find (Non-Existent) | 110.43 | 9,963,925 |
| **Reminist: Find (Non-Existent)** | **140.23** | **8,670,974** |


#### Analysis

The following observations are based on the latest benchmark run:

  * **Route Addition**: Reminist shows leading performance in route registration.
  * **Static Routes**: For static routes, Radix-way leads with the lowest latency and highest throughput.
  * **Dynamic & Wildcard Routes**: Memoirist is the fastest and most efficient for complex routing patterns.
  * **Distinct Paths**: Memoirist is the fastest when every lookup uses a new path.
  * **Non-Existent Routes**: Radix-way is the quickest at handling invalid or unmatched paths.

> Compare the results in the tables above for exact latency differences.
