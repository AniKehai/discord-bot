import { env } from "../config/env";
import type {
    ApiResult,
    LeaderboardResponse,
    MemberSyncPayload,
    ReconcileResponse,
    SitesResponse,
    TierPromotion,
    UserStatsData,
    WatchTimeResponse,
} from "../types/api.types";

const readCooldowns = new Map<string, number>();
function readScope(path: string) {
    if (path.startsWith("/v1/bot/")) return "bot";
    if (path.startsWith("/v1/leaderboard")) return "leaderboard";
    return "public";
}
let conserveUntil = 0;
const baseUrl = env.API_BASE_URL.replace(/\/+$/, "");

async function request<T>(
    path: string,
    options: RequestInit = {},
): Promise<ApiResult<T>> {
    const scope = readScope(path);
    if (
        (options.method ?? "GET") === "GET" &&
        Date.now() < (readCooldowns.get(scope) ?? 0)
    ) {
        return {
            ok: false,
            status: 429,
            error: "Reads paused during API cooldown",
        };
    }
    const url = `${baseUrl}${path}`;

    const headers = new Headers(options.headers);
    headers.set("Content-Type", "application/json");
    headers.set("X-Bot-Api-Key", env.BOT_API_KEY);

    try {
        const response = await fetch(url, {
            signal: AbortSignal.timeout(10000),
            ...options,
            headers,
        });

        if (response.headers.get("cf-mitigated") === "challenge") {
            const ray = response.headers.get("cf-ray") ?? "unavailable";
            void response.body?.cancel().catch(() => {});
            return {
                ok: false,
                status: response.status,
                error: `Cloudflare challenged ${new URL(url).hostname} (HTTP ${response.status}, Ray ID ${ray}). Check Cloudflare Security Events for the bot VM.`,
            };
        }

        if (response.headers.get("X-AniKehai-Quota") === "conserve")
            conserveUntil = Date.now() + 3600000;
        if (response.status === 429 || response.status === 503) {
            const retry = response.headers.get("Retry-After");
            const delay =
                retry && !Number.isFinite(Number(retry))
                    ? Date.parse(retry) - Date.now()
                    : Number(retry) * 1000;
            readCooldowns.set(
                scope,
                Math.max(
                    readCooldowns.get(scope) ?? 0,
                    Date.now() +
                        Math.max(
                            1000,
                            retry && Number.isFinite(delay) ? delay : 60000,
                        ),
                ),
            );
        }
        if (!response.ok) {
            let errorMessage = `HTTP ${response.status}`;
            try {
                const errorBody: unknown = await response.json();
                if (
                    errorBody !== null &&
                    typeof errorBody === "object" &&
                    "error" in errorBody
                ) {
                    const err = errorBody.error;
                    if (err !== null && typeof err === "object") {
                        if (
                            "message" in err &&
                            typeof err.message === "string"
                        ) {
                            errorMessage = err.message;
                        } else if (
                            "code" in err &&
                            typeof err.code === "string"
                        ) {
                            errorMessage = err.code;
                        }
                    }
                }
            } catch {
                // Ignore non-JSON error bodies
            }
            return {
                ok: false,
                error: errorMessage,
                status: response.status,
            };
        }

        const data = (await response.json()) as T;
        return { ok: true, data };
    } catch (error) {
        const message =
            error instanceof Error ? error.message : "Unknown error";
        return {
            ok: false,
            error: `Network error: ${message}`,
            status: 0,
        };
    }
}

// Cache only successful reads. Changes to guild membership invalidate relevant snapshots.
type Read = { until: number; value: Promise<ApiResult<unknown>> };
const reads = new Map<string, Read>();
export function invalidate(discordId?: string) {
    for (const path of reads.keys()) {
        if (
            path.startsWith("/v1/leaderboard") ||
            (path.startsWith("/v1/bot/users/") &&
                (!discordId || path === statsPath(discordId)))
        )
            reads.delete(path);
    }
}
const statsPath = (id: string) =>
    `/v1/bot/users/${encodeURIComponent(id)}/stats`;
function cached<T>(path: string, seconds: number): Promise<ApiResult<T>> {
    const now = Date.now();
    if (now < conserveUntil && path.startsWith("/v1/leaderboard"))
        seconds = 600;
    const old = reads.get(path);
    if (old && old.until > now) return old.value as Promise<ApiResult<T>>;
    if (reads.size >= 1000) {
        for (const [key, item] of reads)
            if (item.until <= now) reads.delete(key);
        const first = reads.keys().next().value;
        if (first && reads.size >= 1000) reads.delete(first);
    }
    const value = request<T>(path).then((result) => {
        if (!result.ok && reads.get(path)?.value === value) reads.delete(path);
        return result;
    });
    const expiry = now + 1000 * seconds;
    const midnight = (Math.floor(now / 86400000) + 1) * 86400000;
    reads.set(path, {
        until: path === "/v1/sites" ? expiry : Math.min(expiry, midnight),
        value,
    });
    return value;
}
export const api = {
    getSites(): Promise<ApiResult<SitesResponse>> {
        return cached<SitesResponse>("/v1/sites", 86400);
    },

    getMembersWatchTime(): Promise<ApiResult<WatchTimeResponse>> {
        return request<WatchTimeResponse>("/v1/bot/members/watch-time", {
            method: "GET",
        });
    },

    getUserStats(discordId: string): Promise<ApiResult<UserStatsData>> {
        return cached<UserStatsData>(statsPath(discordId), 60);
    },

    getLeaderboard(
        period: "daily" | "weekly" | "monthly" | "all_time" = "weekly",
        limit = 20,
    ): Promise<ApiResult<LeaderboardResponse>> {
        const path = `/v1/leaderboard?period=${period}&limit=${limit}`;
        return cached<LeaderboardResponse>(path, 180);
    },

    syncMember(
        payload: MemberSyncPayload,
    ): Promise<ApiResult<{ success: boolean; allTimeWatchSeconds: number }>> {
        invalidate(payload.discordId);
        return request<{ success: boolean; allTimeWatchSeconds: number }>(
            "/v1/bot/members/sync",
            {
                method: "POST",
                body: JSON.stringify(payload),
            },
        ).finally(() => invalidate(payload.discordId));
    },

    acknowledgeTiers(delivered: TierPromotion[]) {
        return request<{ success: true }>("/v1/bot/members/tiers/ack", {
            method: "POST",
            body: JSON.stringify({ delivered }),
        });
    },
    pendingMembers(): Promise<
        ApiResult<{
            ids: string[];
            promotions?: TierPromotion[];
            guild?: string;
            tierWebhookConfigured?: boolean;
        }>
    > {
        return request("/v1/bot/members/pending", { method: "GET" });
    },
    resolvePendingMembers(
        checkedIds: string[],
        memberIds: string[],
    ): Promise<ApiResult<{ success: boolean }>> {
        invalidate();
        return request<{ success: boolean }>("/v1/bot/members/pending", {
            method: "POST",
            body: JSON.stringify({ checkedIds, memberIds }),
        }).finally(() => invalidate());
    },

    reconcileMembers(
        memberIds: string[],
    ): Promise<ApiResult<ReconcileResponse>> {
        invalidate();
        return request<ReconcileResponse>("/v1/bot/members/reconcile", {
            method: "POST",
            body: JSON.stringify({ memberIds }),
        }).finally(() => invalidate());
    },
};
