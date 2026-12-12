import { ChannelType, Events } from "discord.js";
import { env } from "../config/env";
import { DAYS_WATCHED_TIERS, getTierForDays } from "../config/tiers";
import { api } from "../lib/api";
import { buildWelcomeEmbed } from "../lib/embeds";
import { queueRoleSync } from "../lib/roles";
import { defineEvent } from "./index";

export const guildMemberAddEvent = defineEvent({
    name: Events.GuildMemberAdd,
    async execute(member) {
        if (member.user.bot || member.guild.id !== env.DISCORD_GUILD_ID) {
            return;
        }

        const targetTier = await queueRoleSync(async () => {
            const syncResult = await api.syncMember({
                discordId: member.id,
                isGuildMember: true,
                username: member.user.username,
                globalName: member.user.globalName,
                avatarHash: member.user.avatar,
            });

            if (!syncResult.ok) {
                console.error(
                    `Failed to sync joining member ${member.id}:`,
                    syncResult.error,
                );
            }

            const watchSeconds = syncResult.ok
                ? (syncResult.data.allTimeWatchSeconds ?? 0)
                : 0;

            const targetTier =
                getTierForDays(watchSeconds / 86400) ?? DAYS_WATCHED_TIERS[0];

            if (targetTier?.roleId) {
                try {
                    await member.roles.add(
                        targetTier.roleId,
                        "Initial Days-Watched tier role",
                    );
                } catch (error) {
                    console.error(
                        `Failed to assign ${targetTier.roleName} role to ${member.id}:`,
                        error,
                    );
                }
            }

            return targetTier;
        });
        try {
            const channel = await member.guild.channels.fetch(
                env.WELCOME_CHANNEL_ID,
            );
            if (channel && channel.type === ChannelType.GuildText) {
                await channel.send({
                    content: `Welcome <@${member.id}>!`,
                    embeds: [buildWelcomeEmbed(member, targetTier)],
                });
            } else {
                console.error(
                    `Welcome channel ${env.WELCOME_CHANNEL_ID} not found or is not a guild text channel.`,
                );
            }
        } catch (error) {
            console.error(
                `Failed to send welcome embed for ${member.id}:`,
                error,
            );
        }
    },
});
