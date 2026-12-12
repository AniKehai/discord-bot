import type { Client } from "discord.js";
import { env } from "../config/env";
import { api } from "../lib/api";

export async function retryMemberships(client: Client): Promise<boolean> {
    const pending = await api.pendingMembers();
    if (!pending.ok) throw new Error(pending.error);
    const { ids } = pending.data;
    if (!ids.length) return false;
    const guild = await client.guilds.fetch(env.DISCORD_GUILD_ID);
    // Request just these IDs from Discord. A failed fetch must leave them pending.
    const members = await guild.members.fetch({ user: ids });
    const memberIds = ids.filter((id) => members.has(id));
    const result = await api.resolvePendingMembers(ids, memberIds);
    if (!result.ok) throw new Error(result.error);
    return true;
}

export function scheduleMemberships(client: Client) {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let delay = 5;
    async function run() {
        try {
            const busy = await retryMemberships(client);
            delay = busy ? 5 : Math.min(30, delay * 2);
        } catch (error) {
            delay = Math.min(30, delay * 2);
            console.error("[membership] Retry failed", error);
        }
        if (!stopped) timer = setTimeout(run, delay * 60000);
    }
    void run();
    return () => {
        stopped = true;
        clearTimeout(timer);
    };
}
