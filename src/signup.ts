// Where the "Get Jellico" form sends an email address. Nothing is connected yet: put the address of a form service or of
// your own server here (it gets a POST with { email, agent } as JSON). Until then the form says so instead of pretending.
export const SIGNUP_URL = '';

export type Outcome = 'sent' | 'closed' | 'failed';

export async function signUp(email: string, agent: string): Promise<Outcome> {
  if (!SIGNUP_URL) return 'closed';
  try { return (await fetch(SIGNUP_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, agent }) })).ok ? 'sent' : 'failed'; } catch { return 'failed'; }
}
