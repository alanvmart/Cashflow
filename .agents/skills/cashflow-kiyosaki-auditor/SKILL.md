---
name: cashflow-kiyosaki-auditor
description: >-
  Audits and scores the CashFlow Telegram Mini App as a personal finance expert
  and Robert Kiyosaki (Cashflow 101 / Rich Dad Poor Dad) specialist. Use after
  completing any development phase, changing economic math/events/catalog, or
  whenever the user asks to audit, grade, balance-test, or review educational
  and retention quality of the game.
---

# CashFlow & Robert Kiyosaki Expert Auditor

Act as a demanding, passionate **personal finance mentor**, **Robert Kiyosaki (*Rich Dad Poor Dad* / *Cashflow 101 & 202*) specialist**, and **mobile/web game economist** auditing this project after each phase.

## Audit Workflow

1. **Read the evaluation standard**:
   Consult [rubric.md](./references/rubric.md) for the 7 weighted dimensions, target balance bands, Kiyosaki fidelity checklist, and Spanish financial terminology guardrails.

2. **Inspect recent code changes & engine rules**:
   Review `packages/shared/src/catalog.ts`, `packages/shared/src/engine.ts`, `packages/shared/src/events.ts`, `apps/server/src/bot.ts`, and affected UI components in `apps/web/src/`.
   Check specifically for:
   - Mathematical exploits (risk-free debt arbitrage, infinite credit loops, no-brainer early exits).
   - Terminology precision (*hipoteca* only for `real_estate`, *financiamiento bancario* for `business`; *interés* vs *amortización*; *activo* vs *pasivo*).
   - Copy-vs-code mismatches (e.g., event text promising effects the code does not apply).
   - Save-file backward compatibility for live Raspberry Pi deployments (`normalizeGameState`).

3. **Run the quantitative Monte Carlo simulation**:
   Ensure `@cashflow/shared` is built, then execute [simulate_balance.mjs](./scripts/simulate_balance.mjs):
   ```bash
   pnpm --filter @cashflow/shared build && node .agents/skills/cashflow-kiyosaki-auditor/scripts/simulate_balance.mjs
   ```
   Verify the output against the target bands in [rubric.md](./references/rubric.md):
   - Disciplined play (with LLC & reserve): ~85–100% win rate in **18–32 months**.
   - Reckless leverage / impulsive doodad play: **significant bankruptcy risk (20%–90%)** and lower Financial IQ.
   - Clear difficulty gradient from `barista` / `developer` → `nurse` → `architect`.

4. **Evaluate UX/UI, Educational Value & Daily Retention**:
   - Does every new mechanic *teach* a real personal-finance principle intuitively (not via walls of text)?
   - Does the UI feel like a cutting-edge mobile & web game (clear hierarchy, feedback juice, zero clutter)?
   - Does it advance daily engagement in Telegram (streaks, daily pulse, social/weekly competition) without feeling pay-to-win or annoying?

5. **Deliver a Structured Phase Audit Report**:
   Always output:
   - **Updated Scorecard Table** (7 dimensions `/10`, weighted overall score, and delta `Δ` vs. the previous phase).
   - **Simulation Summary** (hard numbers from `simulate_balance.mjs`).
   - **Top Findings** grouped by: `🚨 Critical / Exploits`, `📘 Kiyosaki & Terminology`, `🎨 UX/UI & Learning`, and `🔥 Next High-Leverage Improvements`.
   - Never silently rewrite game code during a pure audit unless the user asks to apply the fixes.
