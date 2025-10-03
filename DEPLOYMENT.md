# Deployment Guide - Mood Map Dashboard

This guide covers deployment options and detailed instructions for deploying the Mood Map Dashboard.

## Table of Contents

- [Quick Deployment with Lovable](#quick-deployment-with-lovable)
- [Self-Hosting Options](#self-hosting-options)
- [Environment Configuration](#environment-configuration)
- [Database Setup](#database-setup)
- [Edge Functions Deployment](#edge-functions-deployment)
- [Custom Domain Setup](#custom-domain-setup)
- [CI/CD with GitHub Actions](#cicd-with-github-actions)

## Quick Deployment with Lovable

### Option 1: Direct Publish

1. In the Lovable editor, click the **Publish** button in the top right
2. Your app will be automatically deployed to: `https://<your-project>.lovable.app`
3. Edge functions and database are automatically configured
4. SSL certificate is automatically provisioned

**Deployment Time**: ~2-3 minutes

### Option 2: Connect to GitHub

1. Click **GitHub** → **Connect to GitHub** in the Lovable editor
2. Authorize the Lovable GitHub App
3. Select your GitHub account/organization
4. Click **Create Repository**
5. Every change in Lovable automatically syncs to GitHub
6. Every push to GitHub automatically deploys to Lovable

**Benefits**:
- Version control with Git
- Collaborative development
- Automatic deployments
- Code backup

## Self-Hosting Options

### Prerequisites for All Options

- Node.js 18+ or Bun runtime
- A Supabase project (if not using Lovable Cloud)
- Environment variables configured

### Option 1: Vercel

#### Step 1: Build Configuration

Create `vercel.json` in your project root:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "env": {
    "VITE_SUPABASE_URL": "@supabase-url",
    "VITE_SUPABASE_PUBLISHABLE_KEY": "@supabase-key",
    "VITE_SUPABASE_PROJECT_ID": "@supabase-project-id"
  }
}
```

#### Step 2: Deploy

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Add environment variables
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_PUBLISHABLE_KEY
vercel env add VITE_SUPABASE_PROJECT_ID

# Deploy to production
vercel --prod
```

#### Step 3: Configure Edge Functions

Supabase Edge Functions need to be deployed separately to your Supabase project:

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref <your-project-id>

# Deploy functions
supabase functions deploy analyze-sentiment
supabase functions deploy parse-document

# Set secrets
supabase secrets set LOVABLE_API_KEY=<your-key>
```

### Option 2: Netlify

#### Step 1: Build Configuration

Create `netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[build.environment]
  NODE_VERSION = "18"
```

#### Step 2: Deploy

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login
netlify login

# Initialize
netlify init

# Add environment variables in Netlify dashboard
# Site settings → Environment variables

# Deploy
netlify deploy --prod
```

### Option 3: AWS Amplify

#### Step 1: Connect Repository

1. Go to AWS Amplify Console
2. Click **New app** → **Host web app**
3. Connect your GitHub repository
4. Select the branch to deploy

#### Step 2: Build Settings

```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: dist
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
```

#### Step 3: Environment Variables

Add in Amplify Console → App settings → Environment variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_PROJECT_ID`

### Option 4: Docker

#### Create Dockerfile

```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

#### Create nginx.conf

```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
}
```

#### Build and Run

```bash
# Build image
docker build -t mood-map-dashboard .

# Run container
docker run -d \
  -p 80:80 \
  -e VITE_SUPABASE_URL=<your-url> \
  -e VITE_SUPABASE_PUBLISHABLE_KEY=<your-key> \
  -e VITE_SUPABASE_PROJECT_ID=<your-id> \
  mood-map-dashboard
```

## Environment Configuration

### Required Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_SUPABASE_URL` | Your Supabase project URL | `https://xyz.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/public key | `eyJhbGci...` |
| `VITE_SUPABASE_PROJECT_ID` | Supabase project ID | `bnktbwhiptvjtvfktcat` |

### Secrets (Edge Functions Only)

| Variable | Description | Where to Set |
|----------|-------------|--------------|
| `LOVABLE_API_KEY` | Lovable AI API key | Supabase Edge Function Secrets |
| `SUPABASE_URL` | Auto-configured in edge functions | Automatic |
| `SUPABASE_SERVICE_ROLE_KEY` | Auto-configured in edge functions | Automatic |

### Setting Environment Variables

#### Lovable Cloud
- Automatically configured, no action needed

#### Vercel
```bash
vercel env add VITE_SUPABASE_URL
```

#### Netlify
```bash
netlify env:set VITE_SUPABASE_URL "https://xyz.supabase.co"
```

#### AWS Amplify
- Set in Console → Environment variables

#### Docker
```bash
docker run -e VITE_SUPABASE_URL="..." -e VITE_SUPABASE_PUBLISHABLE_KEY="..." ...
```

## Database Setup

### For Self-Hosted Deployments

If not using Lovable Cloud, you need to set up your own Supabase project:

#### Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Note your project URL and API keys

#### Step 2: Run Migrations

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref <your-project-id>

# Run migrations
supabase db push
```

#### Step 3: Configure RLS Policies

The migrations include basic RLS policies. For production, update them:

```sql
-- Drop permissive policies
DROP POLICY IF EXISTS "Enable read access for all users" ON sentiment_analyses;
DROP POLICY IF EXISTS "Enable insert access for all users" ON sentiment_analyses;

-- Add user-specific policies
CREATE POLICY "Users can view their own analyses"
ON sentiment_analyses FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own analyses"
ON sentiment_analyses FOR INSERT
WITH CHECK (user_id = auth.uid());
```

## Edge Functions Deployment

### Deploying to Supabase

```bash
# Deploy individual function
supabase functions deploy analyze-sentiment

# Deploy all functions
supabase functions deploy

# Set secrets
supabase secrets set LOVABLE_API_KEY=<your-api-key>

# View logs
supabase functions logs analyze-sentiment
```

### Function URLs

After deployment, your functions will be available at:
```
https://<project-id>.supabase.co/functions/v1/analyze-sentiment
https://<project-id>.supabase.co/functions/v1/parse-document
```

### Testing Edge Functions

```bash
# Test analyze-sentiment
curl -X POST \
  https://<project-id>.supabase.co/functions/v1/analyze-sentiment \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <anon-key>" \
  -d '{"text": "This is a great product!"}'

# Test parse-document
curl -X POST \
  https://<project-id>.supabase.co/functions/v1/parse-document \
  -H "Authorization: Bearer <anon-key>" \
  -F "file=@document.pdf"
```

## Custom Domain Setup

### With Lovable (Paid Plan Required)

1. Go to Project Settings → Domains
2. Click **Add Custom Domain**
3. Enter your domain (e.g., `dashboard.yourdomain.com`)
4. Add the provided DNS records to your domain provider:

```
Type: CNAME
Name: dashboard (or @)
Value: <provided-by-lovable>.lovable.app
```

5. Wait for DNS propagation (up to 24 hours)
6. SSL certificate is automatically provisioned

### With Vercel

```bash
vercel domains add yourdomain.com
```

Then add DNS records:
```
Type: CNAME
Name: @
Value: cname.vercel-dns.com
```

### With Netlify

1. Site settings → Domain management
2. Add custom domain
3. Configure DNS records

## CI/CD with GitHub Actions

### Continuous Deployment Workflow

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build-and-test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Run linter
        run: npm run lint

      - name: Build project
        run: npm run build
        env:
          VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
          VITE_SUPABASE_PUBLISHABLE_KEY: ${{ secrets.VITE_SUPABASE_PUBLISHABLE_KEY }}
          VITE_SUPABASE_PROJECT_ID: ${{ secrets.VITE_SUPABASE_PROJECT_ID }}

      - name: Deploy to Vercel
        if: github.ref == 'refs/heads/main'
        run: vercel --prod --token=${{ secrets.VERCEL_TOKEN }}
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
```

### Supabase Functions Deployment

Create `.github/workflows/deploy-functions.yml`:

```yaml
name: Deploy Edge Functions

on:
  push:
    branches: [main]
    paths:
      - 'supabase/functions/**'

jobs:
  deploy-functions:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3

      - name: Setup Supabase CLI
        uses: supabase/setup-cli@v1

      - name: Deploy functions
        run: |
          supabase functions deploy analyze-sentiment
          supabase functions deploy parse-document
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
          PROJECT_ID: ${{ secrets.SUPABASE_PROJECT_ID }}
```

## Monitoring & Logging

### Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to **Edge Functions** → **Logs**
3. View real-time logs and errors

### Error Tracking

Consider integrating:
- **Sentry** for error tracking
- **LogRocket** for session replay
- **Datadog** for application monitoring

### Performance Monitoring

1. Enable Vercel Analytics (if using Vercel)
2. Use Lighthouse for performance audits
3. Monitor Core Web Vitals

## Troubleshooting Deployment

### Build Fails

**Error**: `Cannot find module '@/components/...'`
- **Solution**: Check `tsconfig.json` paths are correct, run `npm install`

**Error**: `Environment variable not found`
- **Solution**: Ensure all required env vars are set in deployment platform

### Function Deployment Fails

**Error**: `LOVABLE_API_KEY not found`
- **Solution**: Set secrets using `supabase secrets set LOVABLE_API_KEY=...`

**Error**: `Function exceeds size limit`
- **Solution**: Reduce dependencies, optimize imports

### Database Connection Issues

**Error**: `Cannot connect to database`
- **Solution**: Check Supabase URL and keys, verify RLS policies

**Error**: `Row level security violation`
- **Solution**: Review RLS policies, ensure user authentication

## Production Checklist

- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] RLS policies implemented (if authentication added)
- [ ] Edge functions deployed and tested
- [ ] SSL certificate configured
- [ ] Custom domain configured (optional)
- [ ] Error tracking set up
- [ ] Performance monitoring enabled
- [ ] Backup strategy in place
- [ ] Rate limiting configured
- [ ] Security headers added
- [ ] CORS policies reviewed
- [ ] Analytics integrated

## Rollback Procedure

### Lovable Cloud

1. Go to project history
2. Find the last working version
3. Click "Revert to this version"

### Vercel

```bash
# List deployments
vercel ls

# Promote a previous deployment
vercel promote <deployment-url>
```

### With Git

```bash
# Find the commit hash
git log

# Revert to specific commit
git revert <commit-hash>
git push
```

## Support & Resources

- [Lovable Documentation](https://docs.lovable.dev)
- [Supabase Documentation](https://supabase.com/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [Netlify Documentation](https://docs.netlify.com)

---

For deployment issues, contact support@lovable.dev
