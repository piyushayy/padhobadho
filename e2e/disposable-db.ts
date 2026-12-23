export function assertDisposableDatabase() {
    const url = new URL(process.env.DATABASE_URL || "");
    if (process.env.E2E_TEST_DATABASE !== "1" ||
        !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
        url.pathname !== "/padhobadho_ci") {
        throw new Error("Database fixture tests require a local disposable database named padhobadho_ci");
    }
}
