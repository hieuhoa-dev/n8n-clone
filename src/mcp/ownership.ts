import type {Prisma} from "@/generated/prisma/client";
import prisma from "@/lib/db";
import {McpToolError} from "@/mcp/errors";

/** Cập nhật workflow.updatedAt khi node/connection thay đổi (giống tRPC workflows.update) */
export async function touchWorkflow(tx: Prisma.TransactionClient, workflowId: string): Promise<void> {
    await tx.workflow.update({where: {id: workflowId}, data: {updatedAt: new Date()}});
}

/**
 * Mọi truy vấn của MCP tool đều đi qua các helper này để
 * (1) chỉ chạm vào dữ liệu của user đang xác thực và
 * (2) trả lỗi "not found" có hướng dẫn thay cho lỗi Prisma thô.
 */

export async function assertWorkflowOwned(userId: string, workflowId: string): Promise<void> {
    const workflow = await prisma.workflow.findUnique({
        where: {id: workflowId, userId},
        select: {id: true},
    });

    if (!workflow) {
        throw new McpToolError(
            `Workflow "${workflowId}" was not found or does not belong to you. Call nodebase_list_workflows to get valid workflow IDs.`,
        );
    }
}

export async function findOwnedNode(userId: string, nodeId: string) {
    const node = await prisma.node.findFirst({
        where: {id: nodeId, workflow: {userId}},
    });

    if (!node) {
        throw new McpToolError(
            `Node "${nodeId}" was not found or does not belong to you. Call nodebase_list_nodes with the workflow ID to get valid node IDs.`,
        );
    }

    return node;
}
