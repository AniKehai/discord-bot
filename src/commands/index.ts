import type {
    ChatInputCommandInteraction,
    RESTPostAPIChatInputApplicationCommandsJSONBody,
} from "discord.js";

export interface SlashCommand {
    data: {
        name: string;
        toJSON(): RESTPostAPIChatInputApplicationCommandsJSONBody;
    };
    execute(interaction: ChatInputCommandInteraction): Promise<void>;
}

function isSlashCommand(value: unknown): value is SlashCommand {
    if (value === null || typeof value !== "object") {
        return false;
    }
    if (!("data" in value) || !("execute" in value)) {
        return false;
    }

    const { data, execute } = value;
    return (
        data !== null &&
        typeof data === "object" &&
        "name" in data &&
        typeof data.name === "string" &&
        "toJSON" in data &&
        typeof data.toJSON === "function" &&
        typeof execute === "function"
    );
}

const glob = new Bun.Glob("*.ts");
const commandFiles: string[] = [];

for await (const file of glob.scan(import.meta.dir)) {
    if (
        file === "index.ts" ||
        file.endsWith(".d.ts") ||
        file.endsWith(".test.ts") ||
        file.endsWith(".spec.ts")
    ) {
        continue;
    }
    commandFiles.push(file);
}

commandFiles.sort();

const loadedCommands: SlashCommand[] = [];
const loadedMap = new Map<string, SlashCommand>();

for (const file of commandFiles) {
    const mod: unknown = await import(`./${file}`);
    if (mod === null || typeof mod !== "object") {
        continue;
    }

    const found = Object.values(mod).find(isSlashCommand);
    if (!found) {
        throw new Error(
            `Command file "src/commands/${file}" does not export a valid SlashCommand.`,
        );
    }

    if (loadedMap.has(found.data.name)) {
        throw new Error(
            `Duplicate slash command name "/${found.data.name}" found in "src/commands/${file}".`,
        );
    }

    loadedCommands.push(found);
    loadedMap.set(found.data.name, found);
}

export const commands: readonly SlashCommand[] = loadedCommands;
export const commandMap: ReadonlyMap<string, SlashCommand> = loadedMap;
