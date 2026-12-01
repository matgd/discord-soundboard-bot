const { it, expect } = require("@jest/globals");
const { buildWeekTicksRows, buildMonthBreakdown, getLastNDays } = require("../../../commands/utility/days-present-count");

const t = {
    DAY_SHORT: ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "So"],
    MONTH: ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"],
};

describe("buildWeekTicksRows", () => {
    it("renders single header and one ticks row for 7 days", () => {
        const weekDays = [
            { dateStr: "2026-04-17", dayOfWeek: 5 },
            { dateStr: "2026-04-18", dayOfWeek: 6 },
            { dateStr: "2026-04-19", dayOfWeek: 0 },
            { dateStr: "2026-04-20", dayOfWeek: 1 },
            { dateStr: "2026-04-21", dayOfWeek: 2 },
            { dateStr: "2026-04-22", dayOfWeek: 3 },
            { dateStr: "2026-04-23", dayOfWeek: 4 },
        ];
        const dayDates = ["2026-04-17", "2026-04-20", "2026-04-23"];
        const result = buildWeekTicksRows(weekDays, dayDates, t);

        expect(result).toBe(
            "`Pt  So  Nd  Pn  Wt  Śr  Cz`\n" +
            "` ■           ■           ■`"
        );
    });

    it("renders single header and multiple ticks rows for 28 days", () => {
        // 28 days: 2026-03-27 (Fri) through 2026-04-23 (Thu)
        const weekDays = [];
        for (let i = 0; i < 28; i++) {
            const date = new Date(Date.UTC(2026, 2, 27) + i * 24 * 60 * 60 * 1000);
            weekDays.push({
                dateStr: date.toISOString().slice(0, 10),
                dayOfWeek: date.getUTCDay(),
                dayOfMonth: date.getUTCDate(),
            });
        }
        const dayDates = ["2026-03-27", "2026-04-05", "2026-04-23"];
        const result = buildWeekTicksRows(weekDays, dayDates, t);

        expect(result).toBe(
            "`Pt  So  Nd  Pn  Wt  Śr  Cz`\n" +
            "` ■                        `\n" +
            "`         ■                `\n" +
            "`                          `\n" +
            "`                         ■`"
        );
    });

    it("shows all filled squares when present every day", () => {
        const weekDays = [
            { dateStr: "2026-04-17", dayOfWeek: 5 },
            { dateStr: "2026-04-18", dayOfWeek: 6 },
            { dateStr: "2026-04-19", dayOfWeek: 0 },
            { dateStr: "2026-04-20", dayOfWeek: 1 },
            { dateStr: "2026-04-21", dayOfWeek: 2 },
            { dateStr: "2026-04-22", dayOfWeek: 3 },
            { dateStr: "2026-04-23", dayOfWeek: 4 },
        ];
        const dayDates = weekDays.map((d) => d.dateStr);
        const result = buildWeekTicksRows(weekDays, dayDates, t);

        expect(result).toBe(
            "`Pt  So  Nd  Pn  Wt  Śr  Cz`\n" +
            "` ■   ■   ■   ■   ■   ■   ■`"
        );
    });
});

describe("buildMonthBreakdown", () => {
    it("groups days by month in chronological order", () => {
        const dayDates = ["2026-10-08", "2026-11-20", "2026-11-21"];
        const result = buildMonthBreakdown(dayDates, t);

        expect(result).toBe("Październik: 8\nListopad: 20, 21");
    });

    it("handles single month", () => {
        const result = buildMonthBreakdown(["2026-12-01", "2026-12-24"], t);

        expect(result).toBe("Grudzień: 1, 24");
    });

    it("returns empty string for no days", () => {
        expect(buildMonthBreakdown([], t)).toBe("");
    });
});

describe("getLastNDays", () => {
    it("returns exactly n entries", () => {
        expect(getLastNDays(28)).toHaveLength(28);
        expect(getLastNDays(14)).toHaveLength(14);
    });

    it("dates are consecutive", () => {
        const days = getLastNDays(28);
        for (let i = 1; i < days.length; i++) {
            const prev = new Date(days[i - 1].dateStr);
            const curr = new Date(days[i].dateStr);
            expect(curr - prev).toBe(24 * 60 * 60 * 1000);
        }
    });

    it("each entry has dayOfMonth matching the date", () => {
        const days = getLastNDays(28);
        for (const day of days) {
            const parsed = new Date(day.dateStr);
            expect(day.dayOfMonth).toBe(parsed.getUTCDate());
        }
    });
});
