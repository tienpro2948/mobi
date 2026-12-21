import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { appApi } from '../api/app.api';
import { getErrorMessage } from '../api/client';
import '../styles/download.css';

const MB = 1024 * 1024;

function useAndroidInfo() {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    appApi
      .androidInfo()
      .then((res) => {
        if (active) setInfo(res.data.data);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, []);

  return { info, error };
}

function DownloadContent() {
  const { info, error } = useAndroidInfo();
  const [qr, setQr] = useState('');

  useEffect(() => {
    if (!info || !info.available || !info.url) {
      setQr('');
      return;
    }
    QRCode.toDataURL(info.url, {
      width: 220,
      margin: 1,
      color: { dark: '#1F2D28', light: '#FBFCF9' },
    })
      .then(setQr)
      .catch(() => setQr(''));
  }, [info]);

  if (error) return <div className="form-error" role="alert">{error}</div>;
  if (!info) return <p className="muted">Đang kiểm tra bản APK...</p>;

  if (!info.available) {
    return (
      <section className="download-card">
        <h2>Bản APK chưa sẵn sàng</h2>
        <p className="muted">
          Quản lý cần build APK và đặt đường dẫn tải trên máy chủ. Xem mục Cài đặt trong README.
        </p>
      </section>
    );
  }

  const localOnly = /localhost|127\.0\.0\.1/.test(info.url || '');
  const sizeText = info.sizeBytes ? `${(info.sizeBytes / MB).toFixed(1).replace('.', ',')} MB` : '';

  return (
    <div className="download-layout">
      <section className="download-card">
        <div className="download-meta">
          <span className="download-version">Phiên bản {info.version}</span>
          {sizeText && <span className="muted num">{sizeText}</span>}
        </div>
        <h2>Tải ứng dụng Mặt bằng cho Android</h2>
        <a className="btn download-btn" href={info.url} download>Tải file APK</a>

        {localOnly && (
          <p className="warn">
            Đường dẫn này chỉ mở được trên máy tính. Cần đặt APK_URL trên máy chủ HTTPS để điện thoại tải được.
          </p>
        )}

        <ol className="steps">
          <li>Mở đường dẫn này bằng trình duyệt trên điện thoại Android, hoặc quét mã QR bên cạnh.</li>
          <li>Tải file về. Nếu Android hỏi quyền cài ứng dụng từ nguồn này, cho phép trình duyệt đang dùng.</li>
          <li>Mở file APK vừa tải và chọn Cài đặt.</li>
          <li>Mở ứng dụng và đăng nhập bằng tài khoản đã được cấp.</li>
        </ol>
      </section>

      <section className="download-card download-qr">
        {qr ? (
          <img src={qr} alt="Mã QR tải ứng dụng" width={220} height={220} />
        ) : (
          <p className="muted">Đang tạo mã QR...</p>
        )}
        <p className="muted">Quét bằng camera điện thoại để mở đường dẫn tải.</p>
      </section>
    </div>
  );
}

export default function DownloadPage() {
  return (
    <>
      <h1 className="page-title">Ứng dụng Android</h1>
      <p className="page-lead">
        Cài app trên điện thoại để môi giới ghi nhận khách và lịch xem ngay tại hiện trường.
      </p>
      <DownloadContent />
    </>
  );
}

export function PublicDownloadPage() {
  return (
    <div className="public-shell">
      <header className="public-head">
        <span className="public-brand">Mặt bằng</span>
        <Link className="btn btn-outline small-btn" to="/login">Đăng nhập</Link>
      </header>
      <main className="public-main">
        <h1 className="page-title">Tải ứng dụng Android</h1>
        <p className="page-lead">Dành cho môi giới dùng app trên điện thoại.</p>
        <DownloadContent />
      </main>
    </div>
  );
}