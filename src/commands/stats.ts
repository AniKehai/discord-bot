import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { api } from "../lib/api";
import { buildStatsEmbed } from "../lib/embeds";
import type { SlashCommand } from "./index";

export const statsCommand: SlashCommand = {
    data: new SlashCommandBuilder()
        .setName("stats")
        .setDescription("View your watch time stats")
        .addUserOption((option) =>
            option
                .setName("user")
                .setDescription("User to view stats for (optional)")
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
                    : "Failed to fetch stats. Please try again later.";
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
        const embed = buildStatsEmbed({
            discordId: userData.discordId,
            username: userData.username,
            globalName: userData.globalName,
            avatarUrl: userData.avatarUrl,
            isGuildMember: data.isGuildMember,
            leaderboardOptIn: data.leaderboardOptIn,
            dailyWatchSeconds: stats.daily.watchSeconds,
            weeklyWatchSeconds: stats.weekly.watchSeconds,
            monthlyWatchSeconds: stats.monthly.watchSeconds,
            allTimeWatchSeconds: stats.allTime.watchSeconds,
            dailyRank: stats.daily.rank,
            weeklyRank: stats.weekly.rank,
            monthlyRank: stats.monthly.rank,
            allTimeRank: stats.allTime.rank,
        });

        await interaction.editReply({ embeds: [embed] });
    },
};
