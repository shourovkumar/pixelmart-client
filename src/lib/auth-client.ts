import { inferAdditionalFields } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

const baseURL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

export const authClient = createAuthClient({
  baseURL,

  plugins: [
    inferAdditionalFields({
      user: {
        phone: {
          type: 'string',
          required: false,
        },

        bio: {
          type: 'string',
          required: false,
        },
      },
    }),
  ],

  fetchOptions: {
    credentials: 'include',
  },

  sessionOptions: {
    refetchOnWindowFocus: true,
  },
});

export const { signIn, signUp, signOut, useSession } = authClient;
