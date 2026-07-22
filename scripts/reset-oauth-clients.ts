/**
 * Script xóa tất cả OAuth clients đã đăng ký qua DCR
 * để VS Code/Cursor tự đăng ký lại với scopes mới
 *
 * Chạy: npx tsx scripts/reset-oauth-clients.ts
 */
import prisma from "../src/lib/db";

async function main() {
    // Xóa toàn bộ access tokens trước (foreign key)
    const deletedTokens = await prisma.oauthAccessToken.deleteMany({});
    console.log(`Deleted ${deletedTokens.count} access tokens`);

    // Xóa refresh tokens
    const deletedRefresh = await prisma.oauthRefreshToken.deleteMany({});
    console.log(`Deleted ${deletedRefresh.count} refresh tokens`);

    // Xóa consent records
    const deletedConsents = await prisma.oauthConsent.deleteMany({});
    console.log(`Deleted ${deletedConsents.count} consents`);

    // Xóa tất cả clients đã đăng ký
    const deletedClients = await prisma.oauthClient.deleteMany({});
    console.log(`Deleted ${deletedClients.count} OAuth clients`);

    console.log("\n✅ Done! VS Code/Cursor sẽ tự đăng ký lại với scopes mới khi kết nối.");
    console.log("Restart server rồi kết nối lại MCP trong VS Code.");
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
