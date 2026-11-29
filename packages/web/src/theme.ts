/**
 * Chủ đề Mantine của SDLC Studio, sinh từ bộ quy chuẩn giao diện `docs/UIUX/tokens.json`
 * (FR-S4-01; ADR-010). Không sửa giá trị ở đây: sửa tokens.json rồi chạy
 * `node tools/dev/tokens-to-theme.mjs`.
 */
import { createTheme, type MantineThemeOverride } from '@mantine/core';

import override from './theme.generated.json' with { type: 'json' };

// JSON cho mảng màu kiểu `string[]`; tools/dev/tokens-to-theme.mjs bảo đảm mỗi mảng đủ 10 bậc.
export const theme = createTheme(override as unknown as MantineThemeOverride);
