// Bộ nạp cho tiến trình con trong kiểm thử: Node.js chạy thẳng tệp .ts (bỏ kiểu), còn bộ nạp này
// đổi đường nhập tương đối `./x.js` thành `./x.ts` khi chưa build. Chỉ dùng trong kiểm thử.
export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (e) {
    if (
      e?.code === 'ERR_MODULE_NOT_FOUND' &&
      /^\.\.?\//.test(specifier) &&
      specifier.endsWith('.js')
    ) {
      return next(`${specifier.slice(0, -3)}.ts`, context);
    }
    throw e;
  }
}
