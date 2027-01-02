'use client';

import { toast } from 'sonner';

type Card = { name: string; job: string; industry: string; area: string; skills: string[]; image: string | null };

const load = (src: string) => new Promise<HTMLImageElement | null>((done) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });

/** Draws the card in the browser. It carries no phone number or email. */
async function draw(c: Card): Promise<Blob | null> {
  const el = document.createElement('canvas');
  el.width = 1080; el.height = 1350;
  const g = el.getContext('2d');
  if (!g) return null;
  const centre = (text: string, y: number, size: number, colour: string, weight = 400) => { g.font = `${weight} ${size}px system-ui, sans-serif`; g.fillStyle = colour; g.textAlign = 'center'; g.fillText(text, 540, y, 960); };
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = '#0f766e'; g.fillRect(0, 0, 1080, 380);
  centre('Abudhabi Malayalees', 110, 48, '#ffffff', 700);
  centre('Professional Network', 180, 36, '#d7f5ee');
  g.save(); g.beginPath(); g.arc(540, 420, 180, 0, Math.PI * 2); g.clip();
  // Only photos from this site can be drawn without blocking the download.
  const photo = c.image?.startsWith('/') ? await load(c.image) : null;
  if (photo) g.drawImage(photo, 360, 240, 360, 360);
  else { g.fillStyle = '#e3f4ef'; g.fillRect(360, 240, 360, 360); centre(c.name.charAt(0).toUpperCase(), 470, 150, '#115e59', 700); }
  g.restore();
  centre(c.name, 710, 72, '#0f172a', 700);
  centre(c.job, 790, 46, '#0f172a');
  centre(`${c.industry} · ${c.area}`, 860, 36, '#475569');
  c.skills.slice(0, 4).forEach((s, i) => centre(s, 960 + i * 60, 38, '#0f766e', 600));
  centre('abudhabimalayalees.com/network', 1280, 38, '#475569', 600);
  return new Promise((done) => el.toBlob(done, 'image/png'));
}

export function ShareCard(card: Card) {
  const share = async () => {
    const blob = await draw(card);
    if (!blob) return void toast.error('Could not make the card.');
    const file = new File([blob], 'my-profile-card.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) return void navigator.share({ files: [file] }).catch(() => undefined);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return <button type="button" onClick={share} className="min-h-12 w-full rounded-xl border-2 border-[#0f766e] font-semibold text-[#0f766e]">Share my profile card</button>;
}
