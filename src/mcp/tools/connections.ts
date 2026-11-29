/**
 * MCP Tools - Connections (cạnh nối giữa các node)
 *
 * Connection dùng handle "source-1" → "target-1" giống editor, để canvas vẽ được cạnh.
 * Không cho nối vào trigger, không cho tạo vòng lặp (executor chạy theo topological sort).
 */

import {z} from "zod";
import type {McpServer} from "@modelcontextprotocol/server";
import prisma from "@/lib/db";
import {topologicalSort} from "@/inngest/utils";
import {NodeType} from "@/generated/prisma/enums";
import type {McpContext} from "@/mcp/context";
import {defineTool} from "@/mcp/define-tool";
import {McpToolError} from "@/mcp/errors";
import {SOURCE_HANDLE, TARGET_HANDLE, TRIGGER_NODE_TYPES} from "@/mcp/node-types";
import {findOwnedNode, touchWorkflow} from "@/mcp/ownership";
import {MCP_SCOPES} from "@/mcp/scopes";

export function registerConnectionTools(server: McpServer, ctx: McpContext) {
    // ─── nodebase_connect_nodes ───────────────────────────────────────────────
    defineTool(
        server,
        ctx,
        "nodebase_connect_nodes",
        {
            title: "Connect Nodes",
            description:
                "Connect the output of one node to the input of another node in the same workflow, so the target runs after the source " +
                "and can read its result. Triggers can only be sources. Connections that would create a cycle are rejected. " +
                "Get node IDs from nodebase_list_nodes.",
            scope: MCP_SCOPES.WRITE_NODES,
            inputSchema: z.object({
                fromNodeId: z.string().min(1).describe("ID of the node whose output is connected (runs first)"),
                toNodeId: z.string().min(1).describe("ID of the node that receives the input (runs after)"),
            }),
            annotations: {readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false},
        },
        async ({fromNodeId, toNodeId}) => {
            if (fromNodeId === toNodeId) {
                throw new McpToolError("A node cannot be connected to itself. Pick two different nodes.");
            }

            const [from, to] = await Promise.all([findOwnedNode(ctx.userId, fromNodeId), findOwnedNode(ctx.userId, toNodeId)]);

            if (from.workflowId !== to.workflowId) {
                throw new McpToolError("Both nodes must belong to the same workflow. Check the IDs with nodebase_list_nodes.");
            }
            if (from.type === NodeType.INITIAL || to.type === NodeType.INITIAL) {
                throw new McpToolError(
                    "The INITIAL placeholder cannot be connected. Add a real node with nodebase_create_node; it replaces the placeholder.",
                );
            }
            if (TRIGGER_NODE_TYPES.has(to.type)) {
                throw new McpToolError(
                    `"${to.name}" is a ${to.type} trigger; triggers start a workflow and have no input. Connect from the trigger to another node instead.`,
                );
            }

            const existing = await prisma.connection.findFirst({
                where: {fromNodeId, toNodeId, fromOutput: SOURCE_HANDLE, toInput: TARGET_HANDLE},
            });
            if (existing) {
                return {
                    text: `"${from.name}" is already connected to "${to.name}" (connection id: ${existing.id}). Nothing changed.`,
                    data: {id: existing.id, workflowId: from.workflowId, fromNodeId, toNodeId, created: false},
                };
            }

            // Executor chạy node theo topological sort — chặn vòng lặp ngay khi nối
            const [nodes, connections] = await Promise.all([
                prisma.node.findMany({where: {workflowId: from.workflowId}}),
                prisma.connection.findMany({where: {workflowId: from.workflowId}}),
            ]);
            const candidate = {
                id: "candidate",
                workflowId: from.workflowId,
                fromNodeId,
                toNodeId,
                fromOutput: SOURCE_HANDLE,
                toInput: TARGET_HANDLE,
                createdAt: new Date(),
                updatedAt: new Date(),
            };
            try {
                topologicalSort(nodes, [...connections, candidate]);
            } catch {
                throw new McpToolError(
                    `Connecting "${from.name}" → "${to.name}" would create a cycle, and workflows must run in one direction. Connect to a different node.`,
                );
            }

            const connection = await prisma.$transaction(async (tx) => {
                const created = await tx.connection.create({
                    data: {workflowId: from.workflowId, fromNodeId, toNodeId, fromOutput: SOURCE_HANDLE, toInput: TARGET_HANDLE},
                });
                await touchWorkflow(tx, from.workflowId);
                return created;
            });

            return {
                text: `Connected "${from.name}" (${from.type}) → "${to.name}" (${to.type}). Connection id: ${connection.id}.`,
                data: {id: connection.id, workflowId: from.workflowId, fromNodeId, toNodeId, created: true},
            };
        },
    );

    // ─── nodebase_disconnect_nodes ────────────────────────────────────────────
    defineTool(
        server,
        ctx,
        "nodebase_disconnect_nodes",
        {
            title: "Disconnect Nodes",
            description:
                "Remove the connection from one node to another. The nodes themselves are kept. " +
                "Get node IDs from nodebase_list_nodes (connectsTo / receivesFrom).",
            scope: MCP_SCOPES.WRITE_NODES,
            inputSchema: z.object({
                fromNodeId: z.string().min(1).describe("ID of the source node"),
                toNodeId: z.string().min(1).describe("ID of the target node"),
            }),
            annotations: {readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false},
        },
        async ({fromNodeId, toNodeId}) => {
            const from = await findOwnedNode(ctx.userId, fromNodeId);

            const removed = await prisma.$transaction(async (tx) => {
                const result = await tx.connection.deleteMany({
                    where: {fromNodeId, toNodeId, workflowId: from.workflowId},
                });
                if (result.count > 0) await touchWorkflow(tx, from.workflowId);
                return result.count;
            });

            if (removed === 0) {
                throw new McpToolError(
                    `There is no connection from "${from.name}" to node "${toNodeId}". Call nodebase_list_nodes to see the current connections.`,
                );
            }

            return {
                text: `Removed the connection from "${from.name}" to node ${toNodeId}.`,
                data: {workflowId: from.workflowId, fromNodeId, toNodeId, removed},
            };
        },
    );
}
