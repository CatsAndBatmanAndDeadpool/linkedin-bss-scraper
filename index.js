const LinkedInScraper = require('./scraper');
const JobIntelligence = require('./filter');
const { WhatsAppNotifier } = require('./notifier');
const JobDB = require('./db');
require('dotenv').config();

// Configuration
const MAX_RUNTIME_MINUTES = parseInt(process.env.MAX_RUNTIME_MINUTES || '10');
const START_TIME = Date.now();

async function main() {
    console.log('--- LinkedIn BSS Scraper (Automated Mode) Starting ---');
    console.log(`Max runtime: ${MAX_RUNTIME_MINUTES} minutes.`);

    const scraper = new LinkedInScraper();
    const filter = new JobIntelligence();
    const notifier = new WhatsAppNotifier();
    const db = new JobDB();

    try {
        await scraper.init();
        await notifier.init();

        const keywords = process.env.POST_SEARCH_KEYWORDS || 'BSS Telecom hiring';
        console.log(`Starting post search for: ${keywords}`);

        const posts = await scraper.searchPosts(keywords);
        console.log(`Found ${posts.length} potential posts.`);

        for (const post of posts) {
            // Check for timeout
            const elapsedMinutes = (Date.now() - START_TIME) / (1000 * 60);
            if (elapsedMinutes >= MAX_RUNTIME_MINUTES) {
                console.warn(`Execution reached timeout of ${MAX_RUNTIME_MINUTES} minutes. Stopping search.`);
                break;
            }

            if (db.isProcessed(post.id)) {
                console.log(`Skipping already processed post: ${post.id}`);
                continue;
            }


            const analysis = await filter.analyzeDescription(post.title, post.content);

            if (analysis.score >= 40) { // Lowered threshold slightly for posts as they are less formal
                console.log(`Potential lead found! Score: ${analysis.score}`);
                await notifier.sendAlert(post, analysis);
                db.markAsProcessed({ ...post, analysis });
            } else {
                console.log(`Match score too low (${analysis.score}). Skipping.`);
                db.markAsProcessed({ ...post, status: 'low_score', score: analysis.score });
            }

            // Random delay between post analyses
            const delay = Math.floor(Math.random() * 3000) + 2000;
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
