import type { FinancialSummary, GameEvent, GameState } from './types.js';

export type RngFn = () => number;

const roundMoney = (n: number): number => Math.round(n);

function randomId(prefix: string, rng: RngFn): string {
  return `${prefix}_${Math.floor(rng() * 1e9).toString(36)}`;
}

function pick<T>(arr: T[], rng: RngFn): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function generateMonthlyEvent(
  state: GameState,
  fin: FinancialSummary,
  rng: RngFn,
): GameEvent {
  const cycle = state.macroCycle.id;
  // Only mature assets held for at least 4 months attract serious private buyers
  const sellableAssets = state.ownedAssets.filter(
    (a) => !a.isTrap && state.month - a.acquiredMonth >= 4,
  );

  // 1) Buyer Offer event when player owns mature assets (higher chance & premium in Boom!)
  const buyerChance = sellableAssets.length > 0 ? (cycle === 'boom' ? 0.18 : 0.09) : 0;
  if (rng() < buyerChance) {
    const target = pick(sellableAssets, rng);
    const monthsHeld = state.month - target.acquiredMonth;
    const mult = cycle === 'boom' ? 1.3 + rng() * 0.25 : 1.16 + rng() * 0.2;
    const offerPrice = roundMoney((target.currentValue * mult) / 500) * 500;
    const closingFee = roundMoney(offerPrice * 0.06); // 6% brokerage & closing costs
    const netProfit = Math.max(0, offerPrice - closingFee - target.mortgageRemaining);
    const debtTerm = target.kind === 'real_estate' ? 'la hipoteca' : 'el financiamiento bancario';
    const buyerLabel = target.kind === 'real_estate' ? 'Un inversor inmobiliario' : 'Un fondo privado';

    return {
      id: randomId('evt', rng),
      kind: 'buyer_offer',
      title: '¡Oferta de Comprador en Efectivo!',
      description: `${buyerLabel} quiere comprar tu «${target.title}» (${monthsHeld} meses en operación) por $${offerPrice.toLocaleString('en-US')} (valor actual $${target.currentValue.toLocaleString('en-US')}). Al liquidar ${debtTerm} y el 6% de costos de cierre ($${closingFee.toLocaleString('en-US')}) recibirías $${netProfit.toLocaleString('en-US')} netos.`,
      emoji: '🤝',
      tone: 'positive',
      choices: [
        {
          id: 'sell-to-buyer',
          label: `Vender y cobrar +$${netProfit.toLocaleString('en-US')}`,
          sublabel: `Pierdes +$${target.monthlyCashflow}/mes · Liquidez para saltar a un activo mayor`,
          sellAssetOffer: { assetId: target.id, offerPrice, closingFee },
          iqDelta: 4,
          happinessDelta: 5,
          mentorTip:
            'Padre Rico: Vender un activo maduro con plusvalía para reinvertir en uno mayor es cómo se acelera la Carrera de Ratas.',
          accent: 'emerald',
        },
        {
          id: 'hold-asset',
          label: 'Conservar el flujo mensual',
          sublabel: `Sigues cobrando +$${target.monthlyCashflow}/mes pasivos sin pagar cierre`,
          iqDelta: 2,
          mentorTip:
            'Padre Rico: Conservar un negocio o inmueble probado que ya fluye bien suele vencer a vender demasiado pronto.',
          accent: 'slate',
        },
      ],
    };
  }

  // 2) Downsized (Layoff) crisis — higher during Recession, teaches Emergency Fund!
  const layoffChance =
    state.layoffMonthsRemaining === 0 && state.month >= 5
      ? cycle === 'recession'
        ? 0.13
        : 0.05
      : 0;
  if (rng() < layoffChance) {
    const severanceCost = roundMoney(Math.max(400, fin.effectiveFixedExpenses * 0.35));
    return {
      id: randomId('evt', rng),
      kind: 'crisis',
      title: 'Recorte de Personal (Despido)',
      description:
        'Tu empresa anuncia una reestructuración repentina. Durante tu transición solo recibirás el 35% de tu sueldo en seguro de desempleo.',
      emoji: '💼',
      tone: 'negative',
      choices: [
        {
          id: 'survive-on-reserve',
          label: 'Apoyarte en tu fondo de emergencia',
          sublabel: '2 meses al 35% de salario (-10 Ánimo)',
          layoffMonths: 2,
          happinessDelta: -10,
          iqDelta: 4,
          mentorTip:
            'Padre Rico: Un solo salario es el ingreso más riesgoso. Por eso construimos fondo de emergencia y pasivos.',
          accent: 'rose',
        },
        {
          id: 'fast-placement',
          label: `Consultoría de recolocación (-$${severanceCost})`,
          sublabel: 'Solo 1 mes al 35% de salario (-5 Ánimo)',
          cashDelta: -severanceCost,
          layoffMonths: 1,
          happinessDelta: -5,
          iqDelta: 3,
          mentorTip:
            'Padre Rico: Invertir efectivo para volver rápido al juego protege tu flujo de caja.',
          accent: 'amber',
        },
      ],
    };
  }

  // 3) Asset vacancy / maintenance event if player owns assets
  if (state.ownedAssets.length > 0 && rng() < 0.14) {
    const target = pick(state.ownedAssets, rng);
    const cost = roundMoney(Math.max(350, Math.abs(target.monthlyCashflow) * 1.4));
    const cheap = roundMoney(cost * 0.45);
    return {
      id: randomId('evt', rng),
      kind: 'expense',
      title: 'Incidencia en Activo Propio',
      description: `Tu «${target.title}» sufrió una avería y 2 semanas de vacancia inesperadas. Necesita reparación para seguir generando renta.`,
      emoji: '🛠️',
      tone: 'choice',
      choices: [
        {
          id: 'pro-repair',
          label: `Reparación profesional (-$${cost})`,
          sublabel: 'Rápido y sin desgaste personal',
          cashDelta: -cost,
          iqDelta: 2,
          mentorTip:
            'Padre Rico: Todo activo real requiere reservas de mantenimiento. ¡Nunca te quedes con $0 en banco!',
          accent: 'amber',
        },
        {
          id: 'diy-repair',
          label: `Gestionarlo tú mismo (-$${cheap})`,
          sublabel: 'Ahorras efectivo pero cuesta -9 Salud y -6 Ánimo',
          cashDelta: -cheap,
          healthDelta: -9,
          happinessDelta: -6,
          accent: 'rose',
        },
      ],
    };
  }

  // 4) Family / Baby event (max 2 children, classic Cashflow 101 twist!)
  if (state.childrenCount < 2 && state.month >= 6 && rng() < 0.08) {
    const childCost = roundMoney(Math.max(260, state.fixedExpenses * 0.14));
    return {
      id: randomId('evt', rng),
      kind: 'life',
      title: '¡Llega un Nuevo Integrante a la Familia!',
      description: `¡Felicidades! Un evento inolvidable que llena tu vida de alegría, pero aumenta tus gastos fijos permanentes en +$${childCost}/mes.`,
      emoji: '👶',
      tone: 'positive',
      choices: [
        {
          id: 'welcome-baby',
          label: `¡Celebrar! (+$${childCost}/mes gastos)`,
          sublabel: '+22 Felicidad · Nuevo objetivo de libertad financiera',
          fixedExpenseDelta: childCost,
          happinessDelta: 22,
          addChild: true,
          iqDelta: 3,
          mentorTip:
            'Padre Rico: La familia motiva a acelerar tus activos. Ahora tu libertad financiera tiene un propósito aún mayor.',
          accent: 'emerald',
        },
      ],
    };
  }

  // 5) Roll across rich pool of 20+ Doodads, Stock Events, Opportunities, Expenses & Life!
  const bucket = rng();

  // 5A) DOODADS (Caprichos — Core Rich Dad Poor Dad temptation!)
  if (bucket < 0.28) {
    const doodads: Array<() => GameEvent> = [
      () => ({
        id: randomId('evt', rng),
        kind: 'doodad',
        title: 'Capricho: Smartphone Ultra Titanium',
        description:
          'Salió el nuevo teléfono de moda con cámara cinematográfica. Todos en tu oficina ya lo presumen.',
        emoji: '📱',
        tone: 'choice',
        choices: [
          {
            id: 'buy-phone-cash',
            label: 'Comprarlo de contado (-$1,150)',
            sublabel: '+14 Felicidad, pero reduce tu capital de inversión',
            cashDelta: -1150,
            happinessDelta: 14,
            mentorTip:
              'Padre Rico: Ese dinero invertido en un activo te pagaría un teléfono nuevo cada año.',
            accent: 'amber',
          },
          {
            id: 'buy-phone-credit',
            label: 'Sacarlo a meses sin pensar (+$110/mes)',
            sublabel: '+12 Felicidad · Agrega $1,300 de deuda mala',
            happinessDelta: 12,
            addLoan: { label: 'Tarjeta Smartphone', principal: 1300, monthlyPayment: 110 },
            iqDelta: -3,
            mentorTip:
              'Padre Rico: Financiar pasivos a crédito es la forma más rápida de quedar atrapado en la Carrera de Ratas.',
            accent: 'rose',
          },
          {
            id: 'skip-phone',
            label: 'Resistir y usar tu teléfono actual',
            sublabel: '-4 Ánimo · +4 IQ Financiero',
            happinessDelta: -4,
            iqDelta: 4,
            mentorTip:
              'Padre Rico: ¡Excelente disciplina! Los ricos compran lujos al final, pagados con el flujo de sus activos.',
            accent: 'emerald',
          },
        ],
      }),
      () => ({
        id: randomId('evt', rng),
        kind: 'doodad',
        title: 'Capricho: Auto Deportivo en Leasing',
        description:
          'Un concesionario te ofrece un coupé deportivo espectacular «con cero enganche» y cuotas mensuales.',
        emoji: '🏎️',
        tone: 'choice',
        choices: [
          {
            id: 'lease-car',
            label: 'Firmar el auto (+$420/mes cuota)',
            sublabel: '+22 Felicidad · Agrega $5,200 de deuda mala',
            happinessDelta: 22,
            addLoan: { label: 'Crédito Auto Deportivo', principal: 5200, monthlyPayment: 420 },
            iqDelta: -5,
            mentorTip:
              'Padre Rico: Un auto nuevo pierde valor al salir de la agencia y te cobra cada mes. Es el pasivo clásico.',
            accent: 'rose',
          },
          {
            id: 'reject-car',
            label: 'Rechazar y esperar a que un activo lo pague',
            sublabel: '-5 Ánimo · +5 IQ Financiero',
            happinessDelta: -5,
            iqDelta: 5,
            mentorTip:
              'Padre Rico: Pregúntate siempre «¿qué activo comprará este auto por mí?» en lugar de «¿me alcanza la cuota?».',
            accent: 'emerald',
          },
        ],
      }),
      () => ({
        id: randomId('evt', rng),
        kind: 'doodad',
        title: 'Capricho: Reloj de Lujo & Club Privado',
        description:
          'Te invitan a estrenar vestuario de diseñador y membresía en un club exclusivo de la ciudad.',
        emoji: '⌚',
        tone: 'choice',
        choices: [
          {
            id: 'buy-luxury',
            label: 'Darse el gusto (-$1,600)',
            sublabel: '+18 Felicidad · Sin deuda pero pierdes liquidez',
            cashDelta: -1600,
            happinessDelta: 18,
            accent: 'amber',
          },
          {
            id: 'skip-luxury',
            label: 'Guardar efectivo para activos',
            sublabel: '-4 Ánimo · +4 IQ Financiero',
            happinessDelta: -4,
            iqDelta: 4,
            mentorTip: 'Padre Rico: Parecer rico te mantiene pobre; construir flujo de caja te hace libre.',
            accent: 'emerald',
          },
        ],
      }),
      () => ({
        id: randomId('evt', rng),
        kind: 'doodad',
        title: 'Capricho: Viaje Todo Incluido con Amigos',
        description:
          'Tus amigos reservan un resort en el Caribe la próxima semana. Si vas te recargas al máximo, pero cuesta caro.',
        emoji: '✈️',
        tone: 'choice',
        choices: [
          {
            id: 'go-vacation',
            label: 'Ir al viaje (-$1,350)',
            sublabel: '+12 Salud, +20 Felicidad',
            cashDelta: -1350,
            healthDelta: 12,
            happinessDelta: 20,
            accent: 'amber',
          },
          {
            id: 'stay-focused',
            label: 'Pasar esta vez y hacer plan local (-$120)',
            sublabel: '+4 Salud · +3 IQ Financiero',
            cashDelta: -120,
            healthDelta: 4,
            iqDelta: 3,
            accent: 'emerald',
          },
        ],
      }),
    ];
    return pick(doodads, rng)();
  }

  // 5B) STOCK MARKET DRAMATIC EVENTS (OK4U Fire Sales, 2:1 Splits, Rallies, Crashes!)
  if (bucket < 0.56) {
    const ok4u = state.stocks.find((s) => s.ticker === 'OK4U');
    const marketEvents: Array<() => GameEvent> = [
      // Classic Cashflow 101 $5 OK4U Fire Sale!
      () => ({
        id: randomId('evt', rng),
        kind: 'market',
        title: '¡Liquidación Histórica en OK4U!',
        description:
          'Un rumor regulatorio desploma NovaBio Pharma (OK4U) hasta $5 por acción. En CashFlow 101, estas caídas son el trampolín de los millonarios.',
        emoji: '🧬',
        tone: 'choice',
        choices: [
          {
            id: 'ok4u-crash',
            label: 'Tomar nota e ir al Mercado',
            sublabel: 'OK4U cae a $5 · Oportunidad de compra masiva',
            stockImpacts: [{ ticker: 'OK4U', setPrice: 5 }],
            iqDelta: 3,
            mentorTip:
              'Padre Rico: Las ganancias se hacen cuando compras barato en pánico, no cuando vendes en euforia.',
            accent: 'emerald',
          },
        ],
      }),
      // OK4U FDA Approval Explosion!
      () => ({
        id: randomId('evt', rng),
        kind: 'market',
        title: '¡OK4U Aprueba Patente Revolucionaria!',
        description:
          'NovaBio Pharma supera ensayos clínicos y Wall Street se vuelve loco. El precio se dispara con fuerza.',
        emoji: '🚀',
        tone: 'positive',
        choices: [
          {
            id: 'ok4u-moon',
            label: '¡Celebrar el rally!',
            sublabel: `OK4U salta a $${Math.min(58, Math.max(36, Math.round((ok4u?.price ?? 18) * 1.9)))}`,
            stockImpacts: [
              {
                ticker: 'OK4U',
                setPrice: Math.min(58, Math.max(36, Math.round((ok4u?.price ?? 18) * 1.9))),
              },
            ],
            happinessDelta: 5,
            mentorTip:
              'Padre Rico: Si compraste OK4U barato, ahora puedes vender y convertir ganancias de bolsa en flujo pasivo real.',
            accent: 'emerald',
          },
        ],
      }),
      // Stock Split 2:1!
      () => ({
        id: randomId('evt', rng),
        kind: 'market',
        title: 'Split 2:1 en NovaBio (OK4U)',
        description:
          'La junta directiva anuncia un desdoblamiento 2 a 1: ¡si posees acciones de OK4U, tus títulos se duplican automáticamente!',
        emoji: '✨',
        tone: 'positive',
        choices: [
          {
            id: 'apply-split',
            label: 'Aplicar Split 2:1',
            sublabel: 'Duplica tus acciones de OK4U y ajusta precio a la mitad',
            stockImpacts: [{ ticker: 'OK4U', splitFactor: 2 }],
            happinessDelta: 4,
            iqDelta: 2,
            accent: 'emerald',
          },
        ],
      }),
      // Fixed NVXA + Broad Market Rally (previously bugged!)
      () => ({
        id: randomId('evt', rng),
        kind: 'market',
        title: 'Rally Tecnológico en Bolsa',
        description:
          'Resultados récord en inteligencia artificial impulsan a NovaTech AI (+16%) y arrastran al resto del mercado al alza (+6%).',
        emoji: '📈',
        tone: 'positive',
        choices: [
          {
            id: 'ride-tech-wave',
            label: 'Aprovechar el impulso',
            sublabel: 'NVXA +16% y resto de la bolsa +6%',
            stockImpacts: [
              { pctDelta: 0.06 },
              { ticker: 'NVXA', pctDelta: 0.1 }, // stacks on top of +6% -> ~+16%
            ],
            happinessDelta: 4,
            accent: 'emerald',
          },
        ],
      }),
      // Market Correction
      () => ({
        id: randomId('evt', rng),
        kind: 'market',
        title: 'Corrección Fuerte de Wall Street',
        description:
          'Suben las tasas de interés y hay ventas por pánico en bolsa. Quien tiene liquidez puede comprar grandes empresas con descuento.',
        emoji: '📉',
        tone: 'negative',
        choices: [
          {
            id: 'accept-correction',
            label: 'Mantener la calma y buscar ofertas',
            sublabel: 'Toda la bolsa cae -12%',
            stockImpacts: [{ pctDelta: -0.12 }],
            happinessDelta: -3,
            iqDelta: 2,
            mentorTip:
              'Padre Rico: Los inversores aficionados venden en pánico; los profesionales compran en rebajas.',
            accent: 'amber',
          },
        ],
      }),
      // Crypto Boom / Bust
      () => ({
        id: randomId('evt', rng),
        kind: 'market',
        title: 'Euforia Web3 en CyberCoin (BITX)',
        description:
          'Fondos institucionales anuncian entrada masiva en criptoactivos. BITX sube con violencia este mes.',
        emoji: '🪙',
        tone: 'positive',
        choices: [
          {
            id: 'crypto-surge',
            label: 'Ver cotización',
            sublabel: 'BITX +32%',
            stockImpacts: [{ ticker: 'BITX', pctDelta: 0.32 }],
            happinessDelta: 3,
            accent: 'emerald',
          },
        ],
      }),
    ];
    return pick(marketEvents, rng)();
  }

  // 5C) UNEXPECTED EXPENSES & TAXES
  if (bucket < 0.78) {
    const repair = roundMoney(Math.max(300, fin.effectiveFixedExpenses * 0.24));
    const diy = roundMoney(repair * 0.42);
    const baseTax = roundMoney(Math.max(450, state.salary * 0.18));
    const taxBill = state.hasLLC ? roundMoney(baseTax * 0.72) : baseTax;

    const expenseEvents: Array<() => GameEvent> = [
      () => ({
        id: randomId('evt', rng),
        kind: 'expense',
        title: 'Imprevisto de Transporte y Equipo',
        description:
          'Tu vehículo y tu equipo de trabajo necesitan mantenimiento urgente para no frenar tu mes.',
        emoji: '🔧',
        tone: 'choice',
        choices: [
          {
            id: 'pay-pro',
            label: `Taller oficial (-$${repair})`,
            sublabel: 'Cero estrés, conservas salud y ánimo',
            cashDelta: -repair,
            happinessDelta: 1,
            accent: 'amber',
          },
          {
            id: 'diy-fix',
            label: `Arreglo económico (-$${diy})`,
            sublabel: 'Ahorras efectivo pero te agota (-9 Salud, -6 Ánimo)',
            cashDelta: -diy,
            healthDelta: -9,
            happinessDelta: -6,
            accent: 'rose',
          },
        ],
      }),
      () => ({
        id: randomId('evt', rng),
        kind: 'expense',
        title: 'Ajuste Fiscal Anual (Impuestos)',
        description:
          'Hacienda ajusta tu declaración sobre ingresos salariales. Los empleados pagan el impuesto más alto antes de invertir.',
        emoji: '🧾',
        tone: 'choice',
        choices: [
          {
            id: 'pay-tax',
            label: `Pagar liquidación (-$${taxBill})`,
            sublabel: 'Cumples a tiempo sin recargos',
            cashDelta: -taxBill,
            iqDelta: 2,
            mentorTip:
              'Padre Rico: Los empleados ganan, pagan impuestos y gastan lo que sobra. Los inversores ganan, invierten y tributan mejor.',
            accent: 'amber',
          },
          {
            id: 'hire-accountant',
            label: `Contratar contador estratégico (-$${roundMoney(taxBill * 0.55)})`,
            sublabel: 'Ahorras impuestos legales y ganas +6 IQ Financiero',
            cashDelta: -roundMoney(taxBill * 0.55),
            iqDelta: 6,
            mentorTip:
              'Padre Rico: Un buen contador no es un gasto, es parte de tu equipo financiero.',
            accent: 'emerald',
          },
        ],
      }),
      () => ({
        id: randomId('evt', rng),
        kind: 'expense',
        title: 'Urgencia Dental Inesperada',
        description:
          'Un dolor repentino requiere atención odontológica inmediata este mes.',
        emoji: '🦷',
        tone: 'choice',
        choices: [
          {
            id: 'dental-full',
            label: `Clínica privada (-$${roundMoney(repair * 0.85)})`,
            sublabel: 'Recuperas bienestar rápido (+4 Salud)',
            cashDelta: -roundMoney(repair * 0.85),
            healthDelta: 4,
            accent: 'amber',
          },
          {
            id: 'dental-basic',
            label: `Atención básica (-$${roundMoney(repair * 0.35)})`,
            sublabel: 'Molestias durante la semana (-6 Salud, -5 Ánimo)',
            cashDelta: -roundMoney(repair * 0.35),
            healthDelta: -6,
            happinessDelta: -5,
            accent: 'rose',
          },
        ],
      }),
    ];
    return pick(expenseEvents, rng)();
  }

  // 5D) OPPORTUNITIES, CAREER & NETWORKING
  const bonus = roundMoney(Math.max(450, state.salary * 0.24));
  const oppEvents: Array<() => GameEvent> = [
    () => ({
      id: randomId('evt', rng),
      kind: 'opportunity',
      title: 'Proyecto Relámpago VIP',
      description:
        'Un cliente importante te propone liderar una entrega especial esta semana con una prima atractiva.',
      emoji: '💎',
      tone: 'choice',
      choices: [
        {
          id: 'take-bonus',
          label: `Aceptar reto (+$${bonus})`,
          sublabel: 'Inyecta liquidez (-8 Salud)',
          cashDelta: bonus,
          healthDelta: -8,
          happinessDelta: 3,
          accent: 'emerald',
        },
        {
          id: 'rest-instead',
          label: 'Priorizar descanso',
          sublabel: '+8 Salud, +8 Ánimo',
          healthDelta: 8,
          happinessDelta: 8,
          accent: 'slate',
        },
      ],
    }),
    () => ({
      id: randomId('evt', rng),
      kind: 'life',
      title: 'Cena con Club de Inversores',
      description:
        'Un grupo de inversores locales te invita a una cena privada para analizar propiedades y negocios.',
      emoji: '🥂',
      tone: 'choice',
      choices: [
        {
          id: 'attend-club',
          label: 'Asistir (-$260)',
          sublabel: '+10 IQ Financiero, +8 Ánimo y +2% salario',
          cashDelta: -260,
          iqDelta: 10,
          happinessDelta: 8,
          salaryPctDelta: 2,
          mentorTip:
            'Padre Rico: Rodéate de personas más inteligentes financieramente que tú; de ahí nacen los mejores tratos.',
          accent: 'emerald',
        },
        {
          id: 'skip-club',
          label: 'Quedarse en casa ahorrando',
          sublabel: 'Proteges efectivo (-3 Ánimo)',
          happinessDelta: -3,
          accent: 'slate',
        },
      ],
    }),
    () => ({
      id: randomId('evt', rng),
      kind: 'opportunity',
      title: 'Reembolso & Dividendos Extra',
      description:
        'Una devolución de comisiones y un bono por eficiencia caen directo a tu cuenta este mes.',
      emoji: '🎁',
      tone: 'positive',
      choices: [
        {
          id: 'claim-refund',
          label: `Cobrar +$${roundMoney(bonus * 0.7)}`,
          sublabel: 'Liquidez lista para tu siguiente activo',
          cashDelta: roundMoney(bonus * 0.7),
          happinessDelta: 5,
          accent: 'emerald',
        },
      ],
    }),
  ];

  return pick(oppEvents, rng)();
}
