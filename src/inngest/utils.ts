import toposort from "toposort";
import type {NodeModel as Node} from "@/generated/prisma/models/Node";
import type {ConnectionModel as Connection} from "@/generated/prisma/models/Connection";
import {inngest} from "@/inngest/client";
import {createId} from "@paralleldrive/cuid2";

export const topologicalSort = (
    nodes: Node[],
    connections: Connection[],
): Node[] => {
    // If no connections, return node as-is (they're all independent)
    if (connections.length === 0) {
        return nodes;
    }

    // Create edges array for toposort
    const edges: [string, string][] = connections.map((conn) => [
        conn.fromNodeId,
        conn.toNodeId,
    ]);

    // Perform topological sort.
    // toposort.array nhận cả danh sách node → node chưa nối vẫn có trong kết quả.
    // (Cách cũ thêm self-edge [id, id] cho node lẻ, nhưng toposort coi self-edge
    // là vòng lặp → workflow có node chưa nối luôn lỗi "Workflow contains a cycle.")
    let sortedNodeIds: string[];
    try {
        sortedNodeIds = toposort.array(
            nodes.map((node) => node.id),
            edges,
        );
    } catch (error) {
        if (error instanceof Error && error.message.includes("Cyclic")) {
            throw new Error("Workflow contains a cycle.");
        }
        throw error;
    }

    // Map sorted IDs back to nodes objects
    const nodeMap = new Map(nodes.map((node) => [node.id, node]));
    return sortedNodeIds.map((id) => nodeMap.get(id)!).filter(Boolean);
};


export const sendWorkflowExecution = async (data: {
    workflowId: string;
    [key: string]: any;
}) => {
    return inngest.send({
        name: "workflows/execute.workflow",
        data,
        id: createId(),
    })
}