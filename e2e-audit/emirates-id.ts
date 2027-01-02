import type { Page } from '@playwright/test';

// Controls that could COLLECT an Emirates ID: anything typed, chosen or uploaded whose name, label or placeholder
// mentions it. Checkboxes and help text are ignored, because "I have an Emirates ID" is a yes/no self-check and
// "as shown on your Emirates ID" is guidance; neither takes the number.
export const emiratesIdFields = (page: Page) =>
  page.locator('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea, select').evaluateAll((els) =>
    els
      .map((el) => {
        const field = el as HTMLInputElement;
        const labels = [...(field.labels ?? [])].map((l) => l.textContent ?? '');
        return [field.name, field.id, field.placeholder ?? '', field.getAttribute('aria-label') ?? '', ...labels].join(' ');
      })
      .filter((text) => /emirates[\s_-]*id|\beid\b/i.test(text))
  );
