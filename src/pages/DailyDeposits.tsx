import { DepositTicker } from "@/components/deposit-ticker/DepositTicker";
import { Page } from "@/components/Page";
import { PostList } from "@/components/PostList";
import { DAILY_CATEGORY, DAILY_EMPTY, DAILY_INTRO, dailyPosts } from "@/data/posts";

const DailyDeposits = () => (
  <Page>
    <div className="columns mb-12 items-center !gap-y-4 md:grid-cols-2">
      <div>
        <h1 className="page-title">{DAILY_CATEGORY}</h1>
        <p className="section-intro max-w-[30ch]">{DAILY_INTRO}</p>
      </div>
      <DepositTicker count={dailyPosts.length} className="!aspect-[5/4]" />
    </div>
    {dailyPosts.length > 0 ? (
      <PostList posts={dailyPosts} />
    ) : (
      <p className="border-t pt-6">{DAILY_EMPTY}</p>
    )}
  </Page>
);

export default DailyDeposits;
