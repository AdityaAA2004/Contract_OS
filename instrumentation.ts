export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { syncWorkflowFiles } = await import("./lib/engine/file-sync");
    const { prisma } = await import("./lib/db/client");

    try {
      const defaultOrg = await prisma.organization.findFirst();
      if (defaultOrg) {
        const result = await syncWorkflowFiles(defaultOrg.id);
        if (result.synced.length > 0) {
          console.log(`[file-sync] Synced ${result.synced.length} workflow template(s): ${result.synced.join(", ")}`);
        }
        if (result.errors.length > 0) {
          console.warn(`[file-sync] ${result.errors.length} error(s):`, result.errors);
        }
      }
    } catch (err) {
      // Non-fatal: log and continue startup
      console.warn("[file-sync] Startup sync failed:", err);
    }
  }
}
