import { NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { createSessionToken, SESSION_COOKIE, SESSION_DURATION_SECONDS, type UserRole } from "@/lib/auth";
import { getDbPool } from "@/lib/db";

type AdminRow = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  password_hash: string;
};

type StudentRow = AdminRow & {
  account_id: string;
  account_locked_until: Date | null;
};

type LoginUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
};

async function passwordMatches(client: PoolClient, password: string, passwordHash: string) {
  const result = await client.query<{ valid: boolean }>(
    "SELECT crypt($1, $2) = $2 AS valid",
    [password, passwordHash]
  );
  return result.rows[0]?.valid === true;
}

async function authenticate(email: string, password: string): Promise<LoginUser | null> {
  const client = await getDbPool().connect();
  let transactionOpen = false;

  try {
    await client.query("BEGIN");
    transactionOpen = true;

    const adminResult = await client.query<AdminRow>(
      `SELECT id, email, first_name, last_name, password_hash
       FROM admins
       WHERE lower(email) = lower($1)
       LIMIT 1`,
      [email]
    );
    const admin = adminResult.rows[0];
    if (admin && await passwordMatches(client, password, admin.password_hash)) {
      await client.query("COMMIT");
      transactionOpen = false;
      return {
        id: admin.id,
        email: admin.email,
        name: `${admin.first_name} ${admin.last_name}`,
        role: "admin",
      };
    }

    const studentResult = await client.query<StudentRow>(
      `SELECT a.id AS account_id, a.password_hash, a.account_locked_until,
              s.id, s.email, s.first_name, s.last_name
       FROM accounts a
       JOIN students s ON s.id = a.student_id
       WHERE lower(s.email) = lower($1)
         AND s.status = 'ACTIVE'
       LIMIT 1
       FOR UPDATE OF a`,
      [email]
    );
    const student = studentResult.rows[0];
    if (!student) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return null;
    }

    const lockedUntil = student.account_locked_until
      ? new Date(student.account_locked_until).getTime()
      : 0;
    if (lockedUntil > Date.now()) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return null;
    }

    if (!(await passwordMatches(client, password, student.password_hash))) {
      await client.query(
        `UPDATE accounts
         SET failed_login_attempts = LEAST(failed_login_attempts + 1, 5),
             account_locked_until = CASE
               WHEN failed_login_attempts + 1 >= 5 THEN now() + interval '15 minutes'
               ELSE account_locked_until
             END
         WHERE id = $1`,
        [student.account_id]
      );
      await client.query("COMMIT");
      transactionOpen = false;
      return null;
    }

    await client.query(
      `UPDATE accounts
       SET failed_login_attempts = 0,
           account_locked_until = NULL,
           last_login = now()
       WHERE id = $1`,
      [student.account_id]
    );
    await client.query("COMMIT");
    transactionOpen = false;
    return {
      id: student.id,
      email: student.email,
      name: `${student.first_name} ${student.last_name}`,
      role: "student",
    };
  } catch (error) {
    if (transactionOpen) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Could not roll back login transaction:", rollbackError);
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Provide an email address and password." }, { status: 400 });
  }

  const email = typeof body === "object" && body !== null && "email" in body
    ? body.email
    : undefined;
  const password = typeof body === "object" && body !== null && "password" in body
    ? body.password
    : undefined;

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    email.length > 320 ||
    password.length === 0 ||
    password.length > 1024 ||
    email.includes("\0") ||
    password.includes("\0")
  ) {
    return NextResponse.json({ error: "Provide a valid email address and password." }, { status: 400 });
  }

  try {
    const user = await authenticate(email.trim(), password);
    if (!user) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const response = NextResponse.json({
      role: user.role,
      redirectTo: user.role === "admin" ? "/admin" : "/",
    });
    response.cookies.set(SESSION_COOKIE, createSessionToken(user), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION_SECONDS,
    });
    return response;
  } catch (error) {
    console.error("Login failed:", error);
    return NextResponse.json({ error: "Login is temporarily unavailable. Please try again." }, { status: 503 });
  }
}
