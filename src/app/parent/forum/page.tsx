import ForumPage, { type PageSearchParams } from "@/components/forum/ForumPage";

export default function ParentForumPage({ searchParams }: { searchParams: PageSearchParams }) {
  return <ForumPage role="parent" searchParams={searchParams} />;
}
