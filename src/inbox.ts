import type { Product } from './data'

export type Channel = 'chat' | 'form' | 'email'
export const CHANNELS: Record<Channel, string> = { chat: 'Shop chat', form: 'Contact form', email: 'Email' }
export type Thread = { id: number; channel: Channel; name: string; contact: string; subject: string; person: number; unread: number; closed: number; updated_at: number }
export type Message = { id: number; sender: 'shopper' | 'assistant' | 'owner'; text: string; products: string; created_at: number }

export async function openThread(db: D1Database, t: { channel: Channel; tokenHash?: string; name?: string; contact?: string; subject?: string }): Promise<Thread> {
  return (await db.prepare('INSERT INTO threads (token_hash, channel, name, contact, subject, person, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *')
    .bind(t.tokenHash ?? null, t.channel, t.name ?? '', t.contact ?? '', t.subject ?? '', t.channel === 'chat' ? 0 : 1, Date.now()).first<Thread>())!
}
/** Anything a shopper sends is unread until the owner opens the conversation, even if the assistant answered it. */
export const addMessage = (db: D1Database, threadId: number, sender: Message['sender'], text: string, products: Product[] = []) =>
  db.batch([
    db.prepare('INSERT INTO messages (thread_id, sender, text, products, created_at) VALUES (?, ?, ?, ?, ?)').bind(threadId, sender, text.slice(0, 5000), JSON.stringify(products.map(({ slug, title, price, image, price_varies }) => ({ slug, title, price, image, price_varies }))), Date.now()),
    db.prepare(`UPDATE threads SET updated_at = ?, closed = 0${sender === 'shopper' ? ', unread = unread + 1' : ''} WHERE id = ?`).bind(Date.now(), threadId),
  ])
export const threadMessages = async (db: D1Database, threadId: number, after = 0) =>
  (await db.prepare('SELECT * FROM (SELECT id, sender, text, products, created_at FROM messages WHERE thread_id = ? AND id > ? ORDER BY id DESC LIMIT 100) ORDER BY id').bind(threadId, after).all<Message>()).results
export const unreadCount = async (db: D1Database) => (await db.prepare('SELECT count(*) AS n FROM threads WHERE unread > 0 AND closed = 0').first<{ n: number }>())?.n ?? 0

/** Runs when Cloudflare Email Routing hands this shop an email. Replies to the same subject join the same conversation. */
export async function receiveEmail(db: D1Database, raw: ReadableStream | ArrayBuffer | string, from: string) {
  const { default: PostalMime } = await import('postal-mime')
  const mail = await PostalMime.parse(raw)
  const contact = (mail.from?.address || from).slice(0, 200)
  const subject = (mail.subject ?? 'No subject').replace(/^((re|fwd?):\s*)+/i, '').slice(0, 200)
  const body = mail.text?.trim() || mail.html?.replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || '(no text)'
  const files = mail.attachments?.length ? `\n\n[${mail.attachments.length} attachment${mail.attachments.length > 1 ? 's' : ''} not kept. Open the email itself to see them.]` : ''
  const existing = await db.prepare("SELECT * FROM threads WHERE channel = 'email' AND contact = ? AND subject = ?").bind(contact, subject).first<Thread>()
  const thread = existing ?? (await openThread(db, { channel: 'email', name: (mail.from?.name || contact).slice(0, 80), contact, subject }))
  await addMessage(db, thread.id, 'shopper', body.slice(0, 4800) + files)
}
