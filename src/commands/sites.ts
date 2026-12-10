import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { api } from "../lib/api";
import { buildSitesEmbed } from "../lib/embeds";
import type { SlashCommand } from "./index";

export const sitesCommand: SlashCommand = {
    data: new SlashCommandBuilder()
        .setName("sites")
        .setDescription("List supported anime streaming sites"),

    async execute(interaction) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const result = await api.getSites();

        if (!result.ok) {
            await interaction.editReply({
                content:
                    "Failed to fetch supported sites. Please try again later.",
            });
            return;
        }

        const embed = buildSitesEmbed(result.data.sites);
        await interaction.editReply({ embeds: [embed] });
    },
};
