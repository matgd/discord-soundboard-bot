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
    buildAnniversaryEmbed,
    buildAnniversaryPreviewEmbed,
    checkAndNotifyAnniversaries,
    EMBED_COLOR,
    DEFAULT_EMOJI,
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

    describe("isValidEmoji", () => {
        it.each([
            ["🎂", true],
            ["🎉", true],
            ["👍🏽", true],
            ["<:party:123456789012345678>", true],
            ["<a:dance:123456789012345678>", true],
            ["🎉🎉", false],
            ["abc", false],
            ["5", false],
            ["<party:123456789012345678>", false],
            ["", false],
            [null, false],
        ])("should validate %j as %s", (input, expected) => {
            expect(isValidEmoji(input)).toBe(expected);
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
        it("should add an anniversary with the given emoji and persist it", () => {
            expect(
                addAnniversary(
                    "123",
                    "2001-09-11",
                    "Opis wydarzenia",
                    "🎂",
                    tempPath,
                ),
            ).toBe(true);
            expect(listAnniversaries("123", tempPath)).toEqual([
                {
                    date: "2001-09-11",
                    description: "Opis wydarzenia",
                    emoji: "🎂",
                },
            ]);
        });

        it("should default the emoji when none is provided", () => {
            addAnniversary(
                "123",
                "2001-09-11",
                "Opis wydarzenia",
                undefined,
                tempPath,
            );
            expect(listAnniversaries("123", tempPath)[0].emoji).toBe(
                DEFAULT_EMOJI,
            );
        });

        it("should reject an exact duplicate", () => {
            addAnniversary(
                "123",
                "2001-09-11",
                "Opis wydarzenia",
                "🎂",
                tempPath,
            );
            expect(
                addAnniversary(
                    "123",
                    "2001-09-11",
                    "Opis wydarzenia",
                    "🎂",
                    tempPath,
                ),
            ).toBe(false);
            expect(listAnniversaries("123", tempPath)).toHaveLength(1);
        });

        it("should keep entries separate per guild", () => {
            addAnniversary("123", "2001-09-11", "Opis", undefined, tempPath);
            addAnniversary("456", "2001-09-11", "Opis", undefined, tempPath);
            expect(listAnniversaries("123", tempPath)).toHaveLength(1);
            expect(listAnniversaries("456", tempPath)).toHaveLength(1);
        });
    });

    describe("removeAnniversary", () => {
        it("should remove an existing anniversary by description", () => {
            addAnniversary("123", "2001-09-11", "Opis", undefined, tempPath);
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

    describe("formatDateInWords", () => {
        it.each([
            ["2001-09-11", "11 września 2001"],
            ["2026-12-15", "15 grudnia 2026"],
            ["2026-01-01", "1 stycznia 2026"],
        ])("should format %s as %s", (dateStr, expected) => {
            expect(formatDateInWords(dateStr)).toBe(expected);
        });
    });

    describe("nextOccurrenceYear", () => {
        const today = "2026-12-16";

        it.each([
            ["2001-12-16", 2026], // occurs today
            ["2001-12-20", 2026], // still ahead this year
            ["2001-12-15", 2027], // already passed this year
            ["2001-01-01", 2027], // beginning of the year
        ])(
            "should compute next occurrence year for %s as %s",
            (dateStr, expected) => {
                expect(nextOccurrenceYear(dateStr, today)).toBe(expected);
            },
        );
    });

    describe("buildAnniversaryEntryLine", () => {
        it("should format a past-year entry with its emoji and ordinal", () => {
            const entry = {
                date: "2001-12-15",
                description: "Ślub",
                emoji: "🎂",
            };
            expect(buildAnniversaryEntryLine(entry, "2026-12-15")).toBe(
                `🎂 **Ślub** — ${interpolate(pl.ANNIVERSARY_ORDINAL, { n: 25, date: "15 grudnia 2001" })}`,
            );
        });

        it("should fall back to the default emoji when missing", () => {
            const entry = { date: "2001-12-15", description: "Ślub" };
            expect(buildAnniversaryEntryLine(entry, "2026-12-15")).toContain(
                DEFAULT_EMOJI,
            );
        });

        it("should show a same-year entry as planned for today", () => {
            const entry = {
                date: "2026-12-15",
                description: "Nowe",
                emoji: "🎉",
            };
            expect(buildAnniversaryEntryLine(entry, "2026-12-15")).toBe(
                `📅 **Nowe** — ${pl.ANNIVERSARY_PLANNED_TODAY}`,
            );
        });
    });

    describe("buildAnniversaryEmbed", () => {
        it("should build the daily embed with title, description and color", () => {
            const entries = [
                { date: "2001-12-15", description: "Ślub", emoji: "🎂" },
                { date: "2026-12-15", description: "Nowe", emoji: "🎉" },
            ];
            const embed = buildAnniversaryEmbed(entries, "2026-12-15");

            expect(embed.data.title).toBe(
                interpolate(pl.ANNIVERSARY_DAILY_TITLE, {
                    date: "15 grudnia 2026",
                }),
            );
            expect(embed.data.color).toBe(EMBED_COLOR);
            expect(embed.data.timestamp).toBeDefined();
            expect(embed.data.description).toBe(
                `🎂 **Ślub** — ${interpolate(pl.ANNIVERSARY_ORDINAL, { n: 25, date: "15 grudnia 2001" })}\n` +
                    `📅 **Nowe** — ${pl.ANNIVERSARY_PLANNED_TODAY}`,
            );
        });
    });

    describe("buildAnniversaryPreviewEmbed", () => {
        it("should render every entry for its next occurrence", () => {
            const entries = [
                { date: "2001-12-15", description: "Ślub", emoji: "🎂" }, // passed this year -> 2027
                { date: "2010-06-01", description: "Firma", emoji: "🎉" }, // passed this year -> 2027
                { date: "2026-12-20", description: "Wybuch", emoji: "💥" }, // ahead this year -> 2026
            ];
            const embed = buildAnniversaryPreviewEmbed(entries, "2026-12-16");

            expect(embed.data.title).toBe(pl.ANNIVERSARY_TEST_TITLE);
            expect(embed.data.color).toBe(EMBED_COLOR);
            expect(embed.data.description).toBe(
                `🎂 **Ślub** — ${interpolate(pl.ANNIVERSARY_ORDINAL, { n: 26, date: "15 grudnia 2001" })}\n` +
                    `🎉 **Firma** — ${interpolate(pl.ANNIVERSARY_ORDINAL, { n: 17, date: "1 czerwca 2010" })}\n` +
                    `📅 **Wybuch** — ${pl.ANNIVERSARY_PLANNED_TODAY}`,
            );
        });
    });

    describe("daysUntilNextOccurrence", () => {
        const today = "2026-12-16";

        it.each([
            ["2001-12-16", 0], // occurs today
            ["2001-12-20", 4], // later this week
            ["2026-12-17", 1], // tomorrow
            ["2001-12-15", 364], // passed yesterday -> next year
            ["2010-01-01", 16], // beginning of next year
        ])("should compute %s as %s days", (dateStr, expected) => {
            expect(daysUntilNextOccurrence(dateStr, today)).toBe(expected);
        });
    });

    describe("sortAnniversariesByProximity", () => {
        const today = "2026-12-16";

        it("should sort by soonest next occurrence", () => {
            const entries = [
                { date: "2010-05-17", description: "Far" }, // 152 days
                { date: "2001-12-20", description: "Soon" }, // 4 days
                { date: "2027-06-01", description: "Mid" }, // 167 days
            ];
            const sorted = sortAnniversariesByProximity(entries, today);
            expect(sorted.map((e) => e.description)).toEqual([
                "Soon",
                "Far",
                "Mid",
            ]);
        });

        it("should order same-day entries oldest first", () => {
            const entries = [
                { date: "2026-12-16", description: "New" },
                { date: "2001-12-16", description: "Old" },
            ];
            const sorted = sortAnniversariesByProximity(entries, today);
            expect(sorted.map((e) => e.description)).toEqual(["Old", "New"]);
        });

        it("should not mutate the input array", () => {
            const entries = [
                { date: "2010-05-17", description: "A" },
                { date: "2001-12-20", description: "B" },
            ];
            sortAnniversariesByProximity(entries, today);
            expect(entries.map((e) => e.description)).toEqual(["A", "B"]);
        });
    });

    describe("formatDateWithDots", () => {
        it("should format a date as DD.MM.YYYY", () => {
            expect(formatDateWithDots("2001-09-11")).toBe("11.09.2001");
            expect(formatDateWithDots("2026-12-15")).toBe("15.12.2026");
        });
    });

    describe("truncateTitle", () => {
        it("should keep titles within the limit as-is", () => {
            expect(truncateTitle("Rocznica ślubu", 30)).toBe("Rocznica ślubu");
        });

        it("should truncate to the given limit with an ellipsis", () => {
            const long =
                "Bardzo długi tytuł rocznicy który zdecydowanie przekracza limit";
            const result = truncateTitle(long, 30);
            expect(result).toHaveLength(30);
            expect(result.endsWith("…")).toBe(true);
        });
    });

    describe("computeDynamicTitleLimit", () => {
        it("should allow the full title length for few entries", () => {
            expect(computeDynamicTitleLimit(1)).toBe(100);
            expect(computeDynamicTitleLimit(10)).toBe(100);
        });

        it("should shrink the limit for many entries", () => {
            const limit = computeDynamicTitleLimit(50);
            expect(limit).toBeGreaterThanOrEqual(20);
            expect(limit).toBeLessThan(100);
        });

        it("should never go below the minimum", () => {
            expect(computeDynamicTitleLimit(1000)).toBe(20);
        });
    });

    describe("buildAnniversaryListLines", () => {
        const today = "2026-12-16";

        it("should format entries with emoji, ordinal, dotted date and proximity", () => {
            const entries = [
                {
                    date: "2001-12-16",
                    description: "Rocznica ślubu",
                    emoji: "🎂",
                },
                {
                    date: "2026-12-17",
                    description: "Jutrzejszy wybuch",
                    emoji: "🎉",
                },
                { date: "2001-12-20", description: "Urodziny firmy" },
            ];
            expect(buildAnniversaryListLines(entries, today)).toEqual([
                `🎂 **Rocznica ślubu** · 25. rocznica · 16.12.2001 · **dzisiaj**`,
                `🎉 **Jutrzejszy wybuch** · 17.12.2026 · **za 1 dzień**`,
                `${DEFAULT_EMOJI} **Urodziny firmy** · 25. rocznica · 20.12.2001 · **za 4 dni**`,
            ]);
        });

        it("should truncate titles to the dynamic limit", () => {
            const many = Array.from({ length: 50 }, (_, i) => ({
                date: `2000-01-${String((i % 28) + 1).padStart(2, "0")}`,
                description:
                    "Bardzo długi tytuł rocznicy który zdecydowanie przekracza limit",
            }));
            const [line] = buildAnniversaryListLines(many, today);
            const title = line.split("**")[1];
            expect(title.length).toBeLessThanOrEqual(
                computeDynamicTitleLimit(50),
            );
        });
    });

    describe("buildAnniversaryListEmbed", () => {
        const today = "2026-12-16";

        it("should build an embed with all entries when below the cap", () => {
            const entries = [
                { date: "2001-12-20", description: "A", emoji: "🎂" },
                { date: "2010-06-01", description: "B" },
            ];
            const embed = buildAnniversaryListEmbed(entries, today);

            expect(embed.data.title).toBe(
                interpolate(pl.ANNIVERSARY_LIST_TITLE, { n: 2 }),
            );
            expect(embed.data.color).toBe(EMBED_COLOR);
            expect(embed.data.description.split("\n")).toHaveLength(2);
            expect(embed.data.footer).toBeUndefined();
        });

        it("should show only the nearest entries and count the rest in the footer", () => {
            const entries = Array.from({ length: 13 }, (_, i) => ({
                date: `2000-${String((i % 12) + 1).padStart(2, "0")}-${String((i % 28) + 1).padStart(2, "0")}`,
                description: `Wpis ${i}`,
            }));
            const embed = buildAnniversaryListEmbed(entries, today);

            expect(embed.data.title).toBe(
                interpolate(pl.ANNIVERSARY_LIST_TITLE, { n: 13 }),
            );
            expect(embed.data.description.split("\n")).toHaveLength(10);
            expect(embed.data.footer.text).toBe(
                interpolate(pl.ANNIVERSARY_LIST_MORE, { n: 3 }),
            );
        });

        it("should sort shown entries by proximity", () => {
            const entries = [
                { date: "2001-06-01", description: "Daleka" },
                { date: "2001-12-17", description: "Bliska" },
            ];
            const embed = buildAnniversaryListEmbed(entries, today);
            const lines = embed.data.description.split("\n");
            expect(lines[0]).toContain("Bliska");
            expect(lines[1]).toContain("Daleka");
        });
    });

    describe("checkAndNotifyAnniversaries", () => {
        it("should send an embed to the configured channel for matching entries", async () => {
            addAnniversary(
                "123",
                "2001-12-15",
                "Wydarzenie",
                undefined,
                tempPath,
            );
            setNotificationChannel("123", "999", tempPath);

            const send = jest.fn().mockResolvedValue({});
            const client = {
                channels: { fetch: jest.fn().mockResolvedValue({ send }) },
            };

            await checkAndNotifyAnniversaries(client, "2026-12-15", tempPath);

            expect(client.channels.fetch).toHaveBeenCalledWith("999");
            expect(send).toHaveBeenCalledTimes(1);
            const sent = send.mock.calls[0][0];
            expect(sent.embeds).toHaveLength(1);
            expect(sent.embeds[0].data.description).toContain("Wydarzenie");
        });

        it("should not send anything when no entries match", async () => {
            addAnniversary(
                "123",
                "2001-09-11",
                "Wydarzenie",
                undefined,
                tempPath,
            );
            setNotificationChannel("123", "999", tempPath);

            const send = jest.fn().mockResolvedValue({});
            const client = {
                channels: { fetch: jest.fn().mockResolvedValue({ send }) },
            };

            await checkAndNotifyAnniversaries(client, "2026-12-15", tempPath);

            expect(send).not.toHaveBeenCalled();
        });

        it("should skip guilds without a configured channel", async () => {
            addAnniversary(
                "123",
                "2001-12-15",
                "Wydarzenie",
                undefined,
                tempPath,
            );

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
            addAnniversary("123", "2001-12-15", "A", undefined, tempPath);
            setNotificationChannel("123", "broken", tempPath);
            addAnniversary("456", "2001-12-15", "B", undefined, tempPath);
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
