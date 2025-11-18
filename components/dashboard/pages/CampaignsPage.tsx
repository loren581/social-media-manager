import React, { useState, useEffect, ChangeEvent } from 'react';
import Card from '../../dashboard/ui/Card';
import Button from '../../dashboard/ui/Button';
import Textarea from '../../dashboard/ui/Textarea';
import Spinner from '../../dashboard/ui/Spinner';
import Modal from '../../dashboard/ui/Modal';
import Input from '../../dashboard/ui/Input';
import Select from '../../dashboard/ui/Select';
import DatePicker from '../../dashboard/ui/DatePicker';
import { useAppContext } from '../../../context/AppContext';
import { geminiService } from '../../../services/geminiService';
import { PostStatus, Campaign, Post } from '../../../types';

type GeneratedPost = { caption: string };
const goalsOptions = [
  'Website Clicks', 'Phone Calls', 'Brand Awareness', 'Lead Generation', 'E-commerce Sales', 'Physical Store Visits'
];
const frequencyOptions = [
  { value: '1/week', label: 'Once a week' },
  { value: '2/week', label: 'Twice a week' },
  { value: '3/week', label: '3 times a week' },
  { value: '5/week', label: '5 times a week' },
  { value: 'daily', label: 'Every day' },
];

const CampaignsPage: React.FC = () => {
  const { brandIdentity, campaigns, addCampaign, updateCampaign, posts, addPost, updatePost, isLoading, setIsLoading, currentUserId } = useAppContext();
  const [serverCampaigns, setServerCampaigns] = useState<any[]>([]);
  const [viewPostsOf, setViewPostsOf] = useState<number | null>(null);
  const [postsForCampaign, setPostsForCampaign] = useState<any[]>([]);
  const [editedCaptions, setEditedCaptions] = useState<Record<number, string>>({});
  const [savingEdits, setSavingEdits] = useState(false);
  const [currentPostIndex, setCurrentPostIndex] = useState(0);
  const [view, setView] = useState<'list' | 'form'>('list');
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);

  const [context, setContext] = useState('');
  const [goals, setGoals] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [recommendedPosts, setRecommendedPosts] = useState(0);
  const [recommendedVideos, setRecommendedVideos] = useState(0);
  const [recommendedImages, setRecommendedImages] = useState(0);
  const [userVideos, setUserVideos] = useState(0); // User-editable video count
  const [userImages, setUserImages] = useState(0); // User-editable image count
  const [userTotalPosts, setUserTotalPosts] = useState(0); // User-editable total posts
  const [showSchedulePreview, setShowSchedulePreview] = useState(false);
  const [schedulePreview, setSchedulePreview] = useState<Array<{date: Date, type: 'video' | 'image', index: number}>>([]);
  const [campaignImages, setCampaignImages] = useState<File[]>([]);
  const [campaignImagePreviews, setCampaignImagePreviews] = useState<string[]>([]);
  const [generatedPosts, setGeneratedPosts] = useState<GeneratedPost[]>([]);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoGenerationProgress, setVideoGenerationProgress] = useState('');
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [videoJobId, setVideoJobId] = useState<string | null>(null);

  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [postToSchedule, setPostToSchedule] = useState<Post | null>(null);
  const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().slice(0, 16));

  useEffect(() => {
    if (editingCampaign) {
      setContext(editingCampaign.context);
      setGoals(editingCampaign.goals);
      setStartDate(editingCampaign.startDate);
      setEndDate(editingCampaign.endDate);
      setCampaignImagePreviews(editingCampaign.imagePreviews || []);
      setCampaignImages([]);
    } else {
      resetForm();
    }
  }, [editingCampaign]);

  // Calculate smart recommendations based on date range
  const calculateRecommendations = (start: string, end: string) => {
    if (!start || !end) {
      setRecommendedPosts(0);
      setRecommendedVideos(0);
      setRecommendedImages(0);
      return;
    }

    const startDate = new Date(start);
    const endDate = new Date(end);
    const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysDiff <= 0) {
      setRecommendedPosts(0);
      setRecommendedVideos(0);
      setRecommendedImages(0);
      return;
    }

    // Smart algorithm: 0-3 posts per day, minimum 3 posts total
    const postsPerDay = Math.random() * 3; // 0-3 posts per day
    const totalPosts = Math.max(3, Math.ceil(daysDiff * postsPerDay)); // Minimum 3 posts
    
    // 20% videos, 80% images
    const videoCount = Math.max(1, Math.ceil(totalPosts * 0.2)); // At least 1 video
    const imageCount = totalPosts - videoCount;

    setRecommendedPosts(totalPosts);
    setRecommendedVideos(videoCount);
    setRecommendedImages(imageCount);
  };

  // Generate optimal posting schedule with :00 and :30 times
  const generatePostingSchedule = (start: string, end: string, totalPosts: number) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    
    const schedule = [];
    const availableTimes = ['09:00', '09:30', '12:00', '12:30', '15:00', '15:30', '18:00', '18:30', '21:00', '21:30'];
    
    for (let i = 0; i < totalPosts; i++) {
      // Distribute posts evenly across the date range
      const dayOffset = Math.floor((i / totalPosts) * daysDiff);
      const postDate = new Date(startDate);
      postDate.setDate(postDate.getDate() + dayOffset);
      
      // Random time from available slots (all :00 or :30)
      const randomTime = availableTimes[Math.floor(Math.random() * availableTimes.length)];
      const [hours, minutes] = randomTime.split(':');
      postDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      
      schedule.push(postDate);
    }
    
    // Sort chronologically
    return schedule.sort((a, b) => a.getTime() - b.getTime());
  };

  // Update recommendations when dates change
  useEffect(() => {
    calculateRecommendations(startDate, endDate);
  }, [startDate, endDate]);

  // Update user inputs when recommendations change
  useEffect(() => {
    setUserTotalPosts(recommendedPosts);
    setUserVideos(recommendedVideos);
    setUserImages(recommendedImages);
  }, [recommendedPosts, recommendedVideos, recommendedImages]);

  const resetForm = () => {
    setContext('');
    setGoals([]);
    setStartDate('');
    setEndDate('');
    setRecommendedPosts(0);
    setRecommendedVideos(0);
    setRecommendedImages(0);
    setUserTotalPosts(0);
    setUserVideos(0);
    setUserImages(0);
    setShowSchedulePreview(false);
    setSchedulePreview([]);
    setGeneratedPosts([]);
    setCampaignImages([]);
    setCampaignImagePreviews([]);
    setGeneratedVideoUrl(null);
  };

  const handleCreateNewClick = () => {
    setEditingCampaign(null);
    setView('form');
  };

  const handleCampaignFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setCampaignImages((prev) => [...prev, ...files]);
      setCampaignImagePreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
    }
  };

  const handleViewOrEditClick = (campaign: Campaign) => {
    setEditingCampaign(campaign);
    setView('form');
  };

  const handleBackToList = () => {
    setEditingCampaign(null);
    resetForm();
    setView('list');
  };

  // Generate schedule preview for user to review
  const handleGenerateSchedulePreview = () => {
    if (!startDate || !endDate || userTotalPosts === 0) {
      alert('Please provide dates and post counts.');
      return;
    }

    if (userVideos + userImages !== userTotalPosts) {
      alert(`Total posts (${userTotalPosts}) must equal videos (${userVideos}) + images (${userImages})`);
      return;
    }

    // Generate the schedule with user's desired counts
    const schedule = generatePostingSchedule(startDate, endDate, userTotalPosts);
    
    // Decide which posts will be videos (distribute evenly)
    const videoIndices = new Set<number>();
    for (let i = 0; i < userVideos; i++) {
      const index = Math.floor((i / userVideos) * userTotalPosts);
      videoIndices.add(index);
    }

    // Create preview array
    const preview = schedule.map((date, index) => ({
      date,
      type: videoIndices.has(index) ? 'video' as const : 'image' as const,
      index
    }));

    setSchedulePreview(preview);
    setShowSchedulePreview(true);
  };

  // Update a specific post type in the schedule preview
  const updatePostType = (index: number, newType: 'video' | 'image') => {
    const updated = [...schedulePreview];
    const currentVideos = updated.filter(p => p.type === 'video').length;
    const currentImages = updated.filter(p => p.type === 'image').length;

    // Check if we can make this change
    if (newType === 'video' && currentVideos >= userVideos && updated[index].type !== 'video') {
      alert(`Maximum ${userVideos} videos allowed`);
      return;
    }
    if (newType === 'image' && currentImages >= userImages && updated[index].type !== 'image') {
      alert(`Maximum ${userImages} images allowed`);
      return;
    }

    updated[index].type = newType;
    setSchedulePreview(updated);
  };

  // Update post time in the schedule preview
  const updatePostTime = (index: number, newTime: string) => {
    const updated = [...schedulePreview];
    const [hours, minutes] = newTime.split(':');
    const newDate = new Date(updated[index].date);
    newDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    // Validate :00 or :30 minutes
    if (newDate.getMinutes() !== 0 && newDate.getMinutes() !== 30) {
      alert('Posts can only be scheduled for :00 or :30 minutes');
      return;
    }
    
    updated[index].date = newDate;
    setSchedulePreview(updated);
  };

  const handleGenerateVideo = async () => {
    if (!context) {
      alert('Please provide the campaign context first.');
      return;
    }

    setIsGeneratingVideo(true);
    setVideoGenerationProgress('Starting video generation...');
    
    try {
      // Step 1: Start async video generation
      const response = await fetch('/api/generate-video-async', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: context,
          campaignContext: context,
          goals: goals,
          firebaseUid: currentUserId,
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to start video generation');
      }

      const data = await response.json();
      const jobId = data.videoId;
      setVideoJobId(jobId);
      
      console.log('✅ Video generation started:', jobId);
      setVideoGenerationProgress('Video generation in progress... (2-5 minutes)');

      // Step 2: Poll for completion
      const pollVideo = async () => {
        try {
          const statusRes = await fetch(`/api/video-status?videoId=${jobId}&firebaseUid=${currentUserId}`);
          const statusData = await statusRes.json();

          console.log('📊 Video status:', statusData.status);

          if (statusData.status === 'completed') {
            setVideoGenerationProgress('Video completed! Processing...');
            
            // Set the video URL for display
            if (statusData.videoURL?.uri) {
              setGeneratedVideoUrl(statusData.videoURL.uri);
              
              // Add video to generated posts with simple caption
              const videoCaption = `🎥 ${context}`;
              setGeneratedPosts(prev => [...prev, { caption: videoCaption }]);
              
              // Add to campaign previews for display
              setCampaignImagePreviews(prev => [...prev, statusData.videoURL.uri]);
              
              console.log('✅ Video added to campaign posts');
            }

            setIsGeneratingVideo(false);
            setVideoGenerationProgress('');
            setVideoJobId(null);
            alert('Video generated successfully!');

          } else if (statusData.status === 'failed') {
            throw new Error(statusData.error || 'Video generation failed');
            
          } else {
            // Still processing, check again in 10 seconds
            setTimeout(pollVideo, 10000);
          }

        } catch (pollError) {
          console.error('Error checking video status:', pollError);
          setTimeout(pollVideo, 10000); // Retry in 10 seconds
        }
      };

      // Start polling
      setTimeout(pollVideo, 10000); // First check in 10 seconds

    } catch (error: any) {
      console.error('Video generation failed:', error);
      setVideoGenerationProgress('');
      setIsGeneratingVideo(false);
      setVideoJobId(null);
      alert(`Failed to generate video: ${error.message}`);
    }
  };

  // Load campaigns from server on mount
  useEffect(() => {
    if (!currentUserId) return;
    (async () => {
      try {
        const data = await fetch('/api/campaigns/list', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ firebaseUid: currentUserId })
        }).then(r => r.ok ? r.json() : Promise.reject(r));
        setServerCampaigns(data.campaigns || []);
      } catch {}
    })();
  }, [currentUserId]);

  // Stable handler to avoid Safari/SyntheticEvent quirks
  const onCaptionChange = (id: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = (e && e.target && typeof e.target.value === 'string') ? e.target.value : '';
    setEditedCaptions((m) => ({ ...m, [id]: val }));
  };

  // Sync updated captions back to the in-memory calendar
  const syncCalendarCaptions = (campaignId: number, serverPosts: Array<{ id: number; date: string; caption: string }>) => {
    serverPosts.forEach((sp) => {
      const spDate = new Date(sp.date);
      // Find the closest in-memory post by campaignId and near-identical timestamp
      const candidate = posts.find((p) => {
        if (String(p.campaignId) !== String(campaignId)) return false;
        const diff = Math.abs(new Date(p.date).getTime() - spDate.getTime());
        return diff < 5 * 60 * 1000; // within 5 minutes
      });
      if (candidate) {
        updatePost({ ...candidate, caption: sp.caption });
      }
    });
  };

  const handleGoalChange = (goal: string) => {
    setGoals((prev) => (prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]));
  };

  const calculatePostCount = (start: string, end: string, freq: string): number => {
    if (!start || !end) return 0;
    const startDate = new Date(start);
    const endDate = new Date(end);
    if (startDate > endDate) return 0;

    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    const diffWeeks = diffDays / 7;

    switch (freq) {
      case '1/week':
        return Math.max(1, Math.round(diffWeeks * 1));
      case '2/week':
        return Math.max(1, Math.round(diffWeeks * 2));
      case '3/week':
        return Math.max(1, Math.round(diffWeeks * 3));
      case '5/week':
        return Math.max(1, Math.round(diffWeeks * 5));
      case 'daily':
        return diffDays;
      default:
        return 3;
    }
  };

  const handleGeneratePosts = async () => {
    if (!context || schedulePreview.length === 0) {
      alert('Please generate and approve a schedule first.');
      return;
    }

    setIsLoading(true);
    try {
      // Save campaign with user-approved schedule
      const saveResponse = await fetch('/api/campaigns/save', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ 
          firebaseUid: currentUserId, 
          context, 
          goals, 
          start_date: startDate, 
          end_date: endDate, 
          frequency: `${userTotalPosts} posts smart schedule`,
          total_posts: userTotalPosts,
          video_count: userVideos,
          image_count: userImages
        }) 
      });
      
      if (!saveResponse.ok) {
        const error = await saveResponse.json();
        console.error('Campaign save failed:', error);
        throw new Error(`Failed to save campaign: ${error.message}`);
      }
      
      const save = await saveResponse.json();
      console.log('Campaign saved:', save);
      const campaignId = save.campaignId as number;

      // Use the approved schedule preview
      console.log('📅 Using approved schedule:', schedulePreview);

      // Get captions in one call using Gemini sentence endpoint
      let captions: string[] = [];
      try {
        const businessName = ((brandIdentity.description || 'Business').trim().split(/\s+/)[0]) || 'Business';
        const industry = (brandIdentity.industry || 'General').trim() || 'General';
        const style = brandIdentity.style || 'professional';
        const description = brandIdentity.description || context || '';
        const values = brandIdentity.values || '';
        const numPhotos = Math.max(1, schedulePreview.length);
        const capsRes = await fetch('/api/gemini-sentence', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ businessName, industry, style, description, values, numPhotos })
        }).then(r => r.ok ? r.json() : Promise.reject(r));
        captions = Array.isArray(capsRes?.captions) ? capsRes.captions : [];
      } catch {}

      // Get previous posts for enrichment
      let previousPosts: any[] = [];
      try {
        const postsRes = await fetch('/api/posts/list', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ firebaseUid: currentUserId, limit: 10 })
        });
        if (postsRes.ok) {
          const postsData = await postsRes.json();
          previousPosts = postsData.posts || [];
        }
      } catch (err) {
        console.warn('Could not fetch previous posts for enrichment:', err);
      }

      // Generate and schedule all posts
      const scheduledPosts: any[] = [];
      
      for (let i = 0; i < schedulePreview.length; i++) {
        console.log(`Generating post ${i + 1} of ${schedulePreview.length}...`);
        const postPlan = schedulePreview[i];
        let isVideo = postPlan.type === 'video';
        const scheduledTime = postPlan.date;
        
        // Enrich the prompt with brand analysis and previous posts
        let enrichedPrompt = context;
        try {
          console.log('🔍 Enriching prompt with brand analysis...');
          const enrichRes = await fetch('/api/enrich-prompt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              firebaseUid: currentUserId,
              campaignContext: context,
              previousPosts: previousPosts
            })
          });
          
          if (enrichRes.ok) {
            const enrichData = await enrichRes.json();
            enrichedPrompt = enrichData.enrichedPrompt || context;
            console.log('✨ Prompt enriched successfully');
          }
        } catch (err) {
          console.warn('Prompt enrichment failed, using original context:', err);
        }

        const fallbackCap = `New from ${(brandIdentity.description || 'Business').split(' ')[0] || 'Business'}`;
        const caption = captions[i] || fallbackCap;
        
        let mediaUrl = '';
        let kind = 'image';

        if (isVideo) {
          // Generate video
          console.log('🎥 Generating video for post', i + 1);
          try {
            const videoResponse = await fetch('/api/generate-video-async', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                prompt: enrichedPrompt,
                campaignContext: context,
                goals: goals,
                firebaseUid: currentUserId,
              })
            });

            if (videoResponse.ok) {
              const videoData = await videoResponse.json();
              const jobId = videoData.videoId;
              
              // Poll for video completion with proper timeout (10 minutes max)
              console.log('⏳ Waiting for video generation...');
              const maxWaitTime = 10 * 60 * 1000; // 10 minutes
              const pollInterval = 15 * 1000; // Check every 15 seconds
              const startTime = Date.now();
              
              let videoCompleted = false;
              while (!videoCompleted && (Date.now() - startTime) < maxWaitTime) {
                await new Promise(resolve => setTimeout(resolve, pollInterval));
                
                try {
                  const statusRes = await fetch(`/api/video-status?videoId=${jobId}&firebaseUid=${currentUserId}`);
                  const statusData = await statusRes.json();
                  
                  console.log(`📊 Video status check: ${statusData.status}`);
                  
                  if (statusData.status === 'completed' && statusData.videoURL?.uri) {
                    mediaUrl = statusData.videoURL.uri;
                    kind = 'video';
                    videoCompleted = true;
                    console.log('✅ Video generated successfully');
                  } else if (statusData.status === 'failed') {
                    console.warn('❌ Video generation failed');
                    break;
                  }
                  // Continue polling if status is 'processing' or 'pending'
                } catch (pollError) {
                  console.warn('⚠️ Video status check failed:', pollError);
                  // Continue polling in case of temporary network issues
                }
              }
              
              if (!videoCompleted) {
                console.warn('⏳ Video generation timed out after 10 minutes, using image instead');
                isVideo = false; // Fall back to image
              }
            }
          } catch (videoError) {
            console.warn('⚠️ Video generation failed, using image instead:', videoError);
          }
        }

        // Generate image if video failed or this is an image post
        if (!isVideo || !mediaUrl) {
          console.log('🎨 Generating image for post', i + 1);
          try {
            const gi = await fetch('/api/generate-image', { 
              method: 'POST', 
              headers: { 'Content-Type': 'application/json' }, 
              body: JSON.stringify({ 
                prompt: enrichedPrompt,
                width: 768, 
                height: 768, 
                num_images: 1, 
                model: 'civitai:102438@133677' 
              }) 
            }).then(r => r.json());
            
            if (gi?.imageURL) {
              // Upload to Cloudinary
              const sign = await fetch('/api/cloudinary/sign', { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify({ folder: `posts/${campaignId}` }) 
              }).then(r => r.json());
              
              const { uploadSigned } = await import('../../../lib/cloudinary-client');
              const up = await uploadSigned(gi.imageURL, sign);
              mediaUrl = up.secure_url;
              kind = 'image';
              console.log('✅ Image generated and uploaded');
            }
          } catch (imageError) {
            console.error('❌ Image generation failed:', imageError);
          }
        }

        // Get Instagram account for scheduling
        let igAccountId = '';
        let token = '';
        try {
          const accountsResponse = await fetch('/api/instagram/accounts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ firebaseUid: currentUserId })
          });
          
          if (accountsResponse.ok) {
            const accountsData = await accountsResponse.json();
            const activeAccount = accountsData.accounts?.find((acc: any) => acc.isActive) || accountsData.accounts?.[0];
            if (activeAccount) {
              igAccountId = activeAccount.igUserId;
              token = activeAccount.token;
            }
          }
        } catch (accountError) {
          console.error('Failed to get Instagram account:', accountError);
        }

        // Schedule to Instagram with automatic posting
        if (igAccountId && token && mediaUrl) {
          try {
            console.log(`📅 Scheduling ${kind} post for ${scheduledTime.toISOString()}`);
            
            let scheduleResponse = await fetch('/api/instagram/schedule', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                firebaseUid: currentUserId,
                igAccountId: igAccountId,
                kind: kind,
                caption: caption,
                media: [mediaUrl],
                scheduledAtUTC: scheduledTime.toISOString(),
                token: token,
                campaignId: campaignId,
                source: 'campaign'
              })
            });

            // If token was refreshed (202), retry the request once
            if (scheduleResponse.status === 202) {
              console.log('🔄 Token was refreshed, retrying schedule request...');
              await new Promise(resolve => setTimeout(resolve, 1000)); // Brief delay
              
              scheduleResponse = await fetch('/api/instagram/schedule', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  firebaseUid: currentUserId,
                  igAccountId: igAccountId,
                  kind: kind,
                  caption: caption,
                  media: [mediaUrl],
                  scheduledAtUTC: scheduledTime.toISOString(),
                  token: token,
                  campaignId: campaignId,
                  source: 'campaign'
                })
              });
            }

            if (scheduleResponse.ok) {
              const scheduleResult = await scheduleResponse.json();
              scheduledPosts.push({
                time: scheduledTime.toISOString(),
                type: kind,
                status: 'scheduled',
                caption: caption.substring(0, 50) + '...'
              });
              console.log(`✅ ${kind} scheduled successfully`);
            } else {
              const error = await scheduleResponse.json();
              console.error(`❌ Failed to schedule ${kind}:`, error);
              
              // Check if user needs to re-authenticate
              if (error.requiresReauth) {
                console.warn('⚠️ Instagram account needs re-authentication');
              }
              
              scheduledPosts.push({
                time: scheduledTime.toISOString(), 
                type: kind,
                status: 'failed',
                error: error.message
              });
            }
          } catch (scheduleError) {
            console.error(`❌ Scheduling error for ${kind}:`, scheduleError);
            scheduledPosts.push({
              time: scheduledTime.toISOString(),
              type: kind, 
              status: 'failed',
              error: 'Network error'
            });
          }
        } else {
          console.warn(`⚠️ Skipping Instagram scheduling - missing account or media (account: ${!!igAccountId}, token: ${!!token}, media: ${!!mediaUrl})`);
          scheduledPosts.push({
            time: scheduledTime.toISOString(),
            type: kind,
            status: 'skipped',
            error: 'No Instagram account or media URL'
          });
        }

        // Also save to database for campaign tracking
        try {
          const postData: any = {
            date: scheduledTime.toISOString(), 
            caption, 
            status: 'Scheduled', 
            campaign_id: campaignId,
            is_video: kind === 'video'
          };
          
          // Use correct field name based on content type
          if (kind === 'video') {
            postData.video_url = mediaUrl;
            postData.image_url = mediaUrl; // Also store in image_url for compatibility
          } else {
            postData.image_url = mediaUrl;
          }
          
          await fetch('/api/posts/bulk', { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify({ 
              firebaseUid: currentUserId, 
              posts: [postData] 
            }) 
          });
        } catch (saveError) {
          console.warn('Failed to save post to database:', saveError);
        }

        // Add to local state
        addPost({ 
          date: scheduledTime, 
          caption, 
          image: mediaUrl, 
          status: PostStatus.SCHEDULED, 
          campaignId: String(campaignId) 
        });
      }

      const successCount = scheduledPosts.filter(p => p.status === 'scheduled').length;
      const failedCount = scheduledPosts.filter(p => p.status === 'failed').length;
      
      alert(`Campaign created with smart scheduling!\n\nSuccessfully scheduled: ${successCount} posts\nFailed: ${failedCount} posts\n\nPosts will be automatically posted at optimal times (:00 and :30 minutes).`);
      
      // Refresh campaign list and go back
      try { 
        const response = await fetch('/api/campaigns/list', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ firebaseUid: currentUserId })
        });
        
        if (response.ok) {
          const data = await response.json();
          setServerCampaigns(data.campaigns || []); 
        }
      } catch (error) {
        console.error('Error loading campaigns:', error);
      }
      setView('list');
      
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveCampaign = () => {
    if (!startDate || !endDate) return;
    const campaign: Campaign = {
      id: editingCampaign?.id || new Date().toISOString(),
      context,
      goals,
      startDate,
      endDate,
      frequency: `${userTotalPosts || recommendedPosts} posts smart schedule`,
      imagePreviews: campaignImagePreviews,
    };
    if (editingCampaign) updateCampaign(campaign);
    else addCampaign(campaign);
    setView('list');
  };

  const handleSchedulePost = (p: Post) => {
    setPostToSchedule(p);
    setScheduleDate(new Date().toISOString().slice(0, 16));
    setShowScheduleModal(true);
  };

  const confirmSchedule = () => {
    if (!postToSchedule) return;
    const d = new Date(scheduleDate);
    updatePost({ ...postToSchedule, date: d, status: PostStatus.SCHEDULED });
    setShowScheduleModal(false);
    setPostToSchedule(null);
  };

  const scheduleToInstagram = (post: Post) => {
    // Round to nearest :00 or :30
    const date = new Date(scheduleDate);
    const minutes = date.getMinutes();
    const roundedMinutes = minutes < 30 ? 0 : 30;
    date.setMinutes(roundedMinutes);
    date.setSeconds(0);
    
    const roundedDateStr = date.toISOString().slice(0, 16);
    const caption = encodeURIComponent(post.caption);
    const url = `/dashboard/instagram?scheduledAt=${encodeURIComponent(roundedDateStr)}&caption=${caption}&source=campaign`;
    window.location.href = url;
  };

  const handleAddGeneratedToPosts = () => {
    generatedPosts.forEach((g) => addPost({ caption: g.caption, date: new Date(), status: PostStatus.DRAFT, campaignId: editingCampaign?.id || '' }));
    alert('Generated captions added to drafts.');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-100">Campaigns</h1>
        {view === 'list' && (
          <Button onClick={handleCreateNewClick}>Create New Campaign</Button>
        )}
      </div>

      {view === 'list' ? (
        <Card>
          <div className="space-y-4">
            {serverCampaigns.length === 0 && (
              <p className="text-gray-400">No campaigns yet. Click “Create New Campaign” to start.</p>
            )}
            {(serverCampaigns.length ? serverCampaigns : campaigns).map((c: any) => (
              <div key={c.id} className="p-4 bg-gray-800/50 rounded-lg border border-gray-700 flex items-center justify-between">
                <div>
                  <h3 className="text-lg text-gray-100 font-semibold">{(c.context || '').slice(0, 60)}{(c.context || '').length > 60 ? '…' : ''}</h3>
                  <p className="text-sm text-gray-400">{(c.start_date || c.startDate)} → {(c.end_date || c.endDate)} · {c.frequency || '2/week'} · {(c.post_count ?? 0)} posts</p>
                  {Array.isArray(c.thumbnails) && c.thumbnails.length > 0 && (
                    <div className="mt-2 flex -space-x-2">
                      {c.thumbnails.map((t: string, i: number) => (
                        <img key={i} src={t} alt="thumb" className="w-10 h-10 rounded object-cover border border-gray-700" />
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={async () => {
                    setViewPostsOf(c.id);
                    try {
                      const data = await fetch(`/api/campaigns/${c.id}/posts`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ firebaseUid: currentUserId })
                      }).then(r => r.ok ? r.json() : Promise.reject(r));
                  const list = data.posts || [];
                  setPostsForCampaign(list);
                  const map: Record<number, string> = {};
                  for (const p of list) map[p.id] = p.caption || '';
                  setEditedCaptions(map);
                  setCurrentPostIndex(0);
                } catch {}
              }}>View / Edit</Button>
                  <Button 
                    variant="outline" 
                    onClick={async () => {
                      if (confirm(`Are you sure you want to delete this campaign and all its posts?\n\nCampaign: ${(c.context || '').slice(0, 60)}...\n\nThis action cannot be undone.`)) {
                        try {
                          const response = await fetch('/api/campaigns/delete', {
                            method: 'DELETE',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              firebaseUid: currentUserId,
                              campaignId: c.id
                            }),
                          });

                          if (response.ok) {
                            const result = await response.json();
                            // Remove from local state
                            setServerCampaigns(prev => prev.filter(campaign => campaign.id !== c.id));
                            alert(`Campaign deleted successfully!\nDeleted ${result.deletedPosts} posts and ${result.deletedScheduledPosts} scheduled posts.`);
                          } else {
                            throw new Error('Failed to delete campaign');
                          }
                        } catch (err: any) {
                          console.error('Delete error:', err);
                          alert('Failed to delete campaign: ' + err.message);
                        }
                      }
                    }}
                    className="text-red-400 hover:text-red-300 border-red-400 hover:border-red-300"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-6">
            <Card title="Campaign Details">
              <div className="space-y-4">
                <Textarea label="Campaign Context / Goal" id="context" value={context} onChange={(e) => setContext(e.target.value)} placeholder="Describe the purpose of your campaign..." />
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Goals</label>
                  <div className="flex flex-wrap gap-2">
                    {goalsOptions.map((g) => (
                      <button key={g} type="button" onClick={() => handleGoalChange(g)} className={`px-3 py-1 rounded-md border ${goals.includes(g) ? 'bg-primary-600 text-white border-primary-600' : 'border-gray-600 text-gray-300 hover:bg-gray-700'}`}>
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <DatePicker label="Start Date" value={startDate} onChange={setStartDate} />
                  <DatePicker label="End Date" value={endDate} onChange={setEndDate} />
                </div>

                {/* Campaign Planning */}
                {recommendedPosts > 0 && (
                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                    <h3 className="text-blue-400 font-semibold mb-4">📊 Campaign Planning</h3>
                    
                    {!showSchedulePreview ? (
                      <>
                        <div className="grid grid-cols-3 gap-4 mb-4">
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">Total Posts</label>
                            <input
                              type="number"
                              min="3"
                              max="50"
                              value={userTotalPosts}
                              onChange={(e) => {
                                const total = parseInt(e.target.value) || 0;
                                setUserTotalPosts(total);
                                // Auto-adjust videos and images to maintain ratio
                                const videos = Math.max(1, Math.ceil(total * 0.2));
                                const images = total - videos;
                                setUserVideos(videos);
                                setUserImages(images);
                              }}
                              className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-gray-100 text-center font-medium"
                            />
                            <div className="text-xs text-gray-500 mt-1">Recommended: {recommendedPosts}</div>
                          </div>
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">Images</label>
                            <input
                              type="number"
                              min="0"
                              value={userImages}
                              onChange={(e) => {
                                const images = parseInt(e.target.value) || 0;
                                setUserImages(images);
                                setUserTotalPosts(images + userVideos);
                              }}
                              className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-green-400 text-center font-medium"
                            />
                            <div className="text-xs text-gray-500 mt-1">Recommended: {recommendedImages}</div>
                          </div>
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">Videos</label>
                            <input
                              type="number"
                              min="1"
                              value={userVideos}
                              onChange={(e) => {
                                const videos = parseInt(e.target.value) || 1;
                                setUserVideos(videos);
                                setUserTotalPosts(userImages + videos);
                              }}
                              className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-purple-400 text-center font-medium"
                            />
                            <div className="text-xs text-gray-500 mt-1">Recommended: {recommendedVideos}</div>
                          </div>
                        </div>
                        
                        <div className="flex justify-between items-center">
                          <div className="text-xs text-gray-400">
                            Posts will be scheduled at optimal times (:00 and :30 minutes)
                          </div>
                          <button
                            onClick={handleGenerateSchedulePreview}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium"
                          >
                            Review Schedule →
                          </button>
                        </div>
                      </>
                    ) : (
                      <div>
                        <div className="flex justify-between items-center mb-4">
                          <div className="text-sm text-gray-300">
                            {schedulePreview.length} posts scheduled • {schedulePreview.filter(p => p.type === 'video').length} videos • {schedulePreview.filter(p => p.type === 'image').length} images
                          </div>
                          <button
                            onClick={() => setShowSchedulePreview(false)}
                            className="text-blue-400 hover:text-blue-300 text-sm"
                          >
                            ← Back to Edit
                          </button>
                        </div>
                        
                        <div className="max-h-60 overflow-y-auto space-y-2 mb-4">
                          {schedulePreview.map((post, index) => (
                            <div key={index} className="flex items-center gap-3 p-2 bg-gray-700/50 rounded">
                              <div className="text-sm text-gray-300 w-24">
                                {post.date.toLocaleDateString()}
                              </div>
                              <input
                                type="time"
                                value={post.date.toTimeString().slice(0, 5)}
                                onChange={(e) => updatePostTime(index, e.target.value)}
                                className="px-2 py-1 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm w-20"
                              />
                              <select
                                value={post.type}
                                onChange={(e) => updatePostType(index, e.target.value as 'video' | 'image')}
                                className="px-2 py-1 bg-gray-600 border border-gray-500 rounded text-gray-100 text-sm w-20"
                              >
                                <option value="image">📷 Image</option>
                                <option value="video">🎥 Video</option>
                              </select>
                              <div className="text-xs text-gray-400 flex-1">
                                Post #{index + 1}
                              </div>
                            </div>
                          ))}
                        </div>
                        
                        <div className="flex justify-end">
                          <button
                            onClick={handleGeneratePosts}
                            disabled={isLoading}
                            className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium disabled:opacity-50"
                          >
                            {isLoading ? 'Generating Campaign...' : 'Generate Campaign'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Inspiration Images</label>
                  <input type="file" accept="image/*" multiple onChange={handleCampaignFileChange} className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-500/10 file:text-primary-300 hover:file:bg-primary-500/20" />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {campaignImagePreviews.map((src, i) => {
                      // Detect video URLs (HeyGen, local API, or file extensions)
                      const isVideo = src.includes('/api/videos/') || 
                                    src.includes('heygen.ai') || 
                                    src.includes('.mp4') || 
                                    src.includes('.mov') || 
                                    src.includes('.webm');
                      
                      return isVideo ? (
                        <video 
                          key={i} 
                          src={src} 
                          className="h-16 w-16 object-cover rounded"
                          muted
                          controls
                        />
                      ) : (
                        <img key={i} src={src} alt={`preview-${i}`} className="h-16 w-16 object-cover rounded" />
                      );
                    })}
                  </div>
                </div>

              </div>
            </Card>

            {generatedVideoUrl && (
              <Card title="Generated Video">
                <div className="mt-4">
                  <video 
                    src={generatedVideoUrl} 
                    controls 
                    className="w-full rounded-lg shadow-lg max-h-[400px]"
                  >
                    Your browser does not support the video tag.
                  </video>
                </div>
              </Card>
            )}

            {generatedPosts.length > 0 && (
              <Card title="Generated Captions">
                <div className="space-y-3">
                  {generatedPosts.map((g, idx) => (
                    <div key={idx} className="p-3 bg-gray-800/50 rounded border border-gray-700 flex items-start justify-between gap-3">
                      <p className="text-gray-200 text-sm flex-1">{g.caption}</p>
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => addPost({ caption: g.caption, date: new Date(), status: PostStatus.DRAFT, campaignId: editingCampaign?.id || '' })}>Add to Drafts</Button>
                        <Button onClick={() => handleSchedulePost({ id: Math.random().toString(), caption: g.caption, date: new Date(), status: PostStatus.SCHEDULED, campaignId: editingCampaign?.id || '' })}>Schedule</Button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <Button variant="outline" onClick={handleAddGeneratedToPosts}>Add All to Drafts</Button>
                </div>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card title="Schedule Post">
              <p className="text-sm text-gray-400">Pick a date/time and confirm to schedule a post from your generated captions or drafts.</p>
            </Card>
          </div>
        </div>
      )}

      <Modal isOpen={showScheduleModal} onClose={() => setShowScheduleModal(false)} title="Schedule Post">
        <div className="space-y-4">
          <Input label="Date/Time" id="schedule_dt" type="datetime-local" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} />
          <div className="space-y-3">
            <div className="text-sm text-gray-400">
              Choose how to schedule this post:
            </div>
            <div className="flex flex-col gap-2">
              <Button 
                variant="primary" 
                onClick={() => {
                  if (postToSchedule) {
                    scheduleToInstagram(postToSchedule);
                  }
                }}
                className="w-full"
              >
                📸 Schedule to Instagram
              </Button>
              <div className="text-xs text-gray-500 text-center">
                (Recommended - Posts to Instagram with media upload)
              </div>
            </div>
            <div className="border-t border-gray-600 my-3"></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowScheduleModal(false)}>Cancel</Button>
              <Button variant="outline" onClick={confirmSchedule}>Add to Local Calendar</Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Posts editor modal as carousel */}
      <Modal isOpen={viewPostsOf !== null} onClose={() => setViewPostsOf(null)} title="Edit Captions">
        {postsForCampaign.length > 0 ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={() => setCurrentPostIndex((i) => Math.max(0, i - 1))} disabled={currentPostIndex === 0}>
                ← Prev
              </Button>
              <span className="text-sm text-gray-400">{currentPostIndex + 1} / {postsForCampaign.length}</span>
              <Button variant="outline" onClick={() => setCurrentPostIndex((i) => Math.min(postsForCampaign.length - 1, i + 1))} disabled={currentPostIndex >= postsForCampaign.length - 1}>
                Next →
              </Button>
            </div>
            {(() => {
              const p = postsForCampaign[currentPostIndex];
              if (!p) return null;
              return (
                <div className="space-y-3">
                  {p.image_url && (
                    p.is_video ? (
                      <video 
                        src={p.image_url} 
                        controls
                        className="w-full max-h-[50vh] rounded border border-gray-700"
                      >
                        Your browser does not support the video tag.
                      </video>
                    ) : (
                      <img 
                        src={p.image_url} 
                        alt="post" 
                        className="w-full max-h-[50vh] object-contain rounded border border-gray-700" 
                      />
                    )
                  )}
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Caption</label>
                    <textarea
                      value={editedCaptions[p.id] ?? ''}
                      onChange={(e) => setEditedCaptions((m) => ({ ...m, [p.id]: e.target.value }))}
                      className="w-full min-h-[96px] px-2 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100"
                    />
                    <div className="mt-1 text-xs text-gray-400">{new Date(p.date).toLocaleString()}</div>
                  </div>
                </div>
              );
            })()}
            <div className="flex justify-end gap-2">
              {(() => {
                const p = postsForCampaign[currentPostIndex];
                return p?.status === 'Scheduled' && (
                  <Button
                    variant="primary"
                    onClick={async () => {
                      if (confirm('Post this content to Instagram immediately?')) {
                        try {
                          const postData = {
                            firebaseUid: currentUserId,
                            postId: p.id,
                            caption: editedCaptions[p.id] || p.caption,
                            imageUrl: p.image_url,
                            isVideo: p.is_video || p.image_url?.includes('heygen.ai') || p.image_url?.includes('.mp4') || false
                          };
                          console.log('🔍 [FIXED] Sending POST to /api/posts/postnow:', postData);
                          
                          const response = await fetch('/api/posts/postnow', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(postData),
                          });
                          
                          console.log('🔍 Response status:', response.status);
                          console.log('🔍 Response headers:', response.headers);

                          if (response.ok) {
                            const result = await response.json();
                            alert('Posted to Instagram successfully!');
                            // Refresh the posts
                            const data = await fetch(`/api/campaigns/${viewPostsOf}/posts`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ firebaseUid: currentUserId })
                            }).then(r => r.json());
                            setPostsForCampaign(data.posts || []);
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
                  >
                    Post Now
                  </Button>
                );
              })()}
              <Button variant="outline" onClick={() => setViewPostsOf(null)}>Close</Button>
              <Button
                onClick={async () => {
                  const p = postsForCampaign[currentPostIndex];
                  if (!p) return setViewPostsOf(null);
                  setSavingEdits(true);
                  try {
                    const val = editedCaptions[p.id];
                    if (val !== p.caption) {
                      await fetch('/api/posts/update', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.id, caption: val }) });
                    }
                    // refresh and sync
                    const data = await fetch(`/api/campaigns/${viewPostsOf}/posts`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ firebaseUid: currentUserId })
                    }).then(r => r.json());
                    const updated = data.posts || [];
                    setPostsForCampaign(updated);
                    if (viewPostsOf !== null) syncCalendarCaptions(viewPostsOf, updated);
                    alert('Caption saved');
                  } finally {
                    setSavingEdits(false);
                  }
                }}
                disabled={savingEdits}
              >{savingEdits ? 'Saving…' : 'Save'}</Button>
            </div>
          </div>
        ) : (
          <div className="text-gray-400">No posts</div>
        )}
      </Modal>

      {isLoading && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <Spinner />
        </div>
      )}
    </div>
  );
};

export default CampaignsPage;
