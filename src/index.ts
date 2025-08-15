import { Telegraf, Context } from 'telegraf';
import { message } from 'telegraf/filters';
import { config } from './config';
import { sheetsService } from './sheets';

// Simple in-memory cache to prevent processing duplicate updates
const processedUpdates = new Set<number>();

const bot = new Telegraf(config.telegram.token);

// Middleware to ignore old or duplicate updates
bot.use(async (ctx, next) => {
  if (ctx.update.update_id) {
    if (processedUpdates.has(ctx.update.update_id)) {
      return; // Ignore duplicate update
    }
    processedUpdates.add(ctx.update.update_id);
    // Clean up old entries to prevent memory leak
    if (processedUpdates.size > 1000) {
      const oldestUpdateId = processedUpdates.values().next().value;
      processedUpdates.delete(oldestUpdateId);
    }
  }
  return next();
});

bot.start((ctx) => ctx.reply('Привет! Я бот для управления задачами. Подробнее в описании.'));

// Task creation logic
bot.on(message('text'), async (ctx) => {
  const text = ctx.message.text;
  const entities = ctx.message.entities || [];

  const mention = entities.find(e => e.type === 'mention');
  if (!mention) {
    return; // No mention, do nothing
  }

  const username = text.substring(mention.offset, mention.offset + mention.length);
  const assignee = await sheetsService.getAssigneeByUsername(username.substring(1)); // remove @

  if (!assignee) {
    return ctx.reply('Исполнитель не найден в листе Assignees.');
  }

  try {
    const taskId = `${Date.now()}-${ctx.message.message_id}`;
    const messageLink = `https://t.me/c/${String(ctx.chat.id).substring(4)}/${ctx.message.message_id}`;

    const task = await sheetsService.createTask({
      ID: taskId,
      Assignee: assignee.Username,
      TaskText: text,
      MessageLink: ctx.chat.type === 'supergroup' ? messageLink : '',
    });

    await ctx.reply(`Задача ${task.ID} создана для ${assignee.Username}`);

    try {
        if(assignee.ChatID) {
            await ctx.telegram.sendMessage(assignee.ChatID,
                `Новая задача для вас:\n\n` +
                `ID: ${task.ID}\n` +
                `Текст: ${task.TaskText}\n` +
                (task.MessageLink ? `Ссылка: ${task.MessageLink}`: '')
            );
        } else {
            await ctx.reply(`${assignee.Username}, напиши боту /start, чтобы получать личные уведомления.`);
        }
    } catch (error: any) {
        if (error.code === 403 || error.code === 400) {
            await ctx.reply(`${assignee.Username}, напиши боту /start, чтобы получать личные уведомления.`);
        } else {
            console.error('Failed to send DM to assignee:', error);
            await ctx.reply('Не удалось отправить ЛС исполнителю. Задача все равно создана.');
        }
    }
  } catch (error) {
    console.error('Failed to create task:', error);
    await ctx.reply('Произошла ошибка при создании задачи. Повторите позже.');
  }
});

// /done command to close a task
bot.command('done', async (ctx) => {
  const text = ctx.message.text;
  const parts = text.split(' ');
  if (parts.length < 2) {
    return ctx.reply('Используйте формат: /done <ID>');
  }
  const taskId = parts[1];

  try {
    const updatedTask = await sheetsService.updateTaskStatus(taskId, 'Completed');
    if (updatedTask) {
      await ctx.reply(`✅ Задача ${taskId} закрыта.`);
    } else {
      await ctx.reply(`Задача ${taskId} не найдена.`);
    }
  } catch (error) {
    console.error('Failed to close task:', error);
    await ctx.reply('Произошла ошибка при закрытии задачи. Повторите позже.');
  }
});

// Set up the webhook
const startBot = async () => {
  try {
    // The 'ts-node' environment might not have the webhook endpoint available during testing,
    // so we launch via polling in a non-production environment.
    // In a real deployment, you'd use the webhook.
    if (process.env.NODE_ENV === 'development') {
        console.log('Starting bot in development mode (polling)...');
        await bot.launch();
    } else {
        console.log('Starting bot in production mode (webhook)...');
        await bot.launch({
            webhook: {
                domain: config.telegram.webhookUrl,
                secret_token: config.telegram.webhookSecret,
            },
        });
    }
    console.log('Bot started successfully');
  } catch (error) {
    console.error('Failed to start bot:', error);
    process.exit(1);
  }
};

startBot();

// Graceful shutdown
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
