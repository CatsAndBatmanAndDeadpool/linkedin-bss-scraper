const { chromium } = require('playwright-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
chromium.use(StealthPlugin());
const fs = require('fs');
require('dotenv').config();

async function login() {
    const email = process.env.LINKEDIN_EMAIL;
    const password = process.env.LINKEDIN_PASSWORD;

    if (!email || !password) {
        console.error('LINKEDIN_EMAIL or LINKEDIN_PASSWORD not found in .env');
        process.exit(1);
    }

    console.log('Launching browser...');
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    console.log('Navigating to LinkedIn login page...');
    await page.goto('https://www.linkedin.com/login');

    console.log(`Attempting login for ${email}...`);
    await page.fill('#username', email);
    await page.fill('#password', password);
    await page.click('button[type="submit"]');

    console.log('Waiting for feed to load (max 60s)...');
    try {
        await page.waitForURL('**/feed/**', { timeout: 60000 });
        console.log('Login successful!');
    } catch (e) {
        console.log('Login did not complete to feed in 60s. Checking for MFA or manual intervention...');
        console.log('Please complete any manual steps (like MFA) in the browser window.');
        await page.waitForTimeout(30000); // Give user time if MFA is needed
    }

    const cookies = await context.cookies();
    fs.writeFileSync('cookies.json', JSON.stringify(cookies, null, 2));
    console.log('Cookies saved to cookies.json!');

    // Update .env with cookies stringified
    const envContent = fs.readFileSync('.env', 'utf8');
    const updatedEnv = envContent.replace(/LINKEDIN_COOKIES='\[\]'/, `LINKEDIN_COOKIES='${JSON.stringify(cookies)}'`);
    fs.writeFileSync('.env', updatedEnv);
    console.log('Updated .env with LINKEDIN_COOKIES.');

    await browser.close();
    console.log('Browser closed.');
}

login();
