import { ChannelType, type Client } from "discord.js";
import { env } from "../config/env";
import { api } from "../lib/api";
import { buildLeaderboardEmbed } from "../lib/embeds";
import { fetchAllGuildMembers, syncAllMemberRoles } from "../lib/roles";
import { postTierUpShoutouts } from "../lib/shoutouts";

export async function handleDailyCron(client: Client): Promise<void> {
    console.log("[cron:daily] Starting daily reconciliation & leaderboard...");

    const guild = await client.guilds.fetch(env.DISCORD_GUILD_ID);
    const members = await fetchAllGuildMembers(guild);
    const memberIds = [...members.values()]
        .filter((member) => !member.user.bot)
        .map((member) => member.id);

    const reconcileResult = await api.reconcileMembers(memberIds);
    if (!reconcileResult.ok) {
        console.error(
            "[cron:daily] Member reconciliation failed:",
            reconcileResult.error,
        );
    }

    const watchTimeResult = await api.getMembersWatchTime();
    if (watchTimeResult.ok) {
        const upgrades = await syncAllMemberRoles(
            members,
            watchTimeResult.data.members,
        );
        await postTierUpShoutouts(client, upgrades);
        console.log(
            `[cron:daily] Role sync complete (${upgrades.length} tier-up(s)).`,
        );
    } else {
        console.error(
            "[cron:daily] Failed to fetch watch time:",
            watchTimeResult.error,
        );
    }

    const leaderboardResult = await api.getLeaderboard("daily", 20);
    if (!leaderboardResult.ok) {
        console.error(
            "[cron:daily] Failed to fetch daily leaderboard:",
            leaderboardResult.error,
        );
        return;
    }

    if (leaderboardResult.data.entries.length === 0) {
        console.log(
            "[cron:daily] No daily leaderboard entries; skipping post.",
        );
        return;
    }

    const channel = await client.channels.fetch(
        env.DAILY_LEADERBOARD_CHANNEL_ID,
    );
    if (!channel || channel.type !== ChannelType.GuildText) {
        console.error(
            `[cron:daily] Channel ${env.DAILY_LEADERBOARD_CHANNEL_ID} is not a guild text channel.`,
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

    const embed = buildLeaderboardEmbed(entries, "daily", null, null);
    await channel.send({ embeds: [embed] });
    console.log("[cron:daily] Posted daily leaderboard.");
}
