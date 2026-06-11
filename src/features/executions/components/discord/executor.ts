import ky from "ky";
import {decode} from "html-entities";
import Handlebars from "handlebars";
import {NonRetriableError} from "inngest";

import type {NodeExecutor} from "@/features/executions/types";
import {discordChannel} from "@/inngest/channels/discord";

Handlebars.registerHelper("json", (context) => {
    const jsonString = JSON.stringify(context, null, 2);
    const safeString = new Handlebars.SafeString(jsonString);

    return safeString;
});

type DiscordData = {
    variableName?: string;
    userName?: string;
    content?: string;
    webhookUrl?: string;
};

export const discordExecutor: NodeExecutor<DiscordData> = async (
    {
        data,
        nodeId,
        context,
        step,
        publish,
    }) => {
    await publish(
        discordChannel().status({
            nodeId,
            status: "loading",
        }),
    );

    if (!data.content) {
        await publish(
            discordChannel().status({
                nodeId,
                status: "error",
            }),
        );
        throw new NonRetriableError("Discord node: Content is missing");
    }

    const rawContent = Handlebars.compile(data.content)(context);
    const content = decode(rawContent);
    const username = data.userName
        ? Handlebars.compile(data.userName)(context)
        : undefined;

    try {
        const result = await step.run("discord-webhook", async () => {

            if (!data.webhookUrl) {
                await publish(
                    discordChannel().status({
                        nodeId,
                        status: "error",
                    }),
                );
                throw new NonRetriableError("Discord node: Webhook Url is missing");
            }

            await ky.post(data.webhookUrl, {
                json: {
                    content: content.slice(0, 2000), // Discord's max message length is 2000 characters
                    username,
                },
            });

            if (!data.variableName) {
                await publish(
                    discordChannel().status({
                        nodeId,
                        status: "error",
                    }),
                );
                throw new NonRetriableError("Discord node: Variable name is missing");
            }

            return {
                ...context,
                [data.variableName]: {
                    messageContent: content.slice(0, 2000),
                },
            }
        });

        await publish(
            discordChannel().status({
                nodeId,
                status: "success",
            }),
        );

        return result;

    } catch (error) {
        await publish(
            discordChannel().status({
                nodeId,
                status: "error",
            }),
        );
        throw error;
    }
};
