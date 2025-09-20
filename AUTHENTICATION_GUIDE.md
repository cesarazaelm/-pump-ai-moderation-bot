# 🔐 GitHub Authentication Guide

## Method 1: Personal Access Token (Easiest)

### Step 1: Create a Personal Access Token
1. **Go to GitHub**: [https://github.com/settings/tokens](https://github.com/settings/tokens)
2. **Click**: "Generate new token (classic)"
3. **Note**: Give it a name like "Pump AI Moderation Bot"
4. **Expiration**: Choose "No expiration" or "90 days"
5. **Scopes**: Select "repo" (this gives full repository access)
6. **Click**: "Generate token"
7. **Copy**: The token immediately (you won't see it again!)

### Step 2: Use the Token
When Git prompts for credentials:
- **Username**: `cesarazaelm`
- **Password**: `paste_your_token_here` (NOT your GitHub password)

## Method 2: GitHub CLI (Alternative)

### Step 1: Install GitHub CLI
```bash
brew install gh
```

### Step 2: Authenticate
```bash
gh auth login
```
Follow the prompts:
- Choose "GitHub.com"
- Choose "HTTPS"
- Choose "Login with a web browser"
- Follow the browser authentication

### Step 3: Push
```bash
git push -u origin main
```

## Method 3: SSH Key (Most Secure)

### Step 1: Generate SSH Key
```bash
ssh-keygen -t ed25519 -C "your_email@example.com"
```
- Press Enter for default location
- Optionally add a passphrase

### Step 2: Add to SSH Agent
```bash
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519
```

### Step 3: Add to GitHub
1. Copy your public key:
   ```bash
   cat ~/.ssh/id_ed25519.pub
   ```
2. Go to [GitHub SSH Keys](https://github.com/settings/ssh/new)
3. Paste the key and save

### Step 4: Change Remote URL
```bash
git remote set-url origin git@github.com:cesarazaelm/-pump-ai-moderation-bot.git
```

### Step 5: Push
```bash
git push -u origin main
```

## Troubleshooting

### If you get "Device not configured" error:
```bash
git config --global credential.helper osxkeychain
```

### If you get "Permission denied" error:
- Make sure your token has "repo" scope
- Check that your username is correct
- Verify the repository URL is correct

### If you get "Repository not found" error:
- Make sure the repository exists at: https://github.com/cesarazaelm/-pump-ai-moderation-bot
- Check that you have push access to the repository

