import { useRef } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { NamePlates } from './components/NamePlates';
import { Nav } from './components/Nav';
import { JellicoProvider } from './jellico/JellicoProvider';
import { useArrival } from './jellico/useArrival';
import { useJellico } from './jellico/useJellico';
import { Footer } from './sections/Footer';
import { GetJellico } from './sections/GetJellico';
import { Hero } from './sections/Hero';
import { HisDay } from './sections/HisDay';
import { HowHeSplits } from './sections/HowHeSplits';
import { Questions } from './sections/Questions';
import { WhoHeCanBe } from './sections/WhoHeCanBe';
import { YouStayTheBoss } from './sections/YouStayTheBoss';

export function App() {
  return (
    <JellicoProvider>
      <Page />
      <Analytics />
    </JellicoProvider>
  );
}

function Page() {
  const page = useRef<HTMLDivElement>(null), { open, broken } = useJellico();
  useArrival(page, open);
  return (
    <div ref={page} className={broken ? 'broken' : undefined}>
      <NamePlates />
      <Nav />
      <main>
        <Hero />
        <WhoHeCanBe />
        <HisDay />
        <HowHeSplits />
        <YouStayTheBoss />
        <Questions />
        <GetJellico />
      </main>
      <Footer />
    </div>
  );
}
