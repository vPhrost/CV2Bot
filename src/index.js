require('dotenv').config();

const fs = require('fs');
const path = require('path');
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  Events,
  GatewayIntentBits,
  ModalBuilder,
  PermissionFlagsBits,
  REST,
  Routes,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle
} = require('discord.js');

const config = require('./config/gameConfig');

const STATUS_PATH = path.join(__dirname, 'data', 'status.json');
const sessions = new Map(); // userId -> build session

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function getRace(id) {
  return config.races.find(r => r.id === id) || config.races[0];
}

function getClan(raceId, clanId) {
  const list = config.clansByRace[raceId] || [];
  return list.find(c => c.id === clanId) || list[0] || { id: 'none', label: 'None', bonus: 'No bonus' };
}

function getTrait(id) {
  return config.mainTraits.find(t => t.id === id) || config.mainTraits[0];
}

function getModifier(id) {
  return config.modifiers.find(m => m.id === id);
}

function getModifierCategories(type) {
  const categories = new Set();
  for (const mod of config.modifiers) {
    if (!type || mod.type === type) categories.add(mod.category);
  }
  return [...categories].sort();
}

function getModifiersByTypeCategory(type, category) {
  return config.modifiers
    .filter(m => m.type === type && m.category === category)
    .sort((a, b) => a.label.localeCompare(b.label));
}

function createDefaultSession(user) {
  const base = clone(config.defaultBuild);
  const race = getRace(base.race);
  const clan = getClan(base.race, base.clan);

  return {
    userId: user.id,
    username: user.username,
    messageId: null,
    channelId: null,
    race: race.id,
    clan: clan.id,
    mainTrait: base.mainTrait,
    stats: base.stats,
    modifiers: [],
    finished: false
  };
}

function calculateSpirit(session) {
  return session.modifiers.reduce((total, id) => {
    const mod = getModifier(id);
    return total + (mod ? mod.spiritCost : 0);
  }, 0);
}

function calculateBuildType(session) {
  const mods = session.modifiers.map(getModifier).filter(Boolean);
  const counts = {};
  for (const mod of mods) counts[mod.category] = (counts[mod.category] || 0) + 1;

  const strongestCategory = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const race = getRace(session.race).label;

  const highestStat = Object.entries(session.stats).sort((a, b) => b[1] - a[1])[0];
  const statLabel = highestStat ? highestStat[0] : 'Balanced';

  if (!strongestCategory) return `${race} ${statLabel} Build`;
  return `${race} ${strongestCategory} ${statLabel} Build`;
}

function buildAnalysis(session) {
  const race = getRace(session.race).label;
  const trait = getTrait(session.mainTrait).label;
  const stats = session.stats;
  const mods = session.modifiers.map(getModifier).filter(Boolean);
  const active = mods.filter(m => m.type === 'Active').length;
  const passive = mods.filter(m => m.type === 'Passive').length;

  const strengths = [];
  const weaknesses = [];

  if (stats.Reiatsu >= 50) strengths.push('high ability damage');
  if (stats.Strength >= 50) strengths.push('strong melee pressure');
  if (stats.Speed >= 50) strengths.push('strong mobility');
  if (stats.Durability <= 20) weaknesses.push('low durability');
  if (stats.Focus <= 20) weaknesses.push('low cooldown/control flow');
  if (active === 0) weaknesses.push('no active tools selected');
  if (passive > active && active > 0) strengths.push('passive-heavy efficiency');

  if (race === 'Quincy') strengths.push('ranged pressure identity');
  if (race === 'Hollow') strengths.push('aggressive pressure identity');
  if (race === 'Soul Reaper') strengths.push('hybrid flexibility');

  const s = strengths.length ? strengths.join(', ') : 'balanced but not specialized';
  const w = weaknesses.length ? weaknesses.join(', ') : 'no major obvious weakness';

  return `**Trait:** ${trait}\n**Strength:** ${s}.\n**Weakness:** ${w}.`;
}

function formatStats(session) {
  return config.stats
    .map(stat => `**${stat}:** ${Number(session.stats[stat] || 0)}`)
    .join('\n');
}

function formatModifiers(session, type) {
  const mods = session.modifiers.map(getModifier).filter(Boolean).filter(m => m.type === type);
  if (!mods.length) return 'None selected';
  return mods.map(m => `• **${m.label}** — ${m.spiritCost} Spirit`).join('\n');
}

function buildPlayerCard(session) {
  const race = getRace(session.race);
  const clan = getClan(session.race, session.clan);
  const trait = getTrait(session.mainTrait);
  const used = calculateSpirit(session);
  const remaining = config.maxSpirit - used;
  const isOver = used > config.maxSpirit;

  return new EmbedBuilder()
    .setTitle(`${session.username}'s Test Build`)
    .setColor(isOver ? 0xed4245 : race.color)
    .setDescription([
      `**Build Type:** ${calculateBuildType(session)}`,
      `**Race:** ${race.emoji} ${race.label}`,
      `**Clan:** ${clan.label}`,
      `**Main Trait:** ${trait.label}`,
      `**Spirit Load:** ${used} / ${config.maxSpirit}`,
      `**Remaining:** ${remaining}`
    ].join('\n'))
    .addFields(
      { name: 'Stats', value: formatStats(session), inline: true },
      { name: 'Active Modifiers', value: formatModifiers(session, 'Active').slice(0, 1024), inline: false },
      { name: 'Passive Modifiers', value: formatModifiers(session, 'Passive').slice(0, 1024), inline: false },
      { name: 'Build Analysis', value: buildAnalysis(session).slice(0, 1024), inline: false }
    )
    .setFooter({ text: 'Bleach CC Build Tester • Not final balance' });
}

function raceSelect(session) {
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(`tb:race:${session.userId}`)
      .setPlaceholder('Select Race')
      .addOptions(config.races.map(r => ({
        label: r.label,
        value: r.id,
        emoji: r.emoji,
        default: session.race === r.id
      })))
  );
}

function clanSelect(session) {
  const clans = config.clansByRace[session.race] || [];
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(`tb:clan:${session.userId}`)
      .setPlaceholder('Select Clan')
      .addOptions(clans.slice(0, 25).map(c => ({
        label: c.label,
        value: c.id,
        description: c.bonus?.slice(0, 100) || 'Clan option',
        default: session.clan === c.id
      })))
  );
}

function traitSelect(session) {
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(`tb:trait:${session.userId}`)
      .setPlaceholder('Select Main Trait')
      .addOptions(config.mainTraits.slice(0, 25).map(t => ({
        label: t.label,
        value: t.id,
        description: t.description.slice(0, 100),
        default: session.mainTrait === t.id
      })))
  );
}

function mainButtons(session) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`tb:stats:${session.userId}`).setLabel('Edit Stats').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`tb:add_active:${session.userId}`).setLabel('Add Active').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`tb:add_passive:${session.userId}`).setLabel('Add Passive').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`tb:remove:${session.userId}`).setLabel('Remove').setStyle(ButtonStyle.Danger)
  );
}

function finalButtons(session) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`tb:reset:${session.userId}`).setLabel('Reset').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`tb:finish:${session.userId}`).setLabel('Finish / Share').setStyle(ButtonStyle.Success)
  );
}

function buildComponents(session) {
  return [raceSelect(session), clanSelect(session), traitSelect(session), mainButtons(session), finalButtons(session)];
}

async function updateBuildMessage(interaction, session, responseMode = 'update') {
  const payload = { embeds: [buildPlayerCard(session)], components: buildComponents(session) };

  if (responseMode === 'update' && interaction.isMessageComponent()) {
    return interaction.update(payload);
  }

  if (session.channelId && session.messageId) {
    const channel = await client.channels.fetch(session.channelId).catch(() => null);
    const message = channel ? await channel.messages.fetch(session.messageId).catch(() => null) : null;
    if (message) await message.edit(payload).catch(() => null);
  }

  if (!interaction.replied && !interaction.deferred) {
    return interaction.reply({ content: 'Build updated.', ephemeral: true });
  }
  return interaction.followUp({ content: 'Build updated.', ephemeral: true }).catch(() => null);
}

function ensureOwner(interaction, ownerId) {
  if (interaction.user.id !== ownerId) {
    interaction.reply({ content: 'This build editor belongs to someone else.', ephemeral: true }).catch(() => null);
    return false;
  }
  return true;
}

function readStatus() {
  try {
    return JSON.parse(fs.readFileSync(STATUS_PATH, 'utf8'));
  } catch {
    return { status: 'development', updatedBy: 'System', updatedAt: 'Unknown' };
  }
}

function writeStatus(statusObj) {
  fs.writeFileSync(STATUS_PATH, JSON.stringify(statusObj, null, 2));
}

function canManageStatus(member) {
  if (!member) return false;
  if (member.permissions?.has(PermissionFlagsBits.Administrator)) return true;
  return config.statusManagerRoleIds.some(id => member.roles.cache.has(id));
}

async function registerCommands() {
  const commands = [
    new SlashCommandBuilder()
      .setName('testbuild')
      .setDescription('Open the interactive Bleach CC build tester.'),

    new SlashCommandBuilder()
      .setName('gamestatus')
      .setDescription('Check whether the game is open, testing, closed, or in development.'),

    new SlashCommandBuilder()
      .setName('setgamestatus')
      .setDescription('Update the current game status. Staff only.')
      .addStringOption(option =>
        option.setName('status')
          .setDescription('New game status')
          .setRequired(true)
          .addChoices(
            ...Object.entries(config.gameStatuses).map(([value, data]) => ({ name: data.label, value }))
          )
      ),

    new SlashCommandBuilder()
      .setName('modifiers')
      .setDescription('View available modifiers by type/category.')
      .addStringOption(option =>
        option.setName('type')
          .setDescription('Modifier type')
          .setRequired(false)
          .addChoices(
            { name: 'Active', value: 'Active' },
            { name: 'Passive', value: 'Passive' }
          )
      )
      .addStringOption(option =>
        option.setName('category')
          .setDescription('Optional category name from config, such as Kido, Quincy, Kenjutsu, Spirit, Defense')
          .setRequired(false)
      )
  ].map(c => c.toJSON());

  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

  if (process.env.GUILD_ID) {
    await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), { body: commands });
    console.log('Registered guild commands.');
  } else {
    await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commands });
    console.log('Registered global commands.');
  }
}

client.once(Events.ClientReady, async () => {
  console.log(`Logged in as ${client.user.tag}`);
  await registerCommands().catch(console.error);
});

client.on(Events.InteractionCreate, async interaction => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'testbuild') {
        const session = createDefaultSession(interaction.user);
        sessions.set(interaction.user.id, session);

        const reply = await interaction.reply({
          embeds: [buildPlayerCard(session)],
          components: buildComponents(session),
          fetchReply: true
        });

        session.messageId = reply.id;
        session.channelId = reply.channelId;
        sessions.set(interaction.user.id, session);
        return;
      }

      if (interaction.commandName === 'gamestatus') {
        const saved = readStatus();
        const info = config.gameStatuses[saved.status] || config.gameStatuses.development;
        const embed = new EmbedBuilder()
          .setTitle('Game Status')
          .setColor(info.color)
          .setDescription(`**Status:** ${info.emoji} ${info.label}\n**Last Updated By:** ${saved.updatedBy}\n**Updated At:** ${saved.updatedAt}`);
        return interaction.reply({ embeds: [embed] });
      }

      if (interaction.commandName === 'setgamestatus') {
        if (!canManageStatus(interaction.member)) {
          return interaction.reply({ content: 'You do not have permission to change the game status.', ephemeral: true });
        }

        const status = interaction.options.getString('status', true);
        const info = config.gameStatuses[status] || config.gameStatuses.development;
        const saved = {
          status,
          updatedBy: interaction.user.tag,
          updatedAt: new Date().toISOString()
        };
        writeStatus(saved);

        const embed = new EmbedBuilder()
          .setTitle('Game Status Updated')
          .setColor(info.color)
          .setDescription(`**New Status:** ${info.emoji} ${info.label}\n**Updated By:** ${interaction.user}`);
        return interaction.reply({ embeds: [embed] });
      }

      if (interaction.commandName === 'modifiers') {
        const type = interaction.options.getString('type');
        const category = interaction.options.getString('category');
        let mods = config.modifiers;
        if (type) mods = mods.filter(m => m.type === type);
        if (category) mods = mods.filter(m => m.category.toLowerCase() === category.toLowerCase());

        const embed = new EmbedBuilder()
          .setTitle('Available Modifiers')
          .setColor(0x9cc9ff)
          .setDescription(mods.length ? mods.map(m => `• **${m.label}** [${m.type}/${m.category}] — ${m.spiritCost} Spirit`).slice(0, 35).join('\n') : 'No modifiers found.');
        return interaction.reply({ embeds: [embed], ephemeral: true });
      }
    }

    if (interaction.isStringSelectMenu()) {
      const [prefix, action, ownerId, extra] = interaction.customId.split(':');
      if (prefix !== 'tb') return;
      if (!ensureOwner(interaction, ownerId)) return;

      const session = sessions.get(ownerId);
      if (!session) return interaction.reply({ content: 'This build session expired. Run /testbuild again.', ephemeral: true });

      if (action === 'race') {
        session.race = interaction.values[0];
        const clans = config.clansByRace[session.race] || [];
        session.clan = clans[0]?.id || 'none';
        return updateBuildMessage(interaction, session, 'update');
      }

      if (action === 'clan') {
        session.clan = interaction.values[0];
        return updateBuildMessage(interaction, session, 'update');
      }

      if (action === 'trait') {
        session.mainTrait = interaction.values[0];
        return updateBuildMessage(interaction, session, 'update');
      }

      if (action === 'add_category') {
        const type = extra;
        const category = interaction.values[0];
        const mods = getModifiersByTypeCategory(type, category).slice(0, 25);
        if (!mods.length) return interaction.update({ content: 'No modifiers in this category.', components: [] });

        const row = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId(`tb:add_mod:${ownerId}:${type}:${category}`)
            .setPlaceholder(`Select ${category} ${type} Modifier`)
            .addOptions(mods.map(m => ({
              label: m.label,
              value: m.id,
              description: `${m.spiritCost} Spirit • ${m.description}`.slice(0, 100)
            })))
        );
        return interaction.update({ content: `Choose a ${category} ${type} modifier:`, components: [row] });
      }

      if (action === 'add_mod') {
        const modId = interaction.values[0];
        const mod = getModifier(modId);
        if (!mod) return interaction.reply({ content: 'That modifier does not exist in config.', ephemeral: true });
        if (session.modifiers.includes(modId)) return interaction.reply({ content: `You already selected **${mod.label}**.`, ephemeral: true });

        const current = calculateSpirit(session);
        const next = current + mod.spiritCost;
        if (next > config.maxSpirit) {
          return interaction.reply({
            content: `Cannot add **${mod.label}**. Spirit Load would become **${next} / ${config.maxSpirit}**.`,
            ephemeral: true
          });
        }

        session.modifiers.push(modId);
        await interaction.update({ content: `Added **${mod.label}**.`, components: [] });
        return updateBuildMessage(interaction, session, 'followup');
      }

      if (action === 'remove_mod') {
        const modId = interaction.values[0];
        session.modifiers = session.modifiers.filter(id => id !== modId);
        await interaction.update({ content: 'Modifier removed.', components: [] });
        return updateBuildMessage(interaction, session, 'followup');
      }
    }

    if (interaction.isButton()) {
      const [prefix, action, ownerId] = interaction.customId.split(':');
      if (prefix !== 'tb') return;
      if (!ensureOwner(interaction, ownerId)) return;

      let session = sessions.get(ownerId);
      if (!session) return interaction.reply({ content: 'This build session expired. Run /testbuild again.', ephemeral: true });

      if (action === 'stats') {
        const modal = new ModalBuilder()
          .setCustomId(`tb:stats_modal:${ownerId}`)
          .setTitle('Edit Build Stats');

        modal.addComponents(
          new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('strength').setLabel('Strength').setStyle(TextInputStyle.Short).setRequired(true).setValue(String(session.stats.Strength || 0))),
          new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('speed').setLabel('Speed').setStyle(TextInputStyle.Short).setRequired(true).setValue(String(session.stats.Speed || 0))),
          new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('durability').setLabel('Durability').setStyle(TextInputStyle.Short).setRequired(true).setValue(String(session.stats.Durability || 0))),
          new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('reiatsu').setLabel('Reiatsu').setStyle(TextInputStyle.Short).setRequired(true).setValue(String(session.stats.Reiatsu || 0))),
          new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('focus_instinct').setLabel('Focus, Instinct').setPlaceholder('Example: 40, 25').setStyle(TextInputStyle.Short).setRequired(true).setValue(`${session.stats.Focus || 0}, ${session.stats.Instinct || 0}`))
        );
        return interaction.showModal(modal);
      }

      if (action === 'add_active' || action === 'add_passive') {
        const type = action === 'add_active' ? 'Active' : 'Passive';
        const categories = getModifierCategories(type).slice(0, 25);
        if (!categories.length) return interaction.reply({ content: `No ${type} modifiers configured.`, ephemeral: true });

        const row = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId(`tb:add_category:${ownerId}:${type}`)
            .setPlaceholder(`Select ${type} Category`)
            .addOptions(categories.map(c => ({ label: c, value: c })))
        );
        return interaction.reply({ content: `Choose a ${type} category:`, components: [row], ephemeral: true });
      }

      if (action === 'remove') {
        if (!session.modifiers.length) return interaction.reply({ content: 'No modifiers to remove.', ephemeral: true });
        const selectedMods = session.modifiers.map(getModifier).filter(Boolean).slice(0, 25);
        const row = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId(`tb:remove_mod:${ownerId}`)
            .setPlaceholder('Select Modifier To Remove')
            .addOptions(selectedMods.map(m => ({ label: m.label, value: m.id, description: `${m.spiritCost} Spirit • ${m.type}` })))
        );
        return interaction.reply({ content: 'Choose a modifier to remove:', components: [row], ephemeral: true });
      }

      if (action === 'reset') {
        session = createDefaultSession(interaction.user);
        session.messageId = interaction.message.id;
        session.channelId = interaction.channelId;
        sessions.set(ownerId, session);
        return updateBuildMessage(interaction, session, 'update');
      }

      if (action === 'finish') {
        const finalEmbed = buildPlayerCard(session).setTitle(`${session.username}'s Shared Test Build`);
        await interaction.reply({ embeds: [finalEmbed] });
        return interaction.message.edit({ components: [] }).catch(() => null);
      }
    }

    if (interaction.isModalSubmit()) {
      const [prefix, action, ownerId] = interaction.customId.split(':');
      if (prefix !== 'tb' || action !== 'stats_modal') return;
      if (!ensureOwner(interaction, ownerId)) return;

      const session = sessions.get(ownerId);
      if (!session) return interaction.reply({ content: 'This build session expired. Run /testbuild again.', ephemeral: true });

      const parse = (id) => {
        const n = Number(interaction.fields.getTextInputValue(id));
        return Number.isFinite(n) ? Math.max(0, Math.min(999, Math.floor(n))) : 0;
      };

      const focusInstinctRaw = interaction.fields.getTextInputValue('focus_instinct');
      const [focusRaw, instinctRaw] = focusInstinctRaw.split(',').map(x => Number(x.trim()));

      session.stats.Strength = parse('strength');
      session.stats.Speed = parse('speed');
      session.stats.Durability = parse('durability');
      session.stats.Reiatsu = parse('reiatsu');
      session.stats.Focus = Number.isFinite(focusRaw) ? Math.max(0, Math.min(999, Math.floor(focusRaw))) : 0;
      session.stats.Instinct = Number.isFinite(instinctRaw) ? Math.max(0, Math.min(999, Math.floor(instinctRaw))) : 0;

      await interaction.reply({ content: 'Stats updated.', ephemeral: true });
      return updateBuildMessage(interaction, session, 'followup');
    }
  } catch (error) {
    console.error(error);
    if (interaction.isRepliable()) {
      const message = { content: 'Something went wrong while handling that interaction.', ephemeral: true };
      if (interaction.replied || interaction.deferred) await interaction.followUp(message).catch(() => null);
      else await interaction.reply(message).catch(() => null);
    }
  }
});

if (!process.env.DISCORD_TOKEN || !process.env.CLIENT_ID) {
  console.error('Missing DISCORD_TOKEN or CLIENT_ID. Copy .env.example to .env and fill it out.');
  process.exit(1);
}

client.login(process.env.DISCORD_TOKEN);
