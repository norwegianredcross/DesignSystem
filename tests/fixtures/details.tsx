import { Card } from '../../src/components/Card';
import { Details, DetailsSummary, DetailsContent } from '../../src/components/Details';

export function DetailsFixture() {
  return (
    <main>
      <h1>Details uten JavaScript</h1>
      <p>Åpne og lukk radene med mus eller tastatur.</p>
      <p><a href="/baseline">Med CSS</a> · <a href="/baseline?unstyled">Uten CSS</a></p>
      {(['default', 'tinted'] as const).map((variant) => (
        <section key={variant} aria-label={variant}>
          <h2>{variant}</h2>
          <Card data-variant={variant}>
            <Details>
              <DetailsSummary>Hvordan blir jeg frivillig?</DetailsSummary>
              <DetailsContent><a href="#kontakt">Kontakt lokalforeningen</a></DetailsContent>
            </Details>
            <Details defaultOpen>
              <DetailsSummary>Trenger jeg erfaring for å være med?</DetailsSummary>
              <DetailsContent>Du får opplæring og støtte fra andre frivillige.</DetailsContent>
            </Details>
            <Details>
              <DetailsSummary>Hvordan kan jeg bidra i lokalforeningen når jeg har begrenset tid?</DetailsSummary>
              <DetailsContent>Vi finner en aktivitet som passer tiden din.</DetailsContent>
            </Details>
          </Card>
        </section>
      ))}
      <section aria-label="mixed">
        <h2>mixed</h2>
        <Details>
          <DetailsSummary>Vanlig over tonet</DetailsSummary>
          <DetailsContent>Innhold</DetailsContent>
        </Details>
        <Details variant="tinted">
          <DetailsSummary>Tonet under vanlig</DetailsSummary>
          <DetailsContent>Innhold</DetailsContent>
        </Details>
        <Details>
          <DetailsSummary>Vanlig under tonet</DetailsSummary>
          <DetailsContent>Innhold</DetailsContent>
        </Details>
      </section>
      <section aria-label="tinted-alone">
        <Details variant="tinted">
          <DetailsSummary>Tonet alene</DetailsSummary>
          <DetailsContent>Innhold</DetailsContent>
        </Details>
      </section>
      <section aria-label="supporting">
        <Details>
          <DetailsSummary><span>Med støttetekst <small>Kort forklaring</small></span></DetailsSummary>
          <DetailsContent>Innhold</DetailsContent>
        </Details>
      </section>
      <h2 id="kontakt">Kontakt</h2>
      <p>Ta kontakt med din lokalforening.</p>
    </main>
  );
}
