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
    addAnniversary,
    removeAnniversary,
    listAnniversaries,
    setNotificationChannel,
} = require("../../../utils/anniversaries");
const { en, pl, interpolate } = require("../../../localization/strings");

jest.mock("../../../utils/anniversaries", () => ({
    isValidAnniversaryDate: jest.fn(),
    addAnniversary: jest.fn(),
    removeAnniversary: jest.fn(),
    listAnniversaries: jest.fn(),
    setNotificationChannel: jest.fn(),
}));

const EPHEMERAL_FLAGS = [
    MessageFlags.Ephemeral,
    MessageFlags.SuppressNotifications,
];

function makeInteraction(subcommand, options = {}) {
    return {
        guildId: "guild-1",
        options: {
            getSubcommand: () => subcommand,
            getString: jest.fn((name) => options[name]),
            getChannel: jest.fn((name) => options[name]),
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

    describe("add subcommand", () => {
        it("should add a valid anniversary", async () => {
            isValidAnniversaryDate.mockReturnValue(true);
            addAnniversary.mockReturnValue(true);
            const interaction = makeInteraction("add", {
                data: "2001-09-11",
                opis: "Wydarzenie",
            });

            await anniversaryCommand.execute(interaction);

            expect(isValidAnniversaryDate).toHaveBeenCalledWith("2001-09-11");
            expect(addAnniversary).toHaveBeenCalledWith(
                "guild-1",
                "2001-09-11",
                "Wydarzenie",
            );
            expect(interaction.reply).toHaveBeenCalledWith({
                content: interpolate(pl.ANNIVERSARY_ADDED, {
                    date: "2001-09-11",
                    description: "Wydarzenie",
                }),
                flags: EPHEMERAL_FLAGS,
            });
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

        it("should list all anniversaries", async () => {
            listAnniversaries.mockReturnValue([
                { date: "2001-09-11", description: "A" },
                { date: "2010-05-17", description: "B" },
            ]);
            const interaction = makeInteraction("list");

            await anniversaryCommand.execute(interaction);

            expect(interaction.reply).toHaveBeenCalledWith({
                content: `${interpolate(pl.ANNIVERSARY_LIST_TITLE, { n: 2 })}\n- 2001-09-11 — A\n- 2010-05-17 — B`,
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
