import {inngest} from "./client";
import {NonRetriableError} from "inngest";
import prisma from "@/lib/db";
import {topologicalSort} from "@/inngest/utils";

import {getExecutor} from "@/features/executions/lib/executor-registry";
import {httpRequestChannel} from "@/inngest/channels/http-request";
import {manualTriggerChannel} from "@/inngest/channels/manual-trigger";
import {googleFormTriggerChannel} from "@/inngest/channels/google-form-trigger";
import {stripeTriggerChannel} from "@/inngest/channels/stripe-trigger";
import {geminiChannel} from "@/inngest/channels/gemini";
import {openAiChannel} from "@/inngest/channels/openai";
import {anthropicChannel} from "@/inngest/channels/anthropic";
import {discordChannel} from "@/inngest/channels/discord";
import {slackChannel} from "@/inngest/channels/slack";
import {ExecutionStatus} from "@/generated/prisma/enums";

export const executeWorkflow = inngest.createFunction(
    {
        id: "execute-workflow",
        retries: 0, // TODO: REMOVE IN PRODUCTION
        onFailure: async ({event, step}) => {
            return prisma.execution.update({
                where: {inngestEventId: event.data.event.id},
                data: {
                    status: ExecutionStatus.FAILED,
                    error: event.data.error.message,
                    errorStack: event.data.error.stack,
                },
            });
        },
    },
    {
        event: "workflows/execute.workflow",
        channels: [
            httpRequestChannel(),
            manualTriggerChannel(),
            googleFormTriggerChannel(),
            stripeTriggerChannel(),
            geminiChannel(),
            openAiChannel(),
            anthropicChannel(),
            discordChannel(),
            slackChannel(),
        ],
    },
    async ({event, step, publish}) => {
        const inngestEventId = event.id;
        const workflowId = event.data.workflowId;

        if (!inngestEventId || !workflowId)
            throw new NonRetriableError("Event ID or workflow ID is missing");

        await step.run("create-executions", async () => {
            return prisma.execution.create({
                data: {
                    workflowId,
                    inngestEventId,
                },
            });
        })

        const sortedNodes = await step.run("prepare-workflow", async () => {
            const workflow = await prisma.workflow.findUniqueOrThrow({
                where: {id: workflowId},
                include: {
                    nodes: true,
                    connections: true
                }
            });

            return topologicalSort(workflow.nodes, workflow.connections);
        });

        const userId = await step.run("find-user-id", async () => {
            const workflow = await prisma.workflow.findUniqueOrThrow({
                where: {id: workflowId},
                select: {
                    userId: true
                }
            });

            return workflow.userId;
        });


        // Initialize context with any initial data from the trigger
        let context = event.data.initialData || {};

        // Execute each node
        for (const node of sortedNodes) {
            const executor = getExecutor(node.type);
            context = await executor({
                data: node.data as Record<string, unknown>,
                nodeId: node.id,
                userId,
                context,
                step,
                publish,
            });
        }

        await step.run("update-executions", async () => {
            return prisma.execution.update({
                where: {inngestEventId, workflowId},
                data: {
                    status: ExecutionStatus.SUCCEEDED,
                    completedAt: new Date(),
                    output: context,
                },
            });
        })

        return {
            workflowId,
            result: context
        };
    },
);