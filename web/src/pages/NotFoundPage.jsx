import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="center-page column">
      <h2>Không tìm thấy trang</h2>
      <Link to="/">Quay về trang chủ</Link>
    </div>
  );
}