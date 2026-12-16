import { MAKER, SINCE } from '../content/story';

const LINKS = [['be', 'Back to the top'], ['who', 'Who he can be'], ['day', 'What he does'], ['team', 'How he splits'], ['boss', 'Who is the boss'], ['questions', 'Questions']];

export function Footer() {
  return (
    <footer>
      <nav aria-label="Around the page">{LINKS.map(([id, text]) => <a key={id} href={`#${id}`}>{text}</a>)}</nav>
      <p><b>© {SINCE} {MAKER}. All rights reserved.</b></p>
      <p>Jellico is a concept design, not a real product. The bakery and its numbers are made up.</p>
    </footer>
  );
}
