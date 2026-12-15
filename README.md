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

## Cloudinary images

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` in
the local `.env` and in the hosting service's runtime secrets. Keep the API
secret server-side. New admin and dashboard uploads require Cloudinary and
store HTTPS delivery URLs in MongoDB. Each image can be up to 3 MB.

Run these from the source checkout to move the existing logo and uploads.

```sh
npm run images:migrate -- --dry-run
npm run images:migrate
npm run images:migrate -- --dry-run
```

The last check should report zero pending files. The migration saves each
successful URL in `cloudinary-images.json`. Rerun after an interruption.
Include this file in the next build and deployment so local image paths
redirect to Cloudinary. Originals and existing database records remain intact.
Restart the dev server after changing the manifest.

## Direct MongoDB Atlas deployment

Use a Node.js server or a Linux container for the direct Atlas connection.
The OpenNext Worker build omits the native Prisma engine required by this app
for a direct `mongodb+srv://` URL. Changing the Worker secret alone cannot enable it.
[Prisma lists December 1, 2026 as the Accelerate retirement date](https://www.prisma.io/docs/accelerate/keep-your-database).

1. In Atlas, confirm the database name that contains your existing collections.
   Use that name in the URL path. Preserve the existing cluster and database.
2. Allow the server's outbound IP in Atlas. Set the raw Atlas connection string
   as the server's runtime secret `DATABASE_URL`. Keep credentials out of the image.
   Use the remaining settings in `.env.example` for authentication and payments.
3. Run `npm ci`, `npm run build` and `npm start` on the server, or build the
   Dockerfile below. The default port is 3000. Verify that `/categories`
   displays the expected records.

For a local Docker test, use a private, untracked `.env.docker` with one
unquoted KEY=value per line. Set the public Razorpay key at build time if needed.

```sh
docker build -t bulalo-atlas:local .
docker run --rm --env-file .env.docker -p 127.0.0.1:3000:3000 bulalo-atlas:local
```

Deploying this image requires a container host. It does not replace the existing
Worker automatically.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
