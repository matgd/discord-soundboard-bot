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
    ensureAnniversariesFileExists,
    loadAnniversaries,
    getGuildData,
    isValidAnniversaryDate,
    addAnniversary,
    removeAnniversary,
    listAnniversaries,
    setNotificationChannel,
    getTodaysAnniversaries,
    buildAnniversaryMessage,
    checkAndNotifyAnniversaries,
} = require("../../utils/anniversaries");
const { pl, interpolate } = require("../../localization/strings");

describe("anniversaries", () => {
    let tempDir;
    let tempPath;

    beforeEach(() => {
        tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "anniversaries-test-"));
        tempPath = path.join(tempDir, "anniversaries.json");
        ensureAnniversariesFileExists(tempPath);
    });

    afterEach(() => {
        fs.rmSync(tempDir, { recursive: true, force: true });
    });

    describe("isValidAnniversaryDate", () => {
        it.each([
            ["2026-12-15", true],
            ["2001-09-11", true],
            ["2024-02-29", true],
            ["2026-1-15", false],
            ["15-12-2026", false],
            ["2026-13-01", false],
            ["2026-02-30", false],
            ["2023-02-29", false],
            ["not-a-date", false],
            ["", false],
        ])('should validate "%s" as %s', (dateStr, expected) => {
            expect(isValidAnniversaryDate(dateStr)).toBe(expected);
        });
    });

    describe("getGuildData", () => {
        it("should return an empty structure for an unknown guild", () => {
            expect(getGuildData({}, "123")).toEqual({
                channelId: null,
                entries: [],
            });
        });

        it("should return existing guild data", () => {
            const data = {
                123: {
                    channelId: "456",
                    entries: [{ date: "2020-01-01", description: "Test" }],
                },
            };
            expect(getGuildData(data, "123").channelId).toBe("456");
        });
    });

    describe("addAnniversary", () => {
        it("should add an anniversary and persist it", () => {
            expect(
                addAnniversary(
                    "123",
                    "2001-09-11",
                    "Opis wydarzenia",
                    tempPath,
                ),
            ).toBe(true);
            expect(listAnniversaries("123", tempPath)).toEqual([
                { date: "2001-09-11", description: "Opis wydarzenia" },
            ]);
        });

        it("should reject an exact duplicate", () => {
            addAnniversary("123", "2001-09-11", "Opis wydarzenia", tempPath);
            expect(
                addAnniversary(
                    "123",
                    "2001-09-11",
                    "Opis wydarzenia",
                    tempPath,
                ),
            ).toBe(false);
            expect(listAnniversaries("123", tempPath)).toHaveLength(1);
        });

        it("should keep entries separate per guild", () => {
            addAnniversary("123", "2001-09-11", "Opis", tempPath);
            addAnniversary("456", "2001-09-11", "Opis", tempPath);
            expect(listAnniversaries("123", tempPath)).toHaveLength(1);
            expect(listAnniversaries("456", tempPath)).toHaveLength(1);
        });
    });

    describe("removeAnniversary", () => {
        it("should remove an existing anniversary by description", () => {
            addAnniversary("123", "2001-09-11", "Opis", tempPath);
            expect(removeAnniversary("123", "Opis", tempPath)).toBe(true);
            expect(listAnniversaries("123", tempPath)).toEqual([]);
        });

        it("should return false when not found", () => {
            expect(removeAnniversary("123", "Nie ma", tempPath)).toBe(false);
        });
    });

    describe("setNotificationChannel", () => {
        it("should persist the channel id", () => {
            setNotificationChannel("123", "999", tempPath);
            expect(loadAnniversaries(tempPath)["123"].channelId).toBe("999");
        });
    });

    describe("getTodaysAnniversaries", () => {
        const entries = [
            { date: "2001-12-15", description: "A" },
            { date: "2026-12-15", description: "B" },
            { date: "2001-09-11", description: "C" },
        ];

        it("should match entries by month and day regardless of year", () => {
            const matches = getTodaysAnniversaries(entries, "2026-12-15");
            expect(matches.map((m) => m.description)).toEqual(["A", "B"]);
        });

        it("should return an empty array when nothing matches", () => {
            expect(getTodaysAnniversaries(entries, "2026-01-01")).toEqual([]);
        });
    });

    describe("buildAnniversaryMessage", () => {
        it("should format each entry with the original date for past years", () => {
            const entries = [
                { date: "2001-12-15", description: "Jakieś wydarzenie" },
            ];
            const message = buildAnniversaryMessage(entries, "2026-12-15");
            expect(message).toBe(
                `${interpolate(pl.ANNIVERSARY_TODAY, { description: "Jakieś wydarzenie" })} ` +
                    interpolate(pl.ANNIVERSARY_SINCE, { date: "2001-12-15" }),
            );
        });

        it("should omit the original date for same-year entries", () => {
            const entries = [{ date: "2026-12-15", description: "Dzisiejsze" }];
            const message = buildAnniversaryMessage(entries, "2026-12-15");
            expect(message).toBe(
                interpolate(pl.ANNIVERSARY_TODAY, {
                    description: "Dzisiejsze",
                }),
            );
        });

        it("should join multiple entries with newlines", () => {
            const entries = [
                { date: "2001-12-15", description: "A" },
                { date: "2010-12-15", description: "B" },
            ];
            const message = buildAnniversaryMessage(entries, "2026-12-15");
            expect(message.split("\n")).toHaveLength(2);
        });
    });

    describe("checkAndNotifyAnniversaries", () => {
        it("should send a message to the configured channel for matching entries", async () => {
            addAnniversary("123", "2001-12-15", "Wydarzenie", tempPath);
            setNotificationChannel("123", "999", tempPath);

            const send = jest.fn().mockResolvedValue({});
            const client = {
                channels: { fetch: jest.fn().mockResolvedValue({ send }) },
            };

            await checkAndNotifyAnniversaries(client, "2026-12-15", tempPath);

            expect(client.channels.fetch).toHaveBeenCalledWith("999");
            expect(send).toHaveBeenCalledTimes(1);
            expect(send.mock.calls[0][0]).toContain("Wydarzenie");
        });

        it("should not send anything when no entries match", async () => {
            addAnniversary("123", "2001-09-11", "Wydarzenie", tempPath);
            setNotificationChannel("123", "999", tempPath);

            const send = jest.fn().mockResolvedValue({});
            const client = {
                channels: { fetch: jest.fn().mockResolvedValue({ send }) },
            };

            await checkAndNotifyAnniversaries(client, "2026-12-15", tempPath);

            expect(send).not.toHaveBeenCalled();
        });

        it("should skip guilds without a configured channel", async () => {
            addAnniversary("123", "2001-12-15", "Wydarzenie", tempPath);

            const fetch = jest.fn();
            const warnSpy = jest
                .spyOn(console, "warn")
                .mockImplementation(() => {});
            const client = { channels: { fetch } };

            await checkAndNotifyAnniversaries(client, "2026-12-15", tempPath);

            expect(fetch).not.toHaveBeenCalled();
            expect(warnSpy).toHaveBeenCalled();
            warnSpy.mockRestore();
        });

        it("should keep going when a channel fetch fails", async () => {
            addAnniversary("123", "2001-12-15", "A", tempPath);
            setNotificationChannel("123", "broken", tempPath);
            addAnniversary("456", "2001-12-15", "B", tempPath);
            setNotificationChannel("456", "ok", tempPath);

            const send = jest.fn().mockResolvedValue({});
            const errorSpy = jest
                .spyOn(console, "error")
                .mockImplementation(() => {});
            const client = {
                channels: {
                    fetch: jest.fn(async (id) => {
                        if (id === "broken") throw new Error("gone");
                        return { send };
                    }),
                },
            };

            await checkAndNotifyAnniversaries(client, "2026-12-15", tempPath);

            expect(send).toHaveBeenCalledTimes(1);
            expect(errorSpy).toHaveBeenCalled();
            errorSpy.mockRestore();
        });
    });
});
