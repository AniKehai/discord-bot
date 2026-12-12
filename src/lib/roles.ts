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
    promotionOnly = false,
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

        if (!targetRoleId) continue;
        const currentTierRoles = DAYS_WATCHED_TIERS.filter(
            (tier): tier is TierConfig & { roleId: string } =>
                tier.roleId !== null && member.roles.cache.has(tier.roleId),
        );

        const previousMaxDays = currentTierRoles.reduce(
            (maxDays, tier) => Math.max(maxDays, tier.minDays),
            -1,
        );

        if (promotionOnly && previousMaxDays > (targetTier?.minDays ?? -1))
            continue;
        const rolesToRemove = currentTierRoles
            .filter((tier) => tier.roleId !== targetRoleId)
            .map((tier) => tier.roleId);

        const needsTargetRole = !member.roles.cache.has(targetRoleId);

        if (rolesToRemove.length === 0 && !needsTargetRole) {
            continue;
        }

        try {
            if (needsTargetRole) {
                await member.roles.add(targetRoleId, "Days-Watched tier sync");
            }

            // Add first so a failed promotion preserves the current tier.
            for (const roleId of rolesToRemove) {
                await member.roles.remove(roleId, "Days-Watched tier sync");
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
            if (promotionOnly) throw error;
            console.error(
                `Failed to update tier roles for ${member.user.tag} (${member.id}):`,
                error,
            );
        }
    }

    return upgrades;
}

// Serialize daily snapshots and notifications so neither can apply stale roles.
let roleQueue = Promise.resolve();
export function queueRoleSync<T>(job: () => Promise<T>) {
    const result = roleQueue.then(job);
    roleQueue = result.then(
        () => {},
        () => {},
    );
    return result;
}
