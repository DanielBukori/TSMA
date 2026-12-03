import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import apiClient from '../api/client.js'
import GatewaySelect from '../components/GatewaySelect.jsx'
import ManualPaymentCard from '../components/ManualPaymentCard.jsx'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function ConferenceDetail() {
  const { slug } = useParams()
  const { i18n } = useTranslation()
  const isSw = i18n.language?.startsWith('sw')

  const [conference, setConference] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    apiClient
      .get(`/conferences/${slug}/`)
      .then((res) => {
        if (!cancelled) setConference(res.data)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  if (loading) {
    return <div className="py-24 text-center text-ink-muted text-sm">
      {isSw ? 'Inapakia...' : 'Loading...'}
    </div>
  }

  if (!conference) {
    return <div className="py-24 text-center text-ink-muted text-sm">
      {isSw ? 'Mkutano haukupatikana.' : 'Conference not found.'}
    </div>
  }

  return (
    <>
      {/* ============ HERO ============ */}
      <section className="bg-navy-deep bg-track-lines text-white text-center py-16 md:py-20 px-5">
        <span className="inline-block bg-gold text-navy-deep text-[11px] font-extrabold px-3 py-1.5 rounded-full mb-5">
          {conference.is_past ? (isSw ? 'MKUTANO ULIOPITA' : 'PAST CONFERENCE') : (isSw ? 'USAJILI UNAENDELEA' : 'REGISTRATION OPEN')}
        </span>
        <h1 className="font-serif font-bold text-3xl md:text-5xl max-w-3xl mx-auto">
          {conference.title}
        </h1>
        {conference.theme && <p className="text-gold italic mt-3">“{conference.theme}”</p>}
        <p className="text-white/70 text-sm mt-5">
          {conference.venue_name}, {conference.city} · {conference.start_date} – {conference.end_date}
        </p>
      </section>

      <section data-reveal className="max-w-3xl mx-auto px-5 md:px-8 py-12 text-center">
        <p className="text-ink leading-relaxed">{conference.description}</p>
      </section>

      {/* ============ FULL AGENDA (timeline kwa siku) ============ */}
      {conference.days?.length > 0 && (
        <section data-reveal className="bg-cream py-14 md:py-20">
          <div className="max-w-3xl mx-auto px-5 md:px-8">
            <div className="text-center mb-12">
              <div className="text-terracotta font-extrabold text-xs tracking-widest mb-2">
                {isSw ? 'RATIBA KAMILI' : 'FULL SCHEDULE'}
              </div>
              <h2 className="font-serif font-bold text-2xl md:text-3xl text-navy">
                {isSw ? 'Ajenda ya Mkutano' : 'Conference Agenda'}
              </h2>
              <div className="lane-divider mx-auto mt-4" />
            </div>

            <div className="space-y-10">
              {conference.days.map((day) => (
                <div data-reveal key={day.id}>
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-11 h-11 rounded-full bg-navy text-gold font-serif font-black text-sm flex items-center justify-center shrink-0">
                      {day.day_number}
                    </div>
                    <div>
                      <h3 className="font-serif font-bold text-navy text-lg">
                        {day.title || `${isSw ? 'Siku' : 'Day'} ${day.day_number}`}
                      </h3>
                      <p className="text-xs text-ink-muted">{day.date}</p>
                    </div>
                  </div>

                  <div className="pl-14 space-y-4">
                    {day.sessions?.map((session) => (
                      <div data-reveal key={session.id} className="bg-white border border-black/10 rounded-lg p-4 transition-transform duration-300 hover:-translate-y-1">
                        <div className="flex justify-between items-start gap-3">
                          <div>
                            <h4 className="font-bold text-sm text-navy">{session.title}</h4>
                            {session.speaker_name && (
                              <p className="text-xs text-terracotta font-semibold mt-1">
                                {session.speaker_name}
                                {session.speaker_title && ` — ${session.speaker_title}`}
                              </p>
                            )}
                            {session.description && (
                              <p className="text-xs text-ink-muted mt-1.5">{session.description}</p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-bold text-navy whitespace-nowrap">
                              {session.start_time}–{session.end_time}
                            </div>
                            {session.venue_hall && (
                              <div className="text-[10px] text-ink-muted mt-1">{session.venue_hall}</div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ============ REGISTRATION ============ */}
      {!conference.is_past && (
        <RegistrationSection
          conference={conference}
          isSw={isSw}
          registrationOpen={Boolean(conference.is_registration_still_open)}
        />
      )}
    </>
  )
}

function RegistrationSection({ conference, isSw, registrationOpen }) {
  const { isAuthenticated } = useAuth()
  const [mode, setMode] = useState('self') // self | bulk

  return (
    <section data-reveal id="register" className="max-w-3xl mx-auto px-5 md:px-8 py-14 md:py-20">
      <div className="text-center mb-10">
        <div className="text-terracotta font-extrabold text-xs tracking-widest mb-2">
          {isSw ? 'JISAJILI' : 'REGISTER'}
        </div>
        <h2 className="font-serif font-bold text-2xl md:text-3xl text-navy">
          {isSw ? 'Chagua Tiketi Yako' : 'Choose Your Ticket'}
        </h2>
      </div>

      {!registrationOpen && (
        <div role="status" className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-center text-sm text-amber-900">
          {isSw ? 'Usajili wa mkutano huu umefungwa kwa sasa. Tiketi zimeonyeshwa kwa taarifa tu.' : 'Registration for this conference is currently closed. Tickets are shown for information only.'}
        </div>
      )}

      {/* Tiketi zinaonekana hata kwa wageni; usajili na malipo bado huhitaji akaunti. */}
      {!isAuthenticated && (
        <div className="mb-6">
          <PublicTicketList tickets={conference.ticket_types} isSw={isSw} />
          {registrationOpen && (
            <div className="text-center border border-dashed border-black/20 rounded-xl p-6 mt-5">
              <p className="text-sm text-ink-muted mb-4">
                {isSw ? 'Chagua tiketi kisha ingia au fungua akaunti ili kuendelea na usajili na malipo.' : 'Review the tickets, then sign in or create an account to register and pay.'}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <a href={`/login?next=${encodeURIComponent(`/conferences/${conference.slug}#register`)}`} className="inline-block bg-gold text-navy-deep font-extrabold text-sm px-7 py-3.5 rounded-md">
                  {isSw ? 'Ingia →' : 'Sign In →'}
                </a>
                <a href={`/register?next=${encodeURIComponent(`/conferences/${conference.slug}#register`)}`} className="inline-block border border-navy text-navy font-extrabold text-sm px-7 py-3.5 rounded-md">
                  {isSw ? 'Fungua Akaunti' : 'Create Account'}
                </a>
              </div>
            </div>
          )}
        </div>
      )}

          {isAuthenticated && registrationOpen ? (
      <>
        <div className="flex justify-center gap-2 mb-8">
          <ModeButton active={mode === 'self'} onClick={() => setMode('self')}>
            <Icon name="users" className="w-4 h-4" /> {isSw ? 'Mimi Mwenyewe' : 'Myself'}
          </ModeButton>

          <ModeButton active={mode === 'bulk'} onClick={() => setMode('bulk')}>
            {isSw ? 'Taasisi (Wengi)' : 'Organization (Bulk)'}
          </ModeButton>
        </div>

        {mode === 'self' ? (
          <SelfRegistrationForm conference={conference} isSw={isSw} />
        ) : (
          <BulkRegistrationForm conference={conference} isSw={isSw} />
        )}
      </>
    ) : (
      isAuthenticated && (
        <PublicTicketList
          tickets={conference.ticket_types}
          isSw={isSw}
        />
      )
    )}
    </section>
    )
    }

function PublicTicketList({ tickets, isSw }) {
  const availableTickets = (Array.isArray(tickets) ? tickets : []).filter(
    (ticket) => ticket && ticket.is_available !== false,
  )
  if (!availableTickets.length) {
    return (
      <div className="rounded-lg border border-dashed border-black/20 bg-cream/60 p-5 text-center text-sm text-ink-muted" role="status">
        {isSw ? 'Hakuna tiketi zilizowekwa au zinazopatikana kwa sasa. Tafadhali wasiliana na TSMA.' : 'No tickets have been configured or are currently available. Please contact TSMA.'}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {availableTickets.map((ticket) => {
        const name = String(ticket.name || '')
        const desc = String(ticket.description || '')
        const lower = `${name} ${desc}`.toLowerCase()
        const member = /member|mwanachama/.test(lower)
        const nonMember = /non.?member|not.?member|asiye mwanachama|wasio wanachama/.test(lower)
        const bulk = /bulk|group|corporate|institution|taasisi|kikundi/.test(lower)
        const label = bulk
          ? (isSw ? 'Usajili wa Kikundi' : 'Group / Bulk')
          : member && !nonMember
            ? (isSw ? 'Mwanachama wa TSMA' : 'TSMA Member')
            : nonMember
              ? (isSw ? 'Asiye Mwanachama' : 'Non-member')
              : (isSw ? 'Tiketi ya Mkutano' : 'Conference ticket')
        return (
          <article key={ticket.id} className="rounded-xl border border-black/10 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-full bg-cream px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-navy">{label}</span>
                <h3 className="mt-3 font-serif text-lg font-bold text-navy">{ticket.name}</h3>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-serif text-xl font-bold text-green">{Number(ticket.price || 0).toLocaleString()}</div>
                <div className="text-xs text-ink-muted">{ticket.currency || 'TZS'}</div>
              </div>
            </div>
            {ticket.description && <p className="mt-3 text-sm leading-relaxed text-ink-muted">{ticket.description}</p>}
          </article>
        )
      })}
    </div>
  )
}

function ModeButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`text-sm font-bold px-5 py-2.5 rounded-full border transition-colors ${
        active ? 'bg-navy text-white border-navy' : 'border-black/15 text-ink'
      }`}
    >
      {children}
    </button>
  )
}

function TicketPicker({ tickets, selectedId, onSelect, isSw }) {
  const availableTickets = (Array.isArray(tickets) ? tickets : []).filter((ticket) => ticket && ticket.is_available !== false)
  if (availableTickets.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-black/20 bg-cream/60 p-5 text-center text-sm text-ink-muted" role="status">
        {isSw ? 'Hakuna tiketi zinazopatikana kwa sasa. Tafadhali wasiliana na TSMA au jaribu tena baadaye.' : 'No tickets are currently available. Please contact TSMA or try again later.'}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {availableTickets.map((ticket) => (
        <button
          key={ticket.id}
          type="button"
          onClick={() => onSelect(ticket.id)}
          aria-pressed={selectedId === ticket.id}
          className={`text-left border rounded-lg p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${
            String(selectedId) === String(ticket.id) ? 'border-gold ring-2 ring-gold/30 bg-cream/40' : 'border-black/10 bg-white'
          }`}
        >
          <div className="text-xs font-extrabold text-navy uppercase">{ticket.name}</div>
          <div className="font-serif font-bold text-green text-lg mt-1.5">
            {Number(ticket.price || 0).toLocaleString()}{' '}
            <span className="text-xs font-sans font-normal text-ink-muted">{ticket.currency || 'TZS'}</span>
          </div>
        </button>
      ))}
    </div>
  )
}

function PaymentStatusBlock({ status, message, reference, isSw, manual, receiptUrls = [], receiptError }) {
  if (status === 'waiting' && manual?.bank_details) {
    return (
      <div className="border border-black/10 rounded-xl p-6 bg-white">
        <ManualPaymentCard
          isSw={isSw}
          bankDetails={manual.bank_details}
          reference={reference}
          expiresAt={manual.expires_at}
          deadlineHours={manual.confirm_deadline_hours || 24}
        />
      </div>
    )
  }
  if (status === 'waiting') {
    return (
      <div className="text-center border border-black/10 rounded-xl p-6 bg-cream">
        <div className="w-10 h-10 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm font-semibold">{message}</p>
        <p className="text-xs text-ink-muted mt-2">Ref: {reference}</p>
      </div>
    )
  }
  if (status === 'success') {
    return (
      <div className="text-center border border-green/30 bg-green/10 rounded-xl p-6">
        <div className="text-3xl mb-2"><Icon name="check" className="w-8 h-8 text-green" /></div>
        <p className="text-sm font-semibold">{message}</p>
        {receiptUrls.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {receiptUrls.map((url, index) => (
              <a
                key={`${url}-${index}`}
                href={url}
                download={`tsma-conference-ticket-${index + 1}.png`}
                className="rounded-md bg-navy px-4 py-2.5 text-xs font-extrabold text-white"
              >
                {receiptUrls.length > 1
                  ? `${isSw ? 'Pakua Tiketi' : 'Download Ticket'} ${index + 1}`
                  : (isSw ? 'Pakua Tiketi ya QR' : 'Download QR Ticket')}
              </a>
            ))}
          </div>
        )}
        {receiptError && <p className="mt-3 text-xs text-ink-muted">{receiptError}</p>}
      </div>
    )
  }
  if (status === 'error') {
    return (
      <div className="text-center border border-terracotta/30 bg-terracotta/10 rounded-xl p-6">
        <p className="text-sm font-semibold text-terracotta">{message}</p>
      </div>
    )
  }
  return null
}

function usePaymentPolling() {
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('')
  const [reference, setReference] = useState(null)
  const [manual, setManual] = useState(null)
  const [receiptUrls, setReceiptUrls] = useState([])
  const [receiptError, setReceiptError] = useState('')
  const pollRef = useRef(null)

  useEffect(() => () => clearInterval(pollRef.current), [])

  function startPolling(ref, isSw, payment, batchId) {
    setReference(ref)
    setManual(payment?.bank_details ? payment : null)
    pollRef.current = setInterval(async () => {
      try {
        const res = await apiClient.get(`/payments/status/${ref}/`)
        if (res.data.status === 'success') {
          clearInterval(pollRef.current)
          setStatus('success')
          setMessage(isSw ? 'Malipo yamekamilika! Umesajiliwa.' : 'Payment complete! You are registered.')
          try {
            const registrations = await apiClient.get('/conferences/my-registrations/')
            const batches = registrations.data?.results || registrations.data
            const batch = Array.isArray(batches)
              ? batches.find((item) => String(item.id) === String(batchId))
              : null
            const urls = (batch?.attendees || [])
              .map((attendee) => attendee.e_receipt_image)
              .filter(Boolean)
            setReceiptUrls(urls)
            setReceiptError(
              urls.length
                ? ''
                : isSw
                  ? 'Malipo yamekamilika, lakini QR bado inatengenezwa. Angalia Dashibodi Yangu baada ya muda mfupi.'
                  : 'Payment completed, but the QR ticket is still being prepared. Check My Dashboard shortly.',
            )
          } catch {
            setReceiptError(
              isSw
                ? 'Malipo yamekamilika, lakini risiti haikupatikana sasa. Tafadhali angalia Dashibodi Yangu.'
                : 'Payment completed, but the receipt could not be loaded. Please check My Dashboard.',
            )
          }
        } else if (res.data.status === 'failed') {
          clearInterval(pollRef.current)
          setStatus('error')
          setMessage(isSw ? 'Malipo yameshindikana.' : 'Payment failed.')
        } else if (res.data.status === 'expired') {
          clearInterval(pollRef.current)
          setStatus('error')
          setMessage(
            isSw
              ? 'Muda wa kuthibitisha malipo umeisha bila uthibitisho kufika. Wasiliana na TSMA (WhatsApp) kama tayari ulilipa.'
              : 'The confirmation window closed without a confirmation reaching us. Contact TSMA (WhatsApp) if you already paid.',
          )
        }
      } catch {
        // endelea kusubiri
      }
    }, 5000)
  }

  return {
    status,
    setStatus,
    message,
    setMessage,
    reference,
    manual,
    receiptUrls,
    receiptError,
    setReceiptUrls,
    setReceiptError,
    startPolling,
  }
}

function SelfRegistrationForm({ conference, isSw }) {
  const [ticketId, setTicketId] = useState(null)
  const [phone, setPhone] = useState('')
  const [gateway, setGateway] = useState(null)
  const [method, setMethod] = useState('mobile_money')
  const {
    status,
    setStatus,
    message,
    setMessage,
    reference,
    manual,
    receiptUrls,
    receiptError,
    setReceiptUrls,
    setReceiptError,
    startPolling,
  } = usePaymentPolling()

  async function handleSubmit(e) {
    e.preventDefault()
    if (!ticketId) return
    setStatus('submitting')
    try {
      const res = await apiClient.post(`/conferences/${conference.slug}/register/`, {
        ticket_type_id: ticketId,
        phone_number: phone,
        gateway: gateway?.code,
        payment_method: gateway?.code === 'manual' ? 'bank_transfer' : method,
      })
      const batch = res.data.batch || res.data
      if (res.data.payment) {
        setMessage(res.data.payment.instructions)
        setStatus('waiting')
        startPolling(res.data.payment.internal_reference, isSw, res.data.payment, batch.id)
      } else {
        const urls = (batch.attendees || []).map((attendee) => attendee.e_receipt_image).filter(Boolean)
        setReceiptUrls(urls)
        setReceiptError(urls.length ? '' : (isSw ? 'Malipo yamekamilika, lakini risiti bado haijapatikana. Angalia Dashibodi Yangu.' : 'Payment completed, but the receipt is not available yet. Check My Dashboard.'))
        setStatus('success')
        setMessage(isSw ? 'Umesajiliwa kwa mafanikio!' : 'Registered successfully!')
      }
    } catch (err) {
      setStatus('error')
      setMessage(err.response?.data?.detail || (isSw ? 'Imeshindikana.' : 'Something went wrong.'))
    }
  }

  if (status === 'waiting' || status === 'success' || status === 'error') {
    return <PaymentStatusBlock status={status} message={message} reference={reference} isSw={isSw} manual={manual} receiptUrls={receiptUrls} receiptError={receiptError} />
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <TicketPicker tickets={conference.ticket_types} selectedId={ticketId} onSelect={setTicketId} isSw={isSw} />

      {ticketId && (
        <>
          <GatewaySelect value={gateway} onChange={setGateway} isSw={isSw} />

          {(!gateway || gateway.requires_phone) && (
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                {isSw ? 'Namba ya Simu (Malipo)' : 'Phone Number (Payment)'}
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+255712345678"
                className="w-full border border-black/15 rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta/40"
              />
            </div>
          )}
          <div className={`grid grid-cols-2 gap-2 ${gateway?.code === 'manual' ? 'hidden' : ''}`}>
            <button type="button" onClick={() => setMethod('mobile_money')} className={`text-sm font-bold py-2.5 rounded-md border ${method === 'mobile_money' ? 'bg-navy text-white border-navy' : 'border-black/15'}`}>
              <Icon name="phone" className="w-4 h-4" /> {isSw ? 'M-Pesa/Simu' : 'Mobile Money'}
            </button>
            <button type="button" onClick={() => setMethod('card')} className={`text-sm font-bold py-2.5 rounded-md border ${method === 'card' ? 'bg-navy text-white border-navy' : 'border-black/15'}`}>
              <Icon name="card" className="w-4 h-4" /> {isSw ? 'Kadi' : 'Card'}
            </button>
          </div>
          <button type="submit" disabled={status === 'submitting' || !gateway} className="w-full bg-gold hover:bg-gold-dark text-navy-deep font-extrabold text-sm py-3.5 rounded-md disabled:opacity-60">
            {status === 'submitting' ? (isSw ? 'Inatuma...' : 'Submitting...') : isSw ? 'Jisajili na Lipia' : 'Register & Pay'}
          </button>
        </>
      )}
    </form>
  )
}

function BulkRegistrationForm({ conference, isSw }) {
  const [orgName, setOrgName] = useState('')
  const [phone, setPhone] = useState('')
  const [gateway, setGateway] = useState(null)
  const [method, setMethod] = useState('mobile_money')
  const [attendees, setAttendees] = useState([{ full_name: '', email: '', ticket_type_id: null }])
  const [formError, setFormError] = useState('')
  const {
    status,
    setStatus,
    message,
    setMessage,
    reference,
    manual,
    receiptUrls,
    receiptError,
    setReceiptUrls,
    setReceiptError,
    startPolling,
  } = usePaymentPolling()

  function updateAttendee(index, field, value) {
    setFormError('')
    setAttendees((prev) => prev.map((a, i) => (i === index ? { ...a, [field]: value } : a)))
  }
  function addAttendee() {
    setAttendees((prev) => [...prev, { full_name: '', email: '', ticket_type_id: null }])
  }
  function removeAttendee(index) {
    setAttendees((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!attendees.length || attendees.some((attendee) => !attendee.ticket_type_id)) {
      setFormError(isSw ? 'Chagua tiketi kwa kila mshiriki kabla ya kuendelea.' : 'Please choose a ticket for every attendee before continuing.')
      return
    }
    setFormError('')
    setStatus('submitting')
    try {
      const res = await apiClient.post(`/conferences/${conference.slug}/register-bulk/`, {
        organization_name: orgName,
        phone_number: phone,
        gateway: gateway?.code,
        payment_method: gateway?.code === 'manual' ? 'bank_transfer' : method,
        attendees,
      })
      const batch = res.data.batch || res.data
      if (res.data.payment) {
        setMessage(res.data.payment.instructions)
        setStatus('waiting')
        startPolling(res.data.payment.internal_reference, isSw, res.data.payment, batch.id)
      } else {
        const urls = (batch.attendees || []).map((attendee) => attendee.e_receipt_image).filter(Boolean)
        setReceiptUrls(urls)
        setReceiptError(urls.length ? '' : (isSw ? 'Malipo yamekamilika, lakini risiti bado haijapatikana. Angalia Dashibodi Yangu.' : 'Payment completed, but the receipt is not available yet. Check My Dashboard.'))
        setStatus('success')
        setMessage(isSw ? 'Washiriki wamesajiliwa!' : 'Attendees registered!')
      }
    } catch (err) {
      setStatus('error')
      setMessage(err.response?.data?.detail || (isSw ? 'Imeshindikana.' : 'Something went wrong.'))
    }
  }

  if (status === 'waiting' || status === 'success' || status === 'error') {
    return <PaymentStatusBlock status={status} message={message} reference={reference} isSw={isSw} manual={manual} receiptUrls={receiptUrls} receiptError={receiptError} />
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {formError && <p role="alert" className="rounded-md bg-terracotta/10 p-3 text-sm font-semibold text-terracotta">{formError}</p>}
      <div>
        <label className="block text-xs font-bold text-ink mb-1.5">
          {isSw ? 'Jina la Taasisi' : 'Organization Name'}
        </label>
        <input
          type="text"
          required
          value={orgName}
          onChange={(e) => setOrgName(e.target.value)}
          className="w-full border border-black/15 rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta/40"
        />
      </div>

      <div className="space-y-4">
        {attendees.map((a, i) => (
          <div key={i} className="border border-black/10 rounded-lg p-4 relative">
            {attendees.length > 1 && (
              <button
                type="button"
                onClick={() => removeAttendee(i)}
                aria-label={isSw ? 'Ondoa mshiriki' : 'Remove attendee'}
                className="absolute top-2 right-2 text-ink-muted hover:text-terracotta"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            )}
            <div className="text-xs font-extrabold text-navy mb-2">
              {isSw ? `Mshiriki #${i + 1}` : `Attendee #${i + 1}`}
            </div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <input
                placeholder={isSw ? 'Jina Kamili' : 'Full Name'}
                required
                value={a.full_name}
                onChange={(e) => updateAttendee(i, 'full_name', e.target.value)}
                className="border border-black/15 rounded-md px-3 py-2 text-sm"
              />
              <input
                placeholder="Email"
                type="email"
                required
                value={a.email}
                onChange={(e) => updateAttendee(i, 'email', e.target.value)}
                className="border border-black/15 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <TicketPicker
              tickets={conference.ticket_types}
              selectedId={a.ticket_type_id}
              onSelect={(id) => updateAttendee(i, 'ticket_type_id', id)}
              isSw={isSw}
            />
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addAttendee}
        className="text-sm font-bold text-navy border border-navy/30 rounded-md px-4 py-2.5 w-full"
      >
        + {isSw ? 'Ongeza Mshiriki' : 'Add Attendee'}
      </button>

      <GatewaySelect value={gateway} onChange={setGateway} isSw={isSw} />

      {(!gateway || gateway.requires_phone) && (
        <div>
          <label className="block text-xs font-bold text-ink mb-1.5">
            {isSw ? 'Namba ya Simu (Malipo)' : 'Phone Number (Payment)'}
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+255712345678"
            className="w-full border border-black/15 rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta/40"
          />
        </div>
      )}

      <div className={`grid grid-cols-2 gap-2 ${gateway?.code === 'manual' ? 'hidden' : ''}`}>
        <button type="button" onClick={() => setMethod('mobile_money')} className={`text-sm font-bold py-2.5 rounded-md border ${method === 'mobile_money' ? 'bg-navy text-white border-navy' : 'border-black/15'}`}>
          <Icon name="phone" className="w-4 h-4" /> {isSw ? 'M-Pesa/Simu' : 'Mobile Money'}
        </button>
        <button type="button" onClick={() => setMethod('card')} className={`text-sm font-bold py-2.5 rounded-md border ${method === 'card' ? 'bg-navy text-white border-navy' : 'border-black/15'}`}>
          <Icon name="card" className="w-4 h-4" /> {isSw ? 'Kadi' : 'Card'}
        </button>
      </div>

      <button type="submit" disabled={status === 'submitting' || !gateway} className="w-full bg-gold hover:bg-gold-dark text-navy-deep font-extrabold text-sm py-3.5 rounded-md disabled:opacity-60">
        {status === 'submitting' ? (isSw ? 'Inatuma...' : 'Submitting...') : isSw ? 'Sajili Wote na Lipia' : 'Register All & Pay'}
      </button>
    </form>
  )
}
