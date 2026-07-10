/**
 * MCP Tools - Workflows
 *
 * userId được truyền từ route.ts qua tham số (lấy từ jwt.sub — đã verify qua JWKS)
 * KHÔNG để agent tự truyền userId qua inputSchema — bảo mật quan trọng!
 */

import {z} from "zod";
import type {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import prisma from "@/lib/db";

// userId được truyền từ route.ts qua jwt.sub (verify bằng JWKS) — không thể giả mạo
export function registerWorkflowTools(server: McpServer, userId: string | undefined) {
    const requireUserId = () => {
        if (!userId) throw new Error("Unauthorized: no authenticated user");
        return userId;
    };

    // ─── Tool 1: nodebase_get_workflows ───────────────────────────────────────
    server.registerTool(
        "nodebase_get_workflows",
        {
            title: "Get Workflows",
            description:
                "Get all workflows for the currently authenticated user with pagination and search.",
            inputSchema: {
                // userId KHÔNG có ở đây — lấy từ session auth
                page: z
                    .number()
                    .int()
                    .min(1)
                    .default(1)
                    .describe("Page number (starting from 1)"),
                pageSize: z
                    .number()
                    .int()
                    .min(1)
                    .max(100)
                    .default(10)
                    .describe("Number of items per page"),
                search: z.string().default("").describe("Search by workflow name"),
            },
            annotations: {
                readOnlyHint: true,
                destructiveHint: false,
                idempotentHint: true,
            },
        },
        async ({page, pageSize, search}) => {
            try {
                const uid = requireUserId();
                const [items, totalCount] = await Promise.all([
                    prisma.workflow.findMany({
                        skip: (page - 1) * pageSize,
                        take: pageSize,
                        where: {
                            userId: uid,
                            name: {contains: search, mode: "insensitive"},
                        },
                        orderBy: {updatedAt: "desc"},
                        select: {
                            id: true,
                            name: true,
                            createdAt: true,
                            updatedAt: true,
                            _count: {select: {nodes: true, executions: true}},
                        },
                    }),
                    prisma.workflow.count({
                        where: {
                            userId: uid,
                            name: {contains: search, mode: "insensitive"},
                        },
                    }),
                ]);

                const totalPages = Math.ceil(totalCount / pageSize);
                const result = {
                    items,
                    page,
                    pageSize,
                    totalCount,
                    totalPages,
                    hasNextPage: page < totalPages,
                    hasPreviousPage: page > 1,
                };

                return {
                    content: [
                        {type: "text" as const, text: JSON.stringify(result, null, 2)},
                    ],
                    structuredContent: result,
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                };
            }
        },
    );

    // ─── Tool 2: nodebase_get_workflow ────────────────────────────────────────
    server.registerTool(
        "nodebase_get_workflow",
        {
            title: "Get Workflow",
            description:
                "Get details of a workflow including nodes and connections. Only returns workflows belonging to the authenticated user.",
            inputSchema: {
                id: z.string().describe("Workflow ID"),
            },
            annotations: {
                readOnlyHint: true,
                destructiveHint: false,
                idempotentHint: true,
            },
        },
        async ({id}) => {
            try {
                const uid = requireUserId();
                const workflow = await prisma.workflow.findUniqueOrThrow({
                    where: {
                        id,
                        userId: uid,
                    },
                    include: {nodes: true, connections: true},
                });

                return {
                    content: [
                        {type: "text" as const, text: JSON.stringify(workflow, null, 2)},
                    ],
                    structuredContent: workflow,
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                };
            }
        },
    );

    // ─── Tool 3: nodebase_create_workflow ─────────────────────────────────────
    server.registerTool(
        "nodebase_create_workflow",
        {
            title: "Create Workflow",
            description: "Create a new workflow for the authenticated user.",
            inputSchema: {
                // userId KHÔNG có ở đây — lấy từ session auth
                name: z.string().min(1).describe("Workflow name"),
            },
            annotations: {
                readOnlyHint: false,
                destructiveHint: false,
                idempotentHint: false,
            },
        },
        async ({name}) => {
            try {
                const uid = requireUserId();
                const workflow = await prisma.workflow.create({
                    data: {
                        name,
                        userId: uid,
                        nodes: {
                            create: {
                                type: "INITIAL",
                                position: {x: 0, y: 0},
                                name: "INITIAL",
                            },
                        },
                    },
                    include: {nodes: true},
                });

                return {
                    content: [
                        {type: "text" as const, text: JSON.stringify(workflow, null, 2)},
                    ],
                    structuredContent: workflow,
                };
            } catch (error) {
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `Error: ${error instanceof Error ? error.message : String(error)}`,
                        },
                    ],
                };
            }
        },
    );
}
