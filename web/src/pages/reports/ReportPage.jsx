import { useEffect, useState } from 'react';
import { reportApi } from '../../api/report.api';
import { getErrorMessage } from '../../api/client';
import BarList from '../../components/common/BarList';
import EmptyState from '../../components/common/EmptyState';
import { downloadCsv } from '../../utils/csv';
import {
  INTEREST_LABELS,
  LOST_REASON_LABELS,
  STAGE_LABELS,
  STAGES,
  STATUS_LABELS,
  VIEWING_LABELS,
} from '../../utils/constants';

const DAY_MS = 24 * 60 * 60 * 1000;
const PRESETS = [7, 30, 90];

function ymd(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function Metric({ value, label }) {
  return (
    <div className="metric">
      <div className="metric-value num">{value}</div>
      <div className="metric-label">{label}</div>
    </div>
  );
}

export default function ReportPage() {
  const [range, setRange] = useState(() => {
    const today = new Date();
    return { from: ymd(new Date(today.getTime() - 29 * DAY_MS)), to: ymd(today) };
  });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    reportApi
      .summary(range)
      .then((res) => {
        if (active) setReport(res.data.data);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range]);

  const usePreset = (days) => {
    const today = new Date();
    setRange({ from: ymd(new Date(today.getTime() - (days - 1) * DAY_MS)), to: ymd(today) });
  };

  const exportAgents = () => {
    if (!report) return;
    const rows = [
      ['Môi giới', 'Lịch xem', 'Đã xem', 'Khách vắng mặt', 'Đã hủy', 'Tỷ lệ đã xem (%)'],
      ...report.viewings.byAgent.map((a) => [a.name, a.total, a.done, a.noShow, a.cancelled, a.doneRate]),
    ];
    downloadCsv(`bao-cao-${range.from}-${range.to}.csv`, rows);
  };

  const v = report?.viewings;
  const o = report?.opportunities;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Báo cáo</h1>
          <p className="page-lead">Hiệu quả tư vấn và giao dịch trong khoảng thời gian đã chọn.</p>
        </div>
        <button className="btn btn-outline" onClick={exportAgents} disabled={!report}>
          Xuất CSV theo môi giới
        </button>
      </div>

      <div className="report-toolbar">
        <div className="preset-row">
          {PRESETS.map((d) => (
            <button key={d} type="button" className="btn btn-outline small-btn" onClick={() => usePreset(d)}>
              {d} ngày
            </button>
          ))}
        </div>
        <label className="date-field">
          Từ
          <input
            className="form-input"
            type="date"
            value={range.from}
            onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
          />
        </label>
        <label className="date-field">
          Đến
          <input
            className="form-input"
            type="date"
            value={range.to}
            onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
          />
        </label>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}
      {loading && !report && <p className="muted">Đang tính báo cáo...</p>}

      {report && (
        <>
          <div className="metric-grid">
            <Metric value={v.total} label="Lịch xem trong kỳ" />
            <Metric value={`${v.doneRate}%`} label="Tỷ lệ đã xem" />
            <Metric value={v.byStatus.no_show} label="Khách vắng mặt" />
            <Metric value={report.feedback.total} label="Phản hồi" />
            <Metric value={o.closedInPeriod} label="Chốt trong kỳ" />
            <Metric value={o.lostInPeriod} label="Mất trong kỳ" />
            <Metric value={`${o.closeRate}%`} label="Tỷ lệ chốt" />
          </div>

          <div className="report-grid">
            <section className="panel">
              <h2 className="section-h">Lịch xem theo trạng thái</h2>
              <BarList
                items={Object.keys(VIEWING_LABELS).map((k) => ({
                  key: k,
                  label: VIEWING_LABELS[k],
                  value: v.byStatus[k],
                }))}
              />
            </section>

            <section className="panel">
              <h2 className="section-h">Mức quan tâm của khách</h2>
              <BarList
                items={Object.keys(INTEREST_LABELS).map((k) => ({
                  key: k,
                  label: INTEREST_LABELS[k],
                  value: report.feedback.byInterest[k],
                }))}
              />
            </section>

            <section className="panel">
              <h2 className="section-h">Cơ hội đang có theo giai đoạn</h2>
              <BarList
                items={STAGES.map((s) => ({ key: s, label: STAGE_LABELS[s], value: o.byStage[s] }))}
              />
            </section>

            <section className="panel">
              <h2 className="section-h">Lý do mất cơ hội</h2>
              {o.lostInPeriod === 0 ? (
                <EmptyState>Không có cơ hội nào bị mất trong kỳ.</EmptyState>
              ) : (
                <BarList
                  items={Object.keys(LOST_REASON_LABELS).map((k) => ({
                    key: k,
                    label: LOST_REASON_LABELS[k],
                    value: o.lostReasons[k],
                  }))}
                />
              )}
            </section>

            <section className="panel">
              <h2 className="section-h">Trạng thái căn bất động sản</h2>
              <BarList
                items={Object.keys(STATUS_LABELS).map((k) => ({
                  key: k,
                  label: STATUS_LABELS[k],
                  value: report.properties.byStatus[k],
                }))}
              />
            </section>

            <section className="panel report-wide">
              <h2 className="section-h">Hiệu quả theo môi giới</h2>
              {v.byAgent.length === 0 ? (
                <EmptyState>Chưa có lịch xem nào trong kỳ.</EmptyState>
              ) : (
                <div className="table-wrap">
                  <table className="prop-table">
                    <thead>
                      <tr>
                        <th>Môi giới</th>
                        <th className="num-col">Lịch xem</th>
                        <th className="num-col">Đã xem</th>
                        <th className="num-col">Vắng mặt</th>
                        <th className="num-col">Đã hủy</th>
                        <th className="num-col">Tỷ lệ đã xem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {v.byAgent.map((a) => (
                        <tr key={a.id}>
                          <td className="prop-title">{a.name}</td>
                          <td className="num-col">{a.total}</td>
                          <td className="num-col">{a.done}</td>
                          <td className="num-col">{a.noShow}</td>
                          <td className="num-col">{a.cancelled}</td>
                          <td className="num-col">{a.doneRate}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}