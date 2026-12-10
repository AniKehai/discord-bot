import { Events, MessageFlags } from "discord.js";
import { commandMap } from "../commands";
import { defineEvent } from "./index";

export const interactionCreateEvent = defineEvent({
    name: Events.InteractionCreate,
    async execute(interaction) {
        if (!interaction.isChatInputCommand()) {
            return;
        }

        const command = commandMap.get(interaction.commandName);
        if (!command) {
            await interaction.reply({
                content: "Unknown command.",
                flags: MessageFlags.Ephemeral,
            });
            return;
        }

        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(
                `Error executing /${interaction.commandName}:`,
                error,
            );
            const content =
                "An unexpected error occurred while running this command.";
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({ content });
            } else {
                await interaction.reply({
                    content,
                    flags: MessageFlags.Ephemeral,
                });
            }
        }
    },
});
