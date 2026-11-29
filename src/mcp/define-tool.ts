import type {CallToolResult, McpServer, ToolAnnotations} from "@modelcontextprotocol/server";
import type {z} from "zod";
import type {McpContext} from "@/mcp/context";
import {McpToolError, toToolErrorMessage} from "@/mcp/errors";
import {toPlainJson, truncateText} from "@/mcp/format";
import type {McpScope} from "@/mcp/scopes";

export interface ToolOutput {
    /** Dữ liệu có cấu trúc → `structuredContent` */
    data: Record<string, unknown>;
    /** Text cho model đọc. Mặc định là JSON của `data` */
    text?: string;
}

interface ToolConfig<S extends z.ZodObject> {
    title: string;
    description: string;
    /** Scope OAuth bắt buộc — kiểm tra trước khi chạy tool */
    scope: McpScope;
    inputSchema: S;
    annotations: ToolAnnotations;
}

/**
 * Đăng ký một MCP tool với các quy ước chung:
 * - Kiểm tra scope của access token
 * - Lỗi → `isError: true` + message có hướng dẫn (không lộ chi tiết nội bộ)
 * - Kết quả → text (đã cắt theo CHARACTER_LIMIT) + `structuredContent`
 */
export function defineTool<S extends z.ZodObject>(
    server: McpServer,
    ctx: McpContext,
    name: string,
    config: ToolConfig<S>,
    run: (args: z.infer<S>) => Promise<ToolOutput>,
) {
    const {scope, inputSchema, ...registration} = config;

    // SDK không suy ra được kiểu args từ schema generic S → đăng ký dưới dạng ZodObject cụ thể.
    // Runtime vẫn validate bằng chính inputSchema; `run` nhận lại kiểu z.infer<S>.
    server.registerTool(name, {...registration, inputSchema: inputSchema as z.ZodObject}, async (args): Promise<CallToolResult> => {
        try {
            if (!ctx.scopes.has(scope)) {
                throw new McpToolError(
                    `This connection was not granted the "${scope}" permission. Reconnect the Nodebase MCP server and approve "${scope}" on the consent screen, then retry.`,
                );
            }

            const {data, text} = await run(args as z.infer<S>);
            const plain = toPlainJson(data);

            return {
                content: [{type: "text", text: truncateText(text ?? JSON.stringify(plain, null, 2))}],
                structuredContent: plain,
            };
        } catch (error) {
            return {
                isError: true,
                content: [{type: "text", text: toToolErrorMessage(error, name)}],
            };
        }
    });
}
