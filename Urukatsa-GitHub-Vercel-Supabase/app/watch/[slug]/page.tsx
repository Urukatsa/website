import MediaDetail from "../../../components/MediaDetail";

export default async function VideoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <MediaDetail slug={slug} expectedType="video" />;
}
