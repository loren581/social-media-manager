# Instagram Scheduled Posts Setup

This guide explains how to set up automated execution of scheduled Instagram posts using GitHub Actions.

## 🎯 How It Works

1. **Users schedule posts** via the Instagram dashboard
2. **Posts are stored** in Firestore with `status: 'queued'`
3. **GitHub Actions runs every 5 minutes** and calls the worker endpoint
4. **Worker processes** due posts and publishes them to Instagram
5. **Monitoring runs hourly** to catch any missed posts

## 🔧 Required GitHub Secrets

You need to add these secrets to your GitHub repository:

### 1. Go to Repository Settings
- Navigate to your repo → Settings → Secrets and variables → Actions

### 2. Add Required Secrets

| Secret Name | Description | Example |
|-------------|-------------|---------|
| `SITE_URL` | Your deployed Netlify site URL | `https://your-site.netlify.app` |
| `WORKER_SECRET` | Secret token for worker authentication | `your-secure-random-string-123` |

### 3. Setting Up Secrets

```bash
# SITE_URL - Your deployed site URL (no trailing slash)
SITE_URL=https://your-site.netlify.app

# WORKER_SECRET - Must match the one in your Netlify environment variables
WORKER_SECRET=your-worker-secret-token-here
```

## 🚀 Deployment Steps

### 1. Deploy to Netlify
Make sure your site is deployed and the environment variables are set:
- `WORKER_SECRET` - Same value as in GitHub secrets

### 2. Test the System

#### Manual Test (Recommended)
1. Go to GitHub → Actions tab
2. Select "Test Instagram Worker" workflow
3. Click "Run workflow"
4. Choose "status-only" for initial test
5. Check the results

#### Schedule a Test Post
1. Use your Instagram dashboard to schedule a post 2-3 minutes in the future
2. Wait for the next 5-minute interval
3. Check if the post was published
4. View logs in GitHub Actions

### 3. Monitor the System

The system includes automatic monitoring:
- **Every 5 minutes**: Process scheduled posts
- **Every hour**: Check for overdue posts and system health

## 📊 Monitoring & Logs

### GitHub Actions Logs
- View real-time execution in the Actions tab
- Download artifacts for detailed logs
- Monitor success/failure rates

### Status Endpoint
Check system status manually:
```bash
curl -H "Authorization: Bearer YOUR_WORKER_SECRET" \
  https://your-site.netlify.app/api/instagram/status
```

### Expected Response
```json
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "queue": {
    "total": 5,
    "overdue": 0,
    "running": 1,
    "next": {
      "id": "post123",
      "scheduledAt": "2024-01-15T11:00:00.000Z",
      "minutesUntil": 30
    }
  },
  "recent24h": {
    "total": 10,
    "completed": 9,
    "failed": 1,
    "retried": 2,
    "successRate": 90
  },
  "needsAction": false
}
```

## 🔍 Troubleshooting

### Common Issues

#### 1. GitHub Actions Not Running
- Check if workflows are enabled in repository settings
- Verify secrets are correctly set
- Check workflow file syntax

#### 2. Worker Authentication Failed
```
❌ Response Code: 401
```
**Solution**: Verify `WORKER_SECRET` matches in both GitHub secrets and Netlify environment variables

#### 3. Site URL Issues
```
❌ curl: Could not resolve host
```
**Solution**: Check `SITE_URL` secret is correct (no trailing slash)

#### 4. Posts Not Processing
- Check Instagram token validity
- Verify Firestore permissions
- Check worker logs for specific errors

### Manual Trigger
If automatic scheduling fails, manually trigger:
```bash
curl -X POST \
  -H "Authorization: Bearer YOUR_WORKER_SECRET" \
  https://your-site.netlify.app/api/instagram/worker
```

## 📈 Performance Notes

- **5-minute intervals** provide good balance of timeliness vs. API limits
- **Rate limiting** built into worker (25 posts per account per 24h)
- **Retry logic** handles temporary Instagram API issues
- **Monitoring** catches stuck or failed posts

## 🔒 Security

- Worker endpoint requires secret token
- All Instagram tokens stored securely in Firestore
- GitHub Actions logs don't expose sensitive data
- Rate limiting prevents API abuse

## 📚 Workflow Files

- `scheduled-posts.yml` - Main 5-minute scheduler
- `monitor-posts.yml` - Hourly monitoring  
- `test-worker.yml` - Manual testing workflow

## 📝 Recent Updates

- **Updated to `actions/upload-artifact@v4`** for improved performance (up to 10x faster)
- **Enhanced artifact handling** with immediate availability and better compression
- **Improved error handling** and logging capabilities