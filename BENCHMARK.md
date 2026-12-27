# 📊 Router Benchmark Report

> Generated: Sun, 27 Dec 2026 14:11:42 GMT

The following benchmarks compare Reminist against other high-performance routers like Memoirist, Rou3, and Radix-Way.

> Lower latency is better. Higher throughput is better.

### Route Addition Test

This test measures the performance of adding a large set of routes to the router instance.

| Task Name | Latency avg (ns) | Throughput avg (ops/s) |
| :--- | :--- | :--- |
| Memoirist: Route Addition Test | 3342.52 | 349,936 |
| **Reminist: Route Addition Test** | **11039.07** | **109,390** |
| Rou3: Route Addition Test | 12741.97 | 92,110 |
| Radix-way: Route Addition Test | 14169.13 | 80,248 |


### Find Test (Static)

This test measures lookup performance for static routes.

| Task Name | Latency avg (ns) | Throughput avg (ops/s) |
| :--- | :--- | :--- |
| Radix-way: Find (Static) | 38.38 | 27,058,359 |
| Rou3: Find (Static) | 46.04 | 22,656,906 |
| **Reminist: Find (Static)** | **83.92** | **13,510,980** |
| Memoirist: Find (Static) | 84.32 | 12,546,221 |


### Find Test (Dynamic & Wildcard)

This test measures lookup performance for routes with dynamic parameters or wildcards.

| Task Name | Latency avg (ns) | Throughput avg (ops/s) |
| :--- | :--- | :--- |
| Memoirist: Find (Dynamic & Wildcard) | 110.67 | 10,048,587 |
| **Reminist: Find (Dynamic & Wildcard)** | **111.92** | **10,022,212** |
| Rou3: Find (Dynamic & Wildcard) | 117.29 | 9,561,754 |
| Radix-way: Find (Dynamic & Wildcard) | 132.67 | 8,241,653 |


### Find Test (Distinct Paths)

This test looks up a different path on every call, as real traffic on `/event/:id/comments` does, so nothing remembered from an earlier call can help.

| Task Name | Latency avg (ns) | Throughput avg (ops/s) |
| :--- | :--- | :--- |
| **Reminist: Find (Distinct Paths)** | **212.98** | **6,067,741** |
| Memoirist: Find (Distinct Paths) | 202.88 | 6,054,863 |
| Radix-way: Find (Distinct Paths) | 254.65 | 4,907,504 |
| Rou3: Find (Distinct Paths) | 506.71 | 2,459,917 |


### Find Test (Non-Existent)

This test measures performance when searching for a route that does not exist.

| Task Name | Latency avg (ns) | Throughput avg (ops/s) |
| :--- | :--- | :--- |
| Radix-way: Find (Non-Existent) | 59.16 | 19,572,873 |
| Memoirist: Find (Non-Existent) | 66.89 | 16,811,230 |
| **Reminist: Find (Non-Existent)** | **68.52** | **16,060,585** |
| Rou3: Find (Non-Existent) | 146.17 | 8,686,555 |


#### Analysis

The following observations are based on the latest benchmark run:

  * **Route Addition**: Memoirist shows leading performance in route registration.
  * **Static Routes**: For static routes, Radix-way leads with the lowest latency and highest throughput.
  * **Dynamic & Wildcard Routes**: Memoirist is the fastest and most efficient for complex routing patterns.
  * **Distinct Paths**: Reminist is the fastest when every lookup uses a new path.
  * **Non-Existent Routes**: Radix-way is the quickest at handling invalid or unmatched paths.

> Compare the results in the tables above for exact latency differences.
