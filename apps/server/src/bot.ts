import { getDailyChallengeForDate, getUtcDateKey } from '@cashflow/shared';
import { Bot, InlineKeyboard } from 'grammy';
import { config } from './config.js';
import { getDailyProfile, getLeaderboard, getTopStreaks } from './db.js';

export function startTelegramBot(): Bot | null {
  if (!config.botToken) {
    console.log('ℹ️  BOT_TOKEN no configurado. El servidor corre en modo Mini App local sin bot de Telegram.');
    return null;
  }

  const bot = new Bot(config.botToken);

  bot.command('start', async (ctx) => {
    const keyboard = new InlineKeyboard().webApp('🚀 Abrir CashFlow', config.webappUrl);
    await ctx.reply(
      [
        '💸 *Bienvenido a CashFlow — Escape de la Carrera de Ratas*',
        '',
        'Invierte en bolsa (`OK4U`, ETFs, REITs), adquiere bienes raíces y negocios, funda tu LLC y domina el flujo de caja.',
        '',
        '🔥 *Nuevo:* Resuelve el *Pulso Diario* cada 24h (/pulso) para construir tu racha y ganar bonos en tu partida.',
        '🎯 *Meta:* Que tus *ingresos pasivos netos* superen tus gastos mensuales.',
      ].join('\n'),
      {
        parse_mode: 'Markdown',
        reply_markup: keyboard,
      },
    );
  });

  bot.command('pulso', async (ctx) => {
    const userId = String(ctx.from?.id ?? '');
    const dateKey = getUtcDateKey();
    const challenge = getDailyChallengeForDate(dateKey);
    const profile = userId ? getDailyProfile(userId, dateKey) : null;

    const keyboard = new InlineKeyboard().webApp(
      profile?.todayAnswered ? '🔥 Ver mi Racha en CashFlow' : '🔥 Resolver Pulso de Hoy',
      config.webappUrl,
    );

    const statusLine = profile?.todayAnswered
      ? `✅ Ya completaste el reto de hoy · Racha activa: *${profile.currentStreak} ${profile.currentStreak === 1 ? 'día' : 'días'}*`
      : `⏳ Reto de hoy disponible · Gana hasta *+$${challenge.rewardCash}* y *+${challenge.rewardIQ} IQ*`;

    await ctx.reply(
      [
        `${challenge.emoji} *Pulso Diario — ${challenge.title}*`,
        '',
        statusLine,
        'Abre la Mini App para responder en menos de 60 segundos y proteger tu racha 🔥.',
      ].join('\n'),
      {
        parse_mode: 'Markdown',
        reply_markup: keyboard,
      },
    );
  });

  bot.command('racha', async (ctx) => {
    const userId = String(ctx.from?.id ?? '');
    const profile = userId ? getDailyProfile(userId) : null;
    const leaders = getTopStreaks(8);

    const myStats = profile
      ? `🔥 *Tu racha:* ${profile.currentStreak} días (récord: ${profile.bestStreak}) · *${profile.totalXP} XP* (${profile.totalCorrect}/${profile.totalAnswered} aciertos)\n\n`
      : '';

    const board =
      leaders.length > 0
        ? leaders
            .map(
              (l, idx) =>
                `${idx + 1}. *${l.displayName}* — 🔥 ${l.currentStreak}d (máx ${l.bestStreak}d) · ${l.totalXP} XP`,
            )
            .join('\n')
        : 'Todavía nadie tiene racha activa. ¡Empieza hoy con /pulso!';

    await ctx.reply(`${myStats}🏆 *Top Rachas Diarias*\n\n${board}`, {
      parse_mode: 'Markdown',
    });
  });

  bot.command('ranking', async (ctx) => {
    const leaders = getLeaderboard(10);
    if (leaders.length === 0) {
      await ctx.reply('🏆 Todavía nadie ha escapado de la carrera de ratas. ¡Sé el primero con /start!');
      return;
    }

    const lines = leaders.map(
      (entry, idx) =>
        `${idx + 1}. *${entry.displayName}* — ${entry.wonAtMonth} meses (${entry.professionName}) · Patrimonio $${entry.netWorth.toLocaleString('en-US')}`,
    );
    await ctx.reply(`🏆 *Top Libertad Financiera*\n\n${lines.join('\n')}`, {
      parse_mode: 'Markdown',
    });
  });

  bot.command('ayuda', async (ctx) => {
    await ctx.reply(
      [
        '📘 *Comandos de CashFlow*',
        '/start — Abrir la Mini App',
        '/pulso — Reto financiero diario «¿Activo o Pasivo?»',
        '/racha — Ver tu racha diaria y el top de rachas',
        '/ranking — Top jugadores que escaparon en menos meses',
      ].join('\n'),
      { parse_mode: 'Markdown' },
    );
  });

  bot.catch((err) => {
    console.error('Error en bot de Telegram:', err.message);
  });

  bot.start({
    onStart: (info) => {
      console.log(`🤖 Bot de Telegram activo: @${info.username}`);
    },
  });

  return bot;
}
