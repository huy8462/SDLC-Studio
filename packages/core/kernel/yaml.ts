/**
 * Đọc, ghi YAML giữ thứ tự khóa (ADR-003), dùng chung cho mọi tệp trong `.sdlc`.
 *
 * - `parseYaml` đọc văn bản thành `YamlFile`: giữ cả cây cú pháp cụ thể (CST) lẫn mô hình tài
 *   liệu. `toYamlText` ghi lại từ CST nên không sửa gì thì cho đúng từng byte (giữ chú thích, thứ tự
 *   khóa, kiểu trích dẫn, khoảng trắng), và khác biệt giữa hai commit chỉ ở chỗ đổi.
 * - `setYamlScalar` sửa một giá trị đơn tại chỗ: chỉ đổi đúng chuỗi giá trị đó trong văn bản.
 * - `stringifyYaml` ghi một giá trị mới theo một kiểu cố định: thụt lề 2, danh sách không thụt
 *   so với khóa cha, không ngắt dòng dài.
 * - Lỗi cú pháp trả ERR-TRC-01 kèm tên tệp và dòng.
 */
import {
  Composer,
  CST,
  Document,
  isScalar,
  LineCounter,
  Parser,
  stringify,
  type ToStringOptions,
} from 'yaml';

import { err, ok, type Result } from './result.js';

export const YAML_STRINGIFY_OPTIONS: ToStringOptions = {
  indent: 2,
  indentSeq: false,
  lineWidth: 0,
  minContentWidth: 0,
};

export interface YamlFile {
  /** Mô hình tài liệu; nút có `srcToken` trỏ về CST. Chỉ đọc: sửa qua `setYamlScalar`. */
  readonly doc: Document.Parsed;
  /** Các token mức cao nhất của CST, theo thứ tự trong văn bản. */
  readonly tokens: CST.Token[];
}

export type YamlPath = readonly (string | number)[];

/** Đọc văn bản YAML (một tài liệu). `file` chỉ dùng để ghi vào tham số lỗi. */
export function parseYaml(text: string, file = ''): Result<YamlFile> {
  const lines = new LineCounter();
  const tokens = [...new Parser(lines.addNewLine).parse(text)];
  const docs = [...new Composer({ keepSourceTokens: true }).compose(tokens, true, text.length)];
  const lineOf = (offset: number): number => lines.linePos(offset).line;

  if (docs.length > 1) {
    const second = docs[1]?.range[0] ?? 0;
    return err('ERR-TRC-01', { file, line: lineOf(second), reason: 'MULTIPLE_DOCS' });
  }
  const doc = docs[0] ?? (new Document(null) as Document.Parsed);
  const first = doc.errors[0];
  if (first)
    return err('ERR-TRC-01', { file, line: lineOf(first.pos[0]), reason: first.code }, first);
  return ok({ doc, tokens });
}

/** Đọc văn bản YAML thành giá trị JavaScript (đối tượng giữ thứ tự khóa như trong tệp). */
export function parseYamlValue(text: string, file = ''): Result<unknown> {
  const parsed = parseYaml(text, file);
  return parsed.ok ? ok(parsed.value.doc.toJS()) : parsed;
}

/** Ghi lại tệp đã đọc từ CST. Không sửa gì thì cho đúng văn bản ban đầu. */
export function toYamlText(file: YamlFile): string {
  return file.tokens.map((t) => CST.stringify(t)).join('');
}

/**
 * Sửa giá trị đơn (chuỗi, số, logic, null) tại `path` mà giữ nguyên phần còn lại của văn bản.
 * Không có nút ở `path` hoặc nút không phải giá trị đơn thì trả ERR-TRC-01.
 */
export function setYamlScalar(
  file: YamlFile,
  path: YamlPath,
  value: string | number | boolean | null,
): Result<void> {
  const node = file.doc.getIn(path, true);
  const token = isScalar(node) ? node.srcToken : undefined;
  if (!isScalar(node) || !token || !CST.isScalar(token)) {
    return err('ERR-TRC-01', { path: path.join('.'), reason: 'NOT_A_SCALAR' });
  }
  if (typeof value === 'string') {
    // Giữ kiểu trích dẫn sẵn có; giá trị không trích dẫn mà trông như số, logic hay có ký tự đặc
    // biệt thì chuyển sang trích dẫn kép để đọc lại vẫn là chuỗi.
    if (token.type === 'scalar' && needsQuotes(value)) {
      CST.setScalarValue(token, value, { type: 'QUOTE_DOUBLE' });
    } else {
      CST.setScalarValue(token, value);
    }
  } else {
    CST.setScalarValue(token, value === null ? 'null' : String(value), { type: 'PLAIN' });
  }
  node.value = value;
  return ok();
}

function needsQuotes(value: string): boolean {
  // Chuỗi rỗng, trông như số, logic, null, hoặc có ký tự đặc biệt của YAML.
  return (
    value === '' ||
    /^(true|false|null|~|yes|no|on|off)$/i.test(value) ||
    /^[-+]?(\d|\.\d)/.test(value) ||
    /^[\s\-?:,[\]{}#&*!|>'"%@`]|:\s|\s#|\s$/.test(value)
  );
}

/** Ghi một giá trị mới thành YAML; khóa theo thứ tự chèn của đối tượng. */
export function stringifyYaml(value: unknown): string {
  return stringify(value, YAML_STRINGIFY_OPTIONS);
}
