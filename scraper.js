const { chromium } = require('playwright-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
chromium.use(StealthPlugin());
require('dotenv').config();

class LinkedInScraper {
    constructor() {
        this.browser = null;
        this.context = null;
        this.page = null;
    }

    async init() {
        this.browser = await chromium.launch({
            headless: false, // Recommended to run headful for LinkedIn locally
            args: ['--disable-blink-features=AutomationControlled']
        });

        this.context = await this.browser.newContext({
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        });

        // Load cookies if available
        if (process.env.LINKEDIN_COOKIES) {
            try {
                const cookies = JSON.parse(process.env.LINKEDIN_COOKIES);
                await this.context.addCookies(cookies);
                console.log('LinkedIn cookies loaded.');
            } catch (e) {
                console.warn('Failed to parse LINKEDIN_COOKIES from .env');
            }
        }

        this.page = await this.context.newPage();
    }

    async searchJobs(keywords, location = 'Remote') {
        const queryKeywords = encodeURIComponent(keywords);
        const queryLocation = encodeURIComponent(location);
        // f_WT=2 is Remote filter
        const url = `https://www.linkedin.com/jobs/search?keywords=${queryKeywords}&location=${queryLocation}&f_WT=2&refresh=true`;

        console.log(`Navigating to: ${url}`);
        await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

        // Wait for job list to load
        try {
            await this.page.waitForSelector('.jobs-search__results-list', { timeout: 10000 });
        } catch (e) {
            console.warn('Job results list not found. Maybe no results or anti-bot triggered.');
            return [];
        }

        // Extract job links and basic info
        const jobs = await this.page.evaluate(() => {
            const jobElements = document.querySelectorAll('.jobs-search__results-list > li');
            return Array.from(jobElements).map(el => {
                const titleEl = el.querySelector('.base-search-card__title');
                const companyEl = el.querySelector('.base-search-card__subtitle');
                const linkEl = el.querySelector('a.base-card__full-link');
                const locationEl = el.querySelector('.job-search-card__location');

                return {
                    id: el.getAttribute('data-id') || Math.random().toString(36).substr(2, 9),
                    title: titleEl?.innerText.trim(),
                    company: companyEl?.innerText.trim(),
                    link: linkEl?.href,
                    location: locationEl?.innerText.trim(),
                    scrapedAt: new Date().toISOString()
                };
            });
        });

        return jobs;
    }

    async searchPosts(keywords) {
        const queryKeywords = encodeURIComponent(keywords);
        const url = `https://www.linkedin.com/search/results/content/?keywords=${queryKeywords}&sortBy=%22date_posted%22`;

        console.log(`Navigating to: ${url}`);
        await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

        // Wait for posts to load
        try {
            await this.page.waitForTimeout(10000);
            // Try to wait for any of the common results containers
            await this.page.waitForSelector('.reusable-search__result-container, .reusable-search__entity-result-list, .feed-shared-update-v2, .search-results-container', { timeout: 15000 });
        } catch (e) {
            const title = await this.page.title();
            console.warn(`Search results container not found via selector, but proceeding to try extraction. Title: "${title}".`);
        }

        // Extract posts info
        const posts = await this.page.evaluate(() => {
            // Find all potential post blocks
            let postElements = Array.from(document.querySelectorAll('.reusable-search__result-container, .feed-shared-update-v2, .search-results-container li, .reusable-search__entity-result-list li'));

            console.log(`Evaluating ${postElements.length} potential post elements`);

            return postElements.map(el => {
                const authorEl = el.querySelector('.update-components-actor__name, .feed-shared-actor__name, .app-aware-link');
                const contentEl = el.querySelector('.update-components-text, .feed-shared-inline-show-more-text, .feed-shared-update-v2__description');
                // Link is often hidden in the timestamp or a specific "app-aware-link" with a post URN
                const linkEl = el.querySelector('a.app-aware-link[href*="activity"], a.update-components-actor__sub-description-link, a.feed-shared-update-v2__sub-description-link');

                return {
                    id: el.getAttribute('data-id') || el.getAttribute('data-urn') || Math.random().toString(36).substr(2, 9),
                    title: `Post from ${authorEl?.innerText.trim().split('\n')[0] || 'Unknown'}`,
                    company: authorEl?.innerText.trim().split('\n')[0] || 'Unknown',
                    link: linkEl?.href || `https://www.linkedin.com/feed/update/${el.getAttribute('data-urn') || ''}`,
                    content: contentEl?.innerText.trim(),
                    scrapedAt: new Date().toISOString()
                };
            }).filter(p => p.content && p.content.length > 5);

        });

        return posts;
    }



    async close() {

        if (this.browser) await this.browser.close();
    }
}

module.exports = LinkedInScraper;
