import type { DailyChallenge, DailyChallengePublic } from './types.js';

export const DAILY_CHALLENGES: DailyChallenge[] = [
  {
    id: 'dp-01-rental-math',
    category: 'activo_pasivo',
    emoji: '🏢',
    title: '¿Activo o Pasivo Disfrazado?',
    scenario:
      'Te ofrecen un departamento en alquiler por $120,000. La renta mensual es de $950, pero la hipoteca cuesta $780 y el mantenimiento/impuesto predial suma $260/mes.',
    options: [
      { id: 'a', label: 'Es un activo porque el inmueble se aprecia' },
      { id: 'b', label: 'Es un pasivo: saca -$90/mes de tu bolsillo' },
      { id: 'c', label: 'Es neutro porque casi se paga solo' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico: $950 de renta menos $1,040 de costos ($780 hipoteca + $260 gastos) = -$90/mes. Apostar solo a apreciación con flujo negativo es especular, no invertir.',
    rewardCash: 450,
    rewardIQ: 4,
  },
  {
    id: 'dp-02-good-vs-bad-debt',
    category: 'deuda',
    emoji: '💳',
    title: 'Deuda Buena vs. Deuda Mala',
    scenario:
      'Tienes acceso a $3,000 en crédito bancario al 8%/mes ($240/mes de interés). Dos opciones frente a ti: comprar un televisor 8K o completar el enganche de un negocio con flujo de +$410/mes.',
    options: [
      { id: 'a', label: 'Ambas son deuda mala: nunca uses crédito' },
      { id: 'b', label: 'Usarlo en el negocio es deuda buena (+$170/mes neto)' },
      { id: 'c', label: 'Comprar el TV porque te sube el ánimo' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico: La deuda buena la paga el flujo del propio activo (+$410 flujo − $240 interés = +$170/mes positivos) y puedes amortizar el capital rápido.',
    rewardCash: 450,
    rewardIQ: 4,
  },
  {
    id: 'dp-03-home-asset',
    category: 'activo_pasivo',
    emoji: '🏡',
    title: 'El Mito de la Casa Propia',
    scenario:
      'Según Robert Kiyosaki en «Padre Rico, Padre Pobre», si compras una casa grande con hipoteca para vivir en ella (sin rentar habitaciones), ¿en qué columna va hoy?',
    options: [
      { id: 'a', label: 'En Pasivos: saca dinero cada mes en hipoteca y mantenimiento' },
      { id: 'b', label: 'En Activos: siempre es tu mejor inversión' },
      { id: 'c', label: 'En Ingresos pasivos porque no pagas alquiler' },
    ],
    correctOptionId: 'a',
    explanation:
      'Padre Rico: Un activo pone dinero en tu bolsillo cada mes; un pasivo lo saca. Tu vivienda personal puede tener valor emocional, pero financieramente drena flujo mensual.',
    rewardCash: 400,
    rewardIQ: 4,
  },
  {
    id: 'dp-04-emergency-fund',
    category: 'deuda',
    emoji: '🛡️',
    title: 'Liquidez en Recesión',
    scenario:
      'Se aproxima una recesión: tus gastos mensuales son $2,400 y tienes $3,000 en efectivo. Aparece un negocio que pide $2,900 de enganche y deja +$180/mes.',
    options: [
      { id: 'a', label: 'Invertir los $2,900 y quedar con $100 en cuenta' },
      { id: 'b', label: 'Conservar reserva: quedarte sin liquidez en recesión es mortal' },
      { id: 'c', label: 'Pedir $5,000 al 12%/mes para comprar dos negocios' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico: Quedarte con $100 ante un posible despido o reparación te obliga a endeudarte caro o quebrar. El efectivo es tu escudo en recesión.',
    rewardCash: 450,
    rewardIQ: 4,
  },
  {
    id: 'dp-05-llc-taxes',
    category: 'impuestos',
    emoji: '🏛️',
    title: 'El Secreto del Capítulo 4 (Corporaciones)',
    scenario:
      '¿Cuál es la diferencia fundamental en el orden del dinero entre un empleado tradicional y el dueño de una corporación / LLC según «Padre Rico»?',
    options: [
      { id: 'a', label: 'Las corporaciones evaden impuestos ilegalmente' },
      { id: 'b', label: 'El empleado tributa antes de gastar; la empresa invierte/deduce y tributa sobre lo que queda' },
      { id: 'c', label: 'No hay diferencia real: ambos pagan igual' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico (Cap. 4): Empleado = Gana → Paga impuestos → Gasta. Corporación = Gana → Invierte/Deduce gastos operativos → Paga impuestos sobre la utilidad neta.',
    rewardCash: 500,
    rewardIQ: 5,
  },
  {
    id: 'dp-06-ok4u-crash',
    category: 'inversion',
    emoji: '🧬',
    title: 'Psicología de Bolsa (Efecto OK4U)',
    scenario:
      'Una acción volátil que normalmente cotiza entre $18 y $35 cae por pánico momentáneo a $5. Tus amigos venden asustados. ¿Cuál es la jugada inteligente?',
    options: [
      { id: 'a', label: 'Esperar a que vuelva a subir a $35 para «confirmar tendencia»' },
      { id: 'b', label: 'Evaluar riesgo y comprar en rebaja con capital que no comprometa tus gastos' },
      { id: 'c', label: 'Vender todo tu portafolio por miedo' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico: Las ganancias se construyen al comprar barato en pánico, nunca persiguiendo precios en euforia.',
    rewardCash: 450,
    rewardIQ: 4,
  },
  {
    id: 'dp-07-doodad-rule',
    category: 'activo_pasivo',
    emoji: '🏎️',
    title: '¿Cómo Compran Lujos los Ricos?',
    scenario:
      'Quieres un auto deportivo cuya cuota mensual es de $450/mes. Tienes un buen salario pero $0 de ingresos pasivos.',
    options: [
      { id: 'a', label: 'Comprarlo ya a 60 meses si cabe en tu salario' },
      { id: 'b', label: 'Construir primero un activo que genere +$450/mes y que ese activo pague el auto' },
      { id: 'c', label: 'Sacarlo con tarjeta de crédito para acumular puntos' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico: Los ricos compran los lujos al final. Cuando un activo paga tu lujo, disfrutas el premio y conservas el activo para siempre.',
    rewardCash: 450,
    rewardIQ: 4,
  },
  {
    id: 'dp-08-cash-on-cash',
    category: 'inversion',
    emoji: '🧮',
    title: 'Calculando Cash-on-Cash ROI',
    scenario:
      'Comparas dos negocios: Negocio A pide $4,000 de enganche y deja +$240/mes. Negocio B pide $10,000 de enganche y deja +$450/mes. ¿Cuál rinde mejor por cada dólar invertido?',
    options: [
      { id: 'a', label: 'Negocio A (6.0%/mes = 72% anual sobre enganche)' },
      { id: 'b', label: 'Negocio B porque $450 es más dinero que $240' },
      { id: 'c', label: 'Rinden exactamente lo mismo' },
    ],
    correctOptionId: 'a',
    explanation:
      'Padre Rico: Negocio A genera $2,880/año sobre $4,000 (72% ROI), mientras B genera $5,400/año sobre $10,000 (54% ROI). ¡Mide siempre el rendimiento sobre tu enganche!',
    rewardCash: 500,
    rewardIQ: 5,
  },
  {
    id: 'dp-09-pay-yourself-first',
    category: 'activo_pasivo',
    emoji: '💰',
    title: 'Págate a Ti Primero',
    scenario:
      'Llega tu día de pago mensual. ¿En qué orden asigna el dinero alguien con mentalidad de «Padre Rico»?',
    options: [
      { id: 'a', label: 'Paga gastos, sale el fin de semana e invierte lo que sobra' },
      { id: 'b', label: 'Aparta primero un % fijo para columna de Activos y vive con el resto' },
      { id: 'c', label: 'Guarda todo bajo el colchón sin invertir nunca' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico: Si inviertes solo «lo que sobra», casi nunca sobra nada. Pagarte primero obliga a tu creatividad financiera a crecer.',
    rewardCash: 400,
    rewardIQ: 4,
  },
  {
    id: 'dp-10-inflation-hedge',
    category: 'inversion',
    emoji: '🔥',
    title: '¿A Quién Castiga Más la Inflación?',
    scenario:
      'La inflación sube al 8% anual durante varios meses. ¿Quién pierde más poder adquisitivo?',
    options: [
      { id: 'a', label: 'Quien tiene todo su patrimonio inmóvil en efectivo sin rendimientos' },
      { id: 'b', label: 'Quien posee inmuebles en alquiler y negocios que ajustan precios' },
      { id: 'c', label: 'Quien tiene deuda a tasa fija baja respaldada por activos productivos' },
    ],
    correctOptionId: 'a',
    explanation:
      'Padre Rico: Los ahorradores de efectivo puro pierden contra la inflación; los dueños de activos reales y negocios ajustan rentas y precios al alza.',
    rewardCash: 450,
    rewardIQ: 4,
  },
  {
    id: 'dp-11-variable-rate-risk',
    category: 'deuda',
    emoji: '📈',
    title: 'Trampa de Tasa Variable en Boom',
    scenario:
      'En pleno Boom pides $6,000 al banco al 8%/mes ($480/mes) para un activo que deja +$520/mes. Al mes siguiente llega Inflación y tu tasa variable sube al 12%/mes ($720/mes). ¿Qué ocurrió?',
    options: [
      { id: 'a', label: 'Nada grave, el activo sigue valiendo lo mismo' },
      { id: 'b', label: 'Tu flujo se volvió negativo (-$200/mes) por falta de margen de seguridad' },
      { id: 'c', label: 'El banco congela automáticamente tu cuota' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico: Nunca te apalanques al límite con tasa variable. Siempre deja margen de seguridad para soportar subidas de tasas.',
    rewardCash: 500,
    rewardIQ: 5,
  },
  {
    id: 'dp-12-salary-raise-trap',
    category: 'activo_pasivo',
    emoji: '🐹',
    title: 'La Trampa del Aumento Salarial',
    scenario:
      'Te ascienden y ganas +$1,000/mes extra. Al mes siguiente te mudas a un piso más caro (+$650/mes) y sacas un coche nuevo (+$350/mes). ¿Qué pasó con tu libertad financiera?',
    options: [
      { id: 'a', label: 'Mejoró porque ahora ganas más' },
      { id: 'b', label: 'Empeoró: subió tu meta de gastos y dependes aún más de tu empleo' },
      { id: 'c', label: 'Quedó exactamente igual' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico: Es la definición de la Carrera de Ratas (inflación del estilo de vida): subes ingresos pero subes gastos al mismo ritmo.',
    rewardCash: 450,
    rewardIQ: 4,
  },
  {
    id: 'dp-13-business-financing',
    category: 'deuda',
    emoji: '🏪',
    title: 'Terminología: Inmueble vs. Negocio',
    scenario:
      'Vas a comprar una lavandería automática (sin comprar el edificio) financiando el 70% con el banco. ¿Qué tipo de deuda estás firmando?',
    options: [
      { id: 'a', label: 'Una hipoteca residencial' },
      { id: 'b', label: 'Un financiamiento bancario / crédito comercial' },
      { id: 'c', label: 'Un dividendo preferente' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico: Hablar el lenguaje del dinero te protege. Las hipotecas garantizan bienes raíces; los negocios usan financiamiento bancario o crédito comercial.',
    rewardCash: 400,
    rewardIQ: 4,
  },
  {
    id: 'dp-14-diversified-passive',
    category: 'inversion',
    emoji: '🌐',
    title: 'El Poder de los Dividendos',
    scenario:
      '¿Cuál es la mayor ventaja de combinar ETFs/REITs con dividendos junto a negocios y propiedades?',
    options: [
      { id: 'a', label: 'Liquidez inmediata: puedes vender fracciones en segundos si surge una gran oportunidad' },
      { id: 'b', label: 'Siempre rinden más que cualquier negocio propio' },
      { id: 'c', label: 'Nunca bajan de precio' },
    ],
    correctOptionId: 'a',
    explanation:
      'Padre Rico: La bolsa líquida que paga dividendos hace trabajar tu dinero mientras juntas el enganche para negocios más grandes.',
    rewardCash: 450,
    rewardIQ: 4,
  },
  {
    id: 'dp-15-stock-split',
    category: 'inversion',
    emoji: '✨',
    title: '¿Qué Hace un Stock Split 2:1?',
    scenario:
      'Tienes 50 acciones de OK4U a $20 ($1,000 total) y la empresa anuncia un Split 2:1. ¿Cómo queda tu posición justo al aplicarse?',
    options: [
      { id: 'a', label: '100 acciones a $20 ($2,000 instantáneos)' },
      { id: 'b', label: '100 acciones a $10 ($1,000 total, pero el doble de acciones si rebota el precio)' },
      { id: 'c', label: '25 acciones a $40' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico: El split duplica tus títulos y divide el precio a la mitad. El valor inicial no cambia, pero si el mercado empuja el precio de vuelta a $20, ¡duplicas tu dinero!',
    rewardCash: 450,
    rewardIQ: 4,
  },
  {
    id: 'dp-16-buyer-offer-exit',
    category: 'inversion',
    emoji: '🤝',
    title: 'Cuándo Vender un Activo Maduro',
    scenario:
      'Tu Micro-SaaS deja +$240/mes. Tras 8 meses un fondo te ofrece venderlo y quedarte con $10,500 netos, justo lo necesario para comprar una Lavandería que deja +$590/mes.',
    options: [
      { id: 'a', label: 'Vender y rotar capital: cambias +$240/mes por +$590/mes (+145% flujo)' },
      { id: 'b', label: 'Nunca vender ningún activo por principio' },
      { id: 'c', label: 'Vender y gastar los $10,500 en vacaciones' },
    ],
    correctOptionId: 'a',
    explanation:
      'Padre Rico: Escalar de activos pequeños a medianos y grandes rotando plusvalías (como en Monopoly: 4 casas verdes → 1 hotel rojo) es la clave de la velocidad financiera.',
    rewardCash: 500,
    rewardIQ: 5,
  },
  {
    id: 'dp-17-interest-only-debt',
    category: 'deuda',
    emoji: '⚠️',
    title: 'La Trampa del Pago Mínimo / Solo Interés',
    scenario:
      'Debes $2,000 en un crédito donde pagas $200/mes de puro interés (10%/mes). Después de pagar puntualmente 12 meses ($2,400 pagados), ¿cuánto capital debes todavía?',
    options: [
      { id: 'a', label: '$0, ya lo terminaste de pagar' },
      { id: 'b', label: 'Los mismos $2,000 intactos hasta que amortices capital' },
      { id: 'c', label: '$1,000 restantes' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico: Pagar solo intereses (o el mínimo de la tarjeta) nunca reduce tu deuda. Siempre amortiza el capital cuanto antes.',
    rewardCash: 450,
    rewardIQ: 4,
  },
  {
    id: 'dp-18-financial-iq',
    category: 'impuestos',
    emoji: '🧠',
    title: 'Tu Activo Más Valioso',
    scenario:
      'Según «Padre Rico, Padre Pobre», ¿cuál es el activo más poderoso que posees antes de tener tu primer dólar invertido?',
    options: [
      { id: 'a', label: 'Tu mente entrenada en educación financiera (IQ Financiero)' },
      { id: 'b', label: 'Tu tarjeta de crédito con límite alto' },
      { id: 'c', label: 'Un título universitario costoso a crédito' },
    ],
    correctOptionId: 'a',
    explanation:
      'Padre Rico: El dinero sin inteligencia financiera desaparece rápido. Entrenar tu mente te permite detectar oportunidades y evitar trampas toda la vida.',
    rewardCash: 400,
    rewardIQ: 5,
  },
  {
    id: 'dp-19-maintenance-reserve',
    category: 'activo_pasivo',
    emoji: '🛠️',
    title: 'Gastos Ocultos en Bienes Raíces',
    scenario:
      'Al analizar una propiedad de alquiler, ¿qué error cometen casi todos los principiantes?',
    options: [
      { id: 'a', label: 'Restar solo la hipoteca y olvidar vacancias, reparaciones e impuestos' },
      { id: 'b', label: 'Preguntar cuánto pagan los inquilinos en la zona' },
      { id: 'c', label: 'Mantener un fondo de reserva para mantenimiento' },
    ],
    correctOptionId: 'a',
    explanation:
      'Padre Rico: Los números en papel mienten si ignoras vacancias y reparaciones. Calcula siempre el flujo neto realista.',
    rewardCash: 450,
    rewardIQ: 4,
  },
  {
    id: 'dp-20-freedom-formula',
    category: 'activo_pasivo',
    emoji: '👑',
    title: 'La Ecuación de la Libertad Financiera',
    scenario:
      '¿En qué momento exacto escapas de la Carrera de Ratas (sin importar si ganas $2,000 o $15,000 de salario)?',
    options: [
      { id: 'a', label: 'Cuando tienes $100,000 ahorrados en el banco' },
      { id: 'b', label: 'Cuando tus ingresos pasivos netos superan tus gastos mensuales totales' },
      { id: 'c', label: 'Cuando alcanzas el puesto de director en tu empresa' },
    ],
    correctOptionId: 'b',
    explanation:
      'Padre Rico: La riqueza no se mide en dólares acumulados sino en tiempo: cuando tus activos pagan tu vida mes a mes, recuperas tu libertad.',
    rewardCash: 450,
    rewardIQ: 4,
  },
  {
    id: 'dp-21-burnout-cost',
    category: 'deuda',
    emoji: '❤️',
    title: 'Salud y Flujo de Caja',
    scenario:
      'Trabajas 3 empleos sin dormir para juntar efectivo rápido, ignorando tu salud hasta sufrir agotamiento severo. ¿Cuál es la lección financiera?',
    options: [
      { id: 'a', label: 'La salud es un activo productivo: el burnout destruye tu liquidez y criterio' },
      { id: 'b', label: 'Descansar siempre retrasa la libertad financiera' },
      { id: 'c', label: 'Solo importa trabajar más horas por salario' },
    ],
    correctOptionId: 'a',
    explanation:
      'Padre Rico: El objetivo no es trabajar hasta enfermarse; es construir sistemas y activos que trabajen por ti mientras disfrutas tu vida.',
    rewardCash: 400,
    rewardIQ: 4,
  },
];

export function getUtcDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getPreviousUtcDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return getUtcDateKey(dt);
}

export function getDailyChallengeForDate(dateKey: string): DailyChallenge {
  // Deterministic hash from YYYY-MM-DD so every player gets the same daily challenge
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return DAILY_CHALLENGES[hash % DAILY_CHALLENGES.length];
}

export function toPublicDailyChallenge(
  challenge: DailyChallenge,
  dateKey: string,
): DailyChallengePublic {
  return {
    id: challenge.id,
    dateKey,
    category: challenge.category,
    emoji: challenge.emoji,
    title: challenge.title,
    scenario: challenge.scenario,
    options: challenge.options,
    rewardCash: challenge.rewardCash,
    rewardIQ: challenge.rewardIQ,
  };
}

export function computeDailyStreakReward(
  challenge: DailyChallenge,
  isCorrect: boolean,
  newStreak: number,
): { cashBonus: number; iqBonus: number; xpGain: number } {
  const streakMult = 1 + Math.min(1, Math.max(0, newStreak - 1) * 0.1); // up to 2x at 11-day streak
  if (isCorrect) {
    return {
      cashBonus: Math.round((challenge.rewardCash * streakMult) / 10) * 10,
      iqBonus: challenge.rewardIQ,
      xpGain: 50 + Math.min(100, newStreak * 10),
    };
  }
  return {
    cashBonus: 150, // participation learning bonus
    iqBonus: 1,
    xpGain: 20,
  };
}
