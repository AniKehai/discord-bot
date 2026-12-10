import { ActivityType, Events } from "discord.js";
import { startCronJobs } from "../cron";
import { defineEvent } from "./index";

export const clientReadyEvent = defineEvent({
    name: Events.ClientReady,
    once: true,
    execute(readyClient) {
        readyClient.user.setPresence({
            activities: [{ name: "AniKehai", type: ActivityType.Watching }],
            status: "online",
        });
        startCronJobs(readyClient);
        console.log(`Logged in as ${readyClient.user.tag}`);
    },
});
