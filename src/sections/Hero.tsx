import { AskBar } from '../components/AskBar';
import { Knobs } from '../components/Knobs';
import { MAKER } from '../content/story';
import { useJellico } from '../jellico/useJellico';

export function Hero() {
  const { broken } = useJellico();
  return (
    <section className="hero" id="be" data-stop="be">
      <div className="say">
        <h1>What do you want your agent to be?</h1>
        <p className="sub">Jellico is one AI agent that turns into whoever you need. For a big job, he splits into a whole team.</p>
        {broken && <p>This browser can’t draw him. He needs WebGL 2, which any recent Chrome, Edge, Safari or Firefox has.</p>}
      </div>
      <div className="room"><i className="wall" /><i className="spot" /></div>
      <AskBar />
      <p className="credit">Concept design <span>by {MAKER}</span></p>
      <Knobs />
    </section>
  );
}
