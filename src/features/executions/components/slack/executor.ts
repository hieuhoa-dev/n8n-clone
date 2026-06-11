import ky from "ky";
import {decode} from "html-entities";
import Handlebars from "handlebars";
import {NonRetriableError} from "inngest";

import type {NodeExecutor} from "@/features/executions/types";
import {slackChannel} from "@/inngest/channels/slack";

Handlebars.registerHelper("json", (context) => {
    const jsonString = JSON.stringify(context, null, 2);
    const safeString = new Handlebars.SafeString(jsonString);

    return safeString;
});

type SlackData = {
    variableName?: string;
    content?: string;
    webhookUrl?: string;
};

export const slackExecutor: NodeExecutor<SlackData> = async (
    {
        data,
        nodeId,
        context,
        step,
        publish,
    }) => {
    await publish(
        slackChannel().status({
            nodeId,
            status: "loading",
        }),
    );

    if (!data.content) {
        await publish(
            slackChannel().status({
                nodeId,
                status: "error",
            }),
        );
        throw new NonRetriableError("Slack node: Content is missing");
    }

    const rawContent = Handlebars.compile(data.content)(context);
    const content = decode(rawContent);

    try {
        const result = await step.run("slack-webhook", async () => {

            if (!data.webhookUrl) {
                await publish(
                    slackChannel().status({
                        nodeId,
                        status: "error",
                    }),
                );
                throw new NonRetriableError("Slack node: Webhook Url is missing");
            }

            await ky.post(data.webhookUrl, {
                json: {
                    content: content, // the key depends on workflow config
                },
            });

            if (!data.variableName) {
                await publish(
                    slackChannel().status({
                        nodeId,
                        status: "error",
                    }),
                );
                throw new NonRetriableError("Slack node: Variable name is missing");
            }

            return {
                ...context,
                [data.variableName]: {
                    messageContent: content,
                },
            }
        });

        await publish(
            slackChannel().status({
                nodeId,
                status: "success",
            }),
        );

        return result;

    } catch (error) {
        await publish(
            slackChannel().status({
                nodeId,
                status: "error",
            }),
        );
        throw error;
    }
};
