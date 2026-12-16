// Getting in touch. The links open the visitor's own email app with a message ready in it; nothing is sent until they send it there.
export const EMAIL = 'aryanrana762@gmail.com';

export function mailAbout(him: string) {
  const subject = 'I want a Jellico', body = `Hi! I saw Jellico and I want one.\r\n\r\nMine should be ${him}.\r\n\r\n`;
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
