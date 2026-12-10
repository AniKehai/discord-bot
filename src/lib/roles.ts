import {
    type Collection,
    GatewayRateLimitError,
    type Guild,
    type GuildMember,
} from "discord.js";
import {
    DAYS_WATCHED_TIERS,
    getTierForDays,
    type TierConfig,
} from "../config/tiers";
import type { WatchTimeMember } from "../types/api.types";

export interface RoleUpgradeEvent {
    discordId: string;
    username: string;
    globalName: string | null;
    avatarUrl: string | null;
    watchSeconds: number;
    newTier: TierConfig;
}

export async function fetchAllGuildMembers(
    guild: Guild,
): Promise<Collection<string, GuildMember>> {
    if (guild.members.cache.size >= guild.memberCount) {
        return guild.members.cache;
    }

    try {
        return await guild.members.fetch();
    } catch (error) {
        if (error instanceof GatewayRateLimitError) {
            const waitMs = Math.ceil(error.data.retry_after * 1000) + 250;
            console.warn(
                `[roles] Guild member fetch rate-limited; retrying in ${waitMs}ms...`,
            );
            await Bun.sleep(waitMs);
            return await guild.members.fetch();
        }
        throw error;
    }
}

export async function syncAllMemberRoles(
    members: Collection<string, GuildMember>,
    watchTimeMembers: readonly WatchTimeMember[],
): Promise<RoleUpgradeEvent[]> {
    const watchSecondsByDiscordId = new Map<string, number>(
        watchTimeMembers.map((entry) => [
            entry.discordId,
            entry.allTimeWatchSeconds,
        ]),
    );

    const upgrades: RoleUpgradeEvent[] = [];

    for (const member of members.values()) {
        if (member.user.bot) {
            continue;
        }

        const watchSeconds = watchSecondsByDiscordId.get(member.id) ?? 0;
        const daysWatched = watchSeconds / 86400;
        const targetTier = getTierForDays(daysWatched);
        const targetRoleId = targetTier?.roleId ?? null;

        const currentTierRoles = DAYS_WATCHED_TIERS.filter(
            (tier): tier is TierConfig & { roleId: string } =>
                tier.roleId !== null && member.roles.cache.has(tier.roleId),
        );

        const previousMaxDays = currentTierRoles.reduce(
            (maxDays, tier) => Math.max(maxDays, tier.minDays),
            -1,
        );

        const rolesToRemove = currentTierRoles
            .filter((tier) => tier.roleId !== targetRoleId)
            .map((tier) => tier.roleId);

        const needsTargetRole =
            targetRoleId !== null && !member.roles.cache.has(targetRoleId);

        if (rolesToRemove.length === 0 && !needsTargetRole) {
            continue;
        }

        try {
            if (rolesToRemove.length > 0) {
                await member.roles.remove(
                    rolesToRemove,
                    "Days-Watched tier sync",
                );
            }

            if (needsTargetRole && targetRoleId !== null) {
                await member.roles.add(targetRoleId, "Days-Watched tier sync");
            }

            if (
                targetTier !== null &&
                targetTier.minDays > Math.max(0, previousMaxDays)
            ) {
                upgrades.push({
                    discordId: member.id,
                    username: member.user.username,
                    globalName: member.user.globalName,
                    avatarUrl: member.user.displayAvatarURL({ size: 256 }),
                    watchSeconds,
                    newTier: targetTier,
                });
            }
        } catch (error) {
            console.error(
                `Failed to update tier roles for ${member.user.tag} (${member.id}):`,
                error,
            );
        }
    }

    return upgrades;
}
