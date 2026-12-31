import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, Check, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react'
import { useCms } from './cms'
import { contactTopics } from './domain'
import { Field } from './ui'

export default function Contact({ quote }: { quote: () => void }) {
  const { state: {settings}, demo, remote, submitContact } = useCms()
  const [reference, setReference] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const get = (name: string) => String(data.get(name) || '').trim()
    const details = {
      organization: get('organization'), contact: get('contact'), phone: get('phone'),
      email: get('email'), topic: get('topic'), message: get('message'),
    }
    if (!details.organization || !details.contact || !details.message) {
      setError('Please enter your name, business and message.')
      return
    }
    setBusy(true)
    setError('')
    try { setReference(await submitContact(details)) }
    catch (err) { setError(err instanceof Error && remote ? err.message : 'Unable to save your message. Please try again.') }
    finally { setBusy(false) }
  }
  return <div className="container contact-page">
    <section className="contact-info">
      <p className="eyebrow"><span />Wholesale support</p>
      <h1>Contact us</h1>
      <p>Ask about a product, check delivery options or follow up on a quote. Include your reference number if you have one.</p>
      <div className="contact-links">
        {settings.phone && <a href={'tel:' + settings.phone}><Phone size={18} />{settings.phone}</a>}
        {settings.email && <a href={'mailto:' + settings.email}><Mail size={18} />{settings.email}</a>}
        {/^[1-9]\d{7,14}$/.test(settings.whatsapp) && <a href={'https://wa.me/' + settings.whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={18} />Chat on WhatsApp</a>}
        {settings.address && <address><MapPin size={18} />{settings.address}</address>}
      </div>
      <div className="contact-quote">
        <h2>Need prices for several items?</h2>
        <p>Choose products and quantities in your cart to request one wholesale quote.</p>
        <button className="text-link" onClick={quote}>Open quote cart <ArrowRight size={16} /></button>
      </div>
    </section>
    {reference ? <section className="message-form" role="status">
      <span className="symbol mint"><Check /></span>
      <h2>{demo ? 'Demo message saved' : 'Message received'}</h2>
      <p>Your reference number is <strong className="mono">{reference}</strong>.</p>
      {demo && <p>Saved in this {remote ? 'demo workspace' : 'browser'} for review in the admin panel.</p>}
      <button className="button secondary" onClick={() => setReference('')}>Write another message</button>
    </section> : <form className="message-form" onSubmit={send}>
      <h2>Send a message</h2>
      <div className="form-grid">
        <Field label="Your name" name="contact" autoComplete="name" required maxLength={100} />
        <Field label="Pharmacy or clinic" name="organization" autoComplete="organization" required maxLength={140} />
        <Field label="Phone" type="tel" name="phone" autoComplete="tel" pattern="(?:[ +\(\)\-]*[0-9]){7,15}[ +\(\)\-]*" title="Use 7 to 15 digits" maxLength={30} required />
        <Field label="Email (optional)" type="email" name="email" autoComplete="email" maxLength={254} />
      </div>
      <label className="field"><span>Topic</span><select name="topic">{contactTopics.map(topic => <option key={topic}>{topic}</option>)}</select></label>
      <label className="field"><span>Message</span><textarea name="message" rows={4} required maxLength={2000} placeholder="How can we help your business?" /></label>
      <p>{demo && 'Demo form. Use sample business details only. '}Please leave out patient information and prescriptions.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="button primary" disabled={busy}><Send size={16} />{busy ? 'Saving...' : 'Send message'}</button>
    </form>}
  </div>
}
