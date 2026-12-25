/** Takes HTML tags out of plain text that people type. "salary < 5000" and "2 > 1" stay as they are. */
export const stripTags = (text: string) => text.replace(/<\/?[a-z!][^<>]*>/gi, '');
