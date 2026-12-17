const fs = require("node:fs");
const path = require("node:path");
const { EmbedBuilder } = require("discord.js");
const { pl, interpolate } = require("../localization/strings");

const ANNIVERSARIES_PATH = path.join(
    __dirname,
    "../dataStore/anniversaries.json",
);
const EMBED_COLOR = 0xf1c40f;
const DEFAULT_EMOJI = "🎉";
const PLANNED_EMOJI = "📅";
const MAX_LIST_ENTRIES = 10;
const LIST_DESCRIPTION_BUDGET = 4000;
const LINE_OVERHEAD = 60;
const MIN_TITLE_LENGTH = 20;
const MAX_TITLE_LENGTH = 100;

/**
 * Ensures the anniversaries file exists, creating it if needed.
 * @param {string} [filePath=ANNIVERSARIES_PATH]
 */
function ensureAnniversariesFileExists(filePath = ANNIVERSARIES_PATH) {
    if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify({}, null, 2));
    }
}

/**
 * Loads anniversaries data from disk.
 * Shape: { "<guildId>": { "channelId": string|null, "entries": [{ date, description, emoji }] } }
 * @param {string} [filePath=ANNIVERSARIES_PATH]
 * @returns {Object}
 */
function loadAnniversaries(filePath = ANNIVERSARIES_PATH) {
    ensureAnniversariesFileExists(filePath);
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

/**
 * Persists anniversaries data to disk.
 * @param {Object} data
 * @param {string} [filePath=ANNIVERSARIES_PATH]
 */
function saveAnniversaries(data, filePath = ANNIVERSARIES_PATH) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

/**
 * Returns a guild's data, defaulting to an empty structure.
 * @param {Object} data
 * @param {string} guildId
 * @returns {{ channelId: string|null, entries: { date: string, description: string, emoji: string }[] }}
 */
function getGuildData(data, guildId) {
    return data[guildId] ?? { channelId: null, entries: [] };
}

/**
 * Validates a date string: "YYYY-MM-DD" and a real calendar date.
 * @param {string} dateStr
 * @returns {boolean}
 */
function isValidAnniversaryDate(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return false;
    }
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
}

/**
 * Validates that a string is a single emoji or a custom emoji mention (e.g. "<:name:123>").
 * @param {string} str
 * @returns {boolean}
 */
function isValidEmoji(str) {
    if (typeof str !== "string" || str.length === 0) {
        return false;
    }
    if (/^<(a)?:[a-zA-Z0-9_]+:\d+>$/.test(str)) {
        return true;
    }
    const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
    const graphemes = Array.from(
        segmenter.segment(str),
        (segment) => segment.segment,
    );
    return graphemes.length === 1 && /\p{Extended_Pictographic}/u.test(str);
}

/**
 * Adds an anniversary for a guild. Rejects exact duplicates (date + description).
 * @param {string} guildId
 * @param {string} date "YYYY-MM-DD"
 * @param {string} description
 * @param {string} [emoji=DEFAULT_EMOJI]
 * @param {string} [filePath=ANNIVERSARIES_PATH]
 * @returns {boolean} True if added, false if it already existed.
 */
function addAnniversary(
    guildId,
    date,
    description,
    emoji = DEFAULT_EMOJI,
    filePath = ANNIVERSARIES_PATH,
) {
    const data = loadAnniversaries(filePath);
    const guildData = getGuildData(data, guildId);
    const exists = guildData.entries.some(
        (entry) => entry.date === date && entry.description === description,
    );
    if (exists) {
        return false;
    }
    guildData.entries.push({ date, description, emoji });
    data[guildId] = guildData;
    saveAnniversaries(data, filePath);
    return true;
}

/**
 * Removes an anniversary by its description (first exact match).
 * @param {string} guildId
 * @param {string} description
 * @param {string} [filePath=ANNIVERSARIES_PATH]
 * @returns {boolean} True if removed, false if not found.
 */
function removeAnniversary(
    guildId,
    description,
    filePath = ANNIVERSARIES_PATH,
) {
    const data = loadAnniversaries(filePath);
    const guildData = getGuildData(data, guildId);
    const index = guildData.entries.findIndex(
        (entry) => entry.description === description,
    );
    if (index === -1) {
        return false;
    }
    guildData.entries.splice(index, 1);
    data[guildId] = guildData;
    saveAnniversaries(data, filePath);
    return true;
}

/**
 * Lists all anniversaries saved for a guild.
 * @param {string} guildId
 * @param {string} [filePath=ANNIVERSARIES_PATH]
 * @returns {{ date: string, description: string, emoji: string }[]}
 */
function listAnniversaries(guildId, filePath = ANNIVERSARIES_PATH) {
    return getGuildData(loadAnniversaries(filePath), guildId).entries;
}

/**
 * Sets the notification channel for a guild.
 * @param {string} guildId
 * @param {string} channelId
 * @param {string} [filePath=ANNIVERSARIES_PATH]
 */
function setNotificationChannel(
    guildId,
    channelId,
    filePath = ANNIVERSARIES_PATH,
) {
    const data = loadAnniversaries(filePath);
    const guildData = getGuildData(data, guildId);
    guildData.channelId = channelId;
    data[guildId] = guildData;
    saveAnniversaries(data, filePath);
}

/**
 * Returns anniversaries whose month and day match the given day ("YYYY-MM-DD").
 * @param {{ date: string, description: string }[]} entries
 * @param {string} day
 * @returns {{ date: string, description: string }[]}
 */
function getTodaysAnniversaries(entries, day) {
    return entries.filter((entry) => entry.date.slice(5) === day.slice(5));
}

/**
 * Formats a "YYYY-MM-DD" date in words using Polish month names, e.g. "15 grudnia 2001".
 * @param {string} dateStr
 * @returns {string}
 */
function formatDateInWords(dateStr) {
    const [year, month, day] = dateStr.split("-").map(Number);
    return `${day} ${pl.MONTH_IN_DATE[month - 1]} ${year}`;
}

/**
 * Returns the year in which an anniversary next occurs, relative to the given day.
 * An entry whose month-day equals today's occurs today (same year).
 * @param {string} dateStr "YYYY-MM-DD"
 * @param {string} dayStr "YYYY-MM-DD" (today)
 * @returns {number}
 */
function nextOccurrenceYear(dateStr, dayStr) {
    return (
        Number(dayStr.slice(0, 4)) +
        (dateStr.slice(5) < dayStr.slice(5) ? 1 : 0)
    );
}

/**
 * Returns the number of days until an anniversary next occurs, relative to the given day.
 * Same-day entries return 0.
 * @param {string} dateStr "YYYY-MM-DD"
 * @param {string} dayStr "YYYY-MM-DD" (today)
 * @returns {number}
 */
function daysUntilNextOccurrence(dateStr, dayStr) {
    const year = nextOccurrenceYear(dateStr, dayStr);
    const month = Number(dateStr.slice(5, 7));
    const day = Number(dateStr.slice(8, 10));
    const today = Date.UTC(
        Number(dayStr.slice(0, 4)),
        Number(dayStr.slice(5, 7)) - 1,
        Number(dayStr.slice(8, 10)),
    );
    return Math.round((Date.UTC(year, month - 1, day) - today) / 86_400_000);
}

/**
 * Sorts entries by proximity of their next occurrence (soonest first).
 * Same-day entries are ordered oldest (biggest anniversary) first.
 * Does not mutate the input array.
 * @param {{ date: string, description: string }[]} entries
 * @param {string} dayStr "YYYY-MM-DD" (today)
 * @returns {{ date: string, description: string }[]}
 */
function sortAnniversariesByProximity(entries, dayStr) {
    return [...entries].sort((a, b) => {
        const diff =
            daysUntilNextOccurrence(a.date, dayStr) -
            daysUntilNextOccurrence(b.date, dayStr);
        if (diff !== 0) {
            return diff;
        }
        return Number(a.date.slice(0, 4)) - Number(b.date.slice(0, 4));
    });
}

/**
 * Formats a "YYYY-MM-DD" date as "DD.MM.YYYY".
 * @param {string} dateStr
 * @returns {string}
 */
function formatDateWithDots(dateStr) {
    const [year, month, day] = dateStr.split("-");
    return `${day}.${month}.${year}`;
}

/**
 * Truncates a title to a maximum length, appending an ellipsis when cut.
 * @param {string} title
 * @param {number} maxLength
 * @returns {string}
 */
function truncateTitle(title, maxLength) {
    return title.length > maxLength
        ? `${title.slice(0, maxLength - 1)}…`
        : title;
}

/**
 * Computes the dynamic title length limit for a list of entries, so that
 * all lines together stay within the embed description budget.
 * @param {number} entryCount
 * @returns {number}
 */
function computeDynamicTitleLimit(entryCount) {
    if (entryCount <= 1) {
        return MAX_TITLE_LENGTH;
    }
    const perLine =
        Math.floor(LIST_DESCRIPTION_BUDGET / entryCount) - LINE_OVERHEAD;
    return Math.max(MIN_TITLE_LENGTH, Math.min(MAX_TITLE_LENGTH, perLine));
}

/**
 * Formats entries as list lines:
 * "🎂 **TYTUŁ** · 25. rocznica · 16.12.2001 · **za 4 dni**".
 * Titles are truncated to a dynamic limit based on the number of entries.
 * The ordinal is the anniversary number at its next occurrence;
 * same-year entries (not yet a full year old) omit the ordinal.
 * @param {{ date: string, description: string, emoji?: string }[]} entries
 * @param {string} dayStr "YYYY-MM-DD" (today)
 * @returns {string[]}
 */
function buildAnniversaryListLines(entries, dayStr) {
    const titleLimit = computeDynamicTitleLimit(entries.length);
    return entries.map((entry) => {
        const days = daysUntilNextOccurrence(entry.date, dayStr);
        const when = (
            days === 0
                ? pl.ANNIVERSARY_WHEN_TODAY
                : days === 1
                  ? pl.ANNIVERSARY_WHEN_IN_ONE_DAY
                  : interpolate(pl.ANNIVERSARY_WHEN_IN_DAYS, { n: days })
        ).toLowerCase();
        const years =
            nextOccurrenceYear(entry.date, dayStr) -
            Number(entry.date.slice(0, 4));
        const segments = [
            `**${truncateTitle(entry.description, titleLimit)}**`,
            ...(years > 0
                ? [interpolate(pl.ANNIVERSARY_YEARS_SHORT, { n: years })]
                : []),
            formatDateWithDots(entry.date),
            `**${when}**`,
        ];
        const emoji = entry.emoji ?? DEFAULT_EMOJI;
        return `${emoji} ${segments.join(" · ")}`;
    });
}

/**
 * Builds the list embed: the nearest entries (capped at MAX_LIST_ENTRIES),
 * sorted by proximity, with a footer counting the remaining ones.
 * @param {{ date: string, description: string, emoji?: string }[]} entries
 * @param {string} dayStr "YYYY-MM-DD" (today)
 * @returns {import('discord.js').EmbedBuilder}
 */
function buildAnniversaryListEmbed(entries, dayStr) {
    const sorted = sortAnniversariesByProximity(entries, dayStr);
    const shown = sorted.slice(0, MAX_LIST_ENTRIES);
    const hidden = sorted.length - shown.length;
    const lines = buildAnniversaryListLines(shown, dayStr);
    const embed = new EmbedBuilder()
        .setTitle(interpolate(pl.ANNIVERSARY_LIST_TITLE, { n: entries.length }))
        .setDescription(lines.join("\n"))
        .setColor(EMBED_COLOR)
        .setTimestamp();
    if (hidden > 0) {
        embed.setFooter({
            text: interpolate(pl.ANNIVERSARY_LIST_MORE, { n: hidden }),
        });
    }
    return embed;
}

/**
 * Formats a single anniversary entry as it appears on the day it fires.
 * Same-year entries are shown as planned for that day instead of an ordinal.
 * @param {{ date: string, description: string, emoji?: string }} entry
 * @param {string} dayStr "YYYY-MM-DD" of the occurrence
 * @returns {string}
 */
function buildAnniversaryEntryLine(entry, dayStr) {
    const years = Number(dayStr.slice(0, 4)) - Number(entry.date.slice(0, 4));
    if (years <= 0) {
        return `${PLANNED_EMOJI} **${entry.description}** — ${pl.ANNIVERSARY_PLANNED_TODAY}`;
    }
    const emoji = entry.emoji ?? DEFAULT_EMOJI;
    return `${emoji} **${entry.description}** — ${interpolate(
        pl.ANNIVERSARY_ORDINAL,
        {
            n: years,
            date: formatDateInWords(entry.date),
        },
    )}`;
}

/**
 * Builds the embed description lines for anniversary entries.
 * @param {{ date: string, description: string, emoji?: string }[]} entries
 * @param {(entry) => string} dayForEntry Returns the occurrence day ("YYYY-MM-DD") to render an entry for.
 * @returns {string}
 */
function buildAnniversaryDescription(entries, dayForEntry) {
    return entries
        .map((entry) => buildAnniversaryEntryLine(entry, dayForEntry(entry)))
        .join("\n");
}

/**
 * Builds the daily notification embed for anniversaries matching the given day.
 * @param {{ date: string, description: string, emoji?: string }[]} entries
 * @param {string} day "YYYY-MM-DD"
 * @returns {import('discord.js').EmbedBuilder}
 */
function buildAnniversaryEmbed(entries, day) {
    return new EmbedBuilder()
        .setTitle(
            interpolate(pl.ANNIVERSARY_DAILY_TITLE, {
                date: formatDateInWords(day),
            }),
        )
        .setDescription(buildAnniversaryDescription(entries, () => day))
        .setColor(EMBED_COLOR)
        .setTimestamp();
}

/**
 * Builds a preview embed showing every stored entry as it will appear
 * on its next occurrence.
 * @param {{ date: string, description: string, emoji?: string }[]} entries
 * @param {string} day "YYYY-MM-DD" (today)
 * @returns {import('discord.js').EmbedBuilder}
 */
function buildAnniversaryPreviewEmbed(entries, day) {
    return new EmbedBuilder()
        .setTitle(pl.ANNIVERSARY_TEST_TITLE)
        .setDescription(
            buildAnniversaryDescription(
                entries,
                (entry) =>
                    `${nextOccurrenceYear(entry.date, day)}${entry.date.slice(4)}`,
            ),
        )
        .setColor(EMBED_COLOR)
        .setTimestamp();
}

/**
 * Checks all stored anniversaries against the given day and sends a notification
 * to each guild's configured channel. Guilds without a channel are skipped with a warning.
 * @param {import('discord.js').Client} client
 * @param {string} day "YYYY-MM-DD"
 * @param {string} [filePath=ANNIVERSARIES_PATH]
 */
async function checkAndNotifyAnniversaries(
    client,
    day,
    filePath = ANNIVERSARIES_PATH,
) {
    const data = loadAnniversaries(filePath);
    for (const [guildId, guildData] of Object.entries(data)) {
        const entries = guildData.entries ?? [];
        const matches = getTodaysAnniversaries(entries, day);
        if (matches.length === 0) {
            continue;
        }
        if (!guildData.channelId) {
            console.warn(
                `[anniversaries] ${matches.length} match(es) for guild ${guildId} but no notification channel is set.`,
            );
            continue;
        }
        try {
            const channel = await client.channels.fetch(guildData.channelId);
            await channel.send({
                embeds: [buildAnniversaryEmbed(matches, day)],
            });
        } catch (error) {
            console.error(
                `[anniversaries] failed to notify guild ${guildId}:`,
                error,
            );
        }
    }
}

module.exports = {
    ANNIVERSARIES_PATH,
    EMBED_COLOR,
    DEFAULT_EMOJI,
    ensureAnniversariesFileExists,
    loadAnniversaries,
    saveAnniversaries,
    getGuildData,
    isValidAnniversaryDate,
    isValidEmoji,
    addAnniversary,
    removeAnniversary,
    listAnniversaries,
    setNotificationChannel,
    getTodaysAnniversaries,
    formatDateInWords,
    formatDateWithDots,
    truncateTitle,
    nextOccurrenceYear,
    daysUntilNextOccurrence,
    sortAnniversariesByProximity,
    buildAnniversaryListLines,
    computeDynamicTitleLimit,
    buildAnniversaryListEmbed,
    buildAnniversaryEntryLine,
    buildAnniversaryDescription,
    buildAnniversaryEmbed,
    buildAnniversaryPreviewEmbed,
    checkAndNotifyAnniversaries,
};
