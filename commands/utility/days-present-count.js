const { SlashCommandBuilder, MessageFlags, EmbedBuilder } = require("discord.js");
const { getDaysPresentLeaderboard, DAY_SHIFT_MS } = require("../../utils/voiceTime");
const { getRankMedal } = require("../../utils/utils");
const strings = require("../../localization/strings");

const MIN_DAYS = 1;
const MAX_DAYS = 366;
const DEFAULT_DAYS = 28;
const EMBED_DESCRIPTION_LIMIT = 4096;

function getLastNDays(n) {
    const shiftedNow = new Date(Date.now() - DAY_SHIFT_MS);
    const days = [];
    for (let d = n - 1; d >= 0; d--) {
        const date = new Date(shiftedNow.getTime() - d * 24 * 60 * 60 * 1000);
        days.push({
            dateStr: date.toISOString().slice(0, 10),
            dayOfWeek: date.getUTCDay(),
            dayOfMonth: date.getUTCDate(),
        });
    }
    return days;
}

function buildCalendarGrid(allDays, dayDates, t) {
    const dateSet = new Set(dayDates);
    const header = allDays.slice(0, 7).map((d) => t.DAY_SHORT[d.dayOfWeek].padStart(2)).join("  ");
    const rows = [];
    for (let i = 0; i < allDays.length; i += 7) {
        const cells = allDays
            .slice(i, i + 7)
            .map((d) => (dateSet.has(d.dateStr) ? String(d.dayOfMonth).padStart(2) : "  "))
            .join("  ");
        rows.push(`\`${cells}\``);
    }
    return `\`${header}\`\n${rows.join("\n")}`;
}

function buildMonthBreakdown(dayDates, t) {
    const byMonth = new Map();
    for (const dateStr of dayDates) {
        const monthKey = dateStr.slice(0, 7);
        if (!byMonth.has(monthKey)) byMonth.set(monthKey, []);
        byMonth.get(monthKey).push(String(Number(dateStr.slice(8, 10))));
    }
    return [...byMonth.entries()]
        .map(([monthKey, dayNums]) => `${t.MONTH[Number(monthKey.slice(5, 7)) - 1]}: ${dayNums.join(", ")}`)
        .join("\n");
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName("days-present-count")
        .setDescription(strings.en.DAYS_PRESENT_DESCRIPTION)
        .setDescriptionLocalizations({ pl: strings.pl.DAYS_PRESENT_DESCRIPTION })
        .addIntegerOption((option) =>
            option
                .setName("period")
                .setDescription(strings.en.DAYS_PRESENT_PERIOD_DESCRIPTION)
                .setDescriptionLocalizations({ pl: strings.pl.DAYS_PRESENT_PERIOD_DESCRIPTION })
                .setRequired(false)
                .setMinValue(MIN_DAYS)
                .setMaxValue(MAX_DAYS),
        ),
    async execute(interaction) {
        const days = interaction.options.getInteger("period") || DEFAULT_DAYS;
        const lang = interaction.locale?.startsWith("pl") ? "pl" : "en";
        const t = strings[lang];

        if (days < MIN_DAYS || days > MAX_DAYS) {
            return interaction.reply({
                content: strings.interpolate(t.DAYS_PRESENT_INVALID_RANGE, { min: MIN_DAYS, max: MAX_DAYS }),
                flags: [MessageFlags.Ephemeral],
            });
        }

        const leaderboard = getDaysPresentLeaderboard(interaction.guildId, days);

        if (leaderboard.size === 0) {
            return interaction.reply({
                content: t.DAYS_PRESENT_NO_DATA,
                flags: [MessageFlags.Ephemeral],
            });
        }

        // Sort by day count descending
        const sorted = [...leaderboard.entries()].sort((a, b) => b[1].length - a[1].length);

        const showCalendar = days % 7 === 0 && days <= 56;
        const periodDays = showCalendar ? getLastNDays(days) : [];

        const buildLines = (withListing) => {
            const lines = [];
            for (let i = 0; i < sorted.length; i++) {
                const [userId, dayDates] = sorted[i];
                let line = `${getRankMedal(i)} <@${userId}> — **${dayDates.length}**`;
                if (withListing) {
                    if (showCalendar) {
                        line += `\n${buildCalendarGrid(periodDays, dayDates, t)}`;
                    } else if (dayDates.length > 0) {
                        line += `\n${buildMonthBreakdown(dayDates, t)}`;
                    }
                }
                lines.push(line);
            }
            if (!withListing) {
                lines.push(`*${t.DAYS_PRESENT_LISTING_SKIPPED}*`);
            }
            return lines.join("\n");
        };

        // Leave headroom for the skipped-listing note and safety margin
        const description =
            buildLines(true).length <= EMBED_DESCRIPTION_LIMIT - 100
                ? buildLines(true)
                : buildLines(false);

        const embed = new EmbedBuilder()
            .setTitle(strings.interpolate(t.DAYS_PRESENT_TITLE, { days }))
            .setDescription(description)
            .setColor(0x5865f2)
            .setTimestamp();

        await interaction.reply({
            embeds: [embed],
            flags: [MessageFlags.Ephemeral],
        });
    },
    buildCalendarGrid,
    buildMonthBreakdown,
    getLastNDays,
};
