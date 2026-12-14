This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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

## Authentication environment

Copy `.env.example` to `.env` and configure the values before building or starting the app.

- `AUTH_SECRET` is reserved for application secrets and should stay identical during build and runtime.
- `AUTH_URL` should be the public application URL.
- `AUTH_COOKIE_SECURE` is optional. By default, secure cookies are enabled when `AUTH_URL` uses HTTPS.

This project uses database-backed custom cookie sessions. `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, and
`JWT_SECRET` are not used.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Cloudflare Workers

For Workers, enable [Prisma Accelerate](https://www.prisma.io/docs/accelerate/getting-started) for the existing MongoDB database. Store its `prisma://` URL as a secret named `DATABASE_URL` in both Cloudflare Workers Builds and the Worker's runtime settings. Configure preview environments separately if used.

Keep the direct MongoDB URL in your local `.env` for development and schema operations. The OpenNext standalone build generates Prisma without a native engine even when the build environment has a direct MongoDB URL. The deployed Worker still needs the Accelerate URL at runtime.

Use `npm run build` and `npx wrangler deploy` in Workers Builds. After deployment, verify that a database-backed page such as `/categories` loads.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
