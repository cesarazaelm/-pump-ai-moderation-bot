import Speaker from 'speaker';

export class VoiceService {
    private isInitialized = false;

    constructor(
        private language: string = 'en',
        private speed: number = 1.0
    ) { }

    async initialize(): Promise<void> {
        try {
            // Test if speaker is available
            const speaker = new Speaker({
                channels: 1,
                bitDepth: 16,
                sampleRate: 22050
            });

            speaker.close(true);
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

        try {
            // Generate audio using Google TTS
            const audioBuffer = await this.generateAudio(text);

            // Play audio
            await this.playAudio(audioBuffer);

        } catch (error) {
            throw new Error(`Voice synthesis failed: ${error}`);
        }
    }

    private async generateAudio(text: string): Promise<Buffer> {
        return new Promise((resolve, reject) => {
            const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${this.language}&client=tw-ob&q=${encodeURIComponent(text)}&ttsspeed=${this.speed}`;

            const https = require('https');
            const request = https.get(url, (response: any) => {
                if (response.statusCode !== 200) {
                    reject(new Error(`TTS request failed with status: ${response.statusCode}`));
                    return;
                }

                const chunks: Buffer[] = [];
                response.on('data', (chunk: Buffer) => {
                    chunks.push(chunk);
                });

                response.on('end', () => {
                    const audioBuffer = Buffer.concat(chunks);
                    resolve(audioBuffer);
                });

                response.on('error', (error: Error) => {
                    reject(error);
                });
            });

            request.on('error', (error: Error) => {
                reject(error);
            });
        });
    }

    private async playAudio(audioBuffer: Buffer): Promise<void> {
        return new Promise((resolve, reject) => {
            try {
                const speaker = new Speaker({
                    channels: 1,
                    bitDepth: 16,
                    sampleRate: 22050
                });

                speaker.on('close', () => {
                    resolve();
                });

                speaker.on('error', (error) => {
                    reject(error);
                });

                speaker.write(audioBuffer);
                speaker.end();

            } catch (error) {
                reject(error);
            }
        });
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
}
