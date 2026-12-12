import { Events } from "discord.js";
import { env } from "../config/env";
import { api } from "../lib/api";
import { queueRoleSync } from "../lib/roles";
import { defineEvent } from "./index";

export const guildMemberRemoveEvent = defineEvent({
    name: Events.GuildMemberRemove,
    async execute(member) {
        if (member.user?.bot || member.guild.id !== env.DISCORD_GUILD_ID) {
            return;
        }

        await queueRoleSync(async () => {
            const syncResult = await api.syncMember({
                discordId: member.id,
                isGuildMember: false,
            });

            if (!syncResult.ok) {
                console.error(
                    `Failed to sync departing member ${member.id}:`,
                    syncResult.error,
                );
            }
        });
    },
});
