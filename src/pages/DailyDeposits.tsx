import { DepositTicker } from "@/components/deposit-ticker/DepositTicker";
import { Page } from "@/components/Page";
import { PostList } from "@/components/PostList";
import { DAILY_CATEGORY, DAILY_EMPTY, DAILY_INTRO, dailyPosts } from "@/data/posts";

const DailyDeposits = () => (
  <Page>
    <div className="mb-10 grid items-center gap-x-12 gap-y-4 md:grid-cols-[4fr_8fr]">
      <div>
        <h1 className="page-title">{DAILY_CATEGORY}</h1>
        <p className="mt-3 max-w-[30ch] text-muted-foreground">{DAILY_INTRO}</p>
      </div>
      <DepositTicker count={dailyPosts.length} />
    </div>
    {dailyPosts.length > 0 ? (
      <PostList posts={dailyPosts} showExcerpts />
    ) : (
      <p className="border-t pt-6">{DAILY_EMPTY}</p>
    )}
  </Page>
);

export default DailyDeposits;
