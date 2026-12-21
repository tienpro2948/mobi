export default function Pagination({ page, totalPages, onChange }) {
  return (
    <div className="page-nav">
      <button className="btn btn-outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Trước
      </button>
      <span className="muted">Trang {page} / {totalPages}</span>
      <button className="btn btn-outline" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Sau
      </button>
    </div>
  );
}