import { PostListPage } from "@/components/PostListPage";
import { DAILY_CATEGORY, dailyPosts } from "@/data/posts";

const DailyDeposits = () => (
  <PostListPage
    title={DAILY_CATEGORY}
    intro="Build something small, learn something new, write it down. Every day."
    posts={dailyPosts}
    emptyText="The first deposit is on its way."
  />
);

export default DailyDeposits;
