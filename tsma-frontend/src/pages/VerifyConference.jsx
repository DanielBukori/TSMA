import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import apiClient from '../api/client.js'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const FINANCE_ROLES = new Set(['accountant', 'board_admin', 'super_admin'])

function Field({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-black/10 py-2.5 last:border-0">
      <span className="text-xs text-ink-muted">{label}</span>
      <span className="text-right text-sm font-bold text-ink">{value || '—'}</span>
    </div>
  )
}

export default function VerifyConference() {
  const { code } = useParams()
  const { i18n } = useTranslation()
  const { user, isAuthenticated, hasEditorMfa } = useAuth()
  const isSw = i18n.language?.startsWith('sw')
  const isFinanceStaff =
    isAuthenticated &&
    hasEditorMfa &&
    (FINANCE_ROLES.has(user?.role) || user?.is_superuser === true)
  const [state, setState] = useState({ status: 'loading', data: null })
  const [manualId, setManualId] = useState('')
  const [checkingIn, setCheckingIn] = useState(false)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading', data: null })
    setNotice(null)
    apiClient
      .get(`/conferences/verify/${code}/`)
      .then((res) => {
        if (!cancelled) setState({ status: 'ok', data: res.data })
      })
      .catch((error) => {
        if (!cancelled) {
          setState({
            status: error.response?.status === 404 ? 'notfound' : 'error',
            data: null,
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [code])

  async function handleCheckIn(event) {
    event.preventDefault()
    setCheckingIn(true)
    setNotice(null)
    try {
      const response = await apiClient.post('/conferences/check-in/', {
        verification_code: code,
        manual_id: manualId.trim(),
      })
      setState((current) => ({
        ...current,
        data: { ...current.data, ...response.data.attendee, valid: true },
      }))
      setManualId(response.data.attendee.manual_id || '')
      setNotice({ ok: true, text: response.data.reason })
    } catch (error) {
      const attendee = error.response?.data?.attendee
      if (attendee) {
        setState((current) => ({
          ...current,
          data: { ...current.data, ...attendee },
        }))
      }
      setNotice({
        ok: false,
        text:
          error.response?.data?.reason ||
          error.response?.data?.detail ||
          (isSw ? 'Check-in imeshindikana. Jaribu tena.' : 'Check-in failed. Please try again.'),
      })
    } finally {
      setCheckingIn(false)
    }
  }

  const { status, data } = state
  const isValid = data?.valid === true
  const checkedInAt = data?.checked_in_at
    ? new Date(data.checked_in_at).toLocaleString(isSw ? 'sw-TZ' : 'en-GB')
    : null
  const statusText = !isValid
    ? data?.batch_status === 'cancelled'
      ? isSw ? 'Usajili huu umefutwa.' : 'This registration was cancelled.'
      : isSw ? 'Malipo hayajathibitishwa; kuingia hakuruhusiwi.' : 'Payment is not confirmed; entry is not allowed.'
    : data.checked_in
      ? isSw ? `Tiketi halali, lakini tayari imetumika${checkedInAt ? ` (${checkedInAt})` : ''}.` : `Valid ticket, but already used${checkedInAt ? ` (${checkedInAt})` : ''}.`
      : isSw ? 'Tiketi halali — malipo yamethibitishwa.' : 'Valid ticket — payment confirmed.'
  const statusTone = isValid && !data?.checked_in
    ? 'bg-green/10 border-green/30 text-green'
    : 'bg-terracotta/10 border-terracotta/30 text-terracotta'

  return (
    <section className="min-h-[60vh] bg-cream px-5 py-14">
      <div className="mx-auto max-w-md">
        <h1 className="mb-1 text-center font-serif text-2xl font-black text-navy">
          {isSw ? 'Uthibitisho wa Tiketi ya Mkutano' : 'Conference Ticket Verification'}
        </h1>
        <p className="mb-6 text-center text-xs text-ink-muted">
          Tanzania Sports Management Association (TSMA)
        </p>

        {status === 'loading' && (
          <div className="py-10 text-center">
            <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-gold border-t-transparent" />
            <p className="text-sm text-ink-muted">{isSw ? 'Inathibitisha...' : 'Verifying...'}</p>
          </div>
        )}

        {status === 'notfound' && (
          <div className="rounded-xl border border-terracotta/30 bg-terracotta/10 p-6 text-center">
            <Icon name="close" className="mx-auto mb-2 h-9 w-9 text-terracotta" />
            <p className="text-sm font-bold text-terracotta">
              {isSw
                ? 'Tiketi hii haipo kwenye mfumo wa TSMA. Inaweza kuwa imeghushiwa.'
                : 'This ticket is not in the TSMA system and may be counterfeit.'}
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="rounded-xl border border-terracotta/30 bg-terracotta/10 p-6 text-center">
            <p className="text-sm font-bold text-terracotta">
              {isSw ? 'Imeshindikana kuthibitisha sasa. Jaribu tena baadaye.' : 'Could not verify right now. Please try again later.'}
            </p>
          </div>
        )}

        {status === 'ok' && data && (
          <>
            <div className={`rounded-xl border p-6 ${statusTone}`}>
              <div className="mb-4 text-center">
                <Icon
                  name={isValid && !data.checked_in ? 'check' : 'alert'}
                  className={`mx-auto mb-1 h-9 w-9 ${isValid && !data.checked_in ? 'text-green' : 'text-terracotta'}`}
                />
                <p className="text-base font-extrabold">{statusText}</p>
              </div>
              <div className="rounded-lg bg-white px-4 text-ink">
                <Field label={isSw ? 'Jina la mshiriki' : 'Attendee'} value={data.full_name} />
                <Field label={isSw ? 'Mkutano' : 'Conference'} value={data.conference_title} />
                <Field label={isSw ? 'Aina ya tiketi' : 'Ticket type'} value={data.ticket_type_name} />
                {data.manual_id && (
                  <Field label={isSw ? 'Manual ID' : 'Manual ID'} value={data.manual_id} />
                )}
              </div>
            </div>

            {isFinanceStaff && isValid && !data.checked_in && (
              <form onSubmit={handleCheckIn} className="mt-4 rounded-xl border border-black/10 bg-white p-5">
                <label htmlFor="manual-id" className="mb-1.5 block text-sm font-bold text-navy">
                  {isSw ? 'Namba ya manual ID ya kumpa mshiriki' : 'Manual ID issued to attendee'}
                </label>
                <input
                  id="manual-id"
                  type="text"
                  required
                  maxLength={64}
                  value={manualId}
                  onChange={(event) => setManualId(event.target.value.toUpperCase())}
                  className="w-full rounded-md border border-black/15 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta/40"
                  autoComplete="off"
                />
                <button
                  type="submit"
                  disabled={checkingIn || !manualId.trim()}
                  className="mt-3 w-full rounded-md bg-navy px-4 py-3 text-sm font-extrabold text-white disabled:opacity-60"
                >
                  {checkingIn
                    ? (isSw ? 'Inathibitisha...' : 'Checking in...')
                    : (isSw ? 'Thibitisha na Rekodi Check-in' : 'Verify and Check In')}
                </button>
              </form>
            )}

            {notice && (
              <p
                role={notice.ok ? 'status' : 'alert'}
                className={`mt-3 rounded-lg p-3 text-sm font-semibold ${notice.ok ? 'bg-green/10 text-green' : 'bg-terracotta/10 text-terracotta'}`}
              >
                {notice.text}
              </p>
            )}
          </>
        )}

        <div className="mt-6 text-center">
          <Link to="/" className="border-b-2 border-gold text-sm font-bold text-navy">
            {isSw ? '← Rudi Mwanzo' : '← Back to Home'}
          </Link>
        </div>
      </div>
    </section>
  )
}
