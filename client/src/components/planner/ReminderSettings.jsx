import { useEffect, useState } from 'react';
import { apiFetch } from '../../api.js';

export default function ReminderSettings({ initialSettings, smtpConfigured, onSaved }) {
  const [email, setEmail] = useState(initialSettings?.email || '');
  const [enabled, setEnabled] = useState(
    initialSettings ? Boolean(initialSettings.enabled) : true
  );
  const [sendHourIst, setSendHourIst] = useState(initialSettings?.send_hour_ist || 19);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (initialSettings) {
      setEmail(initialSettings.email || '');
      setEnabled(Boolean(initialSettings.enabled));
      setSendHourIst(initialSettings.send_hour_ist || 19);
    }
  }, [initialSettings]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (enabled && (!email.trim() || !email.includes('@'))) {
      setStatusMsg({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }

    setSaving(true);
    setStatusMsg({ type: '', text: '' });
    try {
      const res = await apiFetch('/api/reminders/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          enabled,
          sendHourIst: Number(sendHourIst),
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not save reminder preferences.');
      }

      setStatusMsg({ type: 'success', text: 'Reminder preferences saved.' });
      if (onSaved) onSaved();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.message || 'Could not save reminder preferences.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="pl-panel pl-col-reminder">
      <div className="pl-panel-head">
        <div>
          <h2 className="pl-panel-title">Daily reminder</h2>
          <span className="pl-panel-meta">A gentle nudge to keep you on track.</span>
        </div>
        <span className="pl-ist-badge">IST (Asia/Kolkata)</span>
      </div>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="pl-toggle-row">
          <div>
            <strong style={{ fontSize: '0.875rem' }}>Evening email reminder</strong>
            <p className="d-privacy-note" style={{ margin: '0.15rem 0 0' }}>
              One email per day, only when you have pending tasks.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="Enable evening email reminder"
            className={`pl-switch ${enabled ? 'pl-switch-on' : ''}`}
            onClick={() => setEnabled((v) => !v)}
          >
            <span className="pl-switch-thumb" />
          </button>
        </div>

        <label className="label" htmlFor="reminder-email">
          Email address
        </label>
        <input
          id="reminder-email"
          className="input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          disabled={!enabled || saving}
        />

        <label className="label" htmlFor="reminder-hour">
          Reminder time (IST)
        </label>
        <select
          id="reminder-hour"
          className="input"
          value={sendHourIst}
          onChange={(e) => setSendHourIst(Number(e.target.value))}
          disabled={!enabled || saving}
        >
          <option value={18}>6:00 PM IST</option>
          <option value={19}>7:00 PM IST</option>
          <option value={20}>8:00 PM IST</option>
          <option value={21}>9:00 PM IST</option>
          <option value={22}>10:00 PM IST</option>
        </select>

        {!smtpConfigured && (
          <p className="d-privacy-note">
            Note: SMTP credentials are not configured on the server yet, so emails will not be delivered until configured.
          </p>
        )}

        <div className="viva-actions" style={{ marginTop: '0.35rem' }}>
          <button type="submit" className="d-btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>

        {statusMsg.text && (
          <p
            className={`state-message ${statusMsg.type === 'error' ? 'state-error' : 'state-loading'}`}
            role={statusMsg.type === 'error' ? 'alert' : 'status'}
          >
            {statusMsg.text}
          </p>
        )}
      </form>
    </section>
  );
}
