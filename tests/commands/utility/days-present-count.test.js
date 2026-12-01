const { it, expect } = require("@jest/globals");
const { buildCalendarGrid, buildMonthBreakdown, getLastNDays } = require("../../../commands/utility/days-present-count");

const t = {
    DAY_SHORT: ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "So"],
    MONTH: ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"],
};

describe("buildCalendarGrid", () => {
    function makeDays(start, n) {
        const days = [];
        for (let i = 0; i < n; i++) {
            const date = new Date(start + i * 24 * 60 * 60 * 1000);
            days.push({
                dateStr: date.toISOString().slice(0, 10),
                dayOfWeek: date.getUTCDay(),
                dayOfMonth: date.getUTCDate(),
            });
        }
        return days;
    }

    it("renders single header and one row with day numbers for 7 days", () => {
        const weekDays = makeDays(Date.UTC(2026, 3, 17), 7); // 2026-04-17 (Fri) .. 2026-04-23 (Thu)
        const dayDates = ["2026-04-17", "2026-04-20", "2026-04-23"];
        const result = buildCalendarGrid(weekDays, dayDates, t);

        expect(result).toBe(
            "`Pt  So  Nd  Pn  Wt  Śr  Cz`\n" +
            "`17          20          23`"
        );
    });

    it("renders single header and multiple rows with day numbers for 28 days", () => {
        const allDays = makeDays(Date.UTC(2026, 2, 27), 28); // 2026-03-27 (Fri) .. 2026-04-23 (Thu)
        const dayDates = ["2026-03-27", "2026-04-05", "2026-04-23"];
        const result = buildCalendarGrid(allDays, dayDates, t);

        expect(result).toBe(
            "`Pt  So  Nd  Pn  Wt  Śr  Cz`\n" +
            "`27                        `\n" +
            "`         5                `\n" +
            "`                          `\n" +
            "`                        23`"
        );
    });

    it("shows all day numbers when present every day", () => {
        const allDays = makeDays(Date.UTC(2026, 2, 27), 28);
        const dayDates = allDays.map((d) => d.dateStr);
        const result = buildCalendarGrid(allDays, dayDates, t);

        expect(result).toBe(
            "`Pt  So  Nd  Pn  Wt  Śr  Cz`\n" +
            "`27  28  29  30  31   1   2`\n" +
            "` 3   4   5   6   7   8   9`\n" +
            "`10  11  12  13  14  15  16`\n" +
            "`17  18  19  20  21  22  23`"
        );
    });
});

describe("buildMonthBreakdown", () => {
    function makePeriodDays(dayStrs) {
        return dayStrs.map((dateStr) => {
            const parsed = new Date(dateStr);
            return {
                dateStr,
                dayOfWeek: parsed.getUTCDay(),
                dayOfMonth: parsed.getUTCDate(),
            };
        });
    }

    it("renders one strip per month with length matching days in range", () => {
        // period of 4 days: 2026-11-30 .. 2026-12-03
        const periodDays = makePeriodDays(["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03"]);
        const dayDates = ["2026-11-30", "2026-12-03"];
        const result = buildMonthBreakdown(dayDates, periodDays, t);

        expect(result).toBe(
            "Listopad: `30`\n" +
            "Grudzień: `         3`",
        );
    });

    it("shows all day numbers when present every day in a month", () => {
        const periodDays = makePeriodDays(["2026-12-01", "2026-12-02", "2026-12-03"]);
        const dayDates = periodDays.map((d) => d.dateStr);
        const result = buildMonthBreakdown(dayDates, periodDays, t);

        expect(result).toBe("Grudzień: ` 1   2   3`");
    });

    it("skips months without any days in range", () => {
        const periodDays = makePeriodDays(["2026-12-02", "2026-12-03"]);
        const result = buildMonthBreakdown(["2026-12-03"], periodDays, t);

        expect(result).toBe("Grudzień: `     3`");
    });

    it("returns empty string for no days in range", () => {
        expect(buildMonthBreakdown([], [], t)).toBe("");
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
