import React, { useState, useMemo, useEffect } from 'react';
import { useAppContext } from '../../../context/AppContext';
import Card from '../../dashboard/ui/Card';
import Button from '../../dashboard/ui/Button';

// Instagram Post types
interface ScheduledPost {
  id: string;
  igAccountId: string;
  kind: 'image' | 'video' | 'reel' | 'carousel';
  caption: string;
  media: string[];
  scheduledAt: string;
  status: 'queued' | 'running' | 'done' | 'failed';
  attempts: number;
  lastError?: string;
  publishedMediaId?: string;
  campaignId?: string;
  campaignName?: string;
  source?: string;
}

const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const CalendarPage: React.FC = () => {
  const { currentUserId } = useAppContext();
  const [currentDate, setCurrentDate] = useState<Date | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(true);

  // Load Instagram scheduled posts
  useEffect(() => {
    if (currentUserId) {
      loadScheduledPosts();
    }
  }, [currentUserId]);

  // Set initial dates only on client to avoid SSR mismatch
  useEffect(() => {
    if (currentDate === null) {
      setCurrentDate(new Date());
    }
    if (selectedDate === null) {
      setSelectedDate(new Date());
    }
  }, []);

  const loadScheduledPosts = async () => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/instagram/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firebaseUid: currentUserId }),
      });

      if (!response.ok) {
        throw new Error('Failed to load scheduled posts');
      }

      const data = await response.json();
      setScheduledPosts(data.scheduledPosts || []);
    } catch (err: any) {
      console.error('Load scheduled posts error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Only calculate calendar dates if currentDate is set
  const startOfMonth = currentDate ? new Date(currentDate.getFullYear(), currentDate.getMonth(), 1) : null;
  const endOfMonth = currentDate ? new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0) : null;
  const startDate = startOfMonth ? new Date(startOfMonth) : null;
  if (startDate) startDate.setDate(startDate.getDate() - startDate.getDay());
  const endDate = endOfMonth ? new Date(endOfMonth) : null;
  if (endDate) endDate.setDate(endDate.getDate() + (6 - endDate.getDay()));

  const calendarDays = useMemo(() => {
    if (!startDate || !endDate) return [];
    const days = [] as Date[];
    let day = new Date(startDate);
    while (day <= endDate) {
      days.push(new Date(day));
      day.setDate(day.getDate() + 1);
    }
    return days;
  }, [startDate, endDate]);

  const postsByDate = useMemo(() => {
    const map = new Map<string, ScheduledPost[]>();
    scheduledPosts.forEach((post) => {
      const dateKey = post.scheduledAt.split('T')[0];
      if (!map.has(dateKey)) {
        map.set(dateKey, []);
      }
      map.get(dateKey)!.push(post);
    });
    return map;
  }, [scheduledPosts]);

  const selectedDayPosts = useMemo(() => {
    if (!selectedDate) return [] as ScheduledPost[];
    const dateKey = selectedDate.toISOString().split('T')[0];
    return postsByDate.get(dateKey) || [];
  }, [selectedDate, postsByDate]);

  const changeMonth = (offset: number) => {
    if (currentDate) {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1));
    }
  };

  const statusColors: Record<string, string> = {
    'queued': 'bg-yellow-500/20 text-yellow-300',
    'running': 'bg-blue-500/20 text-blue-300',
    'done': 'bg-green-500/20 text-green-300',
    'failed': 'bg-red-500/20 text-red-300',
  };

  // Show loading state
  if (loading || !currentDate || !selectedDate) {
    return <div className="h-full flex items-center justify-center text-gray-400">Loading calendar...</div>;
  }

  return (
    <div className="h-full flex flex-col space-y-6">
      <h1 className="text-3xl font-bold text-gray-100">Content Calendar</h1>
      <Card className="flex-grow flex flex-col max-w-4xl mx-auto w-full">
        <div className="flex justify-between items-center mb-4">
          <Button variant="outline" onClick={() => changeMonth(-1)}>Previous</Button>
          <h2 className="text-xl font-semibold">
            {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
          </h2>
          <Button variant="outline" onClick={() => changeMonth(1)}>Next</Button>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {daysOfWeek.map((day) => (
            <div key={day} className="pb-2 text-center font-semibold text-sm text-gray-400">{day}</div>
          ))}
          {calendarDays.map((day) => {
            const dateKey = day.toISOString().split('T')[0];
            const dayPosts = postsByDate.get(dateKey) || [];
            const isCurrentMonth = day.getMonth() === currentDate.getMonth();
            const isToday = new Date().toDateString() === day.toDateString();
            const isSelected = selectedDate?.toDateString() === day.toDateString();

            return (
              <div
                key={day.toISOString()}
                className={`relative p-2 aspect-square rounded-lg cursor-pointer transition-colors ${
                  isCurrentMonth ? 'bg-gray-800 hover:bg-gray-700/70' : 'bg-gray-900/50 text-gray-600 hover:bg-gray-800/50'
                } ${isSelected ? '!bg-primary-500/20 border border-primary-500' : 'border border-transparent'}`}
                onClick={() => setSelectedDate(day)}
              >
                <time dateTime={dateKey} className={`text-sm ${isToday ? 'bg-primary-600 text-white rounded-full w-6 h-6 flex items-center justify-center font-bold' : ''}`}>
                  {day.getDate()}
                </time>
                <div className="mt-1 space-y-1 overflow-hidden">
                  {dayPosts.slice(0, 2).map((post) => (
                    <div key={post.id} className={`w-full text-left text-xs p-1 rounded-sm truncate ${statusColors[post.status]}`}>
                      {post.caption}
                    </div>
                  ))}
                  {dayPosts.length > 2 && (
                    <div className="text-xs text-gray-400 mt-1">+{dayPosts.length - 2} more</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {selectedDate && (
        <Card 
          title={`Posts for ${selectedDate.toLocaleDateString('default', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`}
          actions={
            <Button 
              variant="primary" 
              size="sm" 
              onClick={() => {
                // Pre-fill the selected date and redirect to Instagram page
                const dateStr = selectedDate.toISOString().slice(0, 16);
                const url = `/dashboard/instagram?scheduledAt=${encodeURIComponent(dateStr)}&source=calendar`;
                window.location.href = url;
              }}
            >
              Schedule Post
            </Button>
          }
        >
          {selectedDayPosts.length > 0 ? (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {selectedDayPosts.map((post) => (
                <div key={post.id} className="flex items-start space-x-4 p-3 bg-gray-700/50 rounded-lg">
                  {post.media && post.media.length > 0 && (
                    <img
                      src={post.media[0]}
                      alt="Post visual"
                      className="rounded-md h-24 w-24 object-cover"
                    />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs text-gray-400 uppercase">{post.kind}</span>
                      {post.media && post.media.length > 1 && (
                        <span className="text-xs text-gray-400">+{post.media.length - 1} more</span>
                      )}
                      {post.source && (
                        <span className="text-xs text-blue-400 bg-blue-500/10 px-1 rounded">
                          {post.source}
                        </span>
                      )}
                      {post.campaignName && (
                        <span className="text-xs text-green-400 bg-green-500/10 px-1 rounded">
                          {post.campaignName}
                        </span>
                      )}
                    </div>
                    <p className="text-gray-300 text-sm">{post.caption}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColors[post.status]}`}>
                        {post.status}
                      </span>
                      <p className="text-xs text-gray-400">{new Date(post.scheduledAt).toLocaleTimeString()}</p>
                    </div>
                    {post.lastError && (
                      <p className="text-xs text-red-400 mt-1">Error: {post.lastError}</p>
                    )}
                    {post.publishedMediaId && (
                      <p className="text-xs text-green-400 mt-1">Published: {post.publishedMediaId}</p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    {post.status === 'queued' && (
                      <button
                        onClick={async () => {
                          if (confirm('Post this content to Instagram immediately?')) {
                            try {
                              const response = await fetch('/api/posts/postnow', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  firebaseUid: currentUserId,
                                  postId: post.id,
                                  caption: post.caption,
                                  imageUrl: post.media?.[0],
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
                        className="text-green-400 hover:text-green-300 text-xs px-2 py-1 rounded border border-green-400 hover:border-green-300"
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
                              // Remove from local state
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
                      className="text-red-400 hover:text-red-300 text-xs px-2 py-1 rounded border border-red-400 hover:border-red-300"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400">No posts scheduled for this day.</p>
          )}
        </Card>
      )}
    </div>
  );
};

export default CalendarPage;

