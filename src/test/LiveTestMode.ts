import * as readline from 'readline';
import { HeliusService } from '../blockchain/HeliusService';
import { PumpClient } from '../client/PumpClient';
import { ModerationEngine } from '../moderation/ModerationEngine';
import { OBSService } from '../obs/OBSService';
import { AIReplyEngine } from '../reply/AIReplyEngine';
import { BotConfig, Logger } from '../types';
import { SimpleVoiceService } from '../voice/SimpleVoiceService';

class TestLogger implements Logger {
    debug(message: string, ...args: unknown[]): void {
        console.log(`[DEBUG] ${message}`, ...args);
    }

    info(message: string, ...args: unknown[]): void {
        console.log(`[INFO] ${message}`, ...args);
    }

    warn(message: string, ...args: unknown[]): void {
        console.warn(`[WARN] ${message}`, ...args);
    }

    error(message: string, ...args: unknown[]): void {
        console.error(`[ERROR] ${message}`, ...args);
    }
}

export class LiveTestMode {
    private pumpClient: PumpClient;
    private replyEngine?: AIReplyEngine;
    private moderationEngine: ModerationEngine;
    private heliusService?: HeliusService;
    private obsService?: OBSService | undefined;
    private voiceService?: SimpleVoiceService | undefined;
    private rl: readline.Interface;
    private isRunning = false;
    private logger: Logger;

    constructor(private config: BotConfig) {
        this.logger = new TestLogger();
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        // Initialize services
        this.pumpClient = new PumpClient(config.roomId, config.token, this.logger);
        this.moderationEngine = new ModerationEngine(config.blacklist, config.cooldownSeconds, this.logger);

        if (config.openaiApiKey && config.replyEnabled) {
            this.replyEngine = new AIReplyEngine(
                config.openaiApiKey,
                config.replyEnabled,
                config.replyChance,
                { enabled: true, language: config.ttsLanguage || 'en', speed: config.ttsSpeed || 1.0, voice: 'default', outputFormat: 'wav', obsIntegration: false },
                { enabled: config.obsEnabled || false, websocketUrl: config.obsWebSocketUrl || '', password: config.obsPassword, sceneName: '', sourceName: '' },
                this.logger
            );
        }

        if (config.heliusApiKey) {
            this.heliusService = new HeliusService(config.heliusApiKey, this.logger);
        }

        if (config.obsEnabled && config.obsWebSocketUrl && config.obsPassword) {
            this.obsService = new OBSService(config.obsWebSocketUrl, config.obsPassword);
        }

        if (config.ttsLanguage) {
            this.voiceService = new SimpleVoiceService(config.ttsLanguage, config.ttsSpeed, this.logger);
        }
    }

    async start(): Promise<void> {
        console.log('\n🧪 Starting Live Test Mode');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

        try {
            await this.initializeServices();
            await this.setupEventHandlers();
            await this.startInteractiveMode();
        } catch (error) {
            console.error('❌ Live test mode failed:', error);
            throw error;
        }
    }

    private async initializeServices(): Promise<void> {
        console.log('🔌 Initializing services...\n');

        // Initialize Pump.fun connection
        console.log('📡 Connecting to Pump.fun...');
        await this.pumpClient.connect();
        console.log('✅ Connected to Pump.fun\n');

        // Initialize OBS connection
        if (this.obsService) {
            console.log('📺 Connecting to OBS...');
            try {
                await this.obsService.connect();
                console.log('✅ Connected to OBS\n');
            } catch (error) {
                console.log('⚠️  OBS connection failed, continuing without OBS integration\n');
                this.obsService = undefined;
            }
        }

        // Initialize voice service
        if (this.voiceService) {
            console.log('🎤 Initializing voice service...');
            try {
                await this.voiceService.initialize();
                console.log('✅ Voice service ready\n');
            } catch (error) {
                console.log('⚠️  Voice service failed, continuing without voice features\n');
                this.voiceService = undefined;
            }
        }

        console.log('🚀 All services initialized successfully!\n');
    }

    private async setupEventHandlers(): Promise<void> {
        // Handle incoming messages
        this.pumpClient.on('message', async (message) => {
            console.log(`\n📨 New message from ${message.username}:`);
            console.log(`   💬 ${message.message}`);
            console.log(`   🆔 ${message.userAddress}\n`);

            // Process through moderation
            const action = this.moderationEngine.moderateMessage(message);
            console.log(`🛡️  Moderation action: ${action.type}`);
            if (action.reason) {
                console.log(`   📝 Reason: ${action.reason}`);
            }

            // Execute moderation action
            if (action.type === 'delete' && this.config.token) {
                try {
                    await this.pumpClient.deleteMessage(message.id);
                    console.log('🗑️  Message deleted');
                } catch (error) {
                    console.log('❌ Failed to delete message:', error);
                }
            }

            // Generate AI reply if enabled
            if (this.replyEngine && action.type === 'allow') {
                const shouldReply = Math.random() < (this.config.replyChance || 0.1);
                if (shouldReply) {
                    console.log('🤖 Generating AI reply...');
                    try {
                        // Set up a one-time listener for the AI reply
                        const replyPromise = new Promise<string>((resolve) => {
                            const handleReply = (replyText: string) => {
                                if (this.replyEngine) {
                                    this.replyEngine.off('sendReply', handleReply);
                                }
                                resolve(replyText);
                            };
                            if (this.replyEngine) {
                                this.replyEngine.on('sendReply', handleReply);
                            }
                        });

                        // Process the message and wait for the reply
                        await this.replyEngine.processMessage(message);
                        const reply = await replyPromise;

                        console.log(`💭 AI Reply: ${reply}`);

                        // Send reply
                        await this.pumpClient.sendMessage(reply);
                        console.log('📤 Reply sent to chat');

                        // Voice synthesis if enabled
                        if (this.voiceService) {
                            console.log('🎤 Synthesizing voice...');
                            await this.voiceService.speak(reply);
                            console.log('🔊 Voice played');
                        }

                        // Update OBS if enabled
                        if (this.obsService) {
                            console.log('📺 Updating OBS...');
                            await this.obsService.updateTextSource('AI Response', reply);
                            console.log('✅ OBS updated');
                        }

                    } catch (error) {
                        console.log('❌ Failed to generate/send reply:', error);
                    }
                }
            }

            // Blockchain analysis if enabled
            if (this.heliusService) {
                try {
                    const tokenInfo = await this.heliusService.getTokenInfo(this.config.roomId);
                    if (tokenInfo) {
                        console.log(`📊 Token Info: ${tokenInfo.symbol} (${tokenInfo.name})`);
                        console.log(`   💰 Supply: ${tokenInfo.supply}`);
                    }
                } catch (error) {
                    console.log('⚠️  Could not fetch token info');
                }
            }
        });

        // Handle connection status
        this.pumpClient.on('connected', () => {
            console.log('🟢 Pump.fun connection established');
        });

        this.pumpClient.on('disconnected', () => {
            console.log('🔴 Pump.fun connection lost');
        });

        this.pumpClient.on('error', (error) => {
            console.log('❌ Pump.fun error:', error);
        });
    }

    private async startInteractiveMode(): Promise<void> {
        this.isRunning = true;

        console.log('🎮 Interactive Test Mode Started!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        console.log('Commands:');
        console.log('  /send <message>  - Send a test message to the chat');
        console.log('  /voice <text>    - Test voice synthesis');
        console.log('  /obs <text>      - Test OBS text update');
        console.log('  /token <address> - Get token info for address');
        console.log('  /status          - Show service status');
        console.log('  /quit            - Exit test mode');
        console.log('\n💡 The bot is now monitoring chat messages in real-time!\n');

        while (this.isRunning) {
            const command = await this.askCommand();
            await this.processCommand(command);
        }
    }

    private async askCommand(): Promise<string> {
        return new Promise((resolve) => {
            this.rl.question('🤖 Test Bot > ', (answer) => {
                resolve(answer.trim());
            });
        });
    }

    private async processCommand(command: string): Promise<void> {
        const [cmd, ...args] = command.split(' ');

        if (!cmd) {
            console.log('❌ Invalid command');
            return;
        }

        switch (cmd.toLowerCase()) {
            case '/send':
                if (args.length === 0) {
                    console.log('❌ Usage: /send <message>');
                    return;
                }
                await this.testSendMessage(args.join(' '));
                break;

            case '/voice':
                if (args.length === 0) {
                    console.log('❌ Usage: /voice <text>');
                    return;
                }
                await this.testVoice(args.join(' '));
                break;

            case '/obs':
                if (args.length === 0) {
                    console.log('❌ Usage: /obs <text>');
                    return;
                }
                await this.testOBS(args.join(' '));
                break;

            case '/token':
                if (args.length === 0) {
                    console.log('❌ Usage: /token <address>');
                    return;
                }
                if (args[0]) {
                    await this.testTokenInfo(args[0]);
                } else {
                    console.log('❌ Address required');
                }
                break;

            case '/status':
                await this.showStatus();
                break;

            case '/quit':
            case '/exit':
                console.log('👋 Exiting test mode...');
                this.isRunning = false;
                break;

            default:
                console.log('❌ Unknown command. Type /help for available commands.');
        }
    }

    private async testSendMessage(message: string): Promise<void> {
        try {
            console.log(`📤 Sending test message: "${message}"`);
            await this.pumpClient.sendMessage(message);
            console.log('✅ Message sent successfully');
        } catch (error) {
            console.log('❌ Failed to send message:', error);
        }
    }

    private async testVoice(text: string): Promise<void> {
        if (!this.voiceService) {
            console.log('❌ Voice service not enabled');
            return;
        }

        try {
            console.log(`🎤 Testing voice: "${text}"`);
            await this.voiceService.speak(text);
            console.log('✅ Voice test completed');
        } catch (error) {
            console.log('❌ Voice test failed:', error);
        }
    }

    private async testOBS(text: string): Promise<void> {
        if (!this.obsService) {
            console.log('❌ OBS service not enabled');
            return;
        }

        try {
            console.log(`📺 Testing OBS update: "${text}"`);
            await this.obsService.updateTextSource('Test Source', text);
            console.log('✅ OBS test completed');
        } catch (error) {
            console.log('❌ OBS test failed:', error);
        }
    }

    private async testTokenInfo(address: string): Promise<void> {
        if (!this.heliusService) {
            console.log('❌ Blockchain service not enabled');
            return;
        }

        try {
            console.log(`📊 Fetching token info for: ${address}`);
            const tokenInfo = await this.heliusService.getTokenInfo(address);
            console.log('✅ Token Info:');
            if (tokenInfo) {
                console.log(`   🏷️  Name: ${tokenInfo.name}`);
                console.log(`   🔤 Symbol: ${tokenInfo.symbol}`);
                console.log(`   💰 Supply: ${tokenInfo.supply}`);
            }
        } catch (error) {
            console.log('❌ Failed to fetch token info:', error);
        }
    }

    private async showStatus(): Promise<void> {
        console.log('\n📊 Service Status:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`📡 Pump.fun: ${this.pumpClient.isConnected() ? '🟢 Connected' : '🔴 Disconnected'}`);
        console.log(`🤖 AI Engine: ${this.replyEngine ? '🟢 Enabled' : '🔴 Disabled'}`);
        console.log(`🎤 Voice Service: ${this.voiceService ? '🟢 Enabled' : '🔴 Disabled'}`);
        console.log(`📺 OBS Service: ${this.obsService ? '🟢 Enabled' : '🔴 Disconnected'}`);
        console.log(`⛓️  Blockchain: ${this.heliusService ? '🟢 Enabled' : '🔴 Disabled'}`);
        console.log(`🛡️  Moderation: 🟢 Active`);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    }

    async stop(): Promise<void> {
        this.isRunning = false;

        console.log('\n🛑 Stopping live test mode...');

        if (this.pumpClient) {
            await this.pumpClient.disconnect();
        }

        if (this.obsService) {
            await this.obsService.disconnect();
        }

        this.rl.close();
        console.log('✅ Live test mode stopped');
    }
}
