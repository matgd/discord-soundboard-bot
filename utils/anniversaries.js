const fs = require("node:fs");
const path = require("node:path");
const { pl, interpolate } = require("../localization/strings");

const ANNIVERSARIES_PATH = path.join(
    __dirname,
    "../dataStore/anniversaries.json",
);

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
 * Shape: { "<guildId>": { "channelId": string|null, "entries": [{ date, description }] } }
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
 * @returns {{ channelId: string|null, entries: { date: string, description: string }[] }}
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
 * Adds an anniversary for a guild. Rejects exact duplicates (date + description).
 * @param {string} guildId
 * @param {string} date "YYYY-MM-DD"
 * @param {string} description
 * @param {string} [filePath=ANNIVERSARIES_PATH]
 * @returns {boolean} True if added, false if it already existed.
 */
function addAnniversary(
    guildId,
    date,
    description,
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
    guildData.entries.push({ date, description });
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
 * @returns {{ date: string, description: string }[]}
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
 * Formats the daily notification message for matching anniversaries.
 * @param {{ date: string, description: string }[]} entries
 * @param {string} day "YYYY-MM-DD"
 * @returns {string}
 */
function buildAnniversaryMessage(entries, day) {
    return entries
        .map((entry) => {
            const base = interpolate(pl.ANNIVERSARY_TODAY, {
                description: entry.description,
            });
            if (entry.date.slice(0, 4) === day.slice(0, 4)) {
                return base;
            }
            return `${base} ${interpolate(pl.ANNIVERSARY_SINCE, { date: entry.date })}`;
        })
        .join("\n");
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
            await channel.send(buildAnniversaryMessage(matches, day));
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
    ensureAnniversariesFileExists,
    loadAnniversaries,
    saveAnniversaries,
    getGuildData,
    isValidAnniversaryDate,
    addAnniversary,
    removeAnniversary,
    listAnniversaries,
    setNotificationChannel,
    getTodaysAnniversaries,
    buildAnniversaryMessage,
    checkAndNotifyAnniversaries,
};
