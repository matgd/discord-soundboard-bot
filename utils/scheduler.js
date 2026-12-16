const fs = require("node:fs");
const path = require("node:path");

const STATE_PATH = path.join(__dirname, "../dataStore/scheduler.json");
const DEFAULT_CHECK_INTERVAL_MINUTES = 60;
const DEFAULT_TOLERANCE_MINUTES = 60;
const DEFAULT_TIME_ZONE = "Europe/Warsaw";

/**
 * Ensures the scheduler state file exists, creating it if needed.
 * @param {string} [filePath=STATE_PATH]
 */
function ensureSchedulerStateExists(filePath = STATE_PATH) {
    if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify({}, null, 2));
    }
}

/**
 * Loads the scheduler state from disk.
 * @param {string} [filePath=STATE_PATH]
 * @returns {Object} Map of task key to the day it last ran ("YYYY-MM-DD").
 */
function loadState(filePath = STATE_PATH) {
    ensureSchedulerStateExists(filePath);
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

/**
 * Persists the scheduler state to disk.
 * @param {Object} state
 * @param {string} [filePath=STATE_PATH]
 */
function saveState(state, filePath = STATE_PATH) {
    fs.writeFileSync(filePath, JSON.stringify(state, null, 2));
}

/**
 * Returns calendar day ("YYYY-MM-DD") and minutes since midnight of a date in a given IANA time zone.
 * @param {Date} date
 * @param {string} timeZone
 * @returns {{ day: string, minutesOfDay: number }}
 */
function getDatePartsInTimeZone(date, timeZone) {
    const dtf = new Intl.DateTimeFormat("en-GB", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    });
    const parts = {};
    for (const part of dtf.formatToParts(date)) {
        parts[part.type] = part.value;
    }
    return {
        day: `${parts.year}-${parts.month}-${parts.day}`,
        minutesOfDay: Number(parts.hour) * 60 + Number(parts.minute),
    };
}

/**
 * Decides whether a daily task should run now, is not due yet ("wait"),
 * or should be considered handled without running ("skip": already ran today or missed beyond tolerance).
 * @param {Date} now
 * @param {Object} options
 * @param {number} options.hour Target hour (0-23) in the task's time zone.
 * @param {number} [options.minute=0] Target minute.
 * @param {number} [options.toleranceMinutes=60] How late a run is still acceptable.
 * @param {string} [options.timeZone="Europe/Warsaw"]
 * @param {string|undefined} options.lastRunDay Day ("YYYY-MM-DD") the task last ran, if ever.
 * @returns {{ action: "run" | "wait" | "skip", day: string }}
 */
function evaluateDailyTask(
    now,
    {
        hour,
        minute = 0,
        toleranceMinutes = DEFAULT_TOLERANCE_MINUTES,
        timeZone = DEFAULT_TIME_ZONE,
        lastRunDay,
    },
) {
    const { day, minutesOfDay } = getDatePartsInTimeZone(now, timeZone);
    if (lastRunDay === day) {
        return { action: "skip", day };
    }
    const target = hour * 60 + minute;
    if (minutesOfDay < target) {
        return { action: "wait", day };
    }
    if (minutesOfDay - target > toleranceMinutes) {
        return { action: "skip", day };
    }
    return { action: "run", day };
}

/**
 * Schedules a task to run once per day around a target time in a given time zone.
 *
 * Checks periodically (default: every hour). On each check:
 * - runs the task if the target time was reached within the tolerance window and it has not run today,
 * - marks the day as handled without running if the window was missed entirely (e.g. the bot was down),
 * - does nothing before the target time.
 *
 * Runs an initial check immediately, so a restart after the target time (within tolerance)
 * still triggers the task. The last-run marker is persisted, making the schedule restart-safe.
 *
 * @param {import('discord.js').Client} client
 * @param {Object} options
 * @param {string} options.key Unique task identifier used for the persisted last-run marker.
 * @param {number} options.hour Target hour (0-23) in `timeZone`.
 * @param {number} [options.minute=0] Target minute.
 * @param {number} [options.toleranceMinutes=60]
 * @param {string} [options.timeZone="Europe/Warsaw"]
 * @param {number} [options.checkIntervalMinutes=60]
 * @param {string} [options.statePath=STATE_PATH]
 * @param {(client: import('discord.js').Client, context: { day: string }) => Promise<void>|void} options.run
 * @returns {NodeJS.Timeout} The interval handle.
 */
function scheduleDailyTask(client, options) {
    const {
        key,
        hour,
        minute = 0,
        toleranceMinutes = DEFAULT_TOLERANCE_MINUTES,
        timeZone = DEFAULT_TIME_ZONE,
        checkIntervalMinutes = DEFAULT_CHECK_INTERVAL_MINUTES,
        statePath = STATE_PATH,
        run,
    } = options;
    if (!key || typeof hour !== "number" || typeof run !== "function") {
        throw new Error(
            "scheduleDailyTask requires 'key', 'hour' and a 'run' function.",
        );
    }

    const check = async () => {
        try {
            const state = loadState(statePath);
            const { action, day } = evaluateDailyTask(new Date(), {
                hour,
                minute,
                toleranceMinutes,
                timeZone,
                lastRunDay: state[key],
            });
            if (action === "wait") {
                return;
            }
            // Mark the day as handled for both "run" and "skip" (missed), so a later
            // check on the same day never retries or fires a stale notification.
            state[key] = day;
            saveState(state, statePath);
            if (action === "run") {
                await run(client, { day });
            }
        } catch (error) {
            console.error(`[scheduler] task "${key}" failed:`, error);
        }
    };

    check();
    return setInterval(check, checkIntervalMinutes * 60 * 1000);
}

module.exports = {
    STATE_PATH,
    DEFAULT_TIME_ZONE,
    ensureSchedulerStateExists,
    loadState,
    saveState,
    getDatePartsInTimeZone,
    evaluateDailyTask,
    scheduleDailyTask,
};
