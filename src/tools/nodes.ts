/**
 * MCP Tools - Nodes
 *
 * userId được truyền từ route.ts qua tham số (lấy từ jwt.sub — đã verify qua JWKS)
 * Mọi truy vấn đều JOIN qua workflow để xác nhận ownership.
 */

import {z} from "zod";
import type {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import prisma from "@/lib/db";

const NODE_TYPES = [
    "INITIAL",
    "MANUAL_TRIGGER",
    "HTTP_REQUEST",
    "GOOGLE_FORM_TRIGGER",
    "STRIPE_TRIGGER",
    "ANTHROPIC",
    "OPENAI",
    "GEMINI",
    "DISCORD",
    "SLACK",
] as const;

// userId được truyền từ route.ts qua jwt.sub (verify bằng JWKS) — không thể giả mạo
export function registerNodeTools(server: McpServer, userId: string | undefined) {
    const requireUserId = () => {
        if (!userId) throw new Error("Unauthorized: no authenticated user");
        return userId;
    };

    // ─── Tool 1: nodebase_get_nodes ───────────────────────────────────────────────────────
    server.registerTool(
        "nodebase_get_nodes",
        {
            title: "Get Nodes",
            description:
                "Get all nodes in a workflow. Only works for workflows belonging to the authenticated user.",
            inputSchema: {
                workflowId: z.string().describe("Workflow ID"),
            },
            annotations: {
                readOnlyHint: true,
                destructiveHint: false,
                idempotentHint: true,
            },
        },
        async ({workflowId}) => {
            try {
                const uid = requireUserId();
                // Verify ownership trước khi lấy nodes
                await prisma.workflow.findUniqueOrThrow({
                    where: {id: workflowId, userId: uid},
                    select: {id: true},
                });

                const nodes = await prisma.node.findMany({
                    where: {workflowId},
                    include: {
                        credential: {select: {id: true, name: true, type: true}},
                        outputConnections: true,
                        inputConnections: true,
                    },
                    orderBy: {createdAt: "asc"},
                });

                const result = {workflowId, count: nodes.length, nodes};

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

    // ─── Tool 2: nodebase_create_node ─────────────────────────────────────────
    server.registerTool(
        "nodebase_create_node",
        {
            title: "Create Node",
            description: `Add a new node to a workflow. Valid types: ${NODE_TYPES.join(", ")}.`,
            inputSchema: {
                workflowId: z.string().describe("Workflow ID"),
                type: z.enum(NODE_TYPES).describe("Node type"),
                name: z.string().min(1).describe("Display name of the node"),
                positionX: z.number().default(0).describe("X position on canvas"),
                positionY: z.number().default(0).describe("Y position on canvas"),
            },
            annotations: {
                readOnlyHint: false,
                destructiveHint: false,
                idempotentHint: false,
            },
        },
        async ({workflowId, type, name, positionX, positionY}) => {
            try {
                const uid = requireUserId();
                // Verify ownership trước khi tạo node
                await prisma.workflow.findUniqueOrThrow({
                    where: {id: workflowId, userId: uid},
                    select: {id: true},
                });

                const node = await prisma.node.create({
                    data: {
                        workflowId,
                        type,
                        name,
                        position: {x: positionX, y: positionY},
                        data: {},
                    },
                });

                return {
                    content: [
                        {type: "text" as const, text: JSON.stringify(node, null, 2)},
                    ],
                    structuredContent: node,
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

    // ─── Tool 3: nodebase_delete_node ─────────────────────────────────────────
    server.registerTool(
        "nodebase_delete_node",
        {
            title: "Delete Node",
            description:
                "Delete a node from a workflow. Related connections are also deleted. Only works on nodes in workflows owned by the authenticated user.",
            inputSchema: {
                id: z.string().describe("Node ID to delete"),
            },
            annotations: {
                readOnlyHint: false,
                destructiveHint: true,
                idempotentHint: false,
            },
        },
        async ({id}) => {
            try {
                const uid = requireUserId();
                // Lấy node kèm workflow để verify ownership
                const node = await prisma.node.findUniqueOrThrow({
                    where: {id},
                    include: {workflow: {select: {userId: true}}},
                });

                if (node.workflow.userId !== uid) {
                    throw new Error("Forbidden: this node does not belong to you");
                }

                await prisma.node.delete({where: {id}});

                return {
                    content: [
                        {
                            type: "text" as const,
                            text: `✅ Deleted node "${node.name}" (id: ${node.id})`,
                        },
                    ],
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
