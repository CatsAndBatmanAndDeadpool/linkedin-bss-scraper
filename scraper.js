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
        await this.page.goto(url, { waitUntil: 'networkidle' });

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

    async getJobDetail(jobUrl) {
        console.log(`Fetching details for: ${jobUrl}`);
        const page = await this.context.newPage();
        await page.goto(jobUrl, { waitUntil: 'networkidle' });

        try {
            await page.waitForSelector('.description__text', { timeout: 5000 });
            const description = await page.evaluate(() => {
                return document.querySelector('.description__text')?.innerText.trim();
            });
            await page.close();
            return description;
        } catch (e) {
            console.error(`Error fetching detail for ${jobUrl}:`, e.message);
            await page.close();
            return null;
        }
    }

    async close() {
        if (this.browser) await this.browser.close();
    }
}

module.exports = LinkedInScraper;
