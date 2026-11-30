import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCreator } from '../lib/creatorStore';
import Icon from '../components/Icon';
import { useApp } from '../lib/store';
import { ThemeSwitch } from '../lib/theme';
import { IS_SANDBOX, storage } from '../lib/api';
import { displayName } from '../lib/utils';
import MyBookings, { useMyBookings } from './MyBookings';
import Saved from './Saved';
import { Help } from './Info';

const PREFS_KEY = 'beeoak.web.prefs';

export default function Profile() {
  const { user, saveProfile, notify, setSignOutAsk } = useApp();
  const bookings = useMyBookings();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'details';
  const setTab = (t) => setParams(t === 'details' ? {} : { tab: t }, { replace: true });
  const [form, setForm] = useState({ firstName: user.firstName || '', lastName: user.lastName || '', city: user.city || '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [prefs, setPrefs] = useState(() => storage.get(PREFS_KEY, { reminders: true, offers: false, whatsapp: true }));
  const dirty = form.firstName !== (user.firstName || '') || form.lastName !== (user.lastName || '') || form.city !== (user.city || '');

  const save = async (e) => {
    e.preventDefault();
    setErr('');
    if (form.firstName.trim().length < 2) { setErr('Enter a valid first name'); return; }
    setBusy(true);
    try { await saveProfile({ ...form, firstName: form.firstName.trim(), lastName: form.lastName.trim(), city: form.city.trim() }); notify('Profile updated'); } catch (ex) { setErr(ex.message); }
    setBusy(false);
  };
  const togglePref = (k) => { const n = { ...prefs, [k]: !prefs[k] }; setPrefs(n); storage.set(PREFS_KEY, n); };

  const MENU = [['details', 'user', 'Profile'], ['bookings', 'ticket', 'My bookings'], ['saved', 'heart', 'Saved events'], ['prefs', 'bell', 'Notifications'], ['security', 'lock', 'Privacy & security'], ['creator', 'spark', 'Creator mode'], ['help', 'help', 'Help centre']];
  return (
    <div className="wrap ac">
      <div className="ac-grid">
        <aside className="ac-side">
          <div className="ac-side-h"><b>My Account</b></div>
          <nav>
            {MENU.map(([k, ic, label, to]) => (to
              ? <Link key={k} to={to}><Icon name={ic} size={20} /><span>{label}</span>{k === 'bookings' && bookings && <em>{bookings.length}</em>}</Link>
              : <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Icon name={ic} size={20} /><span>{label}</span>{k === 'bookings' && bookings ? <em>{bookings.length}</em> : tab === k && <Icon name="chevR" size={16} />}</button>))}
          </nav>
          <button type="button" className="ac-out" onClick={() => setSignOutAsk(true)}><Icon name="logout" size={20} /> Sign out</button>
        </aside>
        <div>
          {tab === 'details' && (
            <form className="ac-main" onSubmit={save} key="details">
              <div className="ac-hero">
                <div><h1>{displayName(user)}</h1><p>{user.city ? `${user.city} · ` : ''}{bookings ? `${bookings.length} booking${bookings.length === 1 ? '' : 's'}` : 'BEE-OAK member'}</p></div>
              </div>
              <h2 className="ac-h">Account details</h2>
              <div className="ac-row">
                <div className="ac-f"><label>Mobile number</label><div className="ac-ro">{user.phone ? `+91 - ${user.phone}` : 'Not added'}{user.phone && <Icon name="check" size={17} />}</div></div>
                <div className="ac-f"><label>Email address</label><div className="ac-ro">{user.email || '—'}{user.email && <Icon name="check" size={17} />}</div></div>
              </div>
              <h2 className="ac-h">Personal details</h2>
              <div className="ac-row">
                <div className="ac-f"><label htmlFor="p-fn">First name <i>*</i></label><input id="p-fn" className="input" placeholder="Enter first name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
                <div className="ac-f"><label htmlFor="p-ln">Last name</label><input id="p-ln" className="input" placeholder="Enter last name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
                <div className="ac-f"><label htmlFor="p-city">City</label><input id="p-city" className="input" placeholder="Your city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
              </div>
              {err && <div className="alert err" style={{ marginTop: 18 }}><Icon name="info" />{err}</div>}
              <div className="ac-actions">
                <button className="btn btn-primary" disabled={!dirty || busy}>{busy ? <span className="spinner" /> : null} Save changes</button>
                {dirty && <button type="button" className="btn btn-ghost" onClick={() => setForm({ firstName: user.firstName || '', lastName: user.lastName || '', city: user.city || '' })}>Discard</button>}
              </div>
              <p className="ac-note"><Icon name="info" size={16} /> Your name appears on your tickets. Email and mobile are verified and can be changed from the BEE-OAK app or by contacting support.</p>
            </form>
          )}
          {tab === 'prefs' && (
            <div className="panel ac-main" key="prefs">
              <div className="pref"><div><b>Appearance</b><small>Choose light or dark</small></div><ThemeSwitch /></div>
              <h3 style={{ marginTop: 22 }}>Notifications</h3>
              {[['reminders', 'Event reminders', 'A reminder 24 hours and 2 hours before your event'], ['whatsapp', 'Ticket on WhatsApp', 'Receive your QR ticket on WhatsApp after booking'], ['offers', 'Offers & new events', 'Occasional picks from your city']].map(([k, t, s]) => (
                <div key={k} className="pref"><div><b>{t}</b><small>{s}</small></div><button className={`toggle${prefs[k] ? ' on' : ''}`} onClick={() => togglePref(k)} aria-pressed={prefs[k]} aria-label={t} /></div>
              ))}
            </div>
          )}
          {tab === 'bookings' && <div className="ac-main ac-embed" key="bookings"><h2 className="ac-title">My bookings</h2><MyBookings /></div>}
          {tab === 'saved' && <div className="ac-main ac-embed" key="saved"><h2 className="ac-title">Saved events</h2><Saved /></div>}
          {tab === 'help' && <div className="ac-main ac-embed" key="help"><h2 className="ac-title">Help centre</h2><Help /></div>}
          {tab === 'creator' && <div className="ac-main ac-embed" key="creator"><CreatorTab /></div>}
          {tab === 'security' && (
            <div className="panel ac-main" key="security">
              <h3>Security</h3>
              <div className="pref"><div><b>Password</b><small>Reset your password using a secure email link</small></div><Link to="/login?mode=forgot" className="btn btn-ghost btn-sm">Reset password</Link></div>
              <div className="pref"><div><b>Signed-in session</b><small>{IS_SANDBOX && String(user.id).startsWith('SBX') ? 'Sandbox account stored in this browser' : 'Secure 30-day session token'}</small></div><button className="btn btn-ghost btn-sm" onClick={() => setSignOutAsk(true)}>Sign out</button></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CreatorTab() {
  const { creator, logout } = useCreator();
  const { notify } = useApp();
  if (!creator) return (
    <div className="panel creator-tab">
      <div className="creator-hero">
        <span className="eyebrow">Creator mode</span>
        <h2>Host events on BEE-OAK</h2>
        <p>Switch to creator mode to publish events, sell tiered tickets, track revenue, add staff and scan tickets at the gate — the same tools as the BEE-OAK creator app.</p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 22 }}>
          <Link to="/creator" className="btn btn-gold btn-lg">Switch to creator mode <Icon name="arrowR" size={16} /></Link>
          <Link to="/creator?mode=apply" className="btn btn-lg" style={{ color: '#fff', border: '1px solid rgba(255,255,255,.3)' }}>Apply for creator access</Link>
        </div>
      </div>
      <div className="creator-feats">
        {[['edit', 'Publish events', 'Banner, details, venue, tiers — live in six steps'], ['card', 'Revenue & payouts', 'Protected by your 4-digit finance PIN'], ['qr', 'QR check-in', 'Scan tickets with your laptop camera'], ['users', 'Staff', 'Gates, roles and ticket allocations']].map(([i, t, d]) => (
          <div key={t}><span className="ic"><Icon name={i} /></span><b>{t}</b><small>{d}</small></div>
        ))}
      </div>
    </div>
  );
  return (
    <div className="panel">
      <h3>Creator mode</h3>
      <div className="pref"><div><b>{creator.name}</b><small>{creator.email} · {creator.category || 'Creator'} · KYC {creator.kycStatus || 'Approved'}</small></div><span className="status up">Active</span></div>
      <div className="pref"><div><b>Creator dashboard</b><small>Events, revenue, staff and QR scanner</small></div><Link to="/creator" className="btn btn-primary btn-sm">Open dashboard</Link></div>
      <div className="pref"><div><b>Publish a new event</b><small>Six-step wizard, same as the app</small></div><Link to="/creator/create" className="btn btn-ghost btn-sm">Create event</Link></div>
      <div className="pref"><div><b>Exit creator mode</b><small>Signs out of your creator account on this browser</small></div><button className="btn btn-ghost btn-sm" onClick={() => { logout(); notify('Signed out of creator mode'); }}>Exit creator mode</button></div>
    </div>
  );
}
