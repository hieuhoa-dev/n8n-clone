import type {McpServer} from "@modelcontextprotocol/server";
import type {McpContext} from "@/mcp/context";
import {registerConnectionTools} from "@/mcp/tools/connections";
import {registerNodeTools} from "@/mcp/tools/nodes";
import {registerWorkflowTools} from "@/mcp/tools/workflows";

export const MCP_SERVER_INFO = {name: "nodebase", version: "1.1.0"};

export const MCP_INSTRUCTIONS =
    "Nodebase is a workflow automation app: a workflow is a graph of trigger and action nodes. " +
    "Start with nodebase_list_workflows, then nodebase_get_workflow or nodebase_list_nodes for details. " +
    "To build a workflow: nodebase_create_node for each step (start with a trigger), then nodebase_connect_nodes from each step to the next. " +
    "All data belongs to the signed-in user; IDs always come from earlier tool results.";

/** Đăng ký mọi tool cho một request đã xác thực */
export function registerMcpTools(server: McpServer, ctx: McpContext) {
    registerWorkflowTools(server, ctx);
    registerNodeTools(server, ctx);
    registerConnectionTools(server, ctx);
}
