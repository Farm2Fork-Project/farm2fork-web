'use client'

import {
  trackLoanDecision,
  trackLoanInstalmentPaid,
  trackLoanReviewStarted,
} from '@/lib/analytics/events'
import { useLanguage } from '@/components/LanguageContext'

import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, CheckCircle2, Circle, ExternalLink, FileText, MapPin } from 'lucide-react'
import { LoanDetailScreenProps } from '../types'
import Topbar from './Topbar'
import {
  LoanRepository,
  resolveApiUrl,
  type LoanApplication,
} from '@/lib/loans/loan-repository.ts'
import { STATUS_BADGE, money, shortDate } from './loan-format'
import CreditAssessmentCard from './CreditAssessmentCard'

/** One application: farm summary, private documents, decision, repayments. */
export default function LoanDetailScreen({
  loanId,
  onLogout = () => {},
  onBack,
  onNavigateToSettings,
  repository,
}: LoanDetailScreenProps & { repository?: LoanRepository }) {
  const { t, language } = useLanguage()
  const loans = useMemo(() => repository ?? new LoanRepository(), [repository])
  const [loan, setLoan] = useState<LoanApplication | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')

  useEffect(() => {
    let cancelled = false
    loans
      .get(loanId)
      .then((result) => {
        if (!cancelled) setLoan(result)
      })
      .catch(() => {
        if (!cancelled) setLoadError(true)
      })
    return () => {
      cancelled = true
    }
  }, [loans, loanId])

  const run = async (action: () => Promise<LoanApplication>) => {
    setBusy(true)
    setActionError('')
    try {
      // Re-read so document links are fresh after each change.
      await action()
      setLoan(await loans.get(loanId))
      setRejecting(false)
      setReason('')
    } catch {
      setActionError(t("financial.thatDidnTWorkRefreshThe"))
    } finally {
      setBusy(false)
    }
  }

  const repaid = loan?.repaymentSchedule.filter((i) => i.isPaid).reduce((s, i) => s + i.amount, 0) ?? 0

  return (
    <div dir={language === 'ur' ? 'rtl' : 'ltr'} className="app-shell fin-shell" style={{ flexDirection: 'column' }}>
      <Topbar
        currentView="detail"
        onNavigateToQueue={onBack}
        onNavigateToSettings={onNavigateToSettings}
        onLogout={onLogout}
      />
      <div className="app-main">
        <main className="app-content">
          <button type="button" className="btn btn-outline mb-lg" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" /> {t("financial.backToApplications")}
          </button>

          {loadError ? (
            <p role="alert">{t("financial.couldnTLoadThisApplication")}</p>
          ) : !loan ? (
            <p className="text-muted">{t("financial.loading")}</p>
          ) : (
            <div className="loan-detail-grid">
              <div className="loan-detail-main">
              <section className="card loan-summary">
                <div className="loan-summary-head">
                  <div>
                    <p className="loan-summary-label">{t("financial.word.Requested")}</p>
                    <h1 className="loan-summary-amount">{money(loan.amount, language)}</h1>
                  </div>
                  <span className={`badge ${STATUS_BADGE[loan.status]}`}>{t("financial." + "status." + loan.status)}</span>
                </div>
                <p className="loan-summary-meta">
                  {loan.durationMonths} {t("financial.word.months")} · {t("financial.word.submitted")} {shortDate(loan.createdAt, language)}
                </p>
                <p className="loan-purpose">{loan.purpose}</p>
                {loan.reviewNote ? (
                  <div className={`loan-note loan-note-${loan.status}`}>
                    {t("financial.word.Reviewer note:")} {loan.reviewNote}
                  </div>
                ) : null}

                {loan.status === 'pending' ? (
                  <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(async () => {
                    const updated = await loans.startReview(loan.id)
                    trackLoanReviewStarted(loan.id)
                    return updated
                  })}>
                    {t("financial.startReview")}
                  </button>
                ) : null}

                {loan.status === 'under_review' && !rejecting ? (
                  <div className="loan-detail-actions">
                    <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(async () => {
                      const updated = await loans.decide(loan.id, 'approved')
                      trackLoanDecision({ loanId: loan.id, decision: 'approved' })
                      return updated
                    })}>
                      {t("financial.word.Approve")} ({loan.durationMonths} {t("financial.word.monthly instalments")})
                    </button>
                    <button type="button" className="btn btn-outline" disabled={busy} onClick={() => setRejecting(true)}>
                      {t("financial.reject")}
                    </button>
                  </div>
                ) : null}

                {rejecting ? (
                  <form
                    className="loan-reject-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (reason.trim()) void run(async () => {
                        const updated = await loans.decide(loan.id, 'rejected', reason.trim())
                        trackLoanDecision({ loanId: loan.id, decision: 'rejected' })
                        return updated
                      })
                    }}
                  >
                    <label>
                      {t("financial.reasonTheFarmerWillSeeThis")}
                      <textarea
                        required
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        rows={3}
                        maxLength={1000}
                        aria-describedby="loan-rejection-guidance"
                      />
                    </label>
                    <p id="loan-rejection-guidance">{t("financial.rejectionGuidance")}</p>
                    <div className="loan-detail-actions">
                      <button type="submit" className="btn btn-primary" disabled={busy || !reason.trim()}>
                        {t("financial.confirmRejection")}
                      </button>
                      <button type="button" className="btn btn-outline" onClick={() => setRejecting(false)}>
                        {t("financial.cancel")}
                      </button>
                    </div>
                  </form>
                ) : null}
                {actionError ? <p role="alert" className="text-error">{actionError}</p> : null}
              </section>

              {loan.applicant ? (
                <section className="card">
                  <h2 className="card-title loan-farm-title">{loan.applicant.farmName}</h2>
                  <p className="loan-farm-place">
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                    {[loan.applicant.city, loan.applicant.province].filter(Boolean).join(', ')}
                  </p>
                  <dl className="loan-facts">
                    <div className="loan-fact"><dt>{t("financial.land")}</dt><dd>{loan.applicant.landSizeAcres != null ? `${loan.applicant.landSizeAcres} ${t("financial.word.acres")}` : t("financial.notStated")}</dd></div>
                    <div className="loan-fact"><dt>{t("financial.crops")}</dt><dd>{loan.applicant.cropTypes.length ? loan.applicant.cropTypes.join(', ') : t("financial.notStated")}</dd></div>
                    <div className="loan-fact"><dt>{t("financial.deliveredOrders")}</dt><dd>{loan.applicant.deliveredOrders}</dd></div>
                    <div className="loan-fact"><dt>{t("financial.revenueFromDeliveredOrders")}</dt><dd>{money(loan.applicant.deliveredRevenue, language)}</dd></div>
                  </dl>
                </section>
              ) : null}

              <section className="card">
                <h2 className="card-title">{t("financial.documents")}</h2>
                {loan.documents?.length ? (
                  <>
                    <ul className="loan-docs">
                      {loan.documents.map((doc) => (
                        <li key={doc.index}>
                          <a href={resolveApiUrl(doc.url)} target="_blank" rel="noopener noreferrer">
                            <FileText className="w-4 h-4" aria-hidden="true" />
                            <span>{t("financial.word.Document")} {doc.index + 1}</span>
                            <ExternalLink className="w-4 h-4 loan-doc-ext" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                    <p className="text-muted text-sm">{t("financial.linksExpireAfterAbout10Minutes")}</p>
                  </>
                ) : (
                  <p className="text-muted">{t("financial.noDocumentsWereAttached")}</p>
                )}
              </section>

              {loan.repaymentSchedule.length ? (
                <section className="card">
                  <h2 className="card-title">{t("financial.repayment")}</h2>
                  <p className="text-muted">
                    {t("financial.word.Repaid")} {money(repaid, language)} {t("financial.word.of")} {money(loan.amount, language)}
                  </p>
                  <ul className="loan-schedule">
                    {loan.repaymentSchedule.map((i) => (
                      <li key={i.index}>
                        {i.isPaid ? (
                          <CheckCircle2 className="w-4 h-4 text-success" aria-hidden="true" />
                        ) : (
                          <Circle className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>
                          {t("financial.word.Instalment")} {i.index + 1}: {money(i.amount, language)} ·{' '}
                          {i.isPaid && i.paidAt ? `${t("financial.word.paid")} ${shortDate(i.paidAt, language)}` : `${t("financial.word.due")} ${shortDate(i.dueDate, language)}`}
                        </span>
                        {!i.isPaid && loan.status === 'approved' ? (
                          <button
                            type="button"
                            className="btn btn-outline"
                            disabled={busy}
                            onClick={() => run(async () => {
                              const updated = await loans.markInstalmentPaid(loan.id, i.index)
                              trackLoanInstalmentPaid({ loanId: loan.id, instalmentIndex: i.index })
                              return updated
                            })}
                          >
                            {t("financial.markPaid")}
                          </button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
              </div>
              {loan.credit ? (
                <aside className="loan-detail-aside">
                  <CreditAssessmentCard credit={loan.credit} />
                </aside>
              ) : null}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
