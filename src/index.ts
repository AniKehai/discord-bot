import {
    ActivityType,
    Client,
    Events,
    GatewayIntentBits,
    MessageFlags,
} from "discord.js";
import { commandMap } from "./commands";
import { env } from "./config/env";

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

client.once(Events.ClientReady, (readyClient) => {
    readyClient.user.setPresence({
        activities: [
            { name: "/stats | anikehai.app", type: ActivityType.Watching },
        ],
        status: "online",
    });
    console.log(`Logged in as ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) {
        return;
    }

    const command = commandMap.get(interaction.commandName);
    if (!command) {
        await interaction.reply({
            content: "Unknown command.",
            flags: MessageFlags.Ephemeral,
        });
        return;
    }

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(`Error executing /${interaction.commandName}:`, error);
        const content =
            "An unexpected error occurred while running this command.";
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply({ content });
        } else {
            await interaction.reply({
                content,
                flags: MessageFlags.Ephemeral,
            });
        }
    }
});

async function shutdown(signal: string): Promise<void> {
    console.log(`Received ${signal}, shutting down...`);
    await client.destroy();
    process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

await client.login(env.DISCORD_BOT_TOKEN);
