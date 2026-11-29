/**
 * MCP Tools - Workflows
 *
 * userId lấy từ McpContext (jwt.sub đã verify qua JWKS) — KHÔNG nhận từ input của agent.
 */

import {generateSlug} from "random-word-slugs";
import {z} from "zod";
import type {McpServer} from "@modelcontextprotocol/server";
import prisma from "@/lib/db";
import {hasActiveSubscription} from "@/lib/subscription";
import {PAGINATION} from "@/config/constants";
import {NodeType} from "@/generated/prisma/enums";
import type {McpContext} from "@/mcp/context";
import {defineTool} from "@/mcp/define-tool";
import {McpToolError} from "@/mcp/errors";
import {maskNodeData} from "@/mcp/format";
import {MCP_SCOPES} from "@/mcp/scopes";

export function registerWorkflowTools(server: McpServer, ctx: McpContext) {
    // ─── nodebase_list_workflows ──────────────────────────────────────────────
    defineTool(
        server,
        ctx,
        "nodebase_list_workflows",
        {
            title: "List Workflows",
            description:
                "List the user's workflows, most recently updated first, with node and execution counts. " +
                "Use `search` to filter by name. Use nodebase_get_workflow for the nodes and connections of one workflow.",
            scope: MCP_SCOPES.READ_WORKFLOWS,
            inputSchema: z.object({
                page: z.number().int().min(1).default(1).describe("Page number, starting from 1"),
                pageSize: z
                    .number()
                    .int()
                    .min(PAGINATION.MIN_PAGE_SIZE)
                    .max(PAGINATION.MAX_PAGE_SIZE)
                    .default(10)
                    .describe("Workflows per page (1-100)"),
                search: z.string().max(100).default("").describe('Case-insensitive name filter, e.g. "invoice"'),
            }),
            annotations: {readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false},
        },
        async ({page, pageSize, search}) => {
            const where = {userId: ctx.userId, name: {contains: search, mode: "insensitive" as const}};
            const [items, totalCount] = await Promise.all([
                prisma.workflow.findMany({
                    skip: (page - 1) * pageSize,
                    take: pageSize,
                    where,
                    orderBy: {updatedAt: "desc"},
                    select: {
                        id: true,
                        name: true,
                        createdAt: true,
                        updatedAt: true,
                        _count: {select: {nodes: true, executions: true}},
                    },
                }),
                prisma.workflow.count({where}),
            ]);

            const totalPages = Math.ceil(totalCount / pageSize);
            const workflows = items.map(({_count, ...w}) => ({...w, nodeCount: _count.nodes, executionCount: _count.executions}));
            const hasNextPage = page < totalPages;

            const lines = workflows.map(
                (w) => `- ${w.name} (id: ${w.id}) — ${w.nodeCount} nodes, ${w.executionCount} executions, updated ${w.updatedAt.toISOString()}`,
            );
            const text =
                totalCount === 0
                    ? search
                        ? `No workflows match "${search}".`
                        : "The user has no workflows yet. Create one with nodebase_create_workflow."
                    : [
                          `Found ${totalCount} workflow(s) — page ${page}/${totalPages}:`,
                          ...lines,
                          ...(hasNextPage ? [`More results: call again with page=${page + 1}.`] : []),
                      ].join("\n");

            return {
                text,
                data: {workflows, page, pageSize, totalCount, totalPages, hasNextPage, hasPreviousPage: page > 1},
            };
        },
    );

    // ─── nodebase_get_workflow ────────────────────────────────────────────────
    defineTool(
        server,
        ctx,
        "nodebase_get_workflow",
        {
            title: "Get Workflow",
            description:
                "Get one workflow with all its nodes (type, name, position, configuration) and the connections between them. " +
                "Secret values such as webhook URLs are masked.",
            scope: MCP_SCOPES.READ_WORKFLOWS,
            inputSchema: z.object({
                id: z.string().min(1).describe("Workflow ID from nodebase_list_workflows"),
            }),
            annotations: {readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false},
        },
        async ({id}) => {
            const workflow = await prisma.workflow.findUnique({
                where: {id, userId: ctx.userId},
                include: {
                    nodes: {orderBy: {createdAt: "asc"}},
                    connections: {orderBy: {createdAt: "asc"}},
                },
            });

            if (!workflow) {
                throw new McpToolError(
                    `Workflow "${id}" was not found or does not belong to you. Call nodebase_list_workflows to get valid workflow IDs.`,
                );
            }

            return {
                data: {
                    id: workflow.id,
                    name: workflow.name,
                    createdAt: workflow.createdAt,
                    updatedAt: workflow.updatedAt,
                    nodes: workflow.nodes.map((n) => ({
                        id: n.id,
                        type: n.type,
                        name: n.name,
                        position: n.position,
                        data: maskNodeData(n.data),
                    })),
                    connections: workflow.connections.map((c) => ({
                        id: c.id,
                        fromNodeId: c.fromNodeId,
                        toNodeId: c.toNodeId,
                        fromOutput: c.fromOutput,
                        toInput: c.toInput,
                    })),
                },
            };
        },
    );

    // ─── nodebase_create_workflow ─────────────────────────────────────────────
    defineTool(
        server,
        ctx,
        "nodebase_create_workflow",
        {
            title: "Create Workflow",
            description:
                "Create a new empty workflow (it starts with one INITIAL placeholder node). Requires an active Nodebase Pro subscription. " +
                "Returns the new workflow ID; add nodes with nodebase_create_node.",
            scope: MCP_SCOPES.WRITE_WORKFLOWS,
            inputSchema: z.object({
                name: z
                    .string()
                    .trim()
                    .min(1)
                    .max(100)
                    .optional()
                    .describe('Workflow name, e.g. "Daily sales report". A random name is generated when omitted.'),
            }),
            annotations: {readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false},
        },
        async ({name}) => {
            let subscribed: boolean;
            try {
                subscribed = await hasActiveSubscription(ctx.userId);
            } catch (error) {
                console.error("[mcp] Subscription check failed:", error);
                throw new McpToolError("Could not verify the user's subscription right now. Try again in a minute.");
            }
            if (!subscribed) {
                throw new McpToolError(
                    "Creating workflows requires an active Nodebase Pro subscription. Ask the user to upgrade on the Subscription page in Nodebase, then retry.",
                );
            }

            const workflow = await prisma.workflow.create({
                data: {
                    name: name ?? generateSlug(3),
                    userId: ctx.userId,
                    nodes: {
                        create: {type: NodeType.INITIAL, position: {x: 0, y: 0}, name: NodeType.INITIAL},
                    },
                },
                include: {nodes: true},
            });

            return {
                text: `Created workflow "${workflow.name}" (id: ${workflow.id}).`,
                data: {
                    id: workflow.id,
                    name: workflow.name,
                    createdAt: workflow.createdAt,
                    nodes: workflow.nodes.map((n) => ({id: n.id, type: n.type, name: n.name, position: n.position})),
                },
            };
        },
    );
}
