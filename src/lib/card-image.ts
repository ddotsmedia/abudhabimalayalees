const WIDTH = 1080;
const HEIGHT = 1350;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Draws the membership card (logo, name, number) as a PNG in the browser, so nothing is sent anywhere. */
export async function drawMemberCard(name: string, memberNo: string, subtitle = 'Member'): Promise<Blob> {
  const emblem = new Image();
  emblem.src = '/brand-emblem.webp';
  await emblem.decode();
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('No canvas');

  const back = g.createLinearGradient(0, 0, WIDTH * 0.35, HEIGHT);
  back.addColorStop(0, '#04042b');
  back.addColorStop(0.52, '#04042b');
  back.addColorStop(1, '#0a2f7c');
  g.fillStyle = back;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  g.strokeStyle = '#f2c14e';
  g.lineWidth = 8;
  g.strokeRect(24, 24, WIDTH - 48, HEIGHT - 48);

  const logoWidth = 520;
  g.drawImage(emblem, (WIDTH - logoWidth) / 2, 140, logoWidth, (logoWidth * emblem.naturalHeight) / emblem.naturalWidth);

  // Shrinks long text until it fits inside the border.
  const line = (text: string, y: number, size: number, color: string, weight = 700) => {
    let px = size;
    do g.font = `${weight} ${px}px ${FONT}`;
    while (g.measureText(text).width > WIDTH - 140 && --px > 24);
    g.fillStyle = color;
    g.fillText(text, WIDTH / 2, y, WIDTH - 140);
  };
  g.textAlign = 'center';
  line('Abudhabi Malayalees', 660, 56, '#ffffff');
  line(subtitle, 790, 44, '#c9d0ec', 400);
  line(name, 900, 84, '#ffffff');
  line(memberNo, 1080, 130, '#f2c14e');

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not make the picture'))), 'image/png'));
}

/** Saves the card picture to the phone or computer. Throws when the picture cannot be made. */
export async function downloadMemberCard(name: string, number: string, subtitle?: string, fileName = `${number}-membership-card.png`) {
  const url = URL.createObjectURL(await drawMemberCard(name, number, subtitle));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
