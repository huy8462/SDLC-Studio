/**
 * Thân `multipart/form-data` cho điểm cuối tải tệp lên (`uploadIdeaAttachment`; TSK-079). Bộ đọc
 * nhỏ, không phụ thuộc gói ngoài: tách phần theo `boundary`, lấy tên trường, tên tệp và nội dung.
 * Thân đã đọc gồm tên tệp ở trường `file` (để kiểm lược đồ của openapi.yaml) và trường chữ; nội
 * dung tệp nằm riêng, lấy bằng `uploadedFile`.
 */
import type { IncomingMessage } from 'node:http';

import type { FastifyInstance, FastifyRequest } from 'fastify';

export interface UploadedFile {
  readonly field: string;
  readonly fileName: string;
  readonly data: Uint8Array;
}

interface Part {
  readonly name: string;
  readonly fileName?: string;
  readonly data: Buffer;
}

/** Giới hạn thân multipart: tệp 20 MB cộng phần đầu của các phần. */
export const MULTIPART_LIMIT = 21 * 1024 * 1024;

/** Tách các phần của thân multipart. Thân sai dạng thì ném lỗi. */
export function parseMultipart(body: Buffer, boundary: string): Part[] {
  const delimiter = Buffer.from(`--${boundary}`);
  const parts: Part[] = [];
  let start = body.indexOf(delimiter);
  if (start < 0) throw new Error('multipart: thiếu boundary');
  for (;;) {
    start += delimiter.length;
    if (body.subarray(start, start + 2).toString() === '--') break;
    // Bỏ CRLF sau boundary.
    start += 2;
    const next = body.indexOf(delimiter, start);
    if (next < 0) throw new Error('multipart: thiếu boundary kết thúc');
    const chunk = body.subarray(start, next - 2);
    const sep = chunk.indexOf('\r\n\r\n');
    if (sep < 0) throw new Error('multipart: thiếu phần đầu');
    const head = chunk.subarray(0, sep).toString('utf8');
    const disposition = /content-disposition:\s*form-data;([^\r\n]*)/i.exec(head)?.[1] ?? '';
    const name = /\bname="([^"]*)"/i.exec(disposition)?.[1];
    if (name === undefined) throw new Error('multipart: phần không có tên');
    const star = /\bfilename\*=UTF-8''([^;\s]+)/i.exec(disposition)?.[1];
    const plain = /\bfilename="([^"]*)"/i.exec(disposition)?.[1];
    const fileName = star !== undefined ? decodeURIComponent(star) : plain;
    parts.push({
      name,
      ...(fileName === undefined ? {} : { fileName }),
      data: chunk.subarray(sep + 4),
    });
    start = next;
  }
  return parts;
}

const UPLOADS = new WeakMap<IncomingMessage, UploadedFile>();

/** Tệp đã tải lên của yêu cầu (phần có tên tệp đầu tiên). */
export function uploadedFile(request: Pick<FastifyRequest, 'raw'>): UploadedFile | undefined {
  return UPLOADS.get(request.raw);
}

/** Đăng ký bộ đọc `multipart/form-data`. */
export function registerMultipart(app: FastifyInstance): void {
  app.addContentTypeParser(
    'multipart/form-data',
    { parseAs: 'buffer', bodyLimit: MULTIPART_LIMIT },
    (request, body, done) => {
      const type = request.headers['content-type'] ?? '';
      const boundary = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(type);
      const b = boundary?.[1] ?? boundary?.[2]?.trim();
      try {
        if (b === undefined) throw new Error('multipart: thiếu boundary');
        const parts = parseMultipart(body as Buffer, b);
        const out: Record<string, string> = {};
        for (const p of parts) {
          if (p.fileName !== undefined) {
            if (!UPLOADS.has(request.raw)) {
              UPLOADS.set(request.raw, {
                field: p.name,
                fileName: p.fileName,
                data: new Uint8Array(p.data),
              });
            }
            out[p.name] = p.fileName;
          } else {
            out[p.name] = p.data.toString('utf8');
          }
        }
        done(null, out);
      } catch (e) {
        const error = e as Error & { statusCode?: number };
        error.statusCode = 400;
        done(error, undefined);
      }
    },
  );
}
