import ForumPage, { type PageSearchParams } from "@/components/forum/ForumPage";

export default function ChildForumPage({ searchParams }: { searchParams: PageSearchParams }) {
  return <ForumPage role="child" searchParams={searchParams} />;
}
