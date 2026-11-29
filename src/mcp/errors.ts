import {Prisma} from "@/generated/prisma/client";

/**
 * Lỗi "dự kiến" của tool: message được trả nguyên văn cho agent.
 * Viết message theo dạng: chuyện gì xảy ra + agent nên làm gì tiếp.
 */
export class McpToolError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "McpToolError";
    }
}

/**
 * Chuyển mọi lỗi thành message an toàn, có hướng dẫn cho agent.
 * Không để lộ stack trace, câu query hay đường dẫn file của server.
 */
export function toToolErrorMessage(error: unknown, toolName: string): string {
    if (error instanceof McpToolError) return error.message;

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        switch (error.code) {
            case "P2025":
                return "The requested record was not found or you do not have access to it. List the parent resource again to get a valid ID.";
            case "P2002":
                return "A record with the same unique values already exists. Fetch the existing record instead of creating a new one.";
            case "P2003":
                return "This operation references a record that does not exist. Check that every ID you passed is still valid.";
        }
    }

    console.error(`[mcp] Unexpected error in ${toolName}:`, error);
    return `Unexpected server error while running ${toolName}. Try again; if it keeps failing, the Nodebase server logs have the details.`;
}
