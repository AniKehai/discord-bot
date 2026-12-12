import { ChannelType, type Client } from "discord.js";
import { env } from "../config/env";
import { api } from "../lib/api";
import { buildLeaderboardEmbed } from "../lib/embeds";
import {
    fetchAllGuildMembers,
    queueRoleSync,
    syncAllMemberRoles,
} from "../lib/roles";
import { postTierUpShoutouts } from "../lib/shoutouts";

async function reconcileRoles(client: Client): Promise<void> {
    console.log("[cron:daily] Starting daily reconciliation...");

    await queueRoleSync(async () => {
        const guild = await client.guilds.fetch(env.DISCORD_GUILD_ID);
        const members = (await fetchAllGuildMembers(guild)).clone();
        if (members.size < guild.memberCount)
            throw new Error("Incomplete guild member list");
        const memberIds = [...members.values()]
            .filter((member) => !member.user.bot)
            .map((member) => member.id);

        if (!memberIds.length) return;
        const reconcileResult = await api.reconcileMembers(memberIds);
        if (
            !reconcileResult.ok ||
            !reconcileResult.data.success ||
            reconcileResult.data.updated !== memberIds.length
        ) {
            console.error(
                "[cron:daily] Member reconciliation failed:",
                reconcileResult.ok
                    ? "Incomplete reconciliation"
                    : reconcileResult.error,
            );
            return;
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
    });
}
async function postLeaderboard(
    client: Client,
    period: "daily" | "weekly",
    channelId: string,
) {
    const result = await api.getLeaderboard(period, 20);
    if (!result.ok) throw new Error(result.error);
    if (!result.data.entries.length) return;
    const channel = await client.channels.fetch(channelId);
    if (channel?.type !== ChannelType.GuildText)
        throw new Error("Leaderboard channel unavailable");
    const embed = buildLeaderboardEmbed(
        result.data.entries,
        period,
        null,
        null,
    );
    await channel.send({ embeds: [embed] });
}
export async function handleDailyCron(client: Client) {
    const results = await Promise.allSettled([
        reconcileRoles(client),
        postLeaderboard(client, "daily", env.DAILY_LEADERBOARD_CHANNEL_ID),
    ]);
    for (const result of results)
        if (result.status === "rejected")
            console.error("[cron:daily]", result.reason);
}
export function handleWeeklyCron(client: Client) {
    return postLeaderboard(client, "weekly", env.WEEKLY_LEADERBOARD_CHANNEL_ID);
}
