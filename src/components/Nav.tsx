import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import { article, PARADE, spoken } from '../content/roles';
import { useJellico } from '../jellico/useJellico';
import { HIMSELF } from '../jellico/useRoles';
import { find } from '../lib/dom';
import { mailAbout } from '../lib/mail';
import { Goo } from './Goo';

const LINKS = [['who', 'Who he can be'], ['day', 'What he does'], ['team', 'How he splits'], ['questions', 'Questions']];

/** Send the bubble to a link, or away. Its front edge goes first and its back edge snaps after it. */
function slide(bead: HTMLElement, to: HTMLElement | null) {
  if (!to?.offsetWidth) { gsap.to(bead, { opacity: 0, scale: 0.6, duration: 0.25, overwrite: 'auto' }); return; }
  const l = to.offsetLeft, r = l + to.offsetWidth, hidden = +gsap.getProperty(bead, 'opacity') < 0.1, right = l > parseFloat(String(gsap.getProperty(bead, '--l')));
  if (hidden) gsap.set(bead, { '--l': `${l}px`, '--r': `${r}px` });
  const front = { duration: 0.28, ease: 'power3.out' }, back = { duration: 0.7, ease: 'elastic.out(1,0.6)', delay: 0.04 };
  gsap.to(bead, { opacity: 1, scale: 1, duration: 0.2, overwrite: true });
  gsap.to(bead, { '--r': `${r}px`, ...(right ? front : back) }); gsap.to(bead, { '--l': `${l}px`, ...(right ? back : front) });
}

export function Nav() {
  const { scene, open, role } = useJellico(), him = spoken(role === HIMSELF ? PARADE[0] : role), links = useRef<HTMLElement>(null), bead = useRef<HTMLSpanElement>(null);
  const here = scene.split('-')[0], home = () => slide(bead.current!, links.current!.querySelector<HTMLElement>('[aria-current]'));
  useEffect(home, [here, open]);
  return (
    <header className="nav" onPointerLeave={home}>
      <Goo />
      <a className="logo" href="#be">Jellico</a>
      <nav ref={links} aria-label="On this page">
        <span ref={bead} className="bead" />
        {LINKS.map(([id, text]) => (
          <a key={id} href={`#${id}`} aria-current={here === id || undefined} onPointerEnter={(e) => slide(bead.current!, e.currentTarget)} onFocus={(e) => slide(bead.current!, e.currentTarget)}>{text}</a>
        ))}
      </nav>
      {/* opens an email, and goes to where the address is written down, for anybody whose browser has no email app to open */}
      <a className="cta" href={mailAbout(`${article(him)} ${him}`)} onClick={() => find('#get')?.scrollIntoView()}><Goo dark /><span>Get Jellico</span></a>
    </header>
  );
}
