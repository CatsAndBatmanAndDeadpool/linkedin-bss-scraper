const { chromium } = require('playwright');
const fs = require('fs');

async function getCookies() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('https://www.linkedin.com/login');

    console.log('--- ACTION REQUIRED ---');
    console.log('1. Please log in to your LinkedIn account in the browser window that just opened.');
    console.log('2. Once you are logged in and see your feed, come back here.');
    console.log('3. Waiting for 60 seconds... (or close the browser when done)');

    // Wait for the user to be on the feed page or for a timeout
    try {
        await page.waitForURL('**/feed/**', { timeout: 60000 });
        console.log('Login detected!');
    } catch (e) {
        console.log('Timeout or browser closed. Saving current cookies anyway...');
    }

    const cookies = await context.cookies();
    fs.writeFileSync('cookies.json', JSON.stringify(cookies, null, 2));
    console.log('Cookies saved to cookies.json!');

    await browser.close();
    console.log('\n--- NEXT STEPS ---');
    console.log('1. Copy the contents of cookies.json');
    console.log('2. Paste it into your .env file as LINKEDIN_COOKIES=\'[...]\'');
}

getCookies();
