/** Danh sách mã trên SCR-53, xuống dòng được khi cột hẹp (TSK-125). */
export function Codes({ list }: { readonly list: readonly string[] | undefined }) {
  if (!list || list.length === 0) return null;
  return (
    <span className="chips">
      {list.map((c) => (
        <span key={c} className="code">
          {c}
        </span>
      ))}
    </span>
  );
}
