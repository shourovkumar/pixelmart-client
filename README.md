
# PixelMart — Client

<p align="center">
  <strong>A Digital Products Marketplace</strong><br />
  Discover, purchase, and manage digital products through a modern marketplace experience.
</p>

<p align="center">
  <a href="https://pixelmart-client-coral.vercel.app/">Live Website</a> ·
  <a href="https://github.com/shourovkumar/pixelmart-client">Client Repository</a> ·
  <a href="https://github.com/shourovkumar/pixelmart-server">Server Repository</a>
</p>

---

## Overview

PixelMart is the frontend application for a full-stack digital products marketplace. It provides a responsive shopping experience for buyers, product and sales tools for sellers, and administrative workspaces for platform management.

The client is built with Next.js and React, communicates with the PixelMart REST API, and uses role-aware interfaces to expose the appropriate features to buyers, sellers, and administrators.

**Live application:** https://pixelmart-client-coral.vercel.app/

## Key Features

### Marketplace
- Browse published digital products and view detailed product information.
- Search, filter, and sort product listings.
- View product ratings, review counts, and verified-purchase reviews.
- Explore AI-powered product recommendations.

### Buyer Experience
- Register and sign in securely.
- Add products to the shopping cart and proceed to checkout.
- View order history and individual order details.
- Access eligible digital product downloads.
- Submit reviews for products purchased through completed, paid orders.
- Edit or delete personal reviews and track their publication status.

### Seller Workspace
- Apply to become a seller and view application status.
- Submit digital products for review.
- Manage submitted products and see their moderation status.
- Review product feedback and monitor sales information.

### Administration
- Access role-protected administrative tools.
- Review seller applications and manage product moderation.
- Review, publish, or hide customer reviews.
- Access payment-review workflows and platform management tools.

## Technology Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16 |
| UI Library | React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Authentication | Better Auth |
| File Storage | Supabase Storage |
| Notifications | Sonner |
| API Communication | PixelMart REST API |
| Deployment | Vercel |

## Application Architecture

The client is the presentation layer of the PixelMart platform. It communicates with the backend API for authentication-related application data, marketplace listings, cart and order operations, seller tools, reviews, and administrative workflows.

```text
Browser
   |
   v
PixelMart Client (Next.js / React)
   |
   | REST API requests
   v
PixelMart Server (Express / TypeScript)
   |
   +---- MongoDB
   +---- Supabase Storage
   +---- SSLCommerz payment integration
   +---- OpenRouter-powered recommendations
```

## Getting Started

### Prerequisites

- Node.js and npm
- The PixelMart server running locally or a reachable API deployment
- Required authentication and Supabase project configuration

### 1. Clone the Repository

```bash
git clone https://github.com/shourovkumar/pixelmart-client.git
cd pixelmart-client
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root. Configure the API URL and the authentication and Supabase values required by the application.

For local API development, the API base URL is typically:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Use the credentials and variable names configured by your local PixelMart environment. Do not commit secrets or private keys to version control.

### 4. Start the Development Server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### 5. Create a Production Build

```bash
npm run build
```

## Related Repository

The backend API is maintained separately:

- **Server:** https://github.com/shourovkumar/pixelmart-server

## Deployment

The client is deployed on Vercel:

- **Production URL:** https://pixelmart-client-coral.vercel.app/

Configure the production API URL and all required authentication and storage environment variables in the Vercel project settings before deploying.

## Security Notes

- Keep environment files and secrets out of Git commits.
- Treat the backend as the authority for permissions, order state, payment state, and product access.
- Do not expose private service-role keys or payment gateway credentials in browser-side code.

## Developer

**Shourov Kumar**

GitHub: https://github.com/shourovkumar

Portfolio: https://shourovkumar.com

---

<p align="center">Built as a full-stack digital marketplace project.</p>
