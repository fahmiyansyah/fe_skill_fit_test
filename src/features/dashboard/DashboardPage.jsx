import { MetricCard } from '../../components/ui/MetricCard'
import { SectionCard } from '../../components/ui/SectionCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { formatCurrency, formatDateLong } from '../../lib/formatters'

export function DashboardPage({ activeAssignments, dashboardMetrics, monthlyFinanceSeries, outstandingBillDetails }) {
  return (
    <div className="page">
      <section className="hero-banner">
        <div>
          <span className="hero-banner__eyebrow">Financial overview</span>
          <h2 className="hero-banner__title">Administrasi RT yang modular, rapi, dan siap disambungkan ke API.</h2>
          <p className="hero-banner__description">
            Setup ini memisahkan master data, billing, pembayaran, dan laporan sehingga nanti helper CRUD backend bisa
            langsung masuk ke resource yang sama.
          </p>

          <div className="hero-banner__metrics">
            <MetricCard
              label="Saldo berjalan"
              value={formatCurrency(dashboardMetrics.runningBalance)}
              hint="Akumulasi pemasukan dikurangi pengeluaran."
            />
            <MetricCard
              label="Tagihan outstanding"
              value={formatCurrency(dashboardMetrics.totalOutstanding)}
              hint={`${dashboardMetrics.outstandingCount} line item belum lunas`}
            />
            <MetricCard
              label="Tingkat hunian"
              value={`${dashboardMetrics.occupancyRate}%`}
              hint={`${dashboardMetrics.occupiedHouses} dari ${dashboardMetrics.totalHouses} rumah aktif`}
            />
          </div>
        </div>

        <aside className="hero-banner__panel">
          <h3>Fokus minggu ini</h3>
          <p>Rumah aktif, penghuni kontrak, dan iuran yang perlu ditagih duluan.</p>
          <div className="hero-banner__list">
            {activeAssignments.slice(0, 4).map((assignment) => (
              <div key={assignment.houseId} className="hero-banner__list-item">
                <div>
                  <strong>{assignment.houseNumber}</strong>
                  <div className="muted">{assignment.residentName}</div>
                </div>
                <StatusBadge status={assignment.residentStatus}>
                  {assignment.residentStatus === 'permanent' ? 'Tetap' : 'Kontrak'}
                </StatusBadge>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <div className="grid-three">
        <MetricCard
          label="Pemasukan tahun berjalan"
          value={formatCurrency(dashboardMetrics.totalIncome)}
          hint="Berdasarkan payment records."
        />
        <MetricCard
          label="Pengeluaran tahun berjalan"
          value={formatCurrency(dashboardMetrics.totalExpense)}
          hint="Bisa dibandingkan langsung per bulan."
        />
        <MetricCard
          label="Rata-rata pembayaran bulanan"
          value={formatCurrency(dashboardMetrics.averageMonthlyIncome)}
          hint={`${monthlyFinanceSeries.length} bulan pada tahun aktif`}
        />
      </div>

      <div className="grid-two">
        <SectionCard
          title="Tagihan prioritas"
          description="Outstanding paling dekat dengan bulan berjalan."
        >
          <div className="list">
            {outstandingBillDetails.slice(0, 6).map((item) => (
              <article key={item.id} className="list-item">
                <div className="split-line">
                  <div>
                    <h3 className="list-item__title">{item.houseNumber} - {item.residentName}</h3>
                    <div className="list-item__meta">
                      {item.feeTypeName} untuk {item.billLabel}
                    </div>
                  </div>
                  <StatusBadge status={item.status}>{item.statusLabel}</StatusBadge>
                </div>
                <div className="split-line">
                  <span className="muted">Outstanding</span>
                  <strong>{formatCurrency(item.remainingAmount)}</strong>
                </div>
              </article>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Aktivitas terbaru"
          description="Ringkasan pembayaran yang sudah tercatat."
        >
          <div className="timeline">
            {dashboardMetrics.latestPayments.map((payment) => (
              <article key={payment.id} className="timeline__item">
                <strong>{payment.houseNumber} - {payment.residentName}</strong>
                <div className="muted">{formatDateLong(payment.paymentDate)} via {payment.paymentMethod}</div>
                <div>{formatCurrency(payment.totalPaid)}</div>
              </article>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  )
}
