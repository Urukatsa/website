import MediaDetail from "../../../components/MediaDetail";

export default async function ComicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <MediaDetail slug={slug} expectedType="comic" />;
}
