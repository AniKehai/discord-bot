import { ActivityType, Events } from "discord.js";
import { defineEvent } from "./index";

export const clientReadyEvent = defineEvent({
    name: Events.ClientReady,
    once: true,
    execute(readyClient) {
        readyClient.user.setPresence({
            activities: [
                { name: "/stats | anikehai.app", type: ActivityType.Watching },
            ],
            status: "online",
        });
        console.log(`Logged in as ${readyClient.user.tag}`);
    },
});
