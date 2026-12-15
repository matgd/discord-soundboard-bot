const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { loadSoundIds, getRecentSounds, formatTimestamp } = require('../../utils');
const { en, pl, interpolate } = require("../../localization/strings");

const CMD_NAME = 'refresh-sound-ids';
const LATEST_SOUNDS_COUNT = 10;
const ADMIN_PREFIX = '[ADMIN] ';

module.exports = {
    cooldown: 60,
    data: new SlashCommandBuilder()
        .setName(CMD_NAME)
        .setDescription(`${ADMIN_PREFIX}${en.REFRESH_SOUND_IDS}`)
        .setDescriptionLocalizations({
            pl: `${ADMIN_PREFIX}${pl.REFRESH_SOUND_IDS}`,
        })
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(interaction) {
        try {
            const { sounds, soundsIds } = loadSoundIds();
            // Update the client's sound data
            interaction.client.sounds = sounds;
            interaction.client.soundsIds = soundsIds;

            const recentSounds = getRecentSounds(LATEST_SOUNDS_COUNT);
            let content = interpolate(pl.SOUND_IDS_REFRESHED_LOADED_N_SOUNDS, { n: soundsIds.length });
            if (recentSounds.length > 0) {
                content += `\n\n${interpolate(pl.LATEST_SOUNDS, { n: recentSounds.length })}`;
                for (const sound of recentSounds) {
                    content += `\n- ${formatTimestamp(sound.mtime)} - ${sound.id}`;
                }
            }

            await interaction.reply({ 
                content, 
                flags: [MessageFlags.Ephemeral, MessageFlags.SuppressNotifications]
            });
        } catch (error) {
            console.error('Error refreshing sound IDs:', error);
            await interaction.reply({
                content: pl.FAILED_TO_REFRESH_SOUND_IDS,
                flags: [MessageFlags.Ephemeral, MessageFlags.SuppressNotifications],
            });
        }
    },
};
