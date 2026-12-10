import { ChannelType, type Client } from "discord.js";
import { env } from "../config/env";
import { api } from "../lib/api";
import { buildLeaderboardEmbed } from "../lib/embeds";

export async function handleWeeklyCron(client: Client): Promise<void> {
    console.log("[cron:weekly] Fetching weekly leaderboard...");

    const leaderboardResult = await api.getLeaderboard("weekly", 20);
    if (!leaderboardResult.ok) {
        console.error(
            "[cron:weekly] Failed to fetch weekly leaderboard:",
            leaderboardResult.error,
        );
        return;
    }

    if (leaderboardResult.data.entries.length === 0) {
        console.log(
            "[cron:weekly] No weekly leaderboard entries; skipping post.",
        );
        return;
    }

    const channel = await client.channels.fetch(
        env.WEEKLY_LEADERBOARD_CHANNEL_ID,
    );
    if (!channel || channel.type !== ChannelType.GuildText) {
        console.error(
            `[cron:weekly] Channel ${env.WEEKLY_LEADERBOARD_CHANNEL_ID} is not a guild text channel.`,
        );
        return;
    }

    const entries = leaderboardResult.data.entries.map((entry) => ({
        rank: entry.rank,
        discordId: entry.discordId,
        username: entry.username,
        globalName: entry.globalName,
        avatarUrl: entry.avatarHash
            ? `https://cdn.discordapp.com/avatars/${entry.discordId}/${entry.avatarHash}.${entry.avatarHash.startsWith("a_") ? "gif" : "png"}?size=256`
            : null,
        watchSeconds: entry.watchSeconds,
    }));

    const embed = buildLeaderboardEmbed(entries, "weekly", null, null);
    await channel.send({ embeds: [embed] });
    console.log("[cron:weekly] Posted weekly leaderboard.");
}
