import { Plus_Jakarta_Sans, Inter, Noto_Sans_Malayalam } from 'next/font/google';

const head = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--v2-head', display: 'swap' });
const body = Inter({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--v2-body', display: 'swap' });
const ml = Noto_Sans_Malayalam({ subsets: ['malayalam'], weight: ['500', '600'], variable: '--v2-ml', display: 'swap' });

// apply on every v2 root element so the three font variables are in scope
export const v2FontVars = `${head.variable} ${body.variable} ${ml.variable} v2-body`;
