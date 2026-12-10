import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { api } from "../lib/api";
import { buildLeaderboardEmbed } from "../lib/embeds";
import type { SlashCommand } from "./index";

export const leaderboardCommand: SlashCommand = {
    data: new SlashCommandBuilder()
        .setName("leaderboard")
        .setDescription("View the leaderboard")
        .addStringOption((option) =>
            option
                .setName("period")
                .setDescription("Leaderboard period")
                .setRequired(false)
                .addChoices(
                    { name: "Daily", value: "daily" },
                    { name: "Weekly", value: "weekly" },
                    { name: "Monthly", value: "monthly" },
                ),
        ),

    async execute(interaction) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const rawPeriod = interaction.options.getString("period");
        const selectedPeriod: "daily" | "weekly" | "monthly" =
            rawPeriod === "daily" ||
            rawPeriod === "weekly" ||
            rawPeriod === "monthly"
                ? rawPeriod
                : "weekly";

        const result = await api.getLeaderboard(selectedPeriod, 20);

        if (!result.ok) {
            await interaction.editReply({
                content: "Failed to fetch leaderboard. Please try again later.",
            });
            return;
        }

        const entries = result.data.entries.map((entry) => ({
            rank: entry.rank,
            discordId: entry.discordId,
            username: entry.username,
            globalName: entry.globalName,
            avatarUrl: entry.avatarHash
                ? `https://cdn.discordapp.com/avatars/${entry.discordId}/${entry.avatarHash}.${entry.avatarHash.startsWith("a_") ? "gif" : "png"}?size=256`
                : null,
            watchSeconds: entry.watchSeconds,
        }));

        const userId = interaction.user.id;
        let userEntry = entries.find((e) => e.discordId === userId) ?? null;
        let userRank = userEntry?.rank ?? null;

        if (!userEntry) {
            const statsResult = await api.getUserStats(userId);
            if (statsResult.ok) {
                const periodStat = statsResult.data.stats[selectedPeriod];
                userRank = periodStat.rank;
                userEntry = {
                    rank: periodStat.rank ?? 0,
                    discordId: userId,
                    username: statsResult.data.user.username,
                    globalName: statsResult.data.user.globalName,
                    avatarUrl: statsResult.data.user.avatarUrl,
                    watchSeconds: periodStat.watchSeconds,
                };
            }
        }

        const embed = buildLeaderboardEmbed(
            entries,
            selectedPeriod,
            userRank,
            userEntry,
        );

        await interaction.editReply({ embeds: [embed] });
    },
};
