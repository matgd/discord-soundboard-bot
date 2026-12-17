const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { en, pl, interpolate } = require("../../localization/strings");
const {
    listAnniversaries,
    sortAnniversariesByProximity,
    buildAnniversaryListLines,
} = require("../../utils/anniversaries");
const {
    getDatePartsInTimeZone,
    DEFAULT_TIME_ZONE,
} = require("../../utils/scheduler");

const CMD_NAME = "anniversary-list";
const EPHEMERAL_FLAGS = [
    MessageFlags.Ephemeral,
    MessageFlags.SuppressNotifications,
];

module.exports = {
    cooldown: 10,
    data: new SlashCommandBuilder()
        .setName(CMD_NAME)
        .setDescription(en.ANNIVERSARY_LIST_CMD_DESCRIPTION)
        .setDescriptionLocalizations({
            pl: pl.ANNIVERSARY_LIST_CMD_DESCRIPTION,
        }),
    async execute(interaction) {
        const entries = listAnniversaries(interaction.guildId);
        if (entries.length === 0) {
            return interaction.reply({
                content: pl.ANNIVERSARY_LIST_EMPTY,
                flags: EPHEMERAL_FLAGS,
            });
        }
        const day = getDatePartsInTimeZone(new Date(), DEFAULT_TIME_ZONE).day;
        const sorted = sortAnniversariesByProximity(entries, day);
        const lines = buildAnniversaryListLines(sorted, day);
        const content = `${interpolate(pl.ANNIVERSARY_LIST_TITLE, { n: sorted.length })}\n${lines.join("\n")}`;
        return interaction.reply({ content, flags: EPHEMERAL_FLAGS });
    },
};
