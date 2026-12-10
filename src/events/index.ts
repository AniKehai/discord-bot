import type { Client, ClientEvents } from "discord.js";

export interface RegisteredEvent {
    readonly name: string;
    register(client: Client): void;
}

export function defineEvent<K extends keyof ClientEvents>(config: {
    name: K;
    once?: boolean;
    execute: (...args: ClientEvents[K]) => Promise<void> | void;
}): RegisteredEvent {
    return {
        name: config.name,
        register(client: Client) {
            const listener = (...args: ClientEvents[K]) => {
                void Promise.resolve(config.execute(...args)).catch(
                    (error: unknown) => {
                        console.error(
                            `Unhandled error in event "${config.name}":`,
                            error,
                        );
                    },
                );
            };

            if (config.once) {
                client.once(config.name, listener);
            } else {
                client.on(config.name, listener);
            }
        },
    };
}

function isRegisteredEvent(value: unknown): value is RegisteredEvent {
    if (value === null || typeof value !== "object") {
        return false;
    }

    return (
        "name" in value &&
        typeof value.name === "string" &&
        "register" in value &&
        typeof value.register === "function"
    );
}

const glob = new Bun.Glob("*.ts");
const eventFiles: string[] = [];

for await (const file of glob.scan(import.meta.dir)) {
    if (
        file === "index.ts" ||
        file.endsWith(".d.ts") ||
        file.endsWith(".test.ts") ||
        file.endsWith(".spec.ts")
    ) {
        continue;
    }
    eventFiles.push(file);
}

eventFiles.sort();

const loadedEvents: RegisteredEvent[] = [];

for (const file of eventFiles) {
    const mod: unknown = await import(`./${file}`);
    if (mod === null || typeof mod !== "object") {
        continue;
    }

    const found = Object.values(mod).find(isRegisteredEvent);
    if (!found) {
        throw new Error(
            `Event file "src/events/${file}" does not export a valid defineEvent() handler.`,
        );
    }

    loadedEvents.push(found);
}

export function registerEvents(client: Client): void {
    for (const event of loadedEvents) {
        event.register(client);
    }
}
