const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

class JobIntelligence {
    constructor() {
        this.genAI = null;
        this.model = null;

        if (process.env.GEMINI_API_KEY) {
            this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            this.model = this.genAI.getGenerativeModel({ model: "gemini-pro" });
        }
    }

    async analyzeDescription(title, description) {
        if (!description) return { score: 0, reason: "No description provided" };

        const keywords = (process.env.FILTER_BSS_KEYWORDS || 'BSS,Charging,Billing,CRM,OSS').split(',');
        const foundKeywords = keywords.filter(kw =>
            description.toLowerCase().includes(kw.toLowerCase()) ||
            title.toLowerCase().includes(kw.toLowerCase())
        );

        if (foundKeywords.length === 0) {
            return { score: 0, reason: "No matching BSS keywords found" };
        }

        // Base score based on keywords
        let score = Math.min(foundKeywords.length * 10, 40);

        if (this.model) {
            try {
                const prompt = `
                Source Title/Author: ${title}
                Content Snippet: ${description.substring(0, 3000)}
                
                Task: Analyze if this LinkedIn post is related to hiring or job opportunities in the Telecommunications BSS (Business Support Systems) domain.
                
                Criteria:
                1. Is it a post about a job opening, hiring, or recruitment?
                2. Does it involve BSS systems (e.g., Charging, Billing, CRM, Order Management)?
                3. Mentioned technologies: Ericsson, Amdocs, Nokia, Netcracker, etc.
                
                Return a JSON object:
                {
                    "bssRelevanceScore": (0-60 based on BSS technical depth and hiring intent),
                    "isRemote": (boolean, if detectable),
                    "summary": (brief 1 sentence summary of why this post is a good lead or not)
                }
                `;


                const result = await this.model.generateContent(prompt);
                const response = result.response;
                const text = response.text();

                // Extract JSON from response (handling potential markdown formatting)
                const jsonMatch = text.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    const aiResult = JSON.parse(jsonMatch[0]);
                    score += aiResult.bssRelevanceScore;
                    return {
                        score: score,
                        reason: aiResult.summary,
                        isRemote: aiResult.isRemote,
                        aiFullResponse: aiResult
                    };
                }
            } catch (e) {
                console.warn('Gemini analysis failed or skipped:', e.message);
            }
        }

        return {
            score: score,
            reason: `Found keywords: ${foundKeywords.join(', ')}`,
            isRemote: true // Assuming true from search filter
        };
    }
}

module.exports = JobIntelligence;
