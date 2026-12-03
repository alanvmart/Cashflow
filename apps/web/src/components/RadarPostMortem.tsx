import type { FinancialSummary, GameState } from '@cashflow/shared';

interface RadarPostMortemProps {
  state: GameState;
  financials: FinancialSummary;
}

interface AxisScore {
  label: string;
  value: number; // 0..100
}

function computeScores(state: GameState, fin: FinancialSummary): {
  axes: AxisScore[];
  grade: 'S' | 'A' | 'B' | 'C';
  summary: string;
} {
  const flowScore = Math.min(100, Math.round(fin.freedomProgress));
  const iqScore = Math.min(100, Math.round(state.financialIQ));
  const reserveScore = Math.min(100, Math.round((fin.emergencyMonths / 3.5) * 100));
  const badLoans = state.loans.filter((l) => l.kind !== 'starter').length;
  const debtScore = Math.max(15, 100 - badLoans * 28 - Math.round((fin.debtPayments / Math.max(1, fin.totalExpenses)) * 50));
  const lifeScore = Math.round((state.health + state.happiness) / 2);

  const axes: AxisScore[] = [
    { label: 'Flujo', value: flowScore },
    { label: 'IQ Fin.', value: iqScore },
    { label: 'Reserva', value: reserveScore },
    { label: 'Deuda', value: Math.min(100, debtScore) },
    { label: 'Vida', value: lifeScore },
  ];

  const avg = axes.reduce((s, a) => s + a.value, 0) / axes.length;
  const speedBonus = state.status === 'won' && (state.wonAtMonth ?? 99) <= 22 ? 8 : 0;
  const total = avg + speedBonus;

  let grade: 'S' | 'A' | 'B' | 'C' = 'C';
  if (state.status === 'won' && total >= 84) grade = 'S';
  else if (state.status === 'won' && total >= 70) grade = 'A';
  else if (total >= 55) grade = 'B';

  const weakest = [...axes].sort((a, b) => a.value - b.value)[0];
  const adviceMap: Record<string, string> = {
    Flujo: 'Prioriza activos que paguen renta desde el mes 1 en lugar de acumular efectivo ocioso.',
    'IQ Fin.': 'Invierte antes en Seminarios Padre Rico para negociar mejores enganches y fundar tu LLC.',
    Reserva: 'Mantén al menos 2–3 meses de gastos en efectivo para resistir despidos y crisis sin quebrar.',
    Deuda: 'Liquida préstamos caros del banco y evita financiar caprichos a crédito.',
    Vida: 'El dinero sin salud ni ánimo cobra factura médica: equilibra cada trimestre.',
  };

  return {
    axes,
    grade,
    summary: adviceMap[weakest.label],
  };
}

export function RadarPostMortem({ state, financials }: RadarPostMortemProps) {
  const { axes, grade, summary } = computeScores(state, financials);
  const size = 190;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 64;

  const pointAt = (index: number, pct: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / axes.length;
    const r = (pct / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const dataPoints = axes.map((a, i) => pointAt(i, Math.max(12, a.value)));
  const polyPath = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const gradeStyle = {
    S: 'from-amber-300 to-emerald-300 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.45)]',
    A: 'from-emerald-400 to-cyan-300 text-slate-950',
    B: 'from-cyan-400 to-violet-400 text-slate-950',
    C: 'from-rose-400 to-amber-400 text-slate-950',
  }[grade];

  return (
    <div className="rounded-2xl bg-slate-950/70 border border-white/10 p-3.5 my-4">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Radar de IQ Financiero
        </span>
        <span
          className={`px-2.5 py-0.5 rounded-lg bg-gradient-to-r font-display text-xs font-extrabold ${gradeStyle}`}
        >
          RANGO {grade}
        </span>
      </div>

      <div className="flex justify-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label="Radar de desempeño financiero">
          {[33, 66, 100].map((ring) => {
            const pts = axes
              .map((_, i) => pointAt(i, ring))
              .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
              .join(' ');
            return (
              <polygon
                key={ring}
                points={pts}
                fill="none"
                stroke="rgba(148,163,184,0.18)"
                strokeWidth="1"
              />
            );
          })}

          {axes.map((_, i) => {
            const outer = pointAt(i, 100);
            return (
              <line
                key={i}
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke="rgba(148,163,184,0.15)"
                strokeWidth="1"
              />
            );
          })}

          <polygon
            points={polyPath}
            fill="rgba(52, 211, 153, 0.24)"
            stroke="#34d399"
            strokeWidth="2.2"
          />

          {dataPoints.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="3.2" fill="#34d399" />
          ))}

          {axes.map((a, i) => {
            const pos = pointAt(i, 126);
            return (
              <text
                key={a.label}
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-300 text-[10px] font-semibold"
              >
                {a.label}
              </text>
            );
          })}
        </svg>
      </div>

      <p className="text-[11px] text-slate-300 leading-relaxed text-left bg-white/4 rounded-xl px-3 py-2 border border-white/6">
        <strong className="text-amber-300">Lección clave:</strong> {summary}
      </p>
    </div>
  );
}
