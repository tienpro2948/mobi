import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { reportApi } from '../../api/report.api';
import { getErrorMessage } from '../../api/client';
import Count from '../../components/common/Count';
import EmptyState from '../../components/common/EmptyState';
import useChartColors from '../../utils/chartColors';
import { downloadCsv } from '../../utils/csv';
import {
  INTEREST_LABELS,
  LOST_REASON_LABELS,
  STAGE_LABELS,
  VIEWING_LABELS,
} from '../../utils/constants';

const DAY_MS = 24 * 60 * 60 * 1000;
const PRESETS = [7, 30, 90];

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function rangeOf(days) {
  const today = new Date();
  return { from: ymd(new Date(today.getTime() - (days - 1) * DAY_MS)), to: ymd(today) };
}

// Điền các ngày không có lịch bằng 0 để biểu đồ không bị hụt
function fillDays(rows, from, to) {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const [y1, m1, d1] = from.split('-').map(Number);
  const [y2, m2, d2] = to.split('-').map(Number);
  const end = new Date(y2, m2 - 1, d2);
  const out = [];
  for (let d = new Date(y1, m1 - 1, d1); d <= end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const hit = byDay.get(ymd(d));
    out.push({
      label: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`,
      total: hit ? hit.total : 0,
      done: hit ? hit.done : 0,
    });
  }
  return out;
}

const TOOLTIP = {
  contentStyle: {
    background: 'var(--panel)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    color: 'var(--text)',
    fontSize: 13,
  },
  labelStyle: { color: 'var(--text-soft)', fontWeight: 600 },
  itemStyle: { color: 'var(--text)' },
};

function ChartPanel({ title, note, wide = false, children }) {
  return (
    <section className={`panel chart-panel${wide ? ' chart-wide' : ''}`}>
      <div className="panel-head">
        <h2>{title}</h2>
      </div>
      <p className="chart-note">{note}</p>
      {children}
    </section>
  );
}

export default function ReportPage() {
  const colors = useChartColors();
  const [range, setRange] = useState(() => rangeOf(30));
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

  const v = report && report.viewings;
  const o = report && report.opportunities;
  const f = report && report.feedback;

  const daily = report ? fillDays(report.daily || [], range.from, range.to) : [];

  const statusColor = {
    pending: colors.reserved,
    confirmed: colors.accent,
    done: colors.done,
    cancelled: colors.off,
    no_show: colors.danger,
  };
  const statusData = v
    ? Object.keys(VIEWING_LABELS).map((key) => ({
        key,
        name: VIEWING_LABELS[key],
        value: v.byStatus[key] || 0,
        color: statusColor[key],
      }))
    : [];
  const statusTotal = statusData.reduce((s, d) => s + d.value, 0);

  const interestColor = { high: colors.done, medium: colors.reserved, low: colors.off };
  const interestData = f
    ? Object.keys(INTEREST_LABELS).map((key) => ({
        name: INTEREST_LABELS[key],
        value: f.byInterest[key] || 0,
        color: interestColor[key],
      }))
    : [];

  const agentData = v
    ? v.byAgent.map((a) => ({
        name: a.name,
        done: a.done,
        open: Math.max(0, a.total - a.done - a.noShow - a.cancelled),
        off: a.noShow + a.cancelled,
      }))
    : [];

  const stageData = o
    ? Object.keys(STAGE_LABELS).map((key) => ({ name: STAGE_LABELS[key], value: o.byStage[key] || 0 }))
    : [];

  const lostData = o
    ? Object.keys(LOST_REASON_LABELS).map((key) => ({ name: LOST_REASON_LABELS[key], value: o.lostReasons[key] || 0 }))
    : [];

  const summaryText =
    v && o
      ? `Trong kỳ này có ${v.total} lịch xem, trong đó ${v.byStatus.done} buổi đã thành buổi xem thật (${v.doneRate}%). ${v.byStatus.no_show} khách vắng mặt. Có ${o.closedInPeriod} cơ hội chốt và ${o.lostInPeriod} cơ hội mất.`
      : '';

  const kpis =
    v && o
      ? [
          { value: v.total, label: 'Lịch xem', hint: 'Tổng lịch đặt trong kỳ' },
          { value: v.doneRate, suffix: '%', label: 'Tỷ lệ đã xem', hint: 'Lịch thành buổi xem thật' },
          { value: v.byStatus.no_show, label: 'Khách vắng mặt', hint: 'Đặt lịch nhưng không đến' },
          { value: o.closeRate, suffix: '%', label: 'Tỷ lệ chốt', hint: 'Chốt trên tổng số chốt và mất' },
        ]
      : [];

  const exportAgents = () => {
    if (!v) return;
    const rows = [
      ['Môi giới', 'Lịch xem', 'Đã xem', 'Khách vắng mặt', 'Đã hủy', 'Tỷ lệ đã xem (%)'],
      ...v.byAgent.map((a) => [a.name, a.total, a.done, a.noShow, a.cancelled, a.doneRate]),
    ];
    downloadCsv(`bao-cao-${range.from}-${range.to}.csv`, rows);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Báo cáo</h1>
          <p className="page-lead">Hiệu quả tư vấn và giao dịch trong khoảng thời gian đã chọn.</p>
        </div>
        <button className="btn btn-outline" onClick={exportAgents} disabled={!v}>
          Xuất CSV theo môi giới
        </button>
      </div>

      <div className="toolbar">
        <div className="preset-row">
          {PRESETS.map((d) => (
            <button key={d} type="button" className="btn btn-outline small-btn" onClick={() => setRange(rangeOf(d))}>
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
          <p className="report-summary">{summaryText}</p>

          <div className="kpi-grid">
            {kpis.map((k) => (
              <div key={k.label} className="kpi">
                <div className="kpi-value">
                  <Count value={k.value} suffix={k.suffix || ''} />
                </div>
                <div className="kpi-label">{k.label}</div>
                <div className="kpi-hint">{k.hint}</div>
              </div>
            ))}
          </div>

          <div className="chart-grid">
            <ChartPanel
              wide
              title="Lịch xem mỗi ngày"
              note="Đường xanh dương là tất cả lịch đặt. Đường xanh lá là số buổi đã xem thật. Khoảng cách giữa hai đường là lịch không thành."
            >
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={daily} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke={colors.grid} vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: colors.axis, fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                      minTickGap={16}
                    />
                    <YAxis allowDecimals={false} tick={{ fill: colors.axis, fontSize: 12 }} tickLine={false} axisLine={false} />
                    <Tooltip {...TOOLTIP} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 13, color: colors.axis }} />
                    <Area name="Tất cả lịch" type="monotone" dataKey="total" stroke={colors.accent} fill={colors.accent} fillOpacity={0.16} strokeWidth={2} />
                    <Area name="Đã xem" type="monotone" dataKey="done" stroke={colors.done} fill={colors.done} fillOpacity={0.22} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>

            <ChartPanel
              title="Lịch xem đi đến đâu"
              note="Mỗi phần là một trạng thái của lịch xem. Số ở giữa là tổng số lịch trong kỳ."
            >
              {statusTotal === 0 ? (
                <EmptyState>Chưa có lịch xem nào trong kỳ.</EmptyState>
              ) : (
                <div className="donut-wrap">
                  <div className="donut-box">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius="62%"
                          outerRadius="92%"
                          paddingAngle={2}
                          stroke="none"
                        >
                          {statusData.map((d) => (
                            <Cell key={d.key} fill={d.color} />
                          ))}
                        </Pie>
                        <Tooltip {...TOOLTIP} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-center">
                      <strong>
                        <Count value={statusTotal} />
                      </strong>
                      <span>lịch</span>
                    </div>
                  </div>
                  <ul className="donut-legend">
                    {statusData.map((d) => (
                      <li key={d.key}>
                        <span className="legend-dot" style={{ background: d.color }} />
                        <span>{d.name}</span>
                        <span className="count">{d.value}</span>
                        <span className="pct">{pct(d.value, statusTotal)}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </ChartPanel>

            <ChartPanel
              title="Khách quan tâm thế nào"
              note="Số phản hồi sau buổi xem, chia theo mức quan tâm. Cao là khách muốn tiếp tục."
            >
              {!f || f.total === 0 ? (
                <EmptyState>Chưa có phản hồi nào trong kỳ.</EmptyState>
              ) : (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={interestData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid stroke={colors.grid} vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: colors.axis, fontSize: 13 }} tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: colors.axis, fontSize: 12 }} tickLine={false} axisLine={false} />
                      <Tooltip {...TOOLTIP} cursor={{ fill: 'transparent' }} />
                      <Bar dataKey="value" name="Số phản hồi" radius={[6, 6, 0, 0]}>
                        {interestData.map((d) => (
                          <Cell key={d.name} fill={d.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartPanel>

            <ChartPanel
              wide
              title="Hiệu quả từng môi giới"
              note="Xanh lá là buổi đã xem. Vàng là lịch còn chờ hoặc đã xác nhận. Xám là lịch bị hủy hoặc khách vắng mặt."
            >
              {agentData.length === 0 ? (
                <EmptyState>Chưa có lịch xem nào trong kỳ.</EmptyState>
              ) : (
                <>
                  <div className="chart-box" style={{ height: Math.max(160, agentData.length * 48 + 60) }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={agentData} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }} barSize={22}>
                        <CartesianGrid stroke={colors.grid} horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tick={{ fill: colors.axis, fontSize: 12 }} tickLine={false} axisLine={false} />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={130}
                          tick={{ fill: colors.axis, fontSize: 13 }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip {...TOOLTIP} cursor={{ fill: 'transparent' }} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: 13, color: colors.axis }} />
                        <Bar name="Đã xem" dataKey="done" stackId="a" fill={colors.done} />
                        <Bar name="Đang chờ" dataKey="open" stackId="a" fill={colors.reserved} />
                        <Bar name="Hủy hoặc vắng" dataKey="off" stackId="a" fill={colors.off} radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="table-wrap agent-table">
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
                </>
              )}
            </ChartPanel>

            <ChartPanel
              title="Cơ hội đang ở giai đoạn nào"
              note="Số cơ hội hiện có ở từng giai đoạn. Tính trên tất cả cơ hội, không lọc theo kỳ."
            >
              {stageData.every((d) => d.value === 0) ? (
                <EmptyState>Chưa có cơ hội giao dịch nào.</EmptyState>
              ) : (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stageData} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }} barSize={18}>
                      <CartesianGrid stroke={colors.grid} horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fill: colors.axis, fontSize: 12 }} tickLine={false} axisLine={false} />
                      <YAxis type="category" dataKey="name" width={110} tick={{ fill: colors.axis, fontSize: 13 }} tickLine={false} axisLine={false} />
                      <Tooltip {...TOOLTIP} cursor={{ fill: 'transparent' }} />
                      <Bar dataKey="value" name="Số cơ hội" fill={colors.accent} radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartPanel>

            <ChartPanel
              title="Vì sao mất cơ hội"
              note="Lý do quản lý chọn khi đóng một cơ hội là mất trong kỳ. Dùng để tìm điểm cần cải thiện khi tư vấn."
            >
              {!o || o.lostInPeriod === 0 ? (
                <EmptyState>Không có cơ hội nào bị mất trong kỳ.</EmptyState>
              ) : (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={lostData} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }} barSize={18}>
                      <CartesianGrid stroke={colors.grid} horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fill: colors.axis, fontSize: 12 }} tickLine={false} axisLine={false} />
                      <YAxis type="category" dataKey="name" width={130} tick={{ fill: colors.axis, fontSize: 13 }} tickLine={false} axisLine={false} />
                      <Tooltip {...TOOLTIP} cursor={{ fill: 'transparent' }} />
                      <Bar dataKey="value" name="Số cơ hội" fill={colors.danger} radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartPanel>
          </div>
        </>
      )}
    </>
  );
}