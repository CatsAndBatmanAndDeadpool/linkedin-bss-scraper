const fs = require('fs');
const path = require('path');

class JobDB {
    constructor() {
        this.dbPath = path.join(__dirname, 'jobs_db.json');
        this.jobs = this.load();
    }

    load() {
        if (fs.existsSync(this.dbPath)) {
            try {
                return JSON.parse(fs.readFileSync(this.dbPath, 'utf8'));
            } catch (e) {
                console.error('Failed to load DB:', e.message);
                return {};
            }
        }
        return {};
    }

    save() {
        fs.writeFileSync(this.dbPath, JSON.stringify(this.jobs, null, 2));
    }

    isProcessed(jobId) {
        return !!this.jobs[jobId];
    }

    markAsProcessed(job) {
        this.jobs[job.id] = job;
        this.save();
    }
}

module.exports = JobDB;
