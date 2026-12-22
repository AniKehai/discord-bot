import { createHmac, timingSafeEqual } from "node:crypto";
import {
    type Client,
    Collection,
    DiscordAPIError,
    RESTJSONErrorCodes,
} from "discord.js";
import { z } from "zod";
import { env } from "../config/env";
import type { TierPromotion } from "../types/api.types";
import { invalidate } from "./api";
import { queueRoleSync, syncAllMemberRoles } from "./roles";
import { postTierUpShoutouts } from "./shoutouts";

const event = z
    .object({
        discordId: z.string().regex(/^\d{16,20}$/),
        guild: z.literal(env.DISCORD_GUILD_ID),
        at: z.number().int(),
        seconds: z.number().int().min(86400).max(2147483647),
    })
    .strict();

const deliveries = new Map<string, Promise<void>>();
async function promote(
    client: Client,
    { discordId: id, seconds }: TierPromotion,
) {
    invalidate(id);
    const guild = await client.guilds.fetch(env.DISCORD_GUILD_ID);
    const member = await guild.members
        .fetch({ user: id, force: true })
        .catch((error: unknown) => {
            // The Worker sends every crossing, including users who left the guild.
            if (
                error instanceof DiscordAPIError &&
                error.code === RESTJSONErrorCodes.UnknownMember
            )
                return null;
            throw error;
        });
    if (!member) return;
    return syncAllMemberRoles(
        new Collection([[id, member]]),
        [{ discordId: id, allTimeWatchSeconds: seconds }],
        true,
    );
}

export function applyPromotion(client: Client, data: TierPromotion) {
    return queueRoleSync(() => promote(client, data)).then((upgrades) => {
        // A slow or unavailable announcement channel must not block role delivery.
        if (upgrades?.length)
            void postTierUpShoutouts(client, upgrades).catch(() =>
                console.error("[tiers] Role updated but announcement failed"),
            );
    });
}

export async function receiveTier(
    client: Client,
    req: Request,
    secret: string,
) {
    if (req.method !== "POST" || new URL(req.url).pathname !== "/tiers")
        return new Response(null, { status: 404 });
    const signature = req.headers.get("x-tier-signature") ?? "";
    if (!/^[a-f0-9]{64}$/.test(signature))
        return new Response(null, { status: 401 });
    const body = await req.text();
    const mac = createHmac("sha256", secret).update(body).digest();
    if (!timingSafeEqual(mac, Buffer.from(signature, "hex")))
        return new Response(null, { status: 401 });
    let data: z.infer<typeof event>;
    try {
        data = event.parse(JSON.parse(body));
    } catch {
        return new Response(null, { status: 400 });
    }
    if (Math.abs(Date.now() - data.at) > 60000)
        return new Response(null, { status: 400 });
    let job = deliveries.get(signature);
    if (!job) {
        job = applyPromotion(client, data);
        deliveries.set(signature, job);
        void job.then(
            () => {
                console.log("[tiers] Live delivery processed");
                setTimeout(() => deliveries.delete(signature), 121000).unref();
            },
            (error: unknown) => {
                deliveries.delete(signature);
                console.error(
                    "[tiers] Promotion failed. Allowing retry.",
                    error instanceof DiscordAPIError
                        ? error.code
                        : "Discord request failed",
                );
            },
        );
    }
    return job.then(
        () => new Response(null, { status: 204 }),
        () => new Response(null, { status: 503 }),
    );
}

let server: ReturnType<typeof Bun.serve> | undefined;
export function startTierEvents(client: Client) {
    const secret = env.TIER_WEBHOOK_SECRET;
    if (!secret || secret.length < 32) {
        console.warn(
            "[tiers] Missing or short webhook secret. Using queued recovery.",
        );
        return;
    }
    try {
        server = Bun.serve({
            hostname: "127.0.0.1",
            port: 8788,
            maxRequestBodySize: 2048,
            fetch: (req) => receiveTier(client, req, secret),
        });
        console.log("[tiers] Listening on 127.0.0.1:8788/tiers");
    } catch {
        console.error(
            "[tiers] Could not bind port 8788. Using queued recovery.",
        );
    }
}
export async function stopTierEvents() {
    await server?.stop(true);
}
