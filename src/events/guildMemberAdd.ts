import { Events } from "discord.js";
import { env } from "../config/env";
import { DAYS_WATCHED_TIERS } from "../config/tiers";
import { api } from "../lib/api";
import { defineEvent } from "./index";

export const guildMemberAddEvent = defineEvent({
    name: Events.GuildMemberAdd,
    async execute(member) {
        if (member.user.bot || member.guild.id !== env.DISCORD_GUILD_ID) {
            return;
        }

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

        const villagerTier = DAYS_WATCHED_TIERS[0];
        if (villagerTier?.roleId) {
            try {
                await member.roles.add(
                    villagerTier.roleId,
                    "Initial Days-Watched tier role",
                );
            } catch (error) {
                console.error(
                    `Failed to assign ${villagerTier.roleName} role to ${member.id}:`,
                    error,
                );
            }
        }
    },
});
