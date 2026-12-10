import { ChannelType, type Client } from "discord.js";
import { env } from "../config/env";
import { buildLevelUpEmbed } from "./embeds";
import { calculateExp, calculateLevel } from "./progression";
import type { RoleUpgradeEvent } from "./roles";

export async function postTierUpShoutouts(
    client: Client,
    upgrades: readonly RoleUpgradeEvent[],
): Promise<void> {
    if (upgrades.length === 0) {
        return;
    }

    const channel = await client.channels.fetch(env.LEVELUP_CHANNEL_ID);
    if (!channel || channel.type !== ChannelType.GuildText) {
        console.error(
            `Level-up channel ${env.LEVELUP_CHANNEL_ID} not found or is not a guild text channel.`,
        );
        return;
    }

    for (const upgrade of upgrades) {
        const exp = calculateExp(upgrade.watchSeconds);
        const level = calculateLevel(exp);
        const embed = buildLevelUpEmbed({
            discordId: upgrade.discordId,
            username: upgrade.username,
            globalName: upgrade.globalName,
            avatarUrl: upgrade.avatarUrl,
            level,
            exp,
            newTier: upgrade.newTier,
            allTimeWatchSeconds: upgrade.watchSeconds,
        });

        try {
            await channel.send({
                content: `<@${upgrade.discordId}>`,
                embeds: [embed],
            });
        } catch (error) {
            console.error(
                `Failed to post tier-up shoutout for ${upgrade.discordId}:`,
                error,
            );
        }
    }
}
