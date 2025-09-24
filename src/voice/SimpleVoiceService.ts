/**
 * Simple Voice Service using system TTS
 */

import { spawn } from 'child_process';
import { Logger } from '../types/index.js';

export class SimpleVoiceService {
    private isInitialized = false;
    private isSpeaking = false;
    private logger: Logger;

    constructor(
        private language: string = 'en',
        private speed: number = 1.0,
        logger: Logger = console
    ) {
        this.logger = logger;
    }

    async initialize(): Promise<void> {
        try {
            // Skip the test and just mark as initialized
            // The actual test will happen when we try to speak
            this.isInitialized = true;
            console.log('✅ Voice service initialized');
        } catch (error) {
            throw new Error(`Voice service initialization failed: ${error}`);
        }
    }

    async speak(text: string): Promise<void> {
        if (!this.isInitialized) {
            throw new Error('Voice service not initialized');
        }

        if (this.isSpeaking) {
            this.logger.debug('Already speaking, skipping voice generation');
            return;
        }

        this.isSpeaking = true;

        try {
            this.logger.debug(`Speaking: "${text}"`);
            await this.speakWithSystemTTS(text);
            this.logger.debug('Voice output completed');
        } catch (error) {
            this.logger.error('Error generating voice:', error);
        } finally {
            this.isSpeaking = false;
        }
    }


    private async speakWithSystemTTS(text: string): Promise<void> {
        return new Promise((resolve, reject) => {
            const command = this.getTTSCommand(text);

            if (!command) {
                reject(new Error('No TTS command available for this system'));
                return;
            }

            this.logger.debug(`Running TTS command: ${command.program} ${command.args.join(' ')}`);

            // Use stdio: 'inherit' to see any error messages
            const process = spawn(command.program, command.args, {
                stdio: ['ignore', 'inherit', 'inherit']
            });

            process.on('close', (code) => {
                if (code === 0) {
                    resolve();
                } else {
                    this.logger.error(`TTS failed with code ${code}`);
                    reject(new Error(`TTS failed with code ${code}`));
                }
            });

            process.on('error', (error) => {
                this.logger.error(`TTS process error: ${error.message}`);
                reject(error);
            });
        });
    }

    private getTTSCommand(text: string): { program: string; args: string[] } | null {
        const platform = process.platform;

        switch (platform) {
            case 'darwin': // macOS
                // Use default voice for best compatibility
                return {
                    program: 'say',
                    args: [
                        '-r', Math.round(this.speed * 200).toString(),
                        text
                    ]
                };

            case 'linux':
                // Try espeak first, then festival
                if (this.commandExists('espeak')) {
                    return {
                        program: 'espeak',
                        args: ['-s', Math.round(this.speed * 150).toString(), text]
                    };
                } else if (this.commandExists('festival')) {
                    return {
                        program: 'festival',
                        args: ['--tts']
                    };
                }
                break;

            case 'win32': // Windows
                // Use PowerShell with SAPI
                return {
                    program: 'powershell',
                    args: [
                        '-Command',
                        `Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).Speak('${text.replace(/'/g, "''")}')`
                    ]
                };
        }

        return null;
    }

    private commandExists(command: string): boolean {
        try {
            const { execSync } = require('child_process');
            execSync(`which ${command}`, { stdio: 'ignore' });
            return true;
        } catch {
            return false;
        }
    }


    setLanguage(language: string): void {
        this.language = language;
    }

    setSpeed(speed: number): void {
        this.speed = Math.max(0.5, Math.min(2.0, speed));
    }

    getLanguage(): string {
        return this.language;
    }

    getSpeed(): number {
        return this.speed;
    }

    isAvailable(): boolean {
        return this.isInitialized;
    }
}
