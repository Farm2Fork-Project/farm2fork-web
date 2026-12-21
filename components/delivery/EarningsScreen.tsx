'use client';
import './delivery.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { deliveryRepository, deliveryError, money as adminMoney, type Earning, type Earnings } from '@/lib/delivery/delivery-repository';
import { formatPakistanDate, formatPkr } from '@/lib/format';
import { useLanguage } from '@/components/LanguageContext';
import { adminRepository, type AdminUser } from '@/lib/admin/admin-repository';
export function EarningsScreen({ admin = false, repository = deliveryRepository }: { admin?: boolean; repository?: typeof deliveryRepository }) {
 const Heading = admin ? 'h2' : 'h1';
 const { language } = useLanguage(); const ur = language === 'ur' && !admin;
 const locale = ur ? 'ur' : 'en';
 const money = admin ? adminMoney : (amount: number) => formatPkr(amount, locale);
 const [driverSearch, setDriverSearch] = useState(''); const [driverRevision, setDriverRevision] = useState(0);
 const [data, setData] = useState<Earnings>(); const [drivers, setDrivers] = useState<AdminUser[]>([]); const [driver, setDriver] = useState(''); const [error, setError] = useState(''); const [success, setSuccess] = useState(''); const [busy, setBusy] = useState(false); const [loading, setLoading] = useState(true); const [selected, setSelected] = useState<string[]>([]); const [reference, setReference] = useState(''); const [reason, setReason] = useState(''); const [paidAt, setPaidAt] = useState(''); const [confirm, setConfirm] = useState(false); const lock = useRef(false); const generation = useRef(0); const requestId = useRef<string>('');
 const refresh = useCallback(async () => { const current = ++generation.current; setLoading(true); setError(''); try { const result = await repository.earnings(admin, driver); if (current === generation.current) setData(result); } catch(e) { if (current === generation.current) setError(deliveryError(e)); } finally { if (current === generation.current) setLoading(false); } }, [repository, admin, driver]);
 const invalidate = useCallback(() => { generation.current++; }, []);
 useEffect(() => { setData(undefined); setSelected([]); setConfirm(false); requestId.current = ''; void refresh(); return invalidate; }, [refresh, invalidate]);
 useEffect(() => { if (!admin) return; let active = true; adminRepository.users({ page: 1, role: 'transporter', search: driverSearch }).then(result => { if (active) setDrivers(result.items); }).catch(e => { if (active) setError(deliveryError(e)); }); return () => { active = false; }; }, [admin, driverSearch, driverRevision]);
 const unpaid = data?.items.filter(item => item.status === 'unpaid' && item.transporterId === driver) ?? []; const amount = unpaid.filter(item => selected.includes(item.id)).reduce((sum,item) => sum + item.amount,0);
 async function payout() { if (lock.current || !driver || !selected.length) return; lock.current = true; setBusy(true); setError(''); setSuccess(''); requestId.current ||= crypto.randomUUID(); try { await repository.payout({ transporterId: driver, earningIds: selected, amount, reference: reference.trim(), reason: reason.trim(), paidAt: new Date(paidAt).toISOString(), requestId: requestId.current }); setSuccess('External payout recorded. No bank transfer was initiated.'); setSelected([]); setConfirm(false); requestId.current = ''; await refresh(); } catch(e) { setError(deliveryError(e)); } finally { lock.current = false; setBusy(false); } }
 return <section className="delivery-panel"><Heading>{admin ? 'Manual payouts' : ur ? 'ڈیلیوری کی آمدنی' : 'Delivery earnings'}</Heading><p>{ur ? 'حساب میں خریدار کی تصدیق سے مکمل ڈیلیوریاں شامل ہیں۔ پہلے کی ڈیلیوریوں کی پڑتال درکار ہے۔' : 'Ledger totals include deliveries completed with buyer confirmation. Earlier deliveries require reconciliation.'}</p><p>{ur ? 'مکمل ڈیلیوری کی مقررہ فیس آمدنی میں شامل ہوتی ہے۔ ادائیگیاں بیرونی منتقلی کا ریکارڈ ہیں۔' : 'Completed deliveries earn their recorded delivery fee. Payouts record money transferred externally.'}</p>{admin && <div><label>Find transporter<input value={driverSearch} onChange={e => setDriverSearch(e.target.value)} disabled={busy} placeholder="Name or email" /></label><button type="button" className="btn btn-outline" onClick={() => setDriverRevision(v => v + 1)} disabled={busy}>Reload transporter options</button><label>Transporter<select disabled={busy} value={driver} onChange={e => { setDriver(e.target.value); setSuccess(''); }}><option value="">All transporters (read only)</option>{drivers.map(item => <option key={item.id} value={item.id}>{item.fullName || item.email}</option>)}</select></label></div>}<button className="btn btn-secondary" disabled={loading || busy} onClick={() => void refresh()}>{ur ? 'آمدنی تازہ کریں' : 'Refresh earnings'}</button>{loading && <p role="status">{ur ? 'آمدنی لوڈ ہو رہی ہے…' : 'Loading earnings…'}</p>}{error && <p role="alert">{success ? 'Payout saved. Current totals could not be refreshed. ' : ''}{error} Use Refresh earnings to retry.</p>}{success && <p role="status">{success}</p>}{data && <><dl className="admin-summary">{(['earned','unpaid','paid'] as const).map(key => <div key={key}><dt>{ur ? ({earned:'کل آمدنی',unpaid:'غیر ادا شدہ',paid:'ادا شدہ'})[key] : key}</dt><dd>{money(data.totals[key])}</dd></div>)}</dl><h2>{ur ? 'ڈیلیوری کا حساب' : 'Delivery ledger'}</h2>{!data.items.length ? <p>{ur ? 'ابھی ڈیلیوری کی آمدنی نہیں۔' : 'No delivery earnings yet.'}</p> : (
   <DeliveryLedger
     items={data.items}
     locale={locale}
     admin={admin}
     canSelect={(item) => item.status === 'unpaid' && driver === item.transporterId}
     selected={selected}
     busy={busy}
     onSelect={(id, checked) => {
       setSelected(current => checked ? [...current, id] : current.filter(item => item !== id));
       setConfirm(false);
       requestId.current = '';
     }}
   />
 )}{admin && driver && <form onSubmit={e => { e.preventDefault(); setConfirm(true); }}><h2>Record external payment</h2><p>Selected unpaid earnings: {money(amount)}</p><label>Transfer reference<input required disabled={busy} value={reference} maxLength={200} onChange={e => { setReference(e.target.value); setConfirm(false); }}/></label><label>Paid at<input type="datetime-local" required disabled={busy} value={paidAt} onChange={e => { setPaidAt(e.target.value); setConfirm(false); }}/></label><label>Reason / payment evidence<textarea required minLength={5} maxLength={500} disabled={busy} value={reason} onChange={e => { setReason(e.target.value); setConfirm(false); }}/></label><button className="btn btn-secondary" disabled={busy || !selected.length}>Review payout</button>{confirm && <div><p>Confirm {money(amount)} was transferred externally to this transporter, covering {selected.length} deliveries.</p><button type="button" className="btn btn-primary" disabled={busy} onClick={() => void payout()}>{busy ? 'Recording…' : 'Confirm payment record'}</button><button type="button" disabled={busy} onClick={() => setConfirm(false)}>Back</button></div>}</form>}<h2>{ur ? 'ادائیگیوں کی تاریخ' : 'Payout history'}</h2>{data.payouts.length ? <ul>{data.payouts.map(item => <li key={item.id}>{money(item.amount)} · {(admin ? new Date(item.paidAt).toLocaleString() : formatPakistanDate(item.paidAt, locale, true))} · {ur ? 'حوالہ' : 'Reference'}: {item.reference} · {item.earningIds.length} {ur ? 'ڈیلیوریاں' : 'deliveries'} {item.reversesPayoutId ? <strong>{ur ? 'ریکارڈ کی تصحیح؛ بینک منتقلی واپس نہیں ہوئی' : 'Record correction; no bank transfer reversed'}</strong> : data.payouts.some(correction => correction.reversesPayoutId === item.id) ? <strong> · {ur ? 'تصحیح درج ہے' : 'Correction recorded below'}</strong> : admin ? <PayoutCorrection payoutId={item.id} repository={repository} onSaved={async () => { setSuccess('Clerical correction recorded. Original payout retained in history.'); await refresh(); }}/> : null}</li>)}</ul> : <p>{ur ? 'ابھی کوئی ادائیگی درج نہیں۔' : 'No payouts recorded.'}</p>}</>}</section>;
}

function DeliveryLedger({
  items, locale, admin, canSelect, selected, busy, onSelect,
}: {
  items: Earning[];
  locale: 'en' | 'ur';
  admin: boolean;
  canSelect: (item: Earning) => boolean;
  selected: string[];
  busy: boolean;
  onSelect: (id: string, checked: boolean) => void;
}) {
  const ur = locale === 'ur';
  const orderLabel = ur ? 'آرڈر' : 'Order';
  const shipmentLabel = ur ? 'ڈیلیوری' : 'Shipment';
  const amountLabel = ur ? 'رقم' : 'Amount';
  const earnedLabel = ur ? 'کمائی کی تاریخ' : 'Earned';
  const statusLabel = ur ? 'حیثیت' : 'Status';
  const statusText = (item: Earning) => admin ? item.status :
    item.status === 'paid' ? (ur ? 'ادا شدہ' : 'Paid') : (ur ? 'غیر ادا شدہ' : 'Unpaid');
  const money = (amount: number) => admin ? adminMoney(amount) : formatPkr(amount, locale);

  return (
    <>
      <div className={admin ? 'earnings-table' : 'earnings-table earnings-table-responsive'}>
        <table className="data-table">
          <thead>
            <tr>
              {admin && <th scope="col">Select</th>}
              <th scope="col">{orderLabel} / {shipmentLabel}</th>
              <th scope="col">{earnedLabel}</th>
              <th scope="col">{amountLabel}</th>
              <th scope="col">{statusLabel}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                {admin && (
                  <td>
                    {canSelect(item) && (
                      <input
                        type="checkbox"
                        aria-label={`Select earning ${item.id}`}
                        disabled={busy}
                        checked={selected.includes(item.id)}
                        onChange={(event) => onSelect(item.id, event.target.checked)}
                      />
                    )}
                  </td>
                )}
                <td><bdi>{item.orderId}</bdi><br /><bdi>{item.shipmentId}</bdi></td>
                <td>{formatPakistanDate(item.earnedAt, locale, true)}</td>
                <td>{money(item.amount)}</td>
                <td>{statusText(item)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!admin && (
        <ul className="earnings-cards" role="list">
          {items.map((item) => (
            <li key={item.id} className="order-card">
              <dl>
                <div><dt>{amountLabel}</dt><dd>{money(item.amount)}</dd></div>
                <div><dt>{statusLabel}</dt><dd>{statusText(item)}</dd></div>
                <div><dt>{earnedLabel}</dt><dd>{formatPakistanDate(item.earnedAt, locale, true)}</dd></div>
              </dl>
              <details>
                <summary>{orderLabel} <bdi>{item.orderId.length > 8 ? `…${item.orderId.slice(-8)}` : item.orderId}</bdi></summary>
                <dl>
                  <div><dt>{orderLabel}</dt><dd><bdi>{item.orderId}</bdi></dd></div>
                  <div><dt>{shipmentLabel}</dt><dd><bdi>{item.shipmentId}</bdi></dd></div>
                </dl>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function PayoutCorrection({payoutId, repository, onSaved}: {payoutId: string; repository: typeof deliveryRepository; onSaved: () => Promise<void>}) {
 const [reason, setReason] = useState(''); const [confirmed, setConfirmed] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const locked = useRef(false); const request = useRef('');
 return <details><summary>Correct a mistaken payment record</summary><form onSubmit={async event => { event.preventDefault(); if (!confirmed || locked.current) return; locked.current = true; setBusy(true); setError(''); request.current ||= crypto.randomUUID(); try { await repository.reversePayout(payoutId, reason.trim(), request.current); await onSaved(); } catch (error) { setError(deliveryError(error)); } finally { locked.current = false; setBusy(false); } }}><p>This preserves the original entry and restores its earnings to unpaid. It does not reverse or recover a bank transfer. Use only for a confirmed clerical entry where money was not transferred.</p><label>Reason for payout correction<textarea required minLength={5} maxLength={500} disabled={busy} value={reason} onChange={event => { setReason(event.target.value); request.current = ''; }}/></label><label><input type="checkbox" checked={confirmed} disabled={busy} required onChange={event => setConfirmed(event.target.checked)}/>I verified that this payment record was mistaken and money was not transferred.</label>{error && <p role="alert">{error}</p>}<button className="btn btn-secondary" disabled={busy || !confirmed || reason.trim().length < 5}>{busy ? 'Recording correction…' : 'Record clerical correction'}</button></form></details>;
}
