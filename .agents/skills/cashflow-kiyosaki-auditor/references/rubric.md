# CashFlow Audit Rubric & Kiyosaki Guardrails

## 1. Weighted 7-Dimension Scorecard

| Dimension | Weight | What 9–10/10 Looks Like |
|---|---:|---|
| **Look & Feel / UX-UI Móvil & Web** | 20% | Modern neo-game craft, responsive dual-mode (mobile dock + desktop command center), tactile feedback, animated flow visuals, zero clutter, accessible native `<dialog>`. |
| **Balance Matemático & Economía** | 20% | No risk-free loan exploits; disciplined players escape in 18–32 months; reckless leverage/doodads risk real bankruptcy (20–90%); stocks, deals, LLC, and debt payoff all have clear tactical roles. |
| **Fidelidad a Kiyosaki (*Cashflow 101*)** | 20% | Faithful to *Rich Dad Poor Dad*: Asset vs. Liability (including trap assets), Doodads, Emergency Fund & Layoffs, Good vs. Bad Debt, Taxes & LLC (Ch. 4), Market Buyer Offers (mature assets), Stock Opportunities (`OK4U` + splits), Family/Children, and eventually Fast Track + Dream. |
| **Arquitectura & Calidad Técnica** | 10% | Clean shared deterministic engine, unit test coverage for new rules, backward-compatible save migrations (`normalizeGameState`), accurate copy-to-code alignment, Docker/ARM64 readiness. |
| **Profundidad Educativa** | 10% | Players *feel* and understand *why* decisions work (contextual Rich Dad mentor notes, Financial IQ progression, Radar Post-Mortem, guided novice missions). |
| **Variedad & Rejugabilidad** | 10% | Diverse events (25+ scenarios), rotating macro cycles (*Expansión / Boom / Inflación / Recesión*) that alter strategy, distinct profession curves. |
| **Enganche Diario en Telegram** | 10% | Compelling daily habit loops (60s Daily Pulse «¿Activo o Pasivo?» + streak `🔥`, weekly shared-seed challenges, group duels, opt-in smart bot alerts). |

---

## 2. Quantitative Balance Red Flags

Flag any of these immediately as **🚨 Critical**:
- **0% bankruptcy** for `reckless_borrower` or `impulsive_doodad` (no real risk tension).
- **Average escape < 12 months** for any strategy (too fast, trivializes compounding).
- **Exploit dominance:** `reckless_borrower` consistently beats `rich_dad_llc_pro` in both win rate AND speed.
- **Unplayable difficulty:** `disciplined` win rate drops below `70%` on `architect` (feels unfair/RNG-punishing).
- **No-brainer events:** Buyer offers on newly acquired assets (`< 4 months` held) or unrealistic 2.5x instant flips without closing costs.
- **Dead mechanics:** Any tab or asset class (e.g. Stock Market, LLC, Courses) mathematically useless across all professions.

---

## 3. Strict Financial Terminology Guardrails (Spanish)

Verify all user-facing copy in `packages/shared` and `apps/web`:
- **`hipoteca`**: ONLY for `real_estate` (houses, apartments, lofts, garages, storage units). NEVER for businesses (`Micro-SaaS`, cafetería, lavandería, gimnasio).
- **`financiamiento bancario` / `crédito comercial`**: Use for leveraged `business` deals.
- **`interés` vs. `amortización`**: Be explicit when a loan is interest-only (`solo interés`) vs. amortizing principal.
- **`activo` vs. `pasivo`**: Never praise a negative-cashflow item as an asset; label it clearly as *pasivo* or *pasivo disfrazado* once discovered.
- **`flujo de caja neto`**: Clearly distinguish gross income, taxes, living expenses, debt service, and net monthly cashflow.

---

## 4. Phase Progression Reference

- **Fase 1 (P0 — Done):** Anti-exploit math, 25+ Kiyosaki events, macro cycles, `OK4U` + splits, trap assets, Financial IQ, variable macro loan rates (`8% / 10% / 12%`), inline credit financing on stocks & deals.
- **Fase 2 (P1 — Done):** Progressive taxes + LLC/Holding (`15% → 4%` passive tax), animated 4-quadrant Rich Dad Flow Diagram, 3 novice missions, 5-axis Radar Post-Mortem (`S/A/B/C`), cash delta particles & milestone celebrations.
- **Fase 3 (P2 — Done - Core):** Pulso Diario («¿Activo o Pasivo?» — 21 retos diarios determinísticos) + Racha `🔥` + XP + Bono en partida viva + Comandos Telegram `/pulso` y `/racha`. *(Pendiente P2b opcional: Reto Semanal con semilla compartida y duelos en grupos).*
- **Fase 4 (P3 — Planned):** Acto II — *La Vía Rápida (Fast Track)* y elección de «Tu Sueño».
