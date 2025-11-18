import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';
import tls from 'tls';

let pool: Pool | null = null;

function normalizePem(pem: string) {
  let s = pem.trim();
  s = s.replace(/\\n/g, '\n');
  s = s.replace(/^"+|"+$/g, '');
  s = s.replace(/\r/g, '');
  return s;
}

export function getPool(): Pool {
  if (pool) return pool;

  if (
    process.env.PG_SSL_REJECT_UNAUTHORIZED === 'false' &&
    process.env.NODE_ENV !== 'production'
  ) {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  }

  let ca: string | undefined = process.env.PG_CA_CERT
    ? normalizePem(process.env.PG_CA_CERT)
    : undefined;

  if (!ca && process.env.PG_CA_CERT_PATH) {
    const p = process.env.PG_CA_CERT_PATH;
    const abs = path.isAbsolute(p) ? p : path.join(process.cwd(), p);
    if (fs.existsSync(abs)) ca = normalizePem(fs.readFileSync(abs, 'utf8'));
  }

  const connUrl = process.env.DATABASE_URL
    ? new URL(process.env.DATABASE_URL)
    : undefined;

  const rejectFlag = process.env.PG_SSL_REJECT_UNAUTHORIZED;
  const ssl = rejectFlag === 'false'
    ? { rejectUnauthorized: false }
    : (ca
        ? {
            ca: [ca, ...tls.rootCertificates],
            rejectUnauthorized: true,
            servername: connUrl?.hostname,
          }
        : { rejectUnauthorized: false });

  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl,
  });

  return pool;
}

