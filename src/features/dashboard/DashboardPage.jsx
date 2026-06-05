import { MetricCard } from '../../components/ui/MetricCard'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency, formatDateLong } from '../../lib/formatters'

export function DashboardPage({
  activeAssignments,
  dashboardMetrics,
  monthlyFinanceSeries,
  outstandingBillDetails,
}) {
  return (
    <div className="page">
      <div className="grid-three">
        <MetricCard
          label="Saldo berjalan"
          value={formatCurrency(dashboardMetrics.runningBalance)}
          hint="Pemasukan dikurangi pengeluaran"
        />
        <MetricCard
          label="Tagihan outstanding"
          value={formatCurrency(dashboardMetrics.totalOutstanding)}
          hint={`${dashboardMetrics.outstandingCount} item belum lunas`}
        />
        <MetricCard
          label="Tingkat hunian"
          value={`${dashboardMetrics.occupancyRate}%`}
          hint={`${dashboardMetrics.occupiedHouses}/${dashboardMetrics.totalHouses} rumah`}
        />
      </div>

      <div className="grid-three">
        <MetricCard
          label="Pemasukan tahun berjalan"
          value={formatCurrency(dashboardMetrics.totalIncome)}
          hint={`${monthlyFinanceSeries.length} bulan terhitung`}
        />
        <MetricCard
          label="Pengeluaran tahun berjalan"
          value={formatCurrency(dashboardMetrics.totalExpense)}
          hint="Akumulasi seluruh transaksi biaya"
        />
        <MetricCard
          label="Rata-rata pemasukan"
          value={formatCurrency(dashboardMetrics.averageMonthlyIncome)}
          hint="Rata-rata per bulan"
        />
      </div>

      <div className="grid-two">
        <SectionCard title="Tagihan prioritas" description="Outstanding terdekat yang perlu ditagih.">
          <div className="list">
            {outstandingBillDetails.slice(0, 6).map((item) => (
              <article key={item.id} className="list-item">
                <div className="split-line">
                  <div>
                    <h3 className="list-item__title">{item.houseNumber} - {item.residentName}</h3>
                    <div className="list-item__meta">{item.feeTypeName} · {item.billLabel} · Penagih iuran</div>
                  </div>
                  <StatusBadge status={item.status}>{item.statusLabel}</StatusBadge>
                </div>
                <strong>{formatCurrency(item.remainingAmount)}</strong>
              </article>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Pembayaran terbaru" description="Aktivitas terakhir yang sudah tercatat.">
          <div className="timeline">
            {dashboardMetrics.latestPayments.length === 0 ? <div className="muted">Belum ada pembayaran.</div> : null}
            {dashboardMetrics.latestPayments.slice(0, 6).map((payment) => (
              <article key={payment.id} className="timeline__item">
                <strong>{payment.houseNumber} - {payment.residentName}</strong>
                <div className="muted">{formatDateLong(payment.paymentDate)} · {payment.paymentMethod}</div>
                <div>{formatCurrency(payment.totalPaid)}</div>
              </article>
            ))}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Hunian aktif" description="Penghuni yang sedang menempati rumah saat ini.">
        <div className="list">
          {activeAssignments.slice(0, 6).map((assignment) => (
            <article key={assignment.id} className="list-item">
              <div className="split-line">
                <div>
                  <h3 className="list-item__title">{assignment.houseNumber}</h3>
                  <div className="list-item__meta">
                    {assignment.residentName}
                    {assignment.isHeadOfFamily ? ' · Kepala keluarga' : ''}
                  </div>
                </div>
                <StatusBadge status={assignment.residentStatus}>
                  {assignment.residentStatus === 'permanent' ? 'Tetap' : 'Kontrak'}
                </StatusBadge>
              </div>
            </article>
          ))}
        </div>
      </SectionCard>
    </div>
  )
}
