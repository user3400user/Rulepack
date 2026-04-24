---
name: gate-check
description: Evaluate current kill-gate status (G0/G-Acc/G-Pay/G1/G2/G3) with metrics and days-remaining
---

# /gate-check

Hard-eyes assessment of whether we're on track for the next kill-gate. Binary outputs only — no wiggle room.

## Steps

1. **Identify next gate** from `~/.claude/projects/-home-el-p-projects-rulepack/memory/kill_gates.md`.
2. **Pull current metrics:**
   - G0 (W2): pre_orders count, waitlist size, best short view count (via Plausible)
   - G-Acc (W5): rubric TPR from latest test run
   - G-Pay (W9): install success rate from latest test installs
   - G1 (W12): kit sales, signups, content assets published, best video views
   - G2 (W24): paying users, YT-Shorts subs, video-attribution sales
   - G3 (W36): MRR, churn, organic reach, video-attribution sales
3. **Compute:**
   - On-track percentage (current / threshold)
   - Days to deadline
   - Required weekly-pace to hit threshold (current pace vs. needed)
4. **Verdict (Binary):**
   - 🟢 ON-TRACK: >=80% of threshold with >=50% of time remaining → continue
   - 🟡 AT-RISK: 50-80% threshold, >30% time remaining → scope-cut triggered (specify what)
   - 🔴 OFF-TRACK: <50% threshold with <50% time remaining → stop-and-reassess

## Output Format
```
🟡 Gate G0 (Pre-Sell) — AT RISK

Progress:
  Pre-orders: 1/3 (33%)
  Waitlist: 67/100 (67%)
  Best short: 340 views (target 1000)
  
Days remaining: 4
Status: AT-RISK — pre-order pace needs to triple

Recommended scope-cut:
  - Pause W2 remaining rubric-polish time
  - Double content volume (target 4 shorts/day Thu-Sun)
  - Cold-post 2 more Reddit value-posts

If still AT-RISK at W2 day 6: declare G0 YELLOW, press forward but cap W3 at 10h.
If RED at W2 day 7: declare G0 FAIL, stop Rulepack, return to NexoFlow with lessons.
```

## No Wiggle Room
- Do NOT extend gates. Do NOT change thresholds mid-gate.
- Do NOT rationalize a 🔴 verdict into 🟡.
- If gate fails, the plan says stop. Stop.
