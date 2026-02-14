const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
require('dotenv').config();

class WhatsAppNotifier {
    constructor() {
        this.client = new Client({
            authStrategy: new LocalAuth({
                clientId: process.env.WHATSAPP_SESSION_NAME || 'scraper-session'
            }),
            puppeteer: {
                args: ['--no-sandbox']
            }
        });

        this.ready = false;

        this.client.on('qr', (qr) => {
            console.log('WhatsApp QR Code received. Please scan with your phone:');
            qrcode.generate(qr, { small: true });
        });

        this.client.on('ready', () => {
            console.log('WhatsApp client is ready!');
            this.ready = true;
        });

        this.client.on('authenticated', () => {
            console.log('WhatsApp authenticated.');
        });
    }

    async init() {
        await this.client.initialize();
    }

    async sendJobAlert(job, analysis) {
        if (!this.ready) {
            console.warn('WhatsApp not ready. Cannot send alert.');
            return;
        }

        const message = `
🚀 *New BSS Job Found!*
       
*Title:* ${job.title}
*Company:* ${job.company}
*BSS Match Score:* ${analysis.score}/100
*Match Reason:* ${analysis.reason}

*Link:* ${job.link}
        `.trim();

        try {
            // Ideally sender should be configured in .env
            // For now, we'll try to find the user's own number or a target number
            // If process.env.WHATSAPP_TARGET_NUMBER is set, use that.
            const target = process.env.WHATSAPP_TARGET_NUMBER;
            if (target) {
                const chatId = target.includes('@c.us') ? target : `${target}@c.us`;
                await this.client.sendMessage(chatId, message);
                console.log(`Alert sent to ${target}`);
            } else {
                console.log('No WHATSAPP_TARGET_NUMBER found in .env. Logging message to console:');
                console.log(message);
            }
        } catch (e) {
            console.error('Failed to send WhatsApp message:', e.message);
        }
    }

    async close() {
        await this.client.destroy();
    }
}

module.exports = WhatsAppNotifier;
