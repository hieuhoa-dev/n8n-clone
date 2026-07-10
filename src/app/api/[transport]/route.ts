// app/api/[transport]/route.ts
import {createMcpHandler} from "mcp-handler";
import {mcpHandler} from "@better-auth/oauth-provider";
import {z} from "zod";
import {registerWorkflowTools} from "@/tools/workflows";
import {registerNodeTools} from "@/tools/nodes";

/**
 * mcpHandler từ @better-auth/oauth-provider:
 * - Tự verify JWT bằng JWKS endpoint của auth server
 * - Truyền jwt payload vào callback (jwt.sub = userId)
 * - Xử lý 401/403 theo MCP spec tự động
 */
const handler = mcpHandler(
    {
        // JWKS endpoint của better-auth để verify JWT signature
        jwksUrl: `${process.env.BETTER_AUTH_URL}/api/auth/jwks`,
        verifyOptions: {
            // Issuer phải khớp với BETTER_AUTH_URL
            issuer: process.env.BETTER_AUTH_URL as string,
            // Audience = resource server URL (URL của MCP server)
            audience: `${process.env.BETTER_AUTH_URL}/api` as string,
        },
    },
    (req, jwt) => {
        // jwt.sub = userId của user đã xác thực
        // jwt được verify bằng JWKS — không thể giả mạo
        return createMcpHandler(
            (server) => {
                // ─── Tool demo ────────────────────────────────────────────────
                server.registerTool(
                    "roll_dice",
                    {
                        title: "Roll Dice",
                        description: "Roll a dice with a specified number of sides.",
                        inputSchema: {
                            sides: z.number().int().min(2),
                        },
                    },
                    async ({sides}) => {
                        const value = 1 + Math.floor(Math.random() * sides);
                        return {
                            content: [{type: "text", text: `🎲 You rolled a ${value}!`}],
                        };
                    },
                );

                // ─── Workflow tools ───────────────────────────────────────────
                // userId lấy từ jwt.sub — đã được verify, không thể giả mạo
                registerWorkflowTools(server, jwt?.sub);

                // ─── Node tools ───────────────────────────────────────────────
                registerNodeTools(server, jwt?.sub);
            },
            {
                serverInfo: {
                    name: "nodebase",
                    version: "1.0.0",
                },
            },
            {
                basePath: "/api",
                maxDuration: 60,
                verboseLogs: true,
            },
        )(req);
    },
);

export {handler as GET, handler as POST, handler as DELETE};
