import PublicCreatorStorefront from '../../../components/marketplace/public-creator-storefront';

interface CreatorPageProps {
  params: Promise<{
    creatorId: string;
  }>;
}

export default async function CreatorPage({ params }: CreatorPageProps) {
  const { creatorId } = await params;
  return <PublicCreatorStorefront creatorId={creatorId} />;
}
