const {
    SlashCommandBuilder,
    MessageFlags,
    PermissionFlagsBits,
    ChannelType,
} = require("discord.js");
const { en, pl, interpolate } = require("../../localization/strings");
const {
    isValidAnniversaryDate,
    isValidEmoji,
    addAnniversary,
    removeAnniversary,
    listAnniversaries,
    setNotificationChannel,
    buildAnniversaryPreviewEmbed,
    sortAnniversariesByProximity,
    buildAnniversaryListLines,
    DEFAULT_EMOJI,
} = require("../../utils/anniversaries");
const {
    getDatePartsInTimeZone,
    DEFAULT_TIME_ZONE,
} = require("../../utils/scheduler");

const ADMIN_PREFIX = "[ADMIN] ";
const CMD_NAME = "anniversary";
const EPHEMERAL_FLAGS = [
    MessageFlags.Ephemeral,
    MessageFlags.SuppressNotifications,
];

module.exports = {
    cooldown: 5,
    data: new SlashCommandBuilder()
        .setName(CMD_NAME)
        .setDescription(`${ADMIN_PREFIX}${en.ANNIVERSARY_CMD_DESCRIPTION}`)
        .setDescriptionLocalizations({
            pl: `${ADMIN_PREFIX}${pl.ANNIVERSARY_CMD_DESCRIPTION}`,
        })
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand((sub) =>
            sub
                .setName("add")
                .setDescription(en.ANNIVERSARY_ADD_DESCRIPTION)
                .setDescriptionLocalizations({
                    pl: pl.ANNIVERSARY_ADD_DESCRIPTION,
                })
                .addStringOption((option) =>
                    option
                        .setName("data")
                        .setDescription(en.ANNIVERSARY_DATE_OPTION)
                        .setDescriptionLocalizations({
                            pl: pl.ANNIVERSARY_DATE_OPTION,
                        })
                        .setRequired(true)
                        .setMaxLength(10),
                )
                .addStringOption((option) =>
                    option
                        .setName("opis")
                        .setDescription(en.ANNIVERSARY_DESCRIPTION_OPTION)
                        .setDescriptionLocalizations({
                            pl: pl.ANNIVERSARY_DESCRIPTION_OPTION,
                        })
                        .setRequired(true)
                        .setMaxLength(100),
                )
                .addStringOption((option) =>
                    option
                        .setName("emoji")
                        .setDescription(en.ANNIVERSARY_EMOJI_OPTION)
                        .setDescriptionLocalizations({
                            pl: pl.ANNIVERSARY_EMOJI_OPTION,
                        })
                        .setRequired(false)
                        .setMaxLength(64),
                ),
        )
        .addSubcommand((sub) =>
            sub
                .setName("remove")
                .setDescription(en.ANNIVERSARY_REMOVE_DESCRIPTION)
                .setDescriptionLocalizations({
                    pl: pl.ANNIVERSARY_REMOVE_DESCRIPTION,
                })
                .addStringOption((option) =>
                    option
                        .setName("opis")
                        .setDescription(en.ANNIVERSARY_DESCRIPTION_OPTION)
                        .setDescriptionLocalizations({
                            pl: pl.ANNIVERSARY_DESCRIPTION_OPTION,
                        })
                        .setRequired(true)
                        .setMaxLength(100)
                        .setAutocomplete(true),
                ),
        )
        .addSubcommand((sub) =>
            sub
                .setName("list")
                .setDescription(en.ANNIVERSARY_LIST_DESCRIPTION)
                .setDescriptionLocalizations({
                    pl: pl.ANNIVERSARY_LIST_DESCRIPTION,
                }),
        )
        .addSubcommand((sub) =>
            sub
                .setName("channel")
                .setDescription(en.ANNIVERSARY_CHANNEL_DESCRIPTION)
                .setDescriptionLocalizations({
                    pl: pl.ANNIVERSARY_CHANNEL_DESCRIPTION,
                })
                .addChannelOption((option) =>
                    option
                        .setName("kanał")
                        .setDescription(en.ANNIVERSARY_CHANNEL_OPTION)
                        .setDescriptionLocalizations({
                            pl: pl.ANNIVERSARY_CHANNEL_OPTION,
                        })
                        .addChannelTypes(
                            ChannelType.GuildText,
                            ChannelType.GuildAnnouncement,
                        )
                        .setRequired(true),
                ),
        )
        .addSubcommand((sub) =>
            sub
                .setName("test")
                .setDescription(en.ANNIVERSARY_TEST_DESCRIPTION)
                .setDescriptionLocalizations({
                    pl: pl.ANNIVERSARY_TEST_DESCRIPTION,
                }),
        ),
    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const guildId = interaction.guildId;

        switch (subcommand) {
            case "add": {
                const date = interaction.options.getString("data", true);
                const description = interaction.options.getString("opis", true);
                const emoji = interaction.options.getString("emoji");

                if (!isValidAnniversaryDate(date)) {
                    return interaction.reply({
                        content: pl.ANNIVERSARY_INVALID_DATE,
                        flags: EPHEMERAL_FLAGS,
                    });
                }
                if (emoji !== null && !isValidEmoji(emoji)) {
                    return interaction.reply({
                        content: pl.ANNIVERSARY_INVALID_EMOJI,
                        flags: EPHEMERAL_FLAGS,
                    });
                }
                const added = addAnniversary(
                    guildId,
                    date,
                    description,
                    emoji ?? DEFAULT_EMOJI,
                );
                const content = added
                    ? interpolate(pl.ANNIVERSARY_ADDED, { date, description })
                    : pl.ANNIVERSARY_ALREADY_EXISTS;
                return interaction.reply({ content, flags: EPHEMERAL_FLAGS });
            }
            case "remove": {
                const description = interaction.options.getString("opis", true);
                const removed = removeAnniversary(guildId, description);
                const content = removed
                    ? interpolate(pl.ANNIVERSARY_REMOVED, { description })
                    : interpolate(pl.ANNIVERSARY_NOT_FOUND, { description });
                return interaction.reply({ content, flags: EPHEMERAL_FLAGS });
            }
            case "list": {
                const entries = listAnniversaries(guildId);
                if (entries.length === 0) {
                    return interaction.reply({
                        content: pl.ANNIVERSARY_LIST_EMPTY,
                        flags: EPHEMERAL_FLAGS,
                    });
                }
                const day = getDatePartsInTimeZone(
                    new Date(),
                    DEFAULT_TIME_ZONE,
                ).day;
                const sorted = sortAnniversariesByProximity(entries, day);
                const lines = buildAnniversaryListLines(sorted, day);
                const content = `${interpolate(pl.ANNIVERSARY_LIST_TITLE, { n: sorted.length })}\n${lines.join("\n")}`;
                return interaction.reply({ content, flags: EPHEMERAL_FLAGS });
            }
            case "channel": {
                const channel = interaction.options.getChannel("kanał", true);
                setNotificationChannel(guildId, channel.id);
                const content = interpolate(pl.ANNIVERSARY_CHANNEL_SET, {
                    channel: `<#${channel.id}>`,
                });
                return interaction.reply({ content, flags: EPHEMERAL_FLAGS });
            }
            case "test": {
                const entries = listAnniversaries(guildId);
                if (entries.length === 0) {
                    return interaction.reply({
                        content: pl.ANNIVERSARY_TEST_EMPTY,
                        flags: EPHEMERAL_FLAGS,
                    });
                }
                const day = getDatePartsInTimeZone(
                    new Date(),
                    DEFAULT_TIME_ZONE,
                ).day;
                const embed = buildAnniversaryPreviewEmbed(entries, day);
                return interaction.reply({
                    embeds: [embed],
                    flags: EPHEMERAL_FLAGS,
                });
            }
        }
    },
    async autocomplete(interaction) {
        const focused = interaction.options.getFocused(true);
        if (focused.name !== "opis") {
            return interaction.respond([]);
        }
        const query = focused.value.toLowerCase();
        const choices = listAnniversaries(interaction.guildId)
            .filter((entry) => entry.description.toLowerCase().includes(query))
            .slice(0, 25)
            .map((entry) => ({
                name: `${entry.date} — ${entry.description}`.slice(0, 100),
                value: entry.description.slice(0, 100),
            }));
        return interaction.respond(choices);
    },
};
