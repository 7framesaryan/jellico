import { useRef, useState } from 'react';
import { Goo } from '../components/Goo';
import { article, PARADE, spoken } from '../content/roles';
import { useJellico } from '../jellico/useJellico';
import { HIMSELF } from '../jellico/useRoles';
import { EMAIL, mailAbout } from '../lib/mail';

/** The way to get him: it opens your own email app, with a message to his maker that says who he should be. */
export function GetJellico() {
  const { stage, role } = useJellico(), [want, setWant] = useState(''), [copied, setCopied] = useState(false);
  const link = useRef<HTMLAnchorElement>(null), address = useRef<HTMLSpanElement>(null);
  const eg = spoken(role === HIMSELF ? PARADE[0] : role), him = want.trim() || eg, a = /^(a|an|the)\s/i.test(him) ? '' : article(him);
  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); setCopied(true); setTimeout(() => setCopied(false), 2500); }
    catch { getSelection()?.selectAllChildren(address.current!); } // not allowed to: then at least it is marked, ready to be copied by hand
  };
  return (
    <section className="get" id="get" data-stop="get">
      <div className="say">
        <h2>Take him home.</h2>
        <p className="sub">He’s a concept design for now. Say who you would want him to be, and it goes to the person who made him.</p>
      </div>
      <div className="room"><i className="wall" /><i className="spot" /></div>
      <div className="press">
        <p className="hint">Opens your email app. Or write to <span className="address"><span ref={address}>{EMAIL}</span> <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button></span></p>
        <form className="ask" onSubmit={(e) => { e.preventDefault(); link.current?.click(); }}>
          <Goo dark />
          <div className="line"><label htmlFor="want">Mine should be {a}</label><input id="want" value={want} placeholder={eg} maxLength={60} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="send" onChange={(e) => { setWant(e.target.value); stage.current?.tick(); }} /></div>
          <a ref={link} className="fat" href={mailAbout(`${a} ${him}`.trim())} onClick={() => stage.current?.cheer()}>Get Jellico</a>
        </form>
      </div>
    </section>
  );
}
