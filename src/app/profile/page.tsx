import type { Metadata } from 'next';

import ProfilePage from '../../components/profile/profile-page';

export const metadata: Metadata = {
  title: 'My Profile',
  description:
    'View and manage your PixelMart account profile information.',
};

export default function UserProfilePage() {
  return <ProfilePage />;
}
