import type { NextApiRequest, NextApiResponse } from 'next'
import { getPool } from '../../../lib/db'
import { Pool } from 'pg'
import tls from 'tls'
import net from 'net'
import * as dns from 'dns/promises'

export default async function handler(_req: NextApiRequest, res: NextApiResponse) {
  const dbUrl = process.env.DATABASE_URL || ''
  const caRaw = process.env.PG_CA_CERT || ''
  const hasCA = !!caRaw && caRaw.length > 0
  const caLength = caRaw ? caRaw.length : 0
  const parsed = (() => { try { return new URL(dbUrl) } catch { return null as any } })()
  const dbHost = parsed?.hostname || ''
  const dbPort = parsed ? Number(parsed.port || 5432) : 5432

  // DNS + TCP + TLS(handshake) diagnostics
  let dnsResolved: string[] | null = null
  let dnsError: string | null = null
  try {
    if (dbHost) {
      const addrs = await dns.lookup(dbHost, { all: true })
      dnsResolved = addrs.map((a) => a.address)
    }
  } catch (e: any) {
    dnsError = e?.message || String(e)
  }

  const tcpTest = await new Promise<{ ok: boolean; error?: string }>((resolve) => {
    if (!dbHost) return resolve({ ok: false, error: 'NO_HOST' })
    const socket = net.connect({ host: dbHost, port: dbPort, timeout: 5000 }, () => {
      socket.destroy()
      resolve({ ok: true })
    })
    socket.on('error', (err) => { resolve({ ok: false, error: err?.message || String(err) }) })
    socket.on('timeout', () => { socket.destroy(); resolve({ ok: false, error: 'TCP_TIMEOUT' }) })
  })

  const tlsTest = await new Promise<{ ok: boolean; error?: string }>((resolve) => {
    if (!dbHost) return resolve({ ok: false, error: 'NO_HOST' })
    const sock = tls.connect({ host: dbHost, port: dbPort, servername: dbHost, rejectUnauthorized: false, timeout: 7000 }, () => {
      sock.destroy()
      resolve({ ok: true })
    })
    sock.on('error', (err) => { resolve({ ok: false, error: err?.message || String(err) }) })
    sock.on('timeout', () => { sock.destroy(); resolve({ ok: false, error: 'TLS_TIMEOUT' }) })
  })

  // Try secure pool connect (uses CA logic from lib/db)
  try {
    const pool = getPool()
    const client = await pool.connect()
    try {
      const pong = await client.query('SELECT 1 AS ok')
      const meta = await client.query('SELECT current_database() AS db, current_user AS user, NOW() AS now')
      const row = meta.rows?.[0] || {}
      return res.status(200).json({
        ok: pong.rows?.[0]?.ok === 1,
        mode: 'secure',
        db: row.db,
        user: row.user,
        now: row.now,
        hasCA,
        caLength,
        dbHost,
        dbPort,
        dnsResolved,
        dnsError,
        tcpReachable: tcpTest.ok,
        tcpError: tcpTest.error,
        tlsHandshakeOK: tlsTest.ok,
        tlsHandshakeError: tlsTest.error,
      })
    } finally {
      client.release()
    }
  } catch (secureErr: any) {
    // Probe connectivity without verification and capture error codes
    let reachableWithoutVerify = false
    let insecurePgErrorCode: string | undefined
    let insecurePgErrorMessage: string | undefined
    try {
      const insecure = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } })
      const c = await insecure.connect()
      try { await c.query('SELECT 1'); reachableWithoutVerify = true } finally { c.release(); await insecure.end() }
    } catch (e: any) {
      reachableWithoutVerify = false
      insecurePgErrorCode = e?.code
      insecurePgErrorMessage = e?.message
    }

    return res.status(500).json({
      ok: false,
      modeTried: 'secure',
      error: secureErr?.code || 'DB_ERROR',
      message: secureErr?.message || 'Database connection failed',
      hasCA,
      caLength,
      dbHost,
      dbPort,
      dnsResolved,
      dnsError,
      tcpReachable: tcpTest.ok,
      tcpError: tcpTest.error,
      tlsHandshakeOK: tlsTest.ok,
      tlsHandshakeError: tlsTest.error,
      reachableWithoutVerify,
      insecurePgErrorCode,
      insecurePgErrorMessage,
      hint:
        secureErr?.code === 'SELF_SIGNED_CERT_IN_CHAIN'
          ? 'PG_CA_CERT missing/invalid. Paste full Aiven CA PEM (BEGIN/END, multi-line) into Render env.'
          : undefined,
      note: 'Never leave verification disabled in production; this flag only tests reachability.'
    })
  }
}
