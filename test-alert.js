const JobIntelligence = require('./filter');
const WhatsAppNotifier = require('./notifier');
require('dotenv').config();

async function demo() {
    console.log('--- LinkedIn Scraper Demo: Verification Run ---');

    const intelligence = new JobIntelligence();
    const notifier = new WhatsAppNotifier();

    const mockJob = {
        id: 'demo-123',
        title: 'Senior BSS Engineer (Remote)',
        company: 'Ericsson',
        link: 'https://www.linkedin.com/jobs/view/12345'
    };

    const mockDescription = `
        We are looking for a Senior BSS Engineer to join our team. 
        The ideal candidate will have extensive experience with Ericsson Charging System, 
        BSCS billing, and CRM integration. This is a 100% remote role.
        Keywords: BSS, Billing, Charging, Ericsson, CRM.
    `;

    try {
        await notifier.init();
        console.log('Waiting for WhatsApp...');
        while (!notifier.ready) {
            await new Promise(r => setTimeout(r, 1000));
        }

        console.log(`Analyzing Mock Job: ${mockJob.title}`);
        const analysis = await intelligence.analyzeDescription(mockJob.title, mockDescription);

        console.log(`Gemini Analysis Results:`, analysis);

        if (analysis.score >= 50) {
            console.log('Sending WhatsApp Demo Alert...');
            await notifier.sendJobAlert(mockJob, analysis);
            console.log('Demo Alert Sent!');
        }

    } catch (e) {
        console.error('Demo failed:', e);
    } finally {
        setTimeout(() => process.exit(0), 5000);
    }
}

demo();
