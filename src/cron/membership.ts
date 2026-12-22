import type { Client } from "discord.js";
import { env } from "../config/env";
import { api } from "../lib/api";
import { applyPromotion } from "../lib/tierEvents";

let warned = false;
export async function retryMemberships(client: Client): Promise<void> {
    const pending = await api.pendingMembers();
    if (!pending.ok) throw new Error(pending.error);
    const {
        ids,
        promotions = [],
        guild: guildId,
        tierWebhookConfigured,
    } = pending.data;
    if (guildId && guildId !== env.DISCORD_GUILD_ID)
        throw new Error("Worker and bot guild IDs differ");
    if (tierWebhookConfigured === false && !warned) {
        console.warn(
            "[tiers] Worker webhook configuration missing or invalid. Check deployed TIER_WEBHOOK_URL and TIER_WEBHOOK_SECRET.",
        );
        warned = true;
    }
    if (promotions.length && guildId === env.DISCORD_GUILD_ID) {
        const delivered = [];
        for (const promotion of promotions) {
            try {
                await applyPromotion(client, promotion);
                delivered.push(promotion);
            } catch {
                console.error(
                    "[tiers] Recovery failed. Keeping promotion queued.",
                );
            }
        }
        if (delivered.length) {
            const result = await api.acknowledgeTiers(delivered);
            if (!result.ok)
                console.error(
                    "[tiers] Recovery acknowledgement failed",
                    result.error,
                );
            else
                console.log(
                    `[tiers] Recovered ${delivered.length} pending deliveries`,
                );
        }
    }
    if (!ids.length) return;
    const guild = await client.guilds.fetch(env.DISCORD_GUILD_ID);
    // Request just these IDs from Discord. A failed fetch must leave them pending.
    const members = await guild.members.fetch({ user: ids });
    const memberIds = ids.filter((id) => members.has(id));
    const result = await api.resolvePendingMembers(ids, memberIds);
    if (!result.ok) throw new Error(result.error);
}

export function scheduleMemberships(client: Client) {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let delay = 5;
    async function run() {
        try {
            await retryMemberships(client);
            // One shared recovery read per five minutes for the entire guild.
            delay = 5;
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
