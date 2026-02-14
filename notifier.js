const fs = require('fs');
const path = require('path');

class LeadNotifier {
    constructor() {
        this.leadsPath = path.join(__dirname, 'LEADS.md');
        this.initLeadsFile();
    }

    initLeadsFile() {
        if (!fs.existsSync(this.leadsPath)) {
            const header = `# LinkedIn BSS Recruitment Leads\n\n*Generated automatically by BSS Scraper*\n\n| Date | Author/Company | Title | Relevance | Link |\n|------|----------------|-------|-----------|------|\n`;
            fs.writeFileSync(this.leadsPath, header);
        }
    }

    async init() {
        console.log('Notification system (Markdown/Console) initialized.');
        return true;
    }

    async sendAlert(lead, analysis) {
        console.log('\n--- NEW LEAD FOUND ---');
        console.log(`Author: ${lead.company}`);
        console.log(`Content: ${lead.content.substring(0, 150)}...`);
        console.log(`Score: ${analysis.score}/100`);
        console.log(`Reason: ${analysis.reason}`);
        console.log(`Link: ${lead.link}`);
        console.log('----------------------\n');

        // Append to LEADS.md
        const date = new Date().toISOString().split('T')[0];
        const row = `| ${date} | ${lead.company.replace(/\|/g, '-')} | ${lead.title.replace(/\|/g, '-')} | ${analysis.score} - ${analysis.reason.replace(/\|/g, '-')} | [View Post](${lead.link}) |\n`;

        fs.appendFileSync(this.leadsPath, row);
    }
}

module.exports = { WhatsAppNotifier: LeadNotifier }; // Keeping export name for compatibility with index.js for now
