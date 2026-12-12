import type { Client } from "discord.js";
import { env } from "../config/env";
import { api } from "../lib/api";

export async function retryMemberships(client: Client): Promise<void> {
    const pending = await api.pendingMembers();
    if (!pending.ok) throw new Error(pending.error);
    const { ids } = pending.data;
    if (!ids.length) return;
    const guild = await client.guilds.fetch(env.DISCORD_GUILD_ID);
    // Request just these IDs from Discord. A failed fetch must leave them pending.
    const members = await guild.members.fetch({ user: ids });
    const memberIds = ids.filter((id) => members.has(id));
    const result = await api.resolvePendingMembers(ids, memberIds);
    if (!result.ok) throw new Error(result.error);
}
