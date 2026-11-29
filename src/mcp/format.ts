/** Giới hạn độ dài text trả về cho agent (tránh tràn context window) */
export const CHARACTER_LIMIT = 25_000;

/**
 * Chuyển dữ liệu Prisma (Date, Decimal...) thành JSON thuần,
 * để `structuredContent` và text khớp nhau sau khi serialize.
 */
export function toPlainJson<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
}

export function truncateText(text: string, limit = CHARACTER_LIMIT): string {
    if (text.length <= limit) return text;
    return `${text.slice(0, limit)}\n\n… [truncated ${text.length - limit} characters. Narrow the request with pagination or filters to see the rest.]`;
}

/**
 * Các field trong node.data chứa bí mật (URL webhook mang sẵn token).
 * Không bao giờ trả nguyên giá trị cho agent.
 */
const SECRET_DATA_KEYS = new Set(["webhookUrl"]);

/** "https://discord.com/api/webhooks/123/abcdefXYZ1" → "https://discord.com/…••••XYZ1" */
export function maskSecret(value: string): string {
    const tail = value.slice(-4);
    try {
        const url = new URL(value);
        return `${url.protocol}//${url.host}/…••••${tail}`;
    } catch {
        return `••••${tail}`;
    }
}

export function maskNodeData(data: unknown): Record<string, unknown> {
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};

    return Object.fromEntries(
        Object.entries(data as Record<string, unknown>).map(([key, value]) => [
            key,
            SECRET_DATA_KEYS.has(key) && typeof value === "string" && value.length > 0 ? maskSecret(value) : value,
        ]),
    );
}
