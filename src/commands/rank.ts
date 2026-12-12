import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { api } from "../lib/api";
import { buildRankEmbed } from "../lib/embeds";
import type { SlashCommand } from "./index";

export const rankCommand: SlashCommand = {
    data: new SlashCommandBuilder()
        .setName("rank")
        .setDescription("View your rank and level")
        .addUserOption((option) =>
            option
                .setName("user")
                .setDescription("User to view rank for (optional)")
                .setRequired(false),
        ),

    async execute(interaction) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const targetUser = interaction.options.getUser("user");
        const requesterId = interaction.user.id;
        const targetUserId = targetUser?.id ?? requesterId;

        const result = await api.getUserStats(targetUserId);

        if (!result.ok) {
            const content =
                result.status === 404
                    ? "User not found or has not linked AniKehai."
                    : "Failed to fetch rank. Please try again later.";
            await interaction.editReply({ content });
            return;
        }

        const data = result.data;
        if (
            targetUserId !== requesterId &&
            (!data.isGuildMember || !data.leaderboardOptIn)
        ) {
            await interaction.editReply({
                content:
                    "This user's stats are private or they are not a member of this server.",
            });
            return;
        }

        const { user: userData, stats } = data;

        const embed = buildRankEmbed({
            username: userData.username,
            globalName: userData.globalName,
            avatarUrl: userData.avatarUrl,
            allTimeWatchSeconds: stats.allTime.watchSeconds,
            allTimeRank: stats.allTime.rank,
        });

        await interaction.editReply({ embeds: [embed] });
    },
};
