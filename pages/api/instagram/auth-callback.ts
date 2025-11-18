import type { NextApiRequest, NextApiResponse } from 'next';
import { MetaAPI } from '../../../lib/meta';
import { saveIGAccount } from '../../../lib/firestore';
import { Timestamp } from 'firebase/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { code, state, error, error_description } = req.query;

  if (error) {
    console.error('OAuth error:', error, error_description);
    return res.redirect('/dashboard/settings?error=oauth_failed');
  }

  if (!code || !state) {
    return res.status(400).json({ message: 'Missing code or state parameter' });
  }

  try {
    // Decode state to get Firebase UID
    const stateData = JSON.parse(Buffer.from(state as string, 'base64').toString());
    const { firebaseUid } = stateData;

    if (!firebaseUid) {
      return res.status(400).json({ message: 'Invalid state parameter' });
    }

    const metaAppId = process.env.META_APP_ID;
    const metaAppSecret = process.env.META_APP_SECRET;
    const redirectUri = process.env.OAUTH_REDIRECT_URI;

    if (!metaAppId || !metaAppSecret || !redirectUri) {
      return res.status(500).json({ message: 'Meta configuration missing' });
    }

    const metaAPI = new MetaAPI(metaAppId, metaAppSecret);

    // Step 1: Exchange code for short-lived token
    const shortTokenResponse = await metaAPI.exchangeCodeForToken(
      code as string,
      redirectUri
    );

    // Step 2: Exchange for long-lived token
    const longTokenResponse = await metaAPI.exchangeLongLived(
      shortTokenResponse.access_token
    );

    // Step 3: Get user's Facebook Pages with Instagram Business accounts
    const pages = await metaAPI.listPages(longTokenResponse.access_token);

    if (pages.length === 0) {
      return res.redirect('/dashboard/settings?error=no_instagram_accounts');
    }

    // Step 4: Save all Instagram accounts to Firestore
    const savedAccounts = [];
    const tokenExpiresAt = Timestamp.fromDate(
      new Date(Date.now() + longTokenResponse.expires_in * 1000)
    );

    for (const page of pages) {
      if (page.instagram_business_account) {
        const accountId = await saveIGAccount({
          uid: firebaseUid,
          igUserId: page.instagram_business_account.id,
          username: page.name, // Using page name as username for now
          accountType: 'BUSINESS', // Default for FB pages
          mediaCount: 0, // Would need additional API call to get this
          token: longTokenResponse.access_token,
          isActive: true,
        });

        savedAccounts.push({
          id: accountId,
          pageName: page.name,
          igUserId: page.instagram_business_account.id,
        });
      }
    }

    // Redirect back to settings with success
    const accountsParam = encodeURIComponent(JSON.stringify(savedAccounts));
    return res.redirect(`/dashboard/settings?success=instagram_connected&accounts=${accountsParam}`);

  } catch (error: any) {
    console.error('Auth callback error:', error);
    return res.redirect('/dashboard/settings?error=connection_failed');
  }
}