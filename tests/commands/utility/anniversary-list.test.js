const { describe, it, expect, beforeEach } = require("@jest/globals");
const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const anniversaryListCommand = require("../../../commands/utility/anniversary-list");
const {
    listAnniversaries,
    sortAnniversariesByProximity,
    buildAnniversaryListLines,
} = require("../../../utils/anniversaries");
const { getDatePartsInTimeZone } = require("../../../utils/scheduler");
const { en, pl, interpolate } = require("../../../localization/strings");

jest.mock("../../../utils/anniversaries", () => ({
    listAnniversaries: jest.fn(),
    sortAnniversariesByProximity: jest.fn((entries) => [...entries]),
    buildAnniversaryListLines: jest.fn((entries) =>
        entries.map((entry) => `LINE:${entry.description}`),
    ),
}));

jest.mock("../../../utils/scheduler", () => ({
    getDatePartsInTimeZone: jest.fn(() => ({ day: "2026-12-16" })),
    DEFAULT_TIME_ZONE: "Europe/Warsaw",
}));

const EPHEMERAL_FLAGS = [
    MessageFlags.Ephemeral,
    MessageFlags.SuppressNotifications,
];

describe("anniversary-list command", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("should have the correct command structure", () => {
        expect(anniversaryListCommand.data).toBeInstanceOf(SlashCommandBuilder);
        expect(anniversaryListCommand.data.name).toBe("anniversary-list");
        expect(anniversaryListCommand.data.description).toBe(
            en.ANNIVERSARY_LIST_CMD_DESCRIPTION,
        );
        // public command: no admin gate
        expect(
            anniversaryListCommand.data.default_member_permissions,
        ).toBeUndefined();
    });

    it("should report when there are no anniversaries", async () => {
        listAnniversaries.mockReturnValue([]);
        const interaction = {
            guildId: "guild-1",
            reply: jest.fn().mockResolvedValue({}),
        };

        await anniversaryListCommand.execute(interaction);

        expect(interaction.reply).toHaveBeenCalledWith({
            content: pl.ANNIVERSARY_LIST_EMPTY,
            flags: EPHEMERAL_FLAGS,
        });
    });

    it("should list sorted anniversaries", async () => {
        const entries = [
            { date: "2001-09-11", description: "A", emoji: "🎂" },
            { date: "2010-05-17", description: "B", emoji: "🎉" },
        ];
        listAnniversaries.mockReturnValue(entries);
        const interaction = {
            guildId: "guild-1",
            reply: jest.fn().mockResolvedValue({}),
        };

        await anniversaryListCommand.execute(interaction);

        expect(getDatePartsInTimeZone).toHaveBeenCalledWith(
            expect.any(Date),
            "Europe/Warsaw",
        );
        expect(sortAnniversariesByProximity).toHaveBeenCalledWith(
            entries,
            "2026-12-16",
        );
        expect(buildAnniversaryListLines).toHaveBeenCalledWith(
            entries,
            "2026-12-16",
        );
        expect(interaction.reply).toHaveBeenCalledWith({
            content: `${interpolate(pl.ANNIVERSARY_LIST_TITLE, { n: 2 })}\nLINE:A\nLINE:B`,
            flags: EPHEMERAL_FLAGS,
        });
    });
});
