import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import { EMBED_COLOR } from "../lib/embeds";
import type { SlashCommand } from "./index";

export const pingCommand: SlashCommand = {
    data: new SlashCommandBuilder()
        .setName("ping")
        .setDescription("Check bot and Discord Gateway latency"),

    async execute(interaction) {
        const start = performance.now();
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const roundtripMs = Math.round(performance.now() - start);
        const wsPing = Math.round(interaction.client.ws.ping);

        const embed = new EmbedBuilder()
            .setTitle("🏓 Pong!")
            .setColor(EMBED_COLOR)
            .addFields(
                {
                    name: "Round-trip",
                    value: `\`${roundtripMs}ms\``,
                    inline: true,
                },
                {
                    name: "WebSocket",
                    value: wsPing >= 0 ? `\`${wsPing}ms\`` : "`Measuring...`",
                    inline: true,
                },
            )
            .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
    },
};
