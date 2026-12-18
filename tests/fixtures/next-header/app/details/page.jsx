import 'server-only';
import { Card, Details, DetailsSummary, DetailsContent } from '@norwegianredcross/designsystem';

export default function Page() {
  return <main>
    <h1>Server-rendered details</h1>
    <Card data-variant="tinted">
      <Details>
        <DetailsSummary>How can I volunteer?</DetailsSummary>
        <DetailsContent><a href="/about/">Contact us</a></DetailsContent>
      </Details>
      <Details defaultOpen>
        <DetailsSummary>Do I need experience?</DetailsSummary>
        <DetailsContent>We provide training.</DetailsContent>
      </Details>
    </Card>
  </main>;
}
