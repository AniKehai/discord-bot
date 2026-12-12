import type { Client } from "discord.js";
import { handleDailyCron } from "./daily";
import { scheduleMemberships } from "./membership";
import { handleWeeklyCron } from "./weekly";

let stopJobs: (() => void) | null = null;

export function startCronJobs(client: Client): void {
    if (stopJobs !== null) {
        return;
    }

    const stopMemberships = scheduleMemberships(client);

    const dailyJob = Bun.cron(
        "50 23 * * *",
        async () => {
            try {
                await handleDailyCron(client);
            } catch (error) {
                console.error("[cron:daily] Unhandled error:", error);
            }
        },
        { tz: "UTC" },
    );

    const weeklyJob = Bun.cron(
        "55 23 * * SUN",
        async () => {
            try {
                await handleWeeklyCron(client);
            } catch (error) {
                console.error("[cron:weekly] Unhandled error:", error);
            }
        },
        { tz: "UTC" },
    );

    stopJobs = () => {
        stopMemberships();
        dailyJob.stop();
        weeklyJob.stop();
        stopJobs = null;
    };

    console.log(
        "Scheduled UTC cron jobs: daily (23:50 UTC) & weekly (23:55 SUN UTC).",
    );
}

export function stopCronJobs(): void {
    stopJobs?.();
}
