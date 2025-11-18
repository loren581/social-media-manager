import React, { useState, useEffect } from 'react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';
import Select from '../ui/Select';
import InstagramLoginWidget from '../ui/InstagramLoginWidget';
import MediaUploadField from '../ui/MediaUploadField';
import { useAppContext } from '../../../context/AppContext';

interface IGAccount {
  id: string;
  username: string;
  igUserId: string;
  accountType: string;
  mediaCount: number;
  token: string;
  isActive: boolean;
}

interface ScheduledPost {
  id: string;
  igAccountId: string;
  kind: string;
  caption: string;
  media: string[]; // Array of media URLs
  mediaCount: number;
  scheduledAt: string;
  status: string;
  attempts: number;
  lastError?: string;
  publishedMediaId?: string;
  campaignId?: string;
  campaignName?: string;
  source?: string;
}

const InstagramPage: React.FC = () => {
  const { currentUserId } = useAppContext();
  const [accounts, setAccounts] = useState<IGAccount[]>([]);
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Schedule form state
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [formData, setFormData] = useState({
    igAccountId: '',
    kind: 'image' as 'image' | 'video' | 'reel' | 'carousel',
    caption: '',
    mediaUrls: '',
    scheduledAt: '',
    source: 'manual' as 'manual' | 'campaign' | 'calendar',
  });
  const [scheduling, setScheduling] = useState(false);

  useEffect(() => {
    if (currentUserId) {
      loadData();
    }
  }, [currentUserId]);

  // Handle pre-filled data from calendar or campaigns
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const scheduledAt = urlParams.get('scheduledAt');
    const caption = urlParams.get('caption');
    const source = urlParams.get('source') || 'manual';
    
    if (scheduledAt || caption) {
      const updates: any = {};
      
      if (scheduledAt) {
        // Round to nearest :00 or :30
        const date = new Date(scheduledAt);
        const minutes = date.getMinutes();
        const roundedMinutes = minutes < 30 ? 0 : 30;
        date.setMinutes(roundedMinutes);
        date.setSeconds(0);
        
        updates.scheduledAt = date.toISOString().slice(0, 16);
      }
      
      if (caption) {
        updates.caption = decodeURIComponent(caption);
      }
      
      setFormData(prev => ({ ...prev, ...updates, source }));
      setShowScheduleForm(true);
      
      // Clean up URL
      window.history.replaceState({}, '', '/dashboard/instagram');
    }
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/instagram/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firebaseUid: currentUserId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Load failed:', errorData);
        throw new Error('Failed to load Instagram data');
      }

      const data = await response.json();
      
      const loadedAccounts = data.accounts || [];
      setAccounts(loadedAccounts);
      setScheduledPosts(data.scheduledPosts || []);
      
      // Auto-select default account for form
      if (loadedAccounts.length === 1) {
        // If only one account, set it as default
        setFormData(prev => ({ ...prev, igAccountId: loadedAccounts[0].id }));
      } else if (loadedAccounts.length > 1 && !formData.igAccountId) {
        // If multiple accounts and none selected, use the first one
        setFormData(prev => ({ ...prev, igAccountId: loadedAccounts[0].id }));
      }
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInstagramSuccess = async (token: string, userInfo: any) => {
    try {
      // Create the account data
      const newAccount: IGAccount = {
        id: userInfo.id,
        username: userInfo.username,
        igUserId: userInfo.id,
        accountType: userInfo.account_type,
        mediaCount: userInfo.media_count,
        token: token,
        isActive: true,
      };

      // Save to Firestore
      const saveResponse = await fetch('/api/instagram/accounts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firebaseUid: currentUserId,
          account: newAccount,
        }),
      });

      if (!saveResponse.ok) {
        const errorData = await saveResponse.json();
        console.error('Failed to save account:', errorData);
        throw new Error(`Failed to save Instagram account: ${errorData.message || saveResponse.statusText}`);
      }

      const saveResult = await saveResponse.json();

      // Add to local accounts list
      setAccounts(prev => {
        // Remove any existing account with same ID
        const filtered = prev.filter(acc => acc.id !== newAccount.id);
        return [...filtered, newAccount];
      });

      setError(null);
      alert(`Successfully connected @${userInfo.username}!`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleInstagramError = (errorMessage: string) => {
    setError(`Instagram connection failed: ${errorMessage}`);
  };

  const schedulePost = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Parse media URLs and filter out empty lines
    const mediaArray = formData.mediaUrls
      .split('\n')
      .map(url => url.trim())
      .filter(url => url.length > 0);
    
    if (!formData.igAccountId || mediaArray.length === 0 || !formData.scheduledAt) {
      setError('Please fill in all required fields');
      return;
    }

    // Validate that the scheduled time is at :00 or :30 minutes
    const scheduledDate = new Date(formData.scheduledAt);
    const minutes = scheduledDate.getMinutes();
    if (minutes !== 0 && minutes !== 30) {
      setError('Posts can only be scheduled for :00 or :30 minutes (e.g., 2:00 PM, 2:30 PM)');
      return;
    }

    // Find the selected account to get its token
    const selectedAccount = accounts.find(acc => acc.id === formData.igAccountId);
    if (!selectedAccount) {
      setError('Selected Instagram account not found');
      return;
    }

    try {
      setScheduling(true);
      setError(null);


      const response = await fetch('/api/instagram/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firebaseUid: currentUserId,
          igAccountId: selectedAccount.igUserId, // Use the Instagram user ID
          kind: formData.kind,
          caption: formData.caption,
          media: mediaArray,
          scheduledAtUTC: new Date(formData.scheduledAt).toISOString(),
          token: selectedAccount.token, // Include the user's Instagram token
          source: formData.source,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to schedule post');
      }

      const result = await response.json();

      // Reset form
      setFormData({
        igAccountId: '',
        kind: 'image',
        caption: '',
        mediaUrls: '',
        scheduledAt: '',
        source: 'manual',
      });
      
      setShowScheduleForm(false);
      
      // Reload data to show the new scheduled post
      await loadData();
      
      alert(`${result.message}\nAccount: ${result.account}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setScheduling(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'queued': return 'text-yellow-400';
      case 'running': return 'text-blue-400';
      case 'done': return 'text-green-400';
      case 'failed': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-100">Instagram Scheduling</h1>
        <div className="flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-100">Instagram Scheduling</h1>
        
        <div className="flex gap-3">
          {accounts.length > 0 && (
            <Button onClick={() => setShowScheduleForm(true)} variant="primary">
              Schedule Post
            </Button>
          )}
          <InstagramLoginWidget
            onSuccess={handleInstagramSuccess}
            onError={handleInstagramError}
            className="inline-block"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
          <p className="text-red-400">{error}</p>
          <button 
            onClick={() => setError(null)}
            className="text-red-300 hover:text-red-100 text-sm mt-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Connected Accounts */}
      <Card title="Connected Instagram Accounts">
        {accounts.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-400 mb-4">No Instagram accounts connected</p>
            <InstagramLoginWidget
              onSuccess={handleInstagramSuccess}
              onError={handleInstagramError}
            />
          </div>
        ) : (
          <div className="space-y-4">
            {accounts.map((account) => (
              <div key={account.id} className="bg-gray-700 rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-100">@{account.username}</h3>
                    <p className="text-sm text-gray-400">ID: {account.igUserId}</p>
                    <p className="text-sm text-gray-400">
                      Type: {account.accountType} • Posts: {account.mediaCount}
                    </p>
                    <div className="flex items-center mt-2">
                      <span className={`inline-block w-2 h-2 rounded-full mr-2 ${
                        account.isActive ? 'bg-green-400' : 'bg-red-400'
                      }`}></span>
                      <span className="text-sm text-gray-400">
                        {account.isActive ? 'Connected' : 'Disconnected'}
                      </span>
                      {formData.igAccountId === account.id && (
                        <span className="ml-3 text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">
                          Default
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right text-sm text-gray-400">
                    <div className="text-blue-400">Token: {account.token.substring(0, 10)}...</div>
                    <div className="flex flex-col gap-2 mt-2">
                      {accounts.length > 1 && formData.igAccountId !== account.id && (
                        <button 
                          className="text-blue-400 hover:text-blue-300 text-xs"
                          onClick={() => setFormData(prev => ({ ...prev, igAccountId: account.id }))}
                        >
                          Set as Default
                        </button>
                      )}
                      <button 
                        className="text-red-400 hover:text-red-300"
                        onClick={async () => {
                          try {
                            // Mark as inactive in Firestore
                            const saveResponse = await fetch('/api/instagram/accounts', {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                firebaseUid: currentUserId,
                                account: { ...account, isActive: false },
                              }),
                            });

                            if (saveResponse.ok) {
                              // Remove from local state
                              setAccounts(prev => prev.filter(acc => acc.id !== account.id));
                            }
                          } catch (err) {
                            console.error('Failed to disconnect account:', err);
                          }
                      }}
                    >
                      Disconnect
                    </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Schedule Form */}
      {showScheduleForm && (
        <Card title="Schedule New Post">
          <form onSubmit={schedulePost} className="space-y-4">
            <Select
              label="Instagram Account"
              id="instagram-account-select"
              value={formData.igAccountId}
              onChange={(value) => setFormData(prev => ({ ...prev, igAccountId: value }))}
              options={accounts.map(account => ({
                value: account.id,
                label: `@${account.username} (${account.accountType})`
              }))}
            />

            <Select
              label="Post Type"
              id="post-type-select"
              value={formData.kind}
              onChange={(value) => setFormData(prev => ({ ...prev, kind: value as any }))}
              options={[
                { value: 'image', label: 'Image' },
                { value: 'video', label: 'Video' },
                { value: 'reel', label: 'Reel' },
                { value: 'carousel', label: 'Carousel' },
              ]}
            />

            <Textarea
              label="Caption"
              value={formData.caption}
              onChange={(e) => setFormData(prev => ({ ...prev, caption: e.target.value }))}
              placeholder="Write your post caption..."
              rows={4}
            />

            <MediaUploadField
              label="Media (URLs or Upload)"
              value={formData.mediaUrls}
              onChange={(value) => setFormData(prev => ({ ...prev, mediaUrls: value }))}
              placeholder="Upload images/videos or paste URLs (one per line)"
              rows={3}
              required
            />

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-300">
                Scheduled Time
              </label>
              <div className="flex gap-2">
                <Input
                  label="Date"
                  type="date"
                  value={formData.scheduledAt.split('T')[0] || ''}
                  onChange={(e) => {
                    const date = e.target.value;
                    const time = formData.scheduledAt.split('T')[1] || '12:00';
                    setFormData(prev => ({ ...prev, scheduledAt: `${date}T${time}` }));
                  }}
                  required
                  className="flex-1"
                />
                <Input
                  label="Time"
                  type="time"
                  step="1800" // 30 minute steps
                  value={formData.scheduledAt.split('T')[1] || ''}
                  onChange={(e) => {
                    const time = e.target.value;
                    const date = formData.scheduledAt.split('T')[0] || new Date().toISOString().split('T')[0];
                    // Round minutes to :00 or :30
                    const [hours, minutes] = time.split(':');
                    const roundedMinutes = parseInt(minutes) < 30 ? '00' : '30';
                    const roundedTime = `${hours}:${roundedMinutes}`;
                    setFormData(prev => ({ ...prev, scheduledAt: `${date}T${roundedTime}` }));
                  }}
                  required
                  className="w-24"
                />
              </div>
              <p className="text-xs text-gray-400">
                Posts can only be scheduled for :00 or :30 minutes (e.g., 2:00 PM, 2:30 PM)
              </p>
            </div>

            <div className="flex gap-3">
              <Button type="submit" disabled={scheduling}>
                {scheduling ? 'Scheduling...' : 'Schedule Post'}
              </Button>
              <Button 
                type="button" 
                variant="primary"
                disabled={scheduling}
                onClick={async (e) => {
                  e.preventDefault();
                  
                  // Parse media URLs and filter out empty lines
                  const mediaArray = formData.mediaUrls
                    .split('\n')
                    .map(url => url.trim())
                    .filter(url => url.length > 0);
                  
                  // Validate required fields (except scheduledAt since we're setting it now)
                  if (!formData.igAccountId || mediaArray.length === 0) {
                    setError('Please fill in all required fields');
                    return;
                  }

                  // Set scheduled time to now
                  const now = new Date();
                  now.setSeconds(0, 0); // Remove seconds for cleaner time
                  const nowString = now.toISOString().slice(0, 16); // Format for datetime-local
                  
                  // Update form data and submit immediately
                  const updatedFormData = { ...formData, scheduledAt: nowString };
                  
                  // Find the selected account to get its token
                  const selectedAccount = accounts.find(acc => acc.id === updatedFormData.igAccountId);
                  if (!selectedAccount) {
                    setError('Selected Instagram account not found');
                    return;
                  }

                  try {
                    setScheduling(true);
                    setError(null);

                    const response = await fetch('/api/instagram/schedule', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        firebaseUid: currentUserId,
                        igAccountId: selectedAccount.igUserId,
                        kind: updatedFormData.kind,
                        caption: updatedFormData.caption,
                        media: mediaArray,
                        scheduledAtUTC: new Date(updatedFormData.scheduledAt).toISOString(),
                        token: selectedAccount.token,
                        source: updatedFormData.source,
                        postNow: true, // Bypass time validation for immediate posting
                      }),
                    });

                    if (!response.ok) {
                      const errorData = await response.json();
                      throw new Error(errorData.message || 'Failed to post');
                    }

                    const result = await response.json();

                    // Reset form
                    setFormData({
                      igAccountId: '',
                      kind: 'image',
                      caption: '',
                      mediaUrls: '',
                      scheduledAt: '',
                      source: 'manual',
                    });
                    
                    setShowScheduleForm(false);
                    
                    // Reload data to show the new post
                    await loadData();
                    
                    alert(`${result.message}\nAccount: ${result.account}`);
                  } catch (err: any) {
                    setError(err.message);
                  } finally {
                    setScheduling(false);
                  }
                }}
              >
                {scheduling ? 'Posting...' : 'Post Now'}
              </Button>
              <Button 
                type="button" 
                variant="secondary" 
                onClick={() => setShowScheduleForm(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Scheduled Posts */}
      <Card title="Scheduled Posts">
        {scheduledPosts.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-400">No scheduled posts</p>
          </div>
        ) : (
          <div className="space-y-4">
            {scheduledPosts.map((post) => (
              <div key={post.id} className="bg-gray-700 rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm bg-gray-600 px-2 py-1 rounded">
                        {post.kind}
                      </span>
                      <span className={`text-sm font-medium ${getStatusColor(post.status)}`}>
                        {post.status}
                      </span>
                      {post.attempts > 0 && (
                        <span className="text-xs text-gray-400">
                          Attempt {post.attempts}
                        </span>
                      )}
                    </div>
                    
                    <p className="text-gray-100 mb-2">
                      {post.caption.length > 150 
                        ? post.caption.substring(0, 150) + '...' 
                        : post.caption}
                    </p>
                    
                    <div className="text-sm text-gray-400">
                      <div>Media files: {post.mediaCount}</div>
                      <div>Scheduled: {formatDate(post.scheduledAt)}</div>
                      {post.campaignName && (
                        <div className="text-blue-400">
                          Campaign: {post.campaignName}
                        </div>
                      )}
                      {post.source && (
                        <div>Source: {post.source}</div>
                      )}
                      {post.publishedMediaId && (
                        <div>Published ID: {post.publishedMediaId}</div>
                      )}
                      {post.lastError && (
                        <div className="text-red-400 mt-1">
                          Error: {post.lastError}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right flex flex-col gap-2">
                    <div className="text-sm text-gray-400">
                      {accounts.find(a => a.id === post.igAccountId)?.username || 'Unknown Account'}
                    </div>
                    {post.status === 'queued' && (
                      <button
                        onClick={async () => {
                          if (confirm('Post this content to Instagram immediately?')) {
                            try {
                              // Use the actual media URL from the post data
                              const mediaUrl = post.media && post.media.length > 0 ? post.media[0] : '';
                              
                              const response = await fetch('/api/posts/postnow', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  firebaseUid: currentUserId,
                                  postId: post.id,
                                  caption: post.caption,
                                  imageUrl: mediaUrl,
                                  isVideo: post.kind === 'video' || post.kind === 'reel'
                                }),
                              });

                              if (response.ok) {
                                const result = await response.json();
                                alert('Posted to Instagram successfully!');
                                // Update post status in local state
                                setScheduledPosts(prev => prev.map(p => 
                                  p.id === post.id 
                                    ? { ...p, status: 'done', publishedMediaId: result.instagramPostId }
                                    : p
                                ));
                              } else {
                                const error = await response.json();
                                throw new Error(error.details || 'Failed to post');
                              }
                            } catch (err: any) {
                              console.error('Post now error:', err);
                              alert('Failed to post: ' + err.message);
                            }
                          }
                        }}
                        className="text-green-400 hover:text-green-300 text-sm px-2 py-1 rounded border border-green-400 hover:border-green-300"
                      >
                        Post Now
                      </button>
                    )}
                    <button
                      onClick={async () => {
                        if (confirm('Are you sure you want to delete this scheduled post?')) {
                          try {
                            const response = await fetch('/api/posts/delete', {
                              method: 'DELETE',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                firebaseUid: currentUserId,
                                postId: post.id,
                                type: 'scheduled'
                              }),
                            });

                            if (response.ok) {
                              setScheduledPosts(prev => prev.filter(p => p.id !== post.id));
                            } else {
                              throw new Error('Failed to delete post');
                            }
                          } catch (err: any) {
                            console.error('Delete error:', err);
                            alert('Failed to delete post: ' + err.message);
                          }
                        }
                      }}
                      className="text-red-400 hover:text-red-300 text-sm px-2 py-1 rounded border border-red-400 hover:border-red-300"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default InstagramPage;