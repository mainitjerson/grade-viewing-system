import { getDbPool } from "@/lib/db";

export async function GET() {
  try {
    await getDbPool().query("SELECT 1");
    return Response.json({ connected: true });
  } catch (error) {
    console.error("Database connection check failed:", error);
    return Response.json(
      { connected: false, message: "Could not connect to PostgreSQL. Check DATABASE_URL and the server logs." },
      { status: 503 }
    );
  }
}
