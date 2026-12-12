import { env } from "../config/env";
import type {
    ApiResult,
    LeaderboardResponse,
    MemberSyncPayload,
    ReconcileResponse,
    SitesResponse,
    UserStatsData,
    WatchTimeResponse,
} from "../types/api.types";

const baseUrl = env.API_BASE_URL.replace(/\/+$/, "");

async function request<T>(
    path: string,
    options: RequestInit = {},
): Promise<ApiResult<T>> {
    const url = `${baseUrl}${path}`;

    const headers = new Headers(options.headers);
    headers.set("Content-Type", "application/json");
    headers.set("X-Bot-Api-Key", env.BOT_API_KEY);

    try {
        const response = await fetch(url, {
            ...options,
            headers,
        });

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

export const api = {
    getSites(): Promise<ApiResult<SitesResponse>> {
        return request<SitesResponse>("/v1/sites", { method: "GET" });
    },

    getMembersWatchTime(): Promise<ApiResult<WatchTimeResponse>> {
        return request<WatchTimeResponse>("/v1/bot/members/watch-time", {
            method: "GET",
        });
    },

    getUserStats(discordId: string): Promise<ApiResult<UserStatsData>> {
        return request<UserStatsData>(
            `/v1/bot/users/${encodeURIComponent(discordId)}/stats`,
            { method: "GET" },
        );
    },

    getLeaderboard(
        period: "daily" | "weekly" | "monthly" | "all_time" = "weekly",
        limit = 20,
    ): Promise<ApiResult<LeaderboardResponse>> {
        const path = `/v1/leaderboard?period=${period}&limit=${limit}`;
        return request<LeaderboardResponse>(path, { method: "GET" });
    },

    syncMember(
        payload: MemberSyncPayload,
    ): Promise<ApiResult<{ success: boolean }>> {
        return request<{ success: boolean }>("/v1/bot/members/sync", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    pendingMembers(): Promise<ApiResult<{ ids: string[] }>> {
        return request("/v1/bot/members/pending", { method: "GET" });
    },
    resolvePendingMembers(
        checkedIds: string[],
        memberIds: string[],
    ): Promise<ApiResult<{ success: boolean }>> {
        return request("/v1/bot/members/pending", {
            method: "POST",
            body: JSON.stringify({ checkedIds, memberIds }),
        });
    },

    reconcileMembers(
        memberIds: string[],
    ): Promise<ApiResult<ReconcileResponse>> {
        return request<ReconcileResponse>("/v1/bot/members/reconcile", {
            method: "POST",
            body: JSON.stringify({ memberIds }),
        });
    },
};
