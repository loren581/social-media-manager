import type { NextApiRequest, NextApiResponse } from "next";
import { Pool } from "pg";
import fs from "fs";
import path from "path";
import tls from "tls";

type Data = { message: string };

// Create a single pool (re-used across calls)
// Prefer verifying with Aiven's CA cert when provided via env.
// Fallback to non-verifying SSL (dev only) to avoid SELF_SIGNED_CERT issues locally.
// Normalize PEM whether provided inline or via file path.
const normalizePem = (pem: string) => {
  // Support values pasted with literal \n, surrounding quotes, or CRLFs.
  let s = pem.trim();
  s = s.replace(/\\n/g, "\n");
  s = s.replace(/^"+|"+$/g, "");
  s = s.replace(/\r/g, "");
  return s;
};

let ca: string | undefined = process.env.PG_CA_CERT
  ? normalizePem(process.env.PG_CA_CERT)
  : undefined;

if (!ca && process.env.PG_CA_CERT_PATH) {
  const p = process.env.PG_CA_CERT_PATH;
  const abs = path.isAbsolute(p) ? p : path.join(process.cwd(), p);
  if (fs.existsSync(abs)) {
    ca = normalizePem(fs.readFileSync(abs, "utf8"));
  }
}

// Allow explicit override via env. In dev, you can set PG_SSL_REJECT_UNAUTHORIZED=false
// to bypass certificate verification. In production, prefer providing PG_CA_CERT.
const rejectFlag = process.env.PG_SSL_REJECT_UNAUTHORIZED;
const connUrl = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : undefined;

const ssl = rejectFlag === "false"
  ? { rejectUnauthorized: false }
  : (ca ? {
      // Provide both the custom CA and Node's default root CAs to be safe
      ca: [ca, ...tls.rootCertificates],
      rejectUnauthorized: true,
      // Ensure SNI/hostname verification uses the actual host
      servername: connUrl?.hostname,
    } : { rejectUnauthorized: false });

if (process.env.NODE_ENV !== "production") {
  console.log("DB SSL config:", {
    hasCA: Boolean(ca),
    rejectUnauthorized: (ssl as any).rejectUnauthorized,
    servername: (ssl as any).servername || connUrl?.hostname,
  });
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl,
});

const connectToAivenAndSaveEmail = async (email: string): Promise<void> => {
  const client = await pool.connect();
  try {
    // Ensure table exists (only runs if missing)
    await client.query(`
      CREATE TABLE IF NOT EXISTS subscribers (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Insert email (ignore if already exists)
    await client.query(
      `INSERT INTO subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING`,
      [email]
    );
  } finally {
    client.release();
  }
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<Data>
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res
      .status(405)
      .json({ message: `Method ${req.method} Not Allowed` });
  }

  const { email } = req.body;
  if (!email || typeof email !== "string" || !email.includes("@")) {
    return res.status(400).json({ message: "A valid email is required." });
  }

  try {
    await connectToAivenAndSaveEmail(email);
    return res
      .status(200)
      .json({ message: "Successfully joined waitlist!" });
  } catch (error) {
    console.error("DB error:", error);
    return res
      .status(500)
      .json({ message: "Error saving email to the database." });
  }
}
// Allow a hard override for local dev to bypass TLS verification entirely
// if you're still seeing SELF_SIGNED_CERT errors.
if (
  process.env.PG_SSL_REJECT_UNAUTHORIZED === "false" &&
  process.env.NODE_ENV !== "production"
)
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
