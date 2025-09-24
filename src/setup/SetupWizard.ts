import * as readline from 'readline';
import { HeliusService } from '../blockchain/HeliusService';
import { PumpClient } from '../client/PumpClient';
import { AIReplyEngine } from '../reply/AIReplyEngine';
import { BotConfig } from '../types';

export class SetupWizard {
    private rl: readline.Interface;
    private config: Partial<BotConfig> = {};

    constructor() {
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
    }

    async start(): Promise<BotConfig> {
        console.log('\n🚀 Welcome to Pump AI Moderation Bot Setup Wizard!\n');
        console.log('This wizard will guide you through setting up your bot step by step.\n');

        try {
            await this.collectRoomInfo();
            await this.collectAuthentication();
            await this.collectAPIs();
            await this.collectModerationSettings();
            await this.collectVoiceSettings();
            await this.collectOBSSettings();
            await this.validateConfiguration();

            const finalConfig = this.config as BotConfig;
            console.log('\n✅ Setup completed successfully!\n');

            await this.saveConfiguration(finalConfig);
            return finalConfig;
        } catch (error) {
            console.error('\n❌ Setup failed:', error);
            throw error;
        } finally {
            this.rl.close();
        }
    }

    private async collectRoomInfo(): Promise<void> {
        console.log('📱 Step 1: Pump.fun Room Configuration');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        const roomId = await this.askQuestion(
            'Enter your Pump.fun Room ID (e.g., 7eYhtkjD8yZ5VNvLnLvxX6FQbn3R6MuujNmGpv54pump): ',
            'Room ID is required'
        );

        this.config.roomId = roomId;
        console.log(`✅ Room ID set: ${roomId}\n`);
    }

    private async collectAuthentication(): Promise<void> {
        console.log('🔐 Step 2: Authentication Setup');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        console.log('To moderate messages (delete, block users), you need a Pump.fun JWT token.');
        console.log('To get your token:');
        console.log('1. Go to pump.fun in your browser');
        console.log('2. Open Developer Tools (F12)');
        console.log('3. Go to Network tab');
        console.log('4. Send a message in the chat');
        console.log('5. Look for WebSocket messages and find the "token" field\n');

        const hasToken = await this.askYesNo('Do you have a Pump.fun JWT token? (y/n): ');

        if (hasToken) {
            const token = await this.askQuestion('Enter your JWT token: ', 'Token is required');
            this.config.token = token;
            console.log('✅ Authentication token configured\n');
        } else {
            console.log('⚠️  Bot will run in read-only mode (no moderation actions)\n');
        }
    }

    private async collectAPIs(): Promise<void> {
        console.log('🤖 Step 3: API Keys Configuration');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        // OpenAI API Key
        const enableAI = await this.askYesNo('Enable AI-powered replies? (y/n): ');
        if (enableAI) {
            console.log('\nTo get your OpenAI API key:');
            console.log('1. Go to https://platform.openai.com/api-keys');
            console.log('2. Create a new secret key');
            console.log('3. Copy the key (starts with sk-)\n');

            const openaiKey = await this.askQuestion('Enter your OpenAI API key: ', 'OpenAI key is required for AI features');
            this.config.openaiApiKey = openaiKey;
            this.config.replyEnabled = true;

            const replyChance = await this.askNumber('Reply probability (0.1 = 10% chance): ', 0.1, 0, 1);
            this.config.replyChance = replyChance;
            console.log('✅ AI features enabled\n');
        } else {
            this.config.replyEnabled = false;
            console.log('✅ AI features disabled\n');
        }

        // Helius API Key
        const enableBlockchain = await this.askYesNo('Enable blockchain features? (y/n): ');
        if (enableBlockchain) {
            console.log('\nTo get your Helius API key:');
            console.log('1. Go to https://helius.dev');
            console.log('2. Sign up for a free account');
            console.log('3. Get your API key from the dashboard\n');

            const heliusKey = await this.askQuestion('Enter your Helius API key: ', 'Helius key is required for blockchain features');
            this.config.heliusApiKey = heliusKey;
            console.log('✅ Blockchain features enabled\n');
        } else {
            console.log('✅ Blockchain features disabled\n');
        }
    }

    private async collectModerationSettings(): Promise<void> {
        console.log('🛡️  Step 4: Moderation Settings');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        // Blacklist
        const blacklistInput = await this.askQuestion(
            'Enter banned words (comma-separated, e.g., spam,scam,badword): ',
            'Blacklist is required'
        );
        this.config.blacklist = blacklistInput.split(',').map(word => word.trim()).filter(word => word.length > 0);

        // Cooldown
        const cooldown = await this.askNumber('Anti-spam cooldown in seconds: ', 5, 1, 60);
        this.config.cooldownSeconds = cooldown;

        console.log(`✅ Moderation settings configured`);
        console.log(`   - Banned words: ${this.config.blacklist?.length || 0} terms`);
        console.log(`   - Cooldown: ${cooldown} seconds\n`);
    }

    private async collectVoiceSettings(): Promise<void> {
        console.log('🎤 Step 5: Voice Settings');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        const enableVoice = await this.askYesNo('Enable text-to-speech for AI replies? (y/n): ');
        if (enableVoice) {
            const language = await this.askQuestion('TTS Language (e.g., en, es, fr): ', 'en');
            this.config.ttsLanguage = language;

            const speed = await this.askNumber('Speech speed (1.0 = normal): ', 1.0, 0.5, 2.0);
            this.config.ttsSpeed = speed;

            console.log(`✅ Voice settings configured`);
            console.log(`   - Language: ${language}`);
            console.log(`   - Speed: ${speed}x\n`);
        } else {
            console.log('✅ Voice features disabled\n');
        }
    }

    private async collectOBSSettings(): Promise<void> {
        console.log('📺 Step 6: OBS Studio Integration');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        const enableOBS = await this.askYesNo('Enable OBS Studio integration? (y/n): ');
        if (enableOBS) {
            console.log('\nTo enable OBS WebSocket:');
            console.log('1. Install OBS WebSocket plugin');
            console.log('2. Go to Tools > WebSocket Server Settings');
            console.log('3. Enable WebSocket server');
            console.log('4. Set a password');
            console.log('\n💡 URL examples:');
            console.log('   - Local: ws://localhost:4455');
            console.log('   - Remote IP: ws://192.168.1.100:4455');
            console.log('   - Just IP: 192.168.1.100 (will auto-add ws:// and port)\n');

            const wsUrl = await this.askQuestion('OBS WebSocket URL (default: ws://localhost:4455): ', 'ws://localhost:4455');
            this.config.obsWebSocketUrl = wsUrl;

            const password = await this.askQuestion('OBS WebSocket password: ', 'OBS password is required');
            this.config.obsPassword = password;
            this.config.obsEnabled = true;

            console.log('✅ OBS integration enabled\n');
        } else {
            console.log('✅ OBS integration disabled\n');
        }
    }

    private async validateConfiguration(): Promise<void> {
        console.log('🔍 Step 7: Configuration Validation');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        console.log('Testing your configuration...\n');

        // Test OpenAI API
        if (this.config.openaiApiKey) {
            try {
                console.log('Testing OpenAI API...');
                const replyEngine = new AIReplyEngine(
                    this.config.openaiApiKey,
                    true,
                    0.1,
                    { enabled: true, language: 'en', speed: 1.0, voice: 'default', outputFormat: 'wav', obsIntegration: false },
                    { enabled: false, websocketUrl: '', password: undefined, sceneName: '', sourceName: '' },
                    console
                );
                // Test by generating a simple reply
                await replyEngine.processMessage({
                    id: 'test',
                    roomId: this.config.roomId!,
                    username: 'test',
                    userAddress: 'test',
                    message: 'test',
                    profile_image: '',
                    timestamp: new Date(),
                    messageType: 'text',
                    expiresAt: Date.now() + 60000
                });
                console.log('✅ OpenAI API connection successful');
            } catch (error) {
                console.log('❌ OpenAI API test failed:', error);
                throw new Error('OpenAI API validation failed');
            }
        }

        // Test Helius API
        if (this.config.heliusApiKey) {
            try {
                console.log('Testing Helius API...');
                const heliusService = new HeliusService(this.config.heliusApiKey, console);
                // Test by getting token info
                await heliusService.getTokenInfo(this.config.roomId!);
                console.log('✅ Helius API connection successful');
            } catch (error) {
                console.log('❌ Helius API test failed:', error);
                throw new Error('Helius API validation failed');
            }
        }

        // Test Pump.fun connection
        try {
            console.log('Testing Pump.fun connection...');
            const pumpClient = new PumpClient(this.config.roomId!, this.config.token, console);
            await pumpClient.connect();
            await pumpClient.disconnect();
            console.log('✅ Pump.fun connection successful');
        } catch (error) {
            console.log('❌ Pump.fun connection test failed:', error);
            throw new Error('Pump.fun connection validation failed');
        }

        console.log('\n🎉 All tests passed! Your configuration is ready.');
    }

    private async saveConfiguration(config: BotConfig): Promise<void> {
        const fs = await import('fs/promises');
        const path = await import('path');

        const configPath = path.join(process.cwd(), 'bot-config.json');
        await fs.writeFile(configPath, JSON.stringify(config, null, 2));

        console.log(`\n💾 Configuration saved to: ${configPath}`);
        console.log('You can edit this file later or run the setup wizard again.\n');
    }

    private async askQuestion(question: string, requiredMessage?: string): Promise<string> {
        return new Promise((resolve) => {
            const ask = () => {
                this.rl.question(question, (answer) => {
                    if (!answer.trim() && requiredMessage) {
                        console.log(`❌ ${requiredMessage}`);
                        ask();
                    } else {
                        resolve(answer.trim());
                    }
                });
            };
            ask();
        });
    }

    private async askYesNo(question: string): Promise<boolean> {
        const answer = await this.askQuestion(question);
        return answer.toLowerCase().startsWith('y');
    }

    private async askNumber(question: string, defaultValue: number, min?: number, max?: number): Promise<number> {
        const answer = await this.askQuestion(question);
        const num = parseFloat(answer) || defaultValue;

        if (min !== undefined && num < min) {
            console.log(`⚠️  Value too low, using minimum: ${min}`);
            return min;
        }

        if (max !== undefined && num > max) {
            console.log(`⚠️  Value too high, using maximum: ${max}`);
            return max;
        }

        return num;
    }
}
