const LinkedInScraper = require('./scraper');
const JobIntelligence = require('./filter');
const WhatsAppNotifier = require('./notifier');
const JobDB = require('./db');
require('dotenv').config();

async function main() {
    console.log('--- LinkedIn BSS Job Scraper Starting ---');

    const scraper = new LinkedInScraper();
    const intelligence = new JobIntelligence();
    const notifier = new WhatsAppNotifier();
    const db = new JobDB();

    try {
        await notifier.init();

        // Wait for WhatsApp to be ready (requires QR scan on first run)
        console.log('Waiting for WhatsApp to be ready...');
        while (!notifier.ready) {
            await new Promise(r => setTimeout(r, 2000));
        }

        await scraper.init();

        const keywords = process.env.JOB_SEARCH_KEYWORDS || 'BSS Telecommunications';
        const location = process.env.JOB_SEARCH_LOCATION || 'Remote';

        console.log(`Starting job search for: ${keywords} in ${location}`);
        const jobs = await scraper.searchJobs(keywords, location);
        console.log(`Found ${jobs.length} potential jobs.`);

        for (const job of jobs) {
            if (db.isProcessed(job.id)) {
                console.log(`Skipping already processed job: ${job.title} (${job.company})`);
                continue;
            }

            console.log(`Analyzing: ${job.title} at ${job.company}`);
            const description = await scraper.getJobDetail(job.link);

            const analysis = await intelligence.analyzeDescription(job.title, description);

            if (analysis.score >= 50) {
                console.log(`High match found! Score: ${analysis.score}`);
                await notifier.sendJobAlert(job, analysis);
                db.markAsProcessed({ ...job, analysis });
            } else {
                console.log(`Match score too low (${analysis.score}). Skipping.`);
                db.markAsProcessed({ ...job, status: 'low_score', score: analysis.score });
            }

            // Random delay between job analyses to mimic human behavior
            const delay = Math.floor(Math.random() * 5000) + 3000;
            await new Promise(r => setTimeout(r, delay));
        }

        console.log('Scraping run completed.');

    } catch (e) {
        console.error('Fatal error in main loop:', e);
    } finally {
        await scraper.close();
        // Keep WhatsApp client alive if needed (or close if running as a cron)
        // For a long-running app, you might not close notifier here
        // await notifier.close();
    }
}

main();
