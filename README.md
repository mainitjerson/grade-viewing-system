This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## PostgreSQL setup with pgAdmin

1. In pgAdmin, create a database named `grade_viewing_system`.
2. Select that database, open **Tools → Query Tool**, load `database/schema.sql`, and execute it to create the tables.
3. Copy `.env.example` to `.env.local` in the project root and set `DATABASE_URL` to your PostgreSQL connection string. URL-encode special characters in the password if needed. Keep `.env.local` private.
4. Set `SESSION_SECRET` to a private random value of at least 32 characters. For example, generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
5. Add an admin record to `admins` and a student record to `students` with its corresponding `accounts` row. Student login uses `students.email`; admin login uses `admins.email`. Both password fields must contain hashes created with PostgreSQL `crypt(password, gen_salt('bf'))`, not plaintext.
6. The server-side PostgreSQL pool is available from `src/lib/db.ts` with `getDbPool()`.
7. Start the app and open `http://localhost:3000/api/db-check`. A successful connection returns `{"connected":true}`; a failure returns HTTP 503. Check the dev-server terminal for the underlying error.

Successful student logins open the student dashboard; admin logins open the administration view. Sessions are signed and stored in an HTTP-only cookie. Student accounts lock for 15 minutes after five consecutive failed password attempts.

The Students and Subjects admin pages read and create records in PostgreSQL. Student records are stored in `students`; portal credentials are managed separately in `accounts`, and the Students page indicates whether an account is linked. Admins can add school-year and semester records from the Terms page; those terms are available when enrolling students. Grade, component, and score management still display demo data.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
