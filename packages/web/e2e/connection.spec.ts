/**
 * Luồng UC-7.1 (TSK-032 bước 2) theo `docs/UIUX/flows.yaml`: từ tổng quan dự án (SCR-04) sang Kết
 * nối Claude (SCR-20), lưu kết nối thuê bao (lần lưu chạy một phiên kiểm tra), rồi bấm Kiểm tra.
 * Bộ nối dùng tệp `claude` giả của fixtures nên không gọi mạng.
 */
import { api, ensureProject, expect, test } from './fixtures.js';

test.use({ studioName: 'ket-noi' });

test('UC-7.1: cấu hình kết nối Claude bằng tài khoản thuê bao và kiểm tra', async ({
  page,
  studio,
  csp,
}) => {
  await page.goto(`${studio.origin}/projects`);
  await ensureProject(page, studio, 'KETNOI', studio.repo('clean'));

  await page.goto(`${studio.origin}/p/KETNOI`);
  await page.getByRole('link', { name: 'Kết nối Claude' }).click();
  await expect(page).toHaveURL(/\/p\/KETNOI\/settings\/claude$/);
  const main = page.locator('main[data-scr="SCR-20"]');
  await expect(main).toBeVisible();
  // Chưa có kết nối đã lưu: nút Kiểm tra bị khóa.
  await expect(page.getByRole('button', { name: 'Kiểm tra' })).toBeDisabled();

  await page.getByLabel('Tài khoản thuê bao').check();
  const models = page.getByRole('textbox', { name: /Danh sách mô hình/ });
  await models.fill('claude-haiku-5-5');
  await models.press('Enter');
  await page.getByRole('button', { name: 'Lưu kết nối' }).click();
  await expect(page.getByTestId('saved')).toBeVisible({ timeout: 60_000 });

  await page.getByRole('button', { name: 'Kiểm tra' }).click();
  await expect(page.getByTestId('test-ok')).toBeVisible({ timeout: 60_000 });
  await expect(main.getByText('Kết nối được')).toBeVisible();

  const saved = (await api(page, studio, 'GET', '/connection')) as Record<string, unknown>;
  expect(saved).toMatchObject({ mode: 'subscription', models: ['claude-haiku-5-5'] });
  expect(saved).not.toHaveProperty('last4');
  expect(csp).toEqual([]);
});
