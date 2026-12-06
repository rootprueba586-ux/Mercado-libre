// E2E del catálogo: el navegador usa la búsqueda como lo haría una persona.
// Ejecuta:  npm run test:e2e   (la primera vez: npx playwright install chromium)
import { expect, test } from '@playwright/test';

test('muestra la marca y el buscador del catálogo', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 }).or(page.getByRole('heading', { level: 2 }))).toBeVisible();
  await expect(page.getByLabel('Buscar repuestos')).toBeVisible();
});

test('acepta un término de búsqueda en el formulario', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Buscar repuestos').fill('aceite');
  await expect(page.getByLabel('Buscar repuestos')).toHaveValue('aceite');
  await expect(page.locator('main')).toBeVisible();
});
