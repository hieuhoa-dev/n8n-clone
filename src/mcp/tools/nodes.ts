/**
 * MCP Tools - Nodes
 *
 * userId lấy từ McpContext (jwt.sub đã verify qua JWKS).
 * Mọi truy vấn đều đi qua workflow để xác nhận ownership.
 */

import {z} from "zod";
import type {McpServer} from "@modelcontextprotocol/server";
import prisma from "@/lib/db";
import {NodeType} from "@/generated/prisma/enums";
import type {McpContext} from "@/mcp/context";
import {defineTool} from "@/mcp/define-tool";
import {McpToolError} from "@/mcp/errors";
import {maskNodeData} from "@/mcp/format";
import {assertWorkflowOwned, findOwnedNode, touchWorkflow} from "@/mcp/ownership";
import {MCP_SCOPES} from "@/mcp/scopes";

// INITIAL là placeholder tự tạo cùng workflow — agent không tạo trực tiếp
const CREATABLE_NODE_TYPES = Object.values(NodeType).filter((t) => t !== NodeType.INITIAL) as [
    Exclude<NodeType, "INITIAL">,
    ...Exclude<NodeType, "INITIAL">[],
];

export function registerNodeTools(server: McpServer, ctx: McpContext) {
    // ─── nodebase_list_nodes ──────────────────────────────────────────────────
    defineTool(
        server,
        ctx,
        "nodebase_list_nodes",
        {
            title: "List Nodes",
            description:
                "List every node in a workflow with its configuration, the credential it uses (name and type only), " +
                "and the IDs of the nodes it is connected to. Secret values such as webhook URLs are masked.",
            scope: MCP_SCOPES.READ_NODES,
            inputSchema: z.object({
                workflowId: z.string().min(1).describe("Workflow ID from nodebase_list_workflows"),
            }),
            annotations: {readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false},
        },
        async ({workflowId}) => {
            await assertWorkflowOwned(ctx.userId, workflowId);

            const nodes = await prisma.node.findMany({
                where: {workflowId},
                include: {
                    outputConnections: {select: {toNodeId: true}},
                    inputConnections: {select: {fromNodeId: true}},
                },
                orderBy: {createdAt: "asc"},
            });

            // Executor đọc credential từ data.credentialId (không phải cột credentialId)
            const credentialIds = [
                ...new Set(
                    nodes
                        .map((n) => (n.data as Record<string, unknown> | null)?.credentialId)
                        .filter((id): id is string => typeof id === "string" && id.length > 0),
                ),
            ];
            const credentials = credentialIds.length
                ? await prisma.credential.findMany({
                      where: {id: {in: credentialIds}, userId: ctx.userId},
                      select: {id: true, name: true, type: true},
                  })
                : [];
            const credentialById = new Map(credentials.map((c) => [c.id, c]));

            const result = nodes.map((n) => {
                const data = maskNodeData(n.data);
                const credentialId = typeof data.credentialId === "string" ? data.credentialId : undefined;
                return {
                    id: n.id,
                    type: n.type,
                    name: n.name,
                    position: n.position,
                    data,
                    credential: credentialId ? (credentialById.get(credentialId) ?? null) : null,
                    connectsTo: n.outputConnections.map((c) => c.toNodeId),
                    receivesFrom: n.inputConnections.map((c) => c.fromNodeId),
                };
            });

            return {data: {workflowId, count: result.length, nodes: result}};
        },
    );

    // ─── nodebase_create_node ─────────────────────────────────────────────────
    defineTool(
        server,
        ctx,
        "nodebase_create_node",
        {
            title: "Create Node",
            description:
                `Add a node to a workflow. Types: ${CREATABLE_NODE_TYPES.join(", ")}. ` +
                "Adding the first node replaces the INITIAL placeholder; a workflow can have only one MANUAL_TRIGGER. " +
                "Link nodes with nodebase_connect_nodes. The node is created without configuration; " +
                "the user configures it in the Nodebase editor before the workflow can run.",
            scope: MCP_SCOPES.WRITE_NODES,
            inputSchema: z.object({
                workflowId: z.string().min(1).describe("Workflow ID from nodebase_list_workflows"),
                type: z.enum(CREATABLE_NODE_TYPES).describe("Node type"),
                name: z.string().trim().min(1).max(100).describe('Display name, e.g. "Fetch orders"'),
                positionX: z.number().default(0).describe("X position on the canvas"),
                positionY: z.number().default(0).describe("Y position on the canvas"),
            }),
            annotations: {readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false},
        },
        async ({workflowId, type, name, positionX, positionY}) => {
            await assertWorkflowOwned(ctx.userId, workflowId);

            const {node, replacedInitial} = await prisma.$transaction(async (tx) => {
                // Giống editor (node-selector.tsx): chỉ một MANUAL_TRIGGER mỗi workflow
                if (type === NodeType.MANUAL_TRIGGER) {
                    const existing = await tx.node.findFirst({
                        where: {workflowId, type: NodeType.MANUAL_TRIGGER},
                        select: {id: true},
                    });
                    if (existing) {
                        throw new McpToolError(
                            `This workflow already has a MANUAL_TRIGGER node (id: ${existing.id}); only one is allowed. Connect new nodes to it instead.`,
                        );
                    }
                }

                // Giống editor: node thật đầu tiên thay thế placeholder INITIAL
                const removed = await tx.node.deleteMany({where: {workflowId, type: NodeType.INITIAL}});
                const created = await tx.node.create({
                    data: {workflowId, type, name, position: {x: positionX, y: positionY}, data: {}},
                });
                await touchWorkflow(tx, workflowId);

                return {node: created, replacedInitial: removed.count > 0};
            });

            return {
                text:
                    `Created ${node.type} node "${node.name}" (id: ${node.id}) in workflow ${workflowId}.` +
                    (replacedInitial ? " It replaced the INITIAL placeholder node." : ""),
                data: {
                    id: node.id,
                    workflowId,
                    type: node.type,
                    name: node.name,
                    position: node.position,
                    data: {},
                    replacedInitialPlaceholder: replacedInitial,
                },
            };
        },
    );

    // ─── nodebase_delete_node ─────────────────────────────────────────────────
    defineTool(
        server,
        ctx,
        "nodebase_delete_node",
        {
            title: "Delete Node",
            description:
                "Permanently delete a node and every connection to or from it. Confirm with the user before calling. " +
                "Get node IDs from nodebase_list_nodes.",
            scope: MCP_SCOPES.WRITE_NODES,
            inputSchema: z.object({
                id: z.string().min(1).describe("ID of the node to delete"),
            }),
            annotations: {readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false},
        },
        async ({id}) => {
            const node = await findOwnedNode(ctx.userId, id);
            await prisma.$transaction(async (tx) => {
                await tx.node.delete({where: {id: node.id}});
                await touchWorkflow(tx, node.workflowId);
            });

            return {
                text: `Deleted ${node.type} node "${node.name}" (id: ${node.id}) and its connections.`,
                data: {deleted: {id: node.id, type: node.type, name: node.name}, workflowId: node.workflowId},
            };
        },
    );
}
