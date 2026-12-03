import { Bot, InlineKeyboard } from 'grammy';
import { config } from './config.js';
import { getLeaderboard } from './db.js';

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
        'Invierte en bolsa, compra propiedades y negocios, controla tus deudas y equilibra tu salud y felicidad.',
        '',
        '🎯 *Meta:* Logra que tus *ingresos pasivos* superen tus *gastos mensuales*.',
      ].join('\n'),
      {
        parse_mode: 'Markdown',
        reply_markup: keyboard,
      },
    );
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
        '📘 *Cómo jugar CashFlow*',
        '1. Elige una profesión inicial.',
        '2. Usa tu flujo de caja y energía mensual para comprar acciones con dividendos, propiedades o negocios.',
        '3. Cuida tu Salud y Felicidad en la pestaña *Vida* para evitar gastos por burnout.',
        '4. Avanza mes a mes, resuelve eventos y alcanza el *100% de Libertad Financiera*.',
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
