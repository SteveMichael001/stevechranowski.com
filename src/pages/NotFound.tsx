import { Page } from "@/components/Page";

const NotFound = () => (
  <Page>
    <div className="log-row mb-14 md:mb-[72px]">
      <div className="md:col-start-2">
        <h1 className="page-title">Page not found</h1>
        <p className="text-muted-foreground">There's nothing at this address.</p>
      </div>
    </div>
  </Page>
);

export default NotFound;
