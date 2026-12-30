import { useState, type FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Notice, Panel } from './ui';

/** Lets the signed-in user change their own password. */
export function PasswordPanel() {
  const { user, changePassword } = useAuth();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form.current) {
      setMessage({ tone: 'warning', text: 'رمز فعلی را وارد کنید' });
      return;
    }
    if (form.next.length < 6) {
      setMessage({ tone: 'warning', text: 'رمز جدید باید حداقل ۶ کاراکتر باشد' });
      return;
    }
    if (form.next !== form.confirm) {
      setMessage({ tone: 'warning', text: 'تکرار رمز جدید با آن یکی نیست' });
      return;
    }
    setBusy(true);
    const error = await changePassword(form.current, form.next);
    setBusy(false);
    if (error) {
      setMessage({ tone: 'warning', text: error });
      return;
    }
    setForm({ current: '', next: '', confirm: '' });
    setMessage({
      tone: 'success',
      text: 'رمز عبور شما عوض شد از این به بعد با رمز جدید وارد شوید',
    });
  }

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" /> امنیت حساب
          </span>
          <h2>تغییر رمز عبور</h2>
          <p>
            رمز فعلی را وارد کنید و رمز تازه‌ای با حداقل ۶ کاراکتر انتخاب کنید
            رمز جدید فقط برای حساب خود شما ذخیره می‌شود
          </p>
        </div>
        {user && (
          <div className="page-head-chips">
            <span className="soft-chip">حساب شما: {user.username}</span>
          </div>
        )}
      </div>

      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      <Panel
        title="رمز عبور من"
        subtitle="رمز جدید را دو بار وارد کنید تا از اشتباه تایپی جلوگیری شود"
        action={
          <span className="panel-icon panel-icon--teal">
            <KeyRound size={19} />
          </span>
        }
      >
        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field field--wide">
            <span className="field-label">رمز فعلی</span>
            <input
              type="password"
              autoComplete="current-password"
              value={form.current}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, current: event.target.value }))
              }
            />
          </label>
          <label className="field">
            <span className="field-label">رمز جدید</span>
            <input
              type="password"
              autoComplete="new-password"
              value={form.next}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, next: event.target.value }))
              }
            />
          </label>
          <label className="field">
            <span className="field-label">تکرار رمز جدید</span>
            <input
              type="password"
              autoComplete="new-password"
              value={form.confirm}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, confirm: event.target.value }))
              }
            />
          </label>
          <div className="field field--wide">
            <button type="submit" className="btn btn--ink" disabled={busy}>
              <KeyRound size={18} />
              {busy ? 'در حال ذخیره…' : 'ذخیرهٔ رمز جدید'}
            </button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
