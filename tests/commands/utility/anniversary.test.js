const { describe, it, expect, beforeEach } = require("@jest/globals");
const {
    SlashCommandBuilder,
    MessageFlags,
    PermissionFlagsBits,
    ChannelType,
} = require("discord.js");
const anniversaryCommand = require("../../../commands/utility/anniversary");
const {
    isValidAnniversaryDate,
    isValidEmoji,
    addAnniversary,
    removeAnniversary,
    listAnniversaries,
    setNotificationChannel,
    buildAnniversaryPreviewEmbed,
    sortAnniversariesByProximity,
    buildAnniversaryListLines,
    DEFAULT_EMOJI,
} = require("../../../utils/anniversaries");
const { getDatePartsInTimeZone } = require("../../../utils/scheduler");
const { en, pl, interpolate } = require("../../../localization/strings");

jest.mock("../../../utils/anniversaries", () => ({
    isValidAnniversaryDate: jest.fn(),
    isValidEmoji: jest.fn(),
    addAnniversary: jest.fn(),
    removeAnniversary: jest.fn(),
    listAnniversaries: jest.fn(),
    setNotificationChannel: jest.fn(),
    buildAnniversaryPreviewEmbed: jest.fn(),
    sortAnniversariesByProximity: jest.fn((entries) => [...entries]),
    buildAnniversaryListLines: jest.fn((entries) =>
        entries.map((entry) => `LINE:${entry.description}`),
    ),
    DEFAULT_EMOJI: "🎉",
}));

jest.mock("../../../utils/scheduler", () => ({
    getDatePartsInTimeZone: jest.fn(() => ({ day: "2026-12-16" })),
    DEFAULT_TIME_ZONE: "Europe/Warsaw",
}));

const EPHEMERAL_FLAGS = [
    MessageFlags.Ephemeral,
    MessageFlags.SuppressNotifications,
];

function makeInteraction(subcommand, options = {}) {
    return {
        guildId: "guild-1",
        user: { id: "owner-1" },
        options: {
            getSubcommand: () => subcommand,
            // discord.js returns null for absent options
            getString: jest.fn((name) => options[name] ?? null),
            getChannel: jest.fn((name) => options[name] ?? null),
            getFocused: jest.fn(() => ({
                name: "opis",
                value: options.focused ?? "",
            })),
        },
        reply: jest.fn().mockResolvedValue({}),
        respond: jest.fn().mockResolvedValue({}),
    };
}

describe("anniversary command", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("should have the correct command structure", () => {
        expect(anniversaryCommand.data).toBeInstanceOf(SlashCommandBuilder);
        expect(anniversaryCommand.data.name).toBe("anniversary");
        expect(anniversaryCommand.data.description).toBe(
            `[ADMIN] ${en.ANNIVERSARY_CMD_DESCRIPTION}`,
        );
        expect(anniversaryCommand.data.default_member_permissions).toBe(
            String(PermissionFlagsBits.Administrator),
        );
    });

    it("should cap input lengths on options", () => {
        const json = anniversaryCommand.data.toJSON();
        const add = json.options.find((option) => option.name === "add");
        const [data, opis, emoji] = add.options;
        expect(data.max_length).toBe(10);
        expect(opis.max_length).toBe(100);
        expect(emoji.max_length).toBe(64);
        const remove = json.options.find((option) => option.name === "remove");
        expect(remove.options[0].max_length).toBe(100);
    });

    describe("add subcommand", () => {
        it("should add a valid anniversary with the chosen emoji", async () => {
            isValidAnniversaryDate.mockReturnValue(true);
            isValidEmoji.mockReturnValue(true);
            addAnniversary.mockReturnValue(true);
            const interaction = makeInteraction("add", {
                data: "2001-09-11",
                opis: "Wydarzenie",
                emoji: "🎂",
            });

            await anniversaryCommand.execute(interaction);

            expect(isValidAnniversaryDate).toHaveBeenCalledWith("2001-09-11");
            expect(isValidEmoji).toHaveBeenCalledWith("🎂");
            expect(addAnniversary).toHaveBeenCalledWith(
                "guild-1",
                "2001-09-11",
                "Wydarzenie",
                "🎂",
            );
            expect(interaction.reply).toHaveBeenCalledWith({
                content: interpolate(pl.ANNIVERSARY_ADDED, {
                    date: "2001-09-11",
                    description: "Wydarzenie",
                }),
                flags: EPHEMERAL_FLAGS,
            });
        });

        it("should default the emoji when none is provided", async () => {
            isValidAnniversaryDate.mockReturnValue(true);
            addAnniversary.mockReturnValue(true);
            const interaction = makeInteraction("add", {
                data: "2001-09-11",
                opis: "Wydarzenie",
            });

            await anniversaryCommand.execute(interaction);

            expect(isValidEmoji).not.toHaveBeenCalled();
            expect(addAnniversary).toHaveBeenCalledWith(
                "guild-1",
                "2001-09-11",
                "Wydarzenie",
                DEFAULT_EMOJI,
            );
        });

        it("should reject an invalid date format", async () => {
            isValidAnniversaryDate.mockReturnValue(false);
            const interaction = makeInteraction("add", {
                data: "15-12-2026",
                opis: "Wydarzenie",
            });

            await anniversaryCommand.execute(interaction);

            expect(addAnniversary).not.toHaveBeenCalled();
            expect(interaction.reply).toHaveBeenCalledWith({
                content: pl.ANNIVERSARY_INVALID_DATE,
                flags: EPHEMERAL_FLAGS,
            });
        });

        it("should reject an invalid emoji", async () => {
            isValidAnniversaryDate.mockReturnValue(true);
            isValidEmoji.mockReturnValue(false);
            const interaction = makeInteraction("add", {
                data: "2001-09-11",
                opis: "Wydarzenie",
                emoji: "abc",
            });

            await anniversaryCommand.execute(interaction);

            expect(addAnniversary).not.toHaveBeenCalled();
            expect(interaction.reply).toHaveBeenCalledWith({
                content: pl.ANNIVERSARY_INVALID_EMOJI,
                flags: EPHEMERAL_FLAGS,
            });
        });

        it("should inform when the anniversary already exists", async () => {
            isValidAnniversaryDate.mockReturnValue(true);
            addAnniversary.mockReturnValue(false);
            const interaction = makeInteraction("add", {
                data: "2001-09-11",
                opis: "Wydarzenie",
            });

            await anniversaryCommand.execute(interaction);

            expect(interaction.reply).toHaveBeenCalledWith({
                content: pl.ANNIVERSARY_ALREADY_EXISTS,
                flags: EPHEMERAL_FLAGS,
            });
        });
    });

    describe("remove subcommand", () => {
        it("should confirm removal of an existing anniversary", async () => {
            removeAnniversary.mockReturnValue(true);
            const interaction = makeInteraction("remove", {
                opis: "Wydarzenie",
            });

            await anniversaryCommand.execute(interaction);

            expect(removeAnniversary).toHaveBeenCalledWith(
                "guild-1",
                "Wydarzenie",
            );
            expect(interaction.reply).toHaveBeenCalledWith({
                content: interpolate(pl.ANNIVERSARY_REMOVED, {
                    description: "Wydarzenie",
                }),
                flags: EPHEMERAL_FLAGS,
            });
        });

        it("should report when the anniversary is not found", async () => {
            removeAnniversary.mockReturnValue(false);
            const interaction = makeInteraction("remove", { opis: "Nie ma" });

            await anniversaryCommand.execute(interaction);

            expect(interaction.reply).toHaveBeenCalledWith({
                content: interpolate(pl.ANNIVERSARY_NOT_FOUND, {
                    description: "Nie ma",
                }),
                flags: EPHEMERAL_FLAGS,
            });
        });
    });

    describe("list subcommand", () => {
        it("should report when there are no anniversaries", async () => {
            listAnniversaries.mockReturnValue([]);
            const interaction = makeInteraction("list");

            await anniversaryCommand.execute(interaction);

            expect(interaction.reply).toHaveBeenCalledWith({
                content: pl.ANNIVERSARY_LIST_EMPTY,
                flags: EPHEMERAL_FLAGS,
            });
        });

        it("should list all anniversaries sorted by proximity", async () => {
            const entries = [
                { date: "2001-09-11", description: "A", emoji: "🎂" },
                { date: "2010-05-17", description: "B", emoji: "🎉" },
            ];
            listAnniversaries.mockReturnValue(entries);
            const interaction = makeInteraction("list");

            await anniversaryCommand.execute(interaction);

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

    describe("channel subcommand", () => {
        it("should set the notification channel", async () => {
            const interaction = makeInteraction("channel", {
                kanał: { id: "999" },
            });

            await anniversaryCommand.execute(interaction);

            expect(setNotificationChannel).toHaveBeenCalledWith(
                "guild-1",
                "999",
            );
            expect(interaction.reply).toHaveBeenCalledWith({
                content: interpolate(pl.ANNIVERSARY_CHANNEL_SET, {
                    channel: "<#999>",
                }),
                flags: EPHEMERAL_FLAGS,
            });
        });
    });

    describe("test subcommand", () => {
        it("should report when there is nothing to preview", async () => {
            listAnniversaries.mockReturnValue([]);
            const interaction = makeInteraction("test");

            await anniversaryCommand.execute(interaction);

            expect(buildAnniversaryPreviewEmbed).not.toHaveBeenCalled();
            expect(interaction.reply).toHaveBeenCalledWith({
                content: pl.ANNIVERSARY_TEST_EMPTY,
                flags: EPHEMERAL_FLAGS,
            });
        });

        it("should reply with the preview embed for all entries", async () => {
            const entries = [
                { date: "2001-09-11", description: "A", emoji: "🎂" },
                { date: "2010-05-17", description: "B", emoji: "🎉" },
            ];
            listAnniversaries.mockReturnValue(entries);
            buildAnniversaryPreviewEmbed.mockReturnValue("FAKE_EMBED");
            const interaction = makeInteraction("test");

            await anniversaryCommand.execute(interaction);

            expect(getDatePartsInTimeZone).toHaveBeenCalledWith(
                expect.any(Date),
                "Europe/Warsaw",
            );
            expect(buildAnniversaryPreviewEmbed).toHaveBeenCalledWith(
                entries,
                "2026-12-16",
            );
            expect(interaction.reply).toHaveBeenCalledWith({
                embeds: ["FAKE_EMBED"],
                flags: EPHEMERAL_FLAGS,
            });
        });
    });

    describe("autocomplete", () => {
        it("should suggest descriptions matching the query", async () => {
            listAnniversaries.mockReturnValue([
                { date: "2001-09-11", description: "Rocznica ślubu" },
                { date: "2010-05-17", description: "Urodziny firmy" },
            ]);
            const interaction = makeInteraction("remove", { focused: "ślub" });

            await anniversaryCommand.autocomplete(interaction);

            expect(interaction.respond).toHaveBeenCalledWith([
                {
                    name: "2001-09-11 — Rocznica ślubu",
                    value: "Rocznica ślubu",
                },
            ]);
        });

        it("should return an empty list for a non-description option", async () => {
            const interaction = makeInteraction("remove", {});
            interaction.options.getFocused.mockReturnValue({
                name: "data",
                value: "",
            });

            await anniversaryCommand.autocomplete(interaction);

            expect(interaction.respond).toHaveBeenCalledWith([]);
            expect(listAnniversaries).not.toHaveBeenCalled();
        });
    });
});
