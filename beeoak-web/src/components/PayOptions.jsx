import { useMemo, useState } from 'react';
import Icon from './Icon';
import { fmtINR } from '../lib/utils';

// BEE-OAK checkout: payment methods come from /v2/payments/methods (what is enabled on the PayU
// merchant account, with live bank status). Every option is wired to a real PayU flow.

export const UPI_APPS = [
  { key: 'phonepe', name: 'PhonePe', icon: '/pay/phonepe.svg', color: '#5f259f', pkg: 'com.phonepe.app', ios: 'phonepe://pay' },
  { key: 'gpay', name: 'Google Pay', icon: '/pay/googlepay.svg', color: '#1a73e8', pkg: 'com.google.android.apps.nbu.paisa.user', ios: 'tez://upi/pay' },
  { key: 'paytm', name: 'Paytm', icon: '/pay/paytm.svg', color: '#00baf2', pkg: 'net.one97.paytm', ios: 'paytmmp://pay' },
  { key: 'bhim', name: 'BHIM', icon: null, color: '#f47920', pkg: 'in.org.npci.upiapp', ios: 'upi://pay' },
];

// Official logos, hosted with the site: PayU bank code -> /banks/<IFSC prefix>.gif
const BANK_LOGO = {
  CABB: 'CNRB', SYNDB: 'CNRB', KEGBNB: 'CNRB', KGBNB: 'CNRB', SRSWT: 'SRCB', BOINB: 'BKID', BOICONB: 'BKID', KRVBC: 'KVBL', KRVB: 'KVBL',
  UJJNB: 'UJVN', INOB: 'IOBA', PNBB: 'PUNB', CPNB: 'PUNB', UNIB: 'PUNB', OBCB: 'PUNB', SHIVANB: 'SMCB', PSBNB: 'PSIB', JANANB: 'JSFB',
  '162B': 'KKBK', CSBN: 'CSBK', CBIB: 'CBIN', CUBB: 'CIUB', JSBNB: 'JSBP', IDBB: 'IBKL', IDBICORP: 'IBKL', IDFCNB: 'IDFB', BOMB: 'MAHB',
  ADBB: 'UBIN', CRPB: 'UBIN', UBIB: 'UBIN', CSMSNB: 'COSB', INDB: 'IDIB', ALLB: 'IDIB', AUSFNB: 'AUBL', AUSFCNB: 'AUBL', UCOB: 'UCBA',
  SVCNB: 'SVCB', SOIB: 'SIBL', INIB: 'INDB', KRKB: 'KARB', FEDB: 'FDRL', TMBB: 'TMBL', DCBB: 'DCBL', AIRNB: 'AIRP', DSHB: 'DEUT',
  JAKB: 'JAKA', BANDNB: 'BDBL', YESB: 'YESB', RBLNB: 'RATN', DLSB: 'DLXB',
  // EMI issuers
  SCB: 'SCBL', ESFB: 'ESFB', AXIS: 'UTIB', DBS: 'DBSS', ICICI: 'ICIC', YES: 'YESB', HSBC: 'HSBC', IDFC: 'IDFB', BOB: 'BARB', KOTAK: 'KKBK',
  RBL: 'RATN', CANARA: 'CNRB', FDRL: 'FDRL', IDBI: 'IBKL', AUSF: 'AUBL', HDFC: 'HDFC', SBI: 'SBIN', AMEX: 'AMEX',
};
const POPULAR_NB = ['162B', 'PNBB', 'CABB', 'UBIB', 'IDFCNB', 'INIB', 'YESB', 'BOINB', 'FEDB', 'INDB', 'CBIB', 'BOMB'];
const PROVIDER_LOGO = { PHONEPE: '/pay/phonepe-logo.svg', AMZPAY: '/pay/amazonpay.svg', MOBIKWIK: '/pay/mobikwik.png', LAZYPAY: '/pay/lazypay.svg' };
export const EMI_NAMES = { SCB: 'Standard Chartered', ESFB: 'Equitas SFB', AXIS: 'Axis Bank', DBS: 'DBS Bank', ICICI: 'ICICI Bank', ONEC: 'OneCard', YES: 'Yes Bank', HSBC: 'HSBC', IDFC: 'IDFC FIRST Bank', BOB: 'Bank of Baroda', KOTAK: 'Kotak Mahindra Bank', RBL: 'RBL Bank', CANARA: 'Canara Bank', FDRL: 'Federal Bank', IDBI: 'IDBI Bank', AUSF: 'AU Small Finance Bank', HDFC: 'HDFC Bank', SBI: 'SBI', AMEX: 'American Express' };

const BankGlyph = () => (
  <svg viewBox="0 0 24 24" width="60%" height="60%" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 10l9-6 9 6" /><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" /><path d="M3 20h18" />
  </svg>
);

export function Logo({ code, wide = false, size = 32 }) {
  const src = PROVIDER_LOGO[code] || (BANK_LOGO[code] ? `/banks/${BANK_LOGO[code]}.gif` : null);
  const wordmark = !!PROVIDER_LOGO[code];
  return (
    <span className={`po-logo${wordmark && wide ? ' wide' : ''}`} style={wordmark && wide ? { height: size } : { width: size, height: size }}>
      {src ? <img src={src} alt="" loading="lazy" /> : code === 'TWID' ? <Icon name="gift" size={Math.round(size * 0.55)} /> : <BankGlyph />}
    </span>
  );
}

export function CardNets({ nets = ['visa', 'mastercard', 'rupay'] }) {
  const files = { visa: '/pay/visa.svg', mastercard: '/pay/mastercard.svg', rupay: '/pay/rupay.svg', amex: '/pay/amex.gif' };
  return (
    <span className="po-nets" aria-label={`Accepted: ${nets.join(', ')}`}>
      {nets.filter((n) => files[n]).map((n) => <i key={n} className="po-net"><img src={files[n]} alt={n} /></i>)}
    </span>
  );
}

export const EMI_MIN = 2500;
export function useMethodList(m) {
  return useMemo(() => {
    if (!m) return [];
    const out = [];
    if (m.upi?.intent || m.upi?.collect) out.push({ key: 'upi', label: 'UPI', ic: 'qr', sub: 'Scan QR with PhonePe, Google Pay, Paytm, BHIM' });
    out.push({ key: 'card', label: 'Debit / Credit card', ic: 'card', sub: 'Visa, Mastercard, RuPay' });
    if (m.netbanking?.length) out.push({ key: 'nb', label: 'Net banking', ic: 'globe', sub: `${m.netbanking.length} banks` });
    if (m.wallets?.length) out.push({ key: 'wallet', label: 'Wallets', ic: 'phone', sub: m.wallets.map((w) => w.title).join(', ') });
    if (m.paylater?.length) out.push({ key: 'paylater', label: 'Pay Later', ic: 'clock', sub: m.paylater.map((w) => w.title).join(', ') });
    if (m.emi?.length) out.push({ key: 'emi', label: 'EMI', ic: 'cal', sub: `Card EMI from ${m.emi.length} banks` });
    if (m.rewards?.length) out.push({ key: 'rewards', label: 'Pay by Rewards', ic: 'spark', sub: 'Use your card reward points' });
    return out;
  }, [m]);
}

/* The body for one method (desktop right pane, or the expanded row on phones). */
export function MethodBody({ method, methods, busy, disabled, onPay }) {
  const [q, setQ] = useState('');
  const off = busy || disabled;
  if (method === 'upi') {
    return (
      <div className="po-body">
        <button type="button" className="po-row" disabled={off} onClick={() => onPay({ qr: true })}>
          <span className="po-ic"><Icon name="qr" size={20} /></span>
          <span><b>Scan QR code</b><small>Scan with any UPI app on your phone</small></span>
          <Icon name="chevR" size={16} />
        </button>
      </div>
    );
  }
  if (method === 'card') {
    return (
      <div className="po-body">
        <div className="po-card">
          <CardNets nets={methods?.cards?.networks} />
          <p>Credit and debit cards from all Indian banks. Your card network is detected automatically, and your bank may ask for an OTP.</p>
          <button type="button" className="btn btn-primary po-cta" disabled={off} onClick={() => onPay({ pg: 'CARD' })}><Icon name="lock" size={16} /> Enter card details</button>
          <small className="po-fine">Card details are entered on PayU’s PCI-DSS certified form and are never stored by BEE-OAK.</small>
        </div>
      </div>
    );
  }
  if (method === 'nb') {
    const all = methods?.netbanking || [];
    const popular = POPULAR_NB.map((c) => all.find((b) => b.code === c)).filter(Boolean).slice(0, 6);
    const list = all.filter((b) => !q || b.title.toLowerCase().includes(q.toLowerCase()));
    return (
      <div className="po-body">
        {!q && popular.length > 0 && (
          <>
            <p className="po-label">Popular banks</p>
            <div className="po-popular">
              {popular.map((b) => (
                <button key={b.code} type="button" disabled={off || !b.up} onClick={() => onPay({ pg: 'NB', bankcode: b.code, label: b.title })}>
                  <Logo code={b.code} size={36} /><span>{b.title.replace(/ Bank$/, '')}</span>
                </button>
              ))}
            </div>
          </>
        )}
        <div className="po-search"><Icon name="search" size={16} /><input className="input" placeholder="Search your bank" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="po-list">
          {list.map((b) => (
            <button key={b.code} type="button" disabled={off || !b.up} onClick={() => onPay({ pg: 'NB', bankcode: b.code, label: b.title })}>
              <Logo code={b.code} size={30} /><span>{b.title}{!b.up && <small>Temporarily unavailable</small>}</span><Icon name="chevR" size={15} />
            </button>
          ))}
          {!list.length && <p className="po-empty">No bank matches “{q}”.</p>}
        </div>
      </div>
    );
  }
  if (method === 'wallet' || method === 'paylater' || method === 'rewards') {
    const items = methods?.[method === 'wallet' ? 'wallets' : method] || [];
    const pg = method === 'paylater' ? 'BNPL' : 'CASH';
    return (
      <div className="po-body">
        <div className="po-list">
          {items.map((w) => (
            <button key={w.code} type="button" disabled={off || !w.up} onClick={() => onPay({ pg, bankcode: w.code, label: w.title })}>
              <Logo code={w.code} wide size={34} />
              <span>{w.title}<small>{method === 'paylater' ? 'Buy now, pay later' : method === 'rewards' ? 'Use credit card reward points' : 'Pay from your wallet balance'}{!w.up && ' · temporarily unavailable'}</small></span>
              <Icon name="chevR" size={15} />
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (method === 'emi') {
    const banks = methods?.emi || [];
    return (
      <div className="po-body">
        <p className="po-label">Credit card EMI available from</p>
        <div className="po-emi">
          {banks.slice(0, 12).map((b) => (
            <div key={b.bank}><Logo code={b.bank} size={30} /><span><b>{EMI_NAMES[b.bank] || b.bank}</b><small>{[...new Set(b.plans.map((p) => parseInt(p.title, 10)).filter(Boolean))].sort((x, y) => x - y).join(', ')} months</small></span></div>
          ))}
        </div>
        <button type="button" className="btn btn-primary po-cta" disabled={off} onClick={() => onPay({ pg: 'EMI' })}><Icon name="lock" size={16} /> Choose EMI plan &amp; pay</button>
        <small className="po-fine">Interest and eligibility are set by your bank. Card details are entered on PayU’s PCI-DSS certified form.</small>
      </div>
    );
  }
  return null;
}

/* Payment status sheet: initiating → awaiting → processing → verifying → success / failed / cancelled / expired */
const STAGES = {
  initiating: ['Initiating payment', 'Setting up a secure payment for you…'],
  awaiting: ['Awaiting payment', ''],
  processing: ['Processing payment', 'Taking you to complete the payment securely…'],
  verifying: ['Verifying transaction', 'Confirming your payment with the bank…'],
  success: ['Payment successful', 'Your tickets are confirmed. Opening your ticket…'],
  failed: ['Payment failed', 'No money was taken for this booking. You can try again.'],
  cancelled: ['Payment cancelled', 'You cancelled this payment. Nothing was charged.'],
  expired: ['Payment expired', 'This payment request timed out. If money was debited, it is refunded automatically or your ticket appears in My bookings.'],
};
export function PayStatus({ st, onClose, onCancel, now }) {
  if (!st) return null;
  const [title, text] = STAGES[st.stage] || STAGES.initiating;
  const final = ['success', 'failed', 'cancelled', 'expired'].includes(st.stage);
  const left = st.expiresAt ? Math.max(0, Math.round((st.expiresAt - now) / 1000)) : 0;
  return (
    <div className="modal-scrim po-scrim">
      <div className={`modal po-status s-${st.stage}`} role="dialog" aria-modal="true" aria-label={title}>
        {(st.stage === 'awaiting' || final) && <button type="button" className="qr-x" onClick={st.stage === 'awaiting' ? onCancel : onClose} aria-label="Close"><Icon name="x" size={20} /></button>}
        {st.stage === 'awaiting' && st.qr ? (
          <>
            <h2>Scan &amp; pay {fmtINR(st.amount)}</h2>
            <p>Open any UPI app on your phone and scan this code.</p>
            <span className="qr-pay-box"><img src={st.qr} alt="UPI payment QR code" /></span>
            <span className="po-apps-row">{['phonepe', 'gpay', 'paytm', 'bhim'].map((k) => <i key={k} className="po-applogo"><img src={`/pay/${k}-logo.svg`} alt={k} /></i>)}</span>
          </>
        ) : st.stage === 'awaiting' ? (
          <>
            <span className="po-anim" />
            <h2>{st.vpa ? 'Approve in your UPI app' : `Complete the payment in ${st.app || 'your UPI app'}`}</h2>
            <p>{st.vpa ? <>We sent a request for {fmtINR(st.amount)} to <b>{st.vpa}</b>. Open your UPI app and enter your UPI PIN.</> : <>Approve {fmtINR(st.amount)} in {st.app || 'your UPI app'}, then come back here.</>}</p>
          </>
        ) : (
          <>
            <span className={`po-anim${final ? ' done' : ''}`}>
              {final ? <Icon name={st.stage === 'success' ? 'check' : st.stage === 'expired' ? 'clock' : 'x'} size={34} /> : null}
            </span>
            <h2>{title}</h2>
            <p>{st.message || (st.stage === 'processing' && st.label ? `Taking you to ${st.label} to complete the payment…` : text)}</p>
          </>
        )}
        {st.stage === 'awaiting' && (
          <span className="po-wait">Waiting for payment{st.expiresAt ? <> · expires in <b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b></> : '…'}</span>
        )}
        {final && st.stage !== 'success' && <button type="button" className="btn btn-primary po-cta" onClick={onClose}>Try again</button>}
      </div>
    </div>
  );
}
