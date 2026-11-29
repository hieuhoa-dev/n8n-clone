import {polarClient} from "@/lib/polar";

/**
 * Trạng thái subscription của user trên Polar — dùng chung cho
 * tRPC premiumProcedure và MCP tools có tính phí.
 *
 * User chưa từng là customer trên Polar → coi như không có subscription
 * (Polar trả ResourceNotFound). Lỗi khác (mạng, Polar down) được ném tiếp.
 */
export async function hasActiveSubscription(userId: string): Promise<boolean> {
    try {
        const customer = await polarClient.customers.getStateExternal({
            externalId: userId,
        });
        return (customer.activeSubscriptions?.length ?? 0) > 0;
    } catch (error) {
        if ((error as { error?: string })?.error === "ResourceNotFound") return false;
        throw error;
    }
}
