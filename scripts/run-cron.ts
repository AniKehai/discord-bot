import { Client, Events, GatewayIntentBits } from "discord.js";
import { env } from "../src/config/env";
import {
    handleDailyCron,
    handleWeeklyCron,
    reconcileRoles,
} from "../src/cron/leaderboards";

const target = Bun.argv[2] ?? "all";

if (
    target !== "daily" &&
    target !== "weekly" &&
    target !== "all" &&
    target !== "roles"
) {
    console.error("Usage: bun scripts/run-cron.ts [roles|daily|weekly|all]");
    process.exit(1);
}

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

const ready = new Promise<void>((resolve) => {
    client.once(Events.ClientReady, () => resolve());
});

await client.login(env.DISCORD_BOT_TOKEN);
await ready;

try {
    if (target === "roles") await reconcileRoles(client);
    if (target === "daily" || target === "all") {
        await handleDailyCron(client);
    }
    if (target === "weekly" || target === "all") {
        await handleWeeklyCron(client);
    }
} finally {
    await client.destroy();
}
