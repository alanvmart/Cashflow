import type { GameEvent } from '@cashflow/shared';
import { haptic } from '../lib/telegram';
import { GameDialog } from './GameDialog';

interface EventModalProps {
  event: GameEvent | null;
  busy: boolean;
  onResolve: (choiceId: string) => void;
}

const CHOICE_STYLE = {
  emerald: 'btn-game-emerald',
  amber: 'btn-game-amber',
  rose: 'bg-gradient-to-b from-rose-400 to-rose-600 text-rose-950 shadow-[0_4px_0_#881337]',
  slate: 'btn-game-ghost text-slate-100',
};

const KIND_BADGE: Record<GameEvent['kind'], { label: string; cls: string }> = {
  doodad: {
    label: 'Capricho · Doodad',
    cls: 'bg-rose-500/18 text-rose-200 border-rose-400/35',
  },
  buyer_offer: {
    label: '¡Oferta de Comprador!',
    cls: 'bg-amber-400/20 text-amber-200 border-amber-300/40',
  },
  crisis: {
    label: 'Alerta de Crisis',
    cls: 'bg-rose-600/25 text-rose-200 border-rose-400/45',
  },
  market: {
    label: 'Pulso de Bolsa',
    cls: 'bg-cyan-500/18 text-cyan-200 border-cyan-400/35',
  },
  opportunity: {
    label: 'Oportunidad',
    cls: 'bg-emerald-500/18 text-emerald-200 border-emerald-400/35',
  },
  expense: {
    label: 'Imprevisto',
    cls: 'bg-orange-500/18 text-orange-200 border-orange-400/35',
  },
  life: {
    label: 'Evento de Vida',
    cls: 'bg-violet-500/18 text-violet-200 border-violet-400/35',
  },
};

export function EventModal({ event, busy, onResolve }: EventModalProps) {
  const badge = event ? KIND_BADGE[event.kind] : KIND_BADGE.life;

  return (
    <GameDialog open={Boolean(event)} dismissible={false} labelledBy="event-modal-title">
      {event && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-900/90 border border-white/12 flex items-center justify-center text-3xl shadow-lg shrink-0">
              {event.emoji}
            </div>
            <div>
              <span
                className={`inline-block text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full border mb-1 ${badge.cls}`}
              >
                {badge.label}
              </span>
              <h1 id="event-modal-title" className="font-display text-xl font-bold text-white leading-tight">
                {event.title}
              </h1>
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed mb-5">{event.description}</p>

          <div className="flex flex-col gap-3">
            {event.choices.map((choice, idx) => (
              <button
                key={choice.id}
                type="button"
                autoFocus={idx === 0}
                disabled={busy}
                onClick={() => {
                  haptic('heavy');
                  onResolve(choice.id);
                }}
                className={`w-full rounded-2xl px-4 py-3.5 text-left cursor-pointer disabled:opacity-60 ${CHOICE_STYLE[choice.accent]}`}
              >
                <div className="font-display font-bold text-sm">{choice.label}</div>
                <div
                  className={`text-xs mt-0.5 ${
                    choice.accent === 'slate' ? 'text-slate-400' : 'opacity-80 font-medium'
                  }`}
                >
                  {choice.sublabel}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </GameDialog>
  );
}
