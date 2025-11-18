import type { NextApiRequest, NextApiResponse } from 'next';
import { getUserByFirebaseUid, getIGAccountsByUser } from '../../../lib/firestore';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  console.log('🔍 Post Now API called with method:', req.method);
  console.log('🔍 Request body:', req.body);
  
  if (req.method !== 'POST') {
    console.log('❌ Method not allowed:', req.method);
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: `Method ${req.method} not allowed` });
  }

  const { firebaseUid, postId, caption, imageUrl, isVideo = false } = req.body;
  
  // Double-check video detection based on URL if not explicitly set
  const actuallyIsVideo = isVideo || 
                         imageUrl?.includes('heygen.ai') || 
                         imageUrl?.includes('.mp4') || 
                         imageUrl?.includes('.mov') || 
                         imageUrl?.includes('.webm');

  if (!firebaseUid || !postId) {
    return res.status(400).json({ error: 'Firebase UID and post ID are required' });
  }

  if (!caption && !imageUrl) {
    return res.status(400).json({ error: 'Caption or image URL is required' });
  }

  try {
    // Verify user exists
    const user = await getUserByFirebaseUid(firebaseUid);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    console.log(`🚀 Posting immediately for user ${firebaseUid}, post ${postId}`);

    // Get Instagram access token from accounts
    const igAccounts = await getIGAccountsByUser(firebaseUid);
    
    if (!igAccounts || igAccounts.length === 0) {
      return res.status(400).json({ 
        error: 'Instagram not connected', 
        details: 'No Instagram accounts found for this user' 
      });
    }

    // Use the first active account
    const activeAccount = igAccounts.find(acc => acc.isActive) || igAccounts[0];
    const accessToken = activeAccount.token;
    const accountId = activeAccount.igUserId;

    if (!accessToken || !accountId) {
      return res.status(400).json({ error: 'Invalid Instagram credentials' });
    }

    // Post to Instagram immediately
    const baseUrl = req.headers.origin || `http://localhost:3000`;
    
    const schedulePayload = {
      firebaseUid,
      igAccountId: accountId,
      kind: actuallyIsVideo ? 'video' : 'image',
      caption,
      media: [imageUrl], // Array of media URLs
      scheduledAtUTC: new Date().toISOString(), // Current time for immediate posting
      token: accessToken,
      source: 'manual',
      postNow: true // Flag for immediate posting
    };
    
    console.log(`🎬 Video detection: original=${isVideo}, detected=${actuallyIsVideo}, kind=${schedulePayload.kind}`);
    
    console.log('📤 Sending to schedule API:', JSON.stringify(schedulePayload, null, 2));
    
    const instagramResponse = await fetch(`${baseUrl}/api/instagram/schedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(schedulePayload)
    });

    if (!instagramResponse.ok) {
      const igError = await instagramResponse.json();
      console.error('Instagram schedule API error:', igError);
      return res.status(500).json({ 
        error: 'Failed to post to Instagram', 
        details: igError.message || igError.error || 'Instagram API error',
        statusCode: instagramResponse.status
      });
    }

    const igResult = await instagramResponse.json();
    console.log('✅ Posted to Instagram successfully:', igResult);

    // Update post status to 'Posted' in database
    const updateResponse = await fetch(`${baseUrl}/api/posts/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firebaseUid,
        postId,
        status: 'Posted',
        postedAt: new Date().toISOString()
      })
    });

    if (!updateResponse.ok) {
      console.warn('Failed to update post status in database');
    }

    return res.status(200).json({
      success: true,
      message: 'Posted to Instagram successfully',
      instagramPostId: igResult.id || igResult.postId,
      postedAt: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('Error posting to Instagram:', error);
    console.error('Error stack:', error?.stack);
    console.error('Error details:', JSON.stringify(error, null, 2));
    return res.status(500).json({ 
      error: 'Failed to post to Instagram', 
      details: error?.message || error,
      stack: process.env.NODE_ENV === 'development' ? error?.stack : undefined
    });
  }
}