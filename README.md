# PixelMart — Client

PixelMart is a digital product marketplace where buyers can discover and purchase digital resources, creators can sell their products, and administrators can manage marketplace operations.

This repository contains the Next.js frontend.

## Features

### Marketplace
- Browse approved digital products and view product details.
- Search products by keyword and filter by category.
- Filter by minimum and maximum price, file type, and minimum rating.
- Sort products by newest, popularity, and price.
- Paginated product listings.
- AI-assisted product recommendations.

### Buyer
- Register and sign in securely.
- Manage a shopping cart.
- Create orders and proceed to SSLCommerz checkout.
- View order history and order details.
- Download purchased digital products when eligible.
- Manage account profile information.

### Seller
- Apply for seller access.
- Submit digital products for review.
- Track product approval status.
- View sales, earnings, and sales history.

### Admin
- View marketplace analytics.
- Review and manage products and seller applications.
- Manage eligible buyer and seller accounts.
- View orders and payment review information.

## Technology Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- Better Auth client
- Supabase JavaScript client
- Sonner toast notifications

## Architecture

The client communicates with the PixelMart Express API.

The backend is responsible for authentication, authorization, product data, order creation, pricing, payment verification, and protected downloads.

External services:
- MongoDB for application data and Better Auth storage.
- Supabase Storage for protected digital product files.
- SSLCommerz for payment processing.
- OpenRouter for optional AI-powered recommendations.

See the backend repository:
https://github.com/shourovkumar/pixelmart-server

## Requirements

- Node.js 20.9 or newer.
- npm.
- A running PixelMart backend.
- Supabase project credentials for seller product uploads.

## Local Development

### 1. Clone the repository

~~~bash
git clone https://github.com/shourovkumar/pixelmart-client.git
cd pixelmart-client
~~~

### 2. Install dependencies

~~~bash
npm install
~~~

### 3. Configure environment variables

~~~bash
cp .env.example .env.local
~~~

Open .env.local and configure the values:

| Variable | Required | Description |
| --- | --- | --- |
| NEXT_PUBLIC_API_URL | Yes | Browser API origin. Locally use http://localhost:5000. On Vercel use the exact frontend production origin. |
| PIXELMART_BACKEND_URL | Yes for deployment | Server-side rewrite destination. Use the Render API URL. Never prefix it with NEXT_PUBLIC_. |
| NEXT_PUBLIC_SUPABASE_URL | Yes for uploads | Supabase project URL. |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Yes for uploads | Supabase publishable key. Never put a Supabase secret key here. |
| NEXT_PUBLIC_SUPPORT_EMAIL | Optional | Support email displayed by the contact experience. |

The Supabase URL and publishable key must belong to the same project as the backend.

### 4. Start the development server

~~~bash
npm run dev
~~~

Open http://localhost:3000.

Make sure the backend is running at the URL configured in NEXT_PUBLIC_API_URL.

## Available Scripts

| Command | Description |
| --- | --- |
| npm run dev | Start the Next.js development server. |
| npm run build | Create a production build. |
| npm run start | Start the production server. |
| npm run lint | Run ESLint. |

## Production Deployment — Vercel

The frontend can be deployed as a Next.js project on Vercel.

1. Import the pixelmart-client GitHub repository into Vercel.
2. Keep the project root at the repository root.
3. Use the default Next.js framework configuration.
4. Add the frontend environment variables from the table above.
5. Set PIXELMART_BACKEND_URL to the public HTTPS URL of the Render backend:
   https://pixelmart-server-mnyp.onrender.com
6. Set NEXT_PUBLIC_API_URL to the exact production URL assigned to this Vercel frontend, for example https://your-project.vercel.app. Do not set it to the Render URL.
7. Deploy the project.

The Next.js rewrite forwards browser requests from /api/* to PIXELMART_BACKEND_URL. This keeps API and Better Auth requests on the frontend origin, while the backend remains on Render.

The backend must also be configured for the deployed frontend origin. Set CLIENT_URL in the Render environment to the exact Vercel production URL, and keep BETTER_AUTH_URL set to the Render backend URL.

NEXT_PUBLIC_ variables are included in the browser bundle. Never store private credentials, database connection strings, payment passwords, or Supabase secret keys in frontend environment variables.

Redeploy the frontend after changing NEXT_PUBLIC_ environment variables.

For backend deployment instructions, read the README in the pixelmart-server repository.

## Important Notes

- The frontend is not a replacement for backend authorization. Protected operations are validated by the API.
- Product prices and payment status must be verified by the backend.
- Seller product files are stored in Supabase Storage; do not expose private storage credentials.
- Use HTTPS for production frontend and backend URLs.
- Keep .env.local out of Git.

## License

This project is developed as a digital product marketplace assignment and portfolio project.
