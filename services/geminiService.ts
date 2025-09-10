import { GoogleGenAI, Type } from "@google/genai";
import type { ProcessedStats, AIResponse } from '../types';

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const generatePrompt = (stats: ProcessedStats): string => {
    const verdictsSummary = Object.entries(stats.verdicts)
        .map(([verdict, count]) => `- ${verdict.replace(/_/g, ' ')}: ${count}`)
        .join('\n');

    const topTagsSummary = stats.topTags.join(', ');

    return `
You are an expert, encouraging Codeforces coach. Analyze the user's statistics for handle "${stats.handle}" and provide a JSON object with two keys: "analysis" and "dailyProblems".

### User Statistics Summary:
- **Current Rating:** ${stats.rating || 'Unrated'}
- **Max Rating:** ${stats.maxRating || 'N/A'}
- **Current Rank:** ${stats.rank || 'N/A'}
- **Recent Submissions Verdicts:**
${verdictsSummary}
- **Top Solved Problem Tags:** ${topTagsSummary || 'N/A'}

### Your JSON Output Requirements:

**1. "analysis" (string):**
   - Provide a detailed, markdown-formatted coaching analysis based on the user's stats.
   - Start with an **Overall Analysis** of their current standing.
   - Include a crucial **Error Pattern Analysis**. Give specific, actionable advice for common errors like WA (Wrong Answer) and TLE (Time Limit Exceeded).
        - For WA, suggest testing edge cases, checking for off-by-one errors, and watching for integer overflows.
        - For TLE, emphasize analyzing time complexity (Big O), choosing efficient data structures, and using standard algorithms.
   - Discuss their **Strengths and Weaknesses** based on solved problem tags.
   - Outline a **Targeted Practice Plan**, recommending a problem rating range.
        - For rated users, suggest a range of [current rating - 200] to [current rating + 200].
        - For unrated users, suggest 800-1200.
        - If max rating is much higher than current, advise rebuilding confidence with slightly easier problems.
   - End with a **Concluding Motivation**.

**2. "dailyProblems" (array of objects):**
   - Provide an array of 3 to 5 problem suggestions for the user's daily goal.
   - These problems should be **highly effective** for improvement.
   - Select problems that target the user's identified weaknesses and fall within their recommended practice rating range.
   - Do NOT suggest problems the user has likely already solved (e.g., from their top tags, unless it's a harder variation).
   - Each object in the array must have the following keys:
     - **"name"**: The problem name (string).
     - **"rating"**: The problem difficulty rating (number).
     - **"tags"**: An array of the problem's tags (array of strings).
     - **"url"**: The full URL to the problem on Codeforces (string). Example: "https://codeforces.com/problemset/problem/123/A"
`;
};


export const getAISuggestions = async (stats: ProcessedStats): Promise<AIResponse> => {
    const prompt = generatePrompt(stats);

    const problemSuggestionSchema = {
        type: Type.OBJECT,
        properties: {
            name: { type: Type.STRING },
            rating: { type: Type.INTEGER },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            url: { type: Type.STRING },
        },
        required: ["name", "rating", "tags", "url"],
    };
    
    const responseSchema = {
        type: Type.OBJECT,
        properties: {
            analysis: { type: Type.STRING },
            dailyProblems: {
                type: Type.ARRAY,
                items: problemSuggestionSchema,
            },
        },
        required: ["analysis", "dailyProblems"],
    };

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            }
        });
        
        const jsonText = response.text.trim();
        const parsedResponse = JSON.parse(jsonText);
        
        // Basic validation
        if (typeof parsedResponse.analysis !== 'string' || !Array.isArray(parsedResponse.dailyProblems)) {
            throw new Error("AI response did not match the expected format.");
        }

        return parsedResponse as AIResponse;

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to get AI suggestions: ${error.message}`);
        }
        throw new Error("An unknown error occurred while contacting the AI coach.");
    }
};