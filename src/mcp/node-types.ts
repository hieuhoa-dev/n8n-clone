import {NodeType} from "@/generated/prisma/enums";

/**
 * Quy ước của editor (React Flow) mà MCP tools phải làm theo
 * để dữ liệu tạo qua MCP hiển thị và chạy giống hệt khi tạo trên UI.
 */

/** Node trigger chỉ có handle ra (base-trigger-node.tsx) — không thể là đích của connection */
export const TRIGGER_NODE_TYPES: ReadonlySet<NodeType> = new Set([
    NodeType.MANUAL_TRIGGER,
    NodeType.GOOGLE_FORM_TRIGGER,
    NodeType.STRIPE_TRIGGER,
]);

/** Handle IDs trong base-trigger-node.tsx / base-execution-node.tsx */
export const SOURCE_HANDLE = "source-1";
export const TARGET_HANDLE = "target-1";
