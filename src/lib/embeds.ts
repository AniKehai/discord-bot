import { type APIEmbedField, EmbedBuilder, type GuildMember } from "discord.js";
import { getNextTier, getTierForDays, type TierConfig } from "../config/tiers";
import type { LeaderboardEntry, Site } from "../types/api.types";
import type { RankEmbedData, UserStatsEmbedData } from "../types/embeds.types";
import {
    buildProgressBarWithStats,
    formatDaysWatched,
    formatWatchTime,
    getProgressInfo,
} from "./progression";

export const EMBED_COLOR = 0x22d3ee;
const EMBED_COLOR_SUCCESS = 0x34d399;
export function buildStatsEmbed(data: UserStatsEmbedData): EmbedBuilder {
    const allTimeDays = data.allTimeWatchSeconds / 86400;
    const tier = getTierForDays(allTimeDays);

    const fields: APIEmbedField[] = [
        {
            name: "📊 All Time",
            value:
                `**${formatWatchTime(data.allTimeWatchSeconds)}** (${formatDaysWatched(data.allTimeWatchSeconds)})` +
                (data.allTimeRank ? ` • Rank #${data.allTimeRank}` : ""),
            inline: true,
        },
        {
            name: "📅 Monthly",
            value:
                `**${formatWatchTime(data.monthlyWatchSeconds)}**` +
                (data.monthlyRank ? ` • Rank #${data.monthlyRank}` : ""),
            inline: true,
        },
        {
            name: "📆 Weekly",
            value:
                `**${formatWatchTime(data.weeklyWatchSeconds)}**` +
                (data.weeklyRank ? ` • Rank #${data.weeklyRank}` : ""),
            inline: true,
        },
        {
            name: "☀️ Daily",
            value:
                `**${formatWatchTime(data.dailyWatchSeconds)}**` +
                (data.dailyRank ? ` • Rank #${data.dailyRank}` : ""),
            inline: true,
        },
    ];

    if (tier) {
        fields.push({
            name: "🏆 Days-Watched Tier",
            value: `**${tier.roleName}** (${allTimeDays.toFixed(1)} days)`,
            inline: false,
        });
    }

    const nextTier = getNextTier(allTimeDays);
    if (nextTier) {
        const secondsNeeded = (nextTier.minDays - allTimeDays) * 86400;
        fields.push({
            name: "🎯 Next Tier",
            value: `**${nextTier.roleName}** — ${formatDaysWatched(secondsNeeded)} to go`,
            inline: false,
        });
    }

    const embed = new EmbedBuilder()
        .setTitle(`Watch Stats for ${data.globalName ?? data.username}`)
        .setColor(EMBED_COLOR)
        .addFields(fields)
        .setFooter({
            text: data.leaderboardOptIn
                ? "Leaderboard: Opted in"
                : "Leaderboard: Opted out (private)",
        })
        .setTimestamp();

    if (data.avatarUrl) {
        embed.setThumbnail(data.avatarUrl);
    }

    return embed;
}

export function buildRankEmbed(data: RankEmbedData): EmbedBuilder {
    const progress = getProgressInfo(data.allTimeWatchSeconds);
    const progressBar = buildProgressBarWithStats(
        data.allTimeWatchSeconds,
        progress,
    );

    const embed = new EmbedBuilder()
        .setTitle(`Rank Card — ${data.globalName ?? data.username}`)
        .setColor(EMBED_COLOR)
        .setDescription(
            [
                `**Level ${progress.level}** — ${progress.exp} EXP total`,
                `\`\`\`${progressBar}\`\`\``,
                `**All-Time Watch Time:** ${formatWatchTime(data.allTimeWatchSeconds)}`,
                data.allTimeRank
                    ? `**Global Rank:** #${data.allTimeRank}`
                    : "**Global Rank:** Unranked",
            ].join("\n"),
        )
        .setTimestamp();

    if (data.avatarUrl) {
        embed.setThumbnail(data.avatarUrl);
    }

    return embed;
}

export function buildLeaderboardEmbed(
    entries: LeaderboardEntry[],
    period: "daily" | "weekly" | "monthly",
    userRank: number | null,
    userEntry: { watchSeconds: number } | null,
): EmbedBuilder {
    const periodLabels: Record<"daily" | "weekly" | "monthly", string> = {
        daily: "Daily Leaderboard",
        weekly: "Weekly Leaderboard",
        monthly: "Monthly Leaderboard",
    };

    const topEntries = entries.slice(0, 10);
    const lines = topEntries.map((entry, index) => {
        const medal =
            index === 0
                ? "🥇"
                : index === 1
                  ? "🥈"
                  : index === 2
                    ? "🥉"
                    : `\`#${index + 1}\``;
        const name = entry.globalName ?? entry.username;
        return `${medal} **${name}** — ${formatWatchTime(entry.watchSeconds)}`;
    });

    const description = lines.length > 0 ? lines.join("\n") : "No entries yet.";

    const embed = new EmbedBuilder()
        .setTitle(periodLabels[period])
        .setColor(EMBED_COLOR)
        .setDescription(description)
        .setTimestamp();

    if (userRank && userEntry && userRank > 10) {
        embed.addFields({
            name: "Your Rank",
            value: `**#${userRank}** — ${formatWatchTime(userEntry.watchSeconds)}`,
            inline: false,
        });
    }

    return embed;
}

export function buildSitesReply(sites: Site[]) {
    if (!sites.length) return { content: "No supported sites are listed yet." };
    const lines = sites.map((site) => {
        const domains = site.domains.slice(0, 2).join(", ");
        return `• **${site.displayName}** (\`${site.key}\`) — ${domains}`;
    });

    const description = lines.join("\n");
    if (description.length > 4096)
        return {
            content: "The full list is attached.",
            files: [
                {
                    attachment: Buffer.from(description),
                    name: "supported-sites.txt",
                },
            ],
        };
    const embed = new EmbedBuilder()
        .setTitle("Supported Anime Sites")
        .setColor(EMBED_COLOR)
        .setDescription(description)
        .setFooter({
            text: `${sites.length} sites supported • Data from AniKehai extension`,
        })
        .setTimestamp();
    return { embeds: [embed] };
}

export interface LevelUpEmbedData {
    discordId: string;
    username: string;
    globalName: string | null;
    avatarUrl: string | null;
    level: number;
    exp: number;
    newTier: TierConfig | null;
    allTimeWatchSeconds: number;
}

export function buildLevelUpEmbed(data: LevelUpEmbedData): EmbedBuilder {
    const fields: APIEmbedField[] = [
        {
            name: "🏆 Tier Up!",
            value: data.newTier
                ? `**${data.globalName ?? data.username}** unlocked the **${data.newTier.roleName}** tier!`
                : `**${data.globalName ?? data.username}** reached **Level ${data.level}**!`,
            inline: false,
        },
        {
            name: "⏱️ Total Watch Time",
            value: formatWatchTime(data.allTimeWatchSeconds),
            inline: true,
        },
        {
            name: "✨ EXP",
            value: `**${data.exp}** EXP (Level ${data.level})`,
            inline: true,
        },
    ];

    if (data.newTier) {
        fields.push({
            name: "🎖️ New Tier Unlocked",
            value: `**${data.newTier.roleName}**`,
            inline: true,
        });
    }

    const embed = new EmbedBuilder()
        .setTitle("Tier Up! 🎊")
        .setColor(EMBED_COLOR_SUCCESS)
        .addFields(fields)
        .setTimestamp();

    if (data.avatarUrl) {
        embed.setThumbnail(data.avatarUrl);
    }

    return embed;
}

export function buildWelcomeEmbed(
    member: GuildMember,
    tier?: TierConfig,
): EmbedBuilder {
    const displayName = member.user.globalName ?? member.user.username;
    const starterTierLabel = tier
        ? `**${tier.roleName}** (${tier.minDays}+ days)`
        : "**Villager** (0+ days)";

    return new EmbedBuilder()
        .setTitle(`Welcome to ${member.guild.name}! 👋`)
        .setColor(EMBED_COLOR)
        .setDescription(
            `Hey <@${member.id}>, welcome to the **AniKehai** community! Track your anime watch time, climb the leaderboards, and unlock Days-Watched tier roles.`,
        )
        .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
        .addFields(
            {
                name: "👤 Member",
                value: `**${displayName}** (#${member.guild.memberCount})`,
                inline: true,
            },
            {
                name: "🏅 Assigned Tier",
                value: starterTierLabel,
                inline: true,
            },
            {
                name: "🚀 Getting Started",
                value: [
                    "• Read the server guidelines in **#rules**",
                    "• Use `/stats`, `/rank`, and `/leaderboard` to view watch progress",
                    "• Check `/sites` to see all supported anime platforms",
                ].join("\n"),
                inline: false,
            },
        )
        .setFooter({ text: "AniKehai • Anime Watch-Time Tracker" })
        .setTimestamp();
}
