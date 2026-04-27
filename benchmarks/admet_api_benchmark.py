"""
ADMET API throughput benchmark.

Measures wall-clock time for the HF Space /predict endpoint to process
different numbers of molecules. The app dispatches in batches of 10 SMILES;
we replicate that pattern exactly.

Usage:
    python admet_api_benchmark.py

Results are saved to benchmarks/admet_results.json and a figure to
paper/figures/admet_timing.pdf + .png
"""
import json, time, random, math
import requests
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.ticker as mticker
import pandas as pd

# ── Config ────────────────────────────────────────────────────────────────
HF_URL    = "https://ilkhamfy-admet-ai-api.hf.space/predict"
BATCH_SZ  = 10          # matches in-app dispatch batch size
SIZES     = [100, 500, 1000, 1500, 2000, 2500, 3000]
N_REPEATS = 1           # 1 run per size (HF Space CPU; more = cost)
TIMEOUT   = 90          # seconds per batch request
DATA_CSV  = r"C:\Users\zolot\.openclaw\workspace\projects\molparetolab\paper\fda_approved_1949.csv"
OUT_JSON  = r"C:\Users\zolot\.openclaw\workspace\projects\molparetolab\benchmarks\admet_results.json"
OUT_FIG_PDF = r"C:\Users\zolot\.openclaw\workspace\projects\molparetolab\paper\figures\admet_timing.pdf"
OUT_FIG_PNG = r"C:\Users\zolot\.openclaw\workspace\projects\molparetolab\paper\figures\admet_timing.png"

# ── Load molecules ─────────────────────────────────────────────────────────
df = pd.read_csv(DATA_CSV)
all_smiles = df['smiles'].dropna().tolist()
print(f"Loaded {len(all_smiles)} SMILES from FDA dataset")

# Wake-up ping
print("Pinging HF Space (may need to wake up)...")
t0 = time.time()
try:
    r = requests.post(HF_URL, json={"smiles": all_smiles[:2]}, timeout=180)
    wake_time = time.time() - t0
    if r.status_code == 200:
        print(f"  Space is alive. Wake/ping took {wake_time:.1f}s")
    else:
        print(f"  Unexpected status {r.status_code}: {r.text[:200]}")
        exit(1)
except Exception as e:
    print(f"  Error during ping: {e}")
    exit(1)

# Allow HF Space to fully warm up
time.sleep(2)

results = []
for n in SIZES:
    sample = (all_smiles * math.ceil(n / len(all_smiles)))[:n]
    batches = [sample[i:i+BATCH_SZ] for i in range(0, n, BATCH_SZ)]
    n_batches = len(batches)
    print(f"\n[n={n}] {n_batches} batches of {BATCH_SZ}...")

    run_times = []
    for rep in range(N_REPEATS):
        t_start = time.time()
        for b_idx, batch in enumerate(batches):
            r = requests.post(HF_URL, json={"smiles": batch}, timeout=TIMEOUT)
            if r.status_code != 200:
                print(f"  Batch {b_idx} failed: {r.status_code}")
                break
        elapsed = time.time() - t_start
        run_times.append(elapsed)
        print(f"  Rep {rep+1}: {elapsed:.2f}s  ({elapsed/n*1000:.1f} ms/mol)")

    results.append({
        "n": n,
        "n_batches": n_batches,
        "batch_size": BATCH_SZ,
        "runs": run_times,
        "mean_s": float(np.mean(run_times)),
        "mean_ms_per_mol": float(np.mean(run_times)) / n * 1000,
    })

# ── Save results ────────────────────────────────────────────────────────────
with open(OUT_JSON, "w") as f:
    json.dump(results, f, indent=2)
print(f"\nResults saved to {OUT_JSON}")

# ── Figure ──────────────────────────────────────────────────────────────────
ns     = [r["n"]      for r in results]
times  = [r["mean_s"] for r in results]

fig, ax = plt.subplots(figsize=(4.5, 3.0))

ax.plot(ns, times, "o-", color="#4C72B0", linewidth=1.8, markersize=5,
        markerfacecolor="white", markeredgewidth=1.5)

# Linear fit for annotation
coeffs = np.polyfit(ns, times, 1)
fit_y  = np.polyval(coeffs, ns)
ax.plot(ns, fit_y, "--", color="#4C72B0", alpha=0.4, linewidth=1.2, label="Linear fit")

for n, t in zip(ns, times):
    ax.annotate(f"{t:.0f}s", (n, t), textcoords="offset points",
                xytext=(4, 4), fontsize=7, color="#333333")

ax.set_xlabel("Number of molecules", fontsize=9)
ax.set_ylabel("Prediction time (s)", fontsize=9)
ax.set_title("ADMET-AI Tier\u00a02 prediction throughput\n(HF Space CPU, batch size\u00a0=\u00a010)", fontsize=9)
ax.xaxis.set_major_formatter(mticker.FuncFormatter(lambda x, _: f"{int(x):,}"))
ax.tick_params(labelsize=8)
ax.legend(fontsize=7)
ax.spines[["top","right"]].set_visible(False)
fig.tight_layout()
fig.savefig(OUT_FIG_PDF, bbox_inches="tight")
fig.savefig(OUT_FIG_PNG, bbox_inches="tight", dpi=150)
print(f"Figure saved to {OUT_FIG_PDF} and {OUT_FIG_PNG}")

print("\n=== Summary ===")
for r in results:
    print(f"  {r['n']:5d} mol:  {r['mean_s']:.1f}s  ({r['mean_ms_per_mol']:.1f} ms/mol)")
