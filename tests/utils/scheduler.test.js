const {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
} = require("@jest/globals");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
    ensureSchedulerStateExists,
    loadState,
    saveState,
    getDatePartsInTimeZone,
    evaluateDailyTask,
    scheduleDailyTask,
} = require("../../utils/scheduler");

describe("scheduler", () => {
    describe("getDatePartsInTimeZone", () => {
        it("should return the day and minutes since midnight in the given time zone", () => {
            const date = new Date("2026-12-15T08:30:00Z"); // 09:30 in Warsaw
            expect(getDatePartsInTimeZone(date, "Europe/Warsaw")).toEqual({
                day: "2026-12-15",
                minutesOfDay: 9 * 60 + 30,
            });
        });

        it("should return different day parts for a different time zone", () => {
            const date = new Date("2026-12-15T08:30:00Z");
            expect(getDatePartsInTimeZone(date, "UTC")).toEqual({
                day: "2026-12-15",
                minutesOfDay: 8 * 60 + 30,
            });
        });

        it("should handle day rollover across time zones", () => {
            const date = new Date("2026-12-15T23:30:00Z"); // already Dec 16 in Warsaw
            expect(getDatePartsInTimeZone(date, "Europe/Warsaw").day).toBe(
                "2026-12-16",
            );
        });
    });

    describe("evaluateDailyTask", () => {
        const options = {
            hour: 9,
            toleranceMinutes: 60,
            timeZone: "Europe/Warsaw",
        };

        it("should wait before the target time", () => {
            const now = new Date("2026-12-15T07:30:00Z"); // 08:30 Warsaw
            expect(
                evaluateDailyTask(now, { ...options, lastRunDay: undefined }),
            ).toEqual({
                action: "wait",
                day: "2026-12-15",
            });
        });

        it("should run within the tolerance window", () => {
            const now = new Date("2026-12-15T08:59:00Z"); // 09:59 Warsaw
            expect(
                evaluateDailyTask(now, { ...options, lastRunDay: undefined }),
            ).toEqual({
                action: "run",
                day: "2026-12-15",
            });
        });

        it("should run exactly at the target time", () => {
            const now = new Date("2026-12-15T08:00:00Z"); // 09:00 Warsaw
            expect(
                evaluateDailyTask(now, { ...options, lastRunDay: undefined }),
            ).toEqual({
                action: "run",
                day: "2026-12-15",
            });
        });

        it("should skip when the tolerance window was missed", () => {
            const now = new Date("2026-12-15T14:00:00Z"); // 15:00 Warsaw
            expect(
                evaluateDailyTask(now, { ...options, lastRunDay: undefined }),
            ).toEqual({
                action: "skip",
                day: "2026-12-15",
            });
        });

        it("should skip when the task already ran today", () => {
            const now = new Date("2026-12-15T08:30:00Z"); // 09:30 Warsaw
            expect(
                evaluateDailyTask(now, {
                    ...options,
                    lastRunDay: "2026-12-15",
                }),
            ).toEqual({
                action: "skip",
                day: "2026-12-15",
            });
        });

        it("should run again the next day", () => {
            const now = new Date("2026-12-16T08:30:00Z"); // 09:30 Warsaw, next day
            expect(
                evaluateDailyTask(now, {
                    ...options,
                    lastRunDay: "2026-12-15",
                }),
            ).toEqual({
                action: "run",
                day: "2026-12-16",
            });
        });
    });

    describe("state file", () => {
        let tempPath;

        beforeEach(() => {
            tempPath = path.join(
                fs.mkdtempSync(path.join(os.tmpdir(), "scheduler-test-")),
                "scheduler.json",
            );
        });

        afterEach(() => {
            fs.rmSync(path.dirname(tempPath), { recursive: true, force: true });
        });

        it("should create the state file on ensure", () => {
            ensureSchedulerStateExists(tempPath);
            expect(fs.existsSync(tempPath)).toBe(true);
            expect(loadState(tempPath)).toEqual({});
        });

        it("should persist state via save/load roundtrip", () => {
            saveState({ anniversaries: "2026-12-15" }, tempPath);
            expect(loadState(tempPath)).toEqual({
                anniversaries: "2026-12-15",
            });
        });
    });

    describe("scheduleDailyTask", () => {
        let tempPath;

        beforeEach(() => {
            tempPath = path.join(
                fs.mkdtempSync(path.join(os.tmpdir(), "scheduler-test-")),
                "scheduler.json",
            );
            jest.useFakeTimers();
        });

        afterEach(() => {
            jest.useRealTimers();
            fs.rmSync(path.dirname(tempPath), { recursive: true, force: true });
        });

        it("should run immediately when started within the tolerance window", async () => {
            jest.setSystemTime(new Date("2026-12-15T08:45:00Z")); // 09:45 Warsaw
            const run = jest.fn();
            const interval = scheduleDailyTask(
                {},
                {
                    key: "test-task",
                    hour: 9,
                    statePath: tempPath,
                    run,
                },
            );
            await jest.advanceTimersByTimeAsync(0);
            expect(run).toHaveBeenCalledTimes(1);
            expect(run).toHaveBeenCalledWith({}, { day: "2026-12-15" });
            expect(loadState(tempPath)).toEqual({ "test-task": "2026-12-15" });
            clearInterval(interval);
        });

        it("should not run again for the same day", async () => {
            jest.setSystemTime(new Date("2026-12-15T08:45:00Z")); // 09:45 Warsaw
            const run = jest.fn();
            const interval = scheduleDailyTask(
                {},
                {
                    key: "test-task",
                    hour: 9,
                    statePath: tempPath,
                    run,
                },
            );
            await jest.advanceTimersByTimeAsync(0);
            await jest.advanceTimersByTimeAsync(60 * 60 * 1000); // 10:45 Warsaw
            expect(run).toHaveBeenCalledTimes(1);
            clearInterval(interval);
        });

        it("should mark a missed day as handled without running", async () => {
            jest.setSystemTime(new Date("2026-12-15T14:00:00Z")); // 15:00 Warsaw
            const run = jest.fn();
            const interval = scheduleDailyTask(
                {},
                {
                    key: "test-task",
                    hour: 9,
                    statePath: tempPath,
                    run,
                },
            );
            await jest.advanceTimersByTimeAsync(0);
            expect(run).not.toHaveBeenCalled();
            expect(loadState(tempPath)).toEqual({ "test-task": "2026-12-15" });
            clearInterval(interval);
        });

        it("should not run before the target time", async () => {
            jest.setSystemTime(new Date("2026-12-15T06:00:00Z")); // 07:00 Warsaw
            const run = jest.fn();
            const interval = scheduleDailyTask(
                {},
                {
                    key: "test-task",
                    hour: 9,
                    statePath: tempPath,
                    run,
                },
            );
            await jest.advanceTimersByTimeAsync(0);
            expect(run).not.toHaveBeenCalled();
            expect(loadState(tempPath)).toEqual({});
            clearInterval(interval);
        });

        it("should throw on invalid options", () => {
            expect(() => scheduleDailyTask({}, { run: jest.fn() })).toThrow();
            expect(() =>
                scheduleDailyTask(
                    {},
                    { key: "x", hour: 9, run: "not-a-function" },
                ),
            ).toThrow();
        });
    });
});
