import React, { useState, useCallback, useEffect } from 'react';
import { fetchUserInfo, fetchUserSubmissions, fetchUserRatingHistory } from './services/codeforcesService';
import { getAISuggestions } from './services/geminiService';
import type { UserInfo, Submission, ProcessedStats, RatingChange, ProblemSuggestion, AIResponse } from './types';
import StatsDisplay from './components/StatsDisplay';
import AISuggestions from './components/AISuggestions';
import DailyGoal from './components/DailyGoal';
import Loader from './components/Loader';
import { CodeforcesIcon } from './components/icons';

const App: React.FC = () => {
    const [handle, setHandle] = useState<string>('');
    const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
    const [submissions, setSubmissions] = useState<Submission[] | null>(null);
    const [ratingHistory, setRatingHistory] = useState<RatingChange[] | null>(null);
    const [aiSuggestion, setAiSuggestion] = useState<string>('');
    const [dailyProblems, setDailyProblems] = useState<ProblemSuggestion[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isAILoading, setIsAILoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [solvedProblemIds, setSolvedProblemIds] = useState<Set<string>>(new Set());

    useEffect(() => {
        const savedHandle = localStorage.getItem('codeforcesHandle');
        if (savedHandle) {
            setHandle(savedHandle);
        }
    }, []);

    const processUserStats = useCallback((info: UserInfo, subs: Submission[]): ProcessedStats => {
        const verdictCounts: { [key: string]: number } = {};
        const tagCounts: { [key: string]: number } = {};

        subs.forEach(sub => {
            verdictCounts[sub.verdict] = (verdictCounts[sub.verdict] || 0) + 1;
            if (sub.verdict === 'OK') {
                sub.problem.tags.forEach(tag => {
                    tagCounts[tag] = (tagCounts[tag] || 0) + 1;
                });
            }
        });

        const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

        return {
            handle: info.handle,
            rating: info.rating,
            maxRating: info.maxRating,
            rank: info.rank,
            verdicts: verdictCounts,
            topTags: sortedTags.slice(0, 10).map(t => t[0]),
        };
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!handle) {
            setError('Please enter a Codeforces handle.');
            return;
        }

        setIsLoading(true);
        setIsAILoading(true);
        setError(null);
        setUserInfo(null);
        setSubmissions(null);
        setRatingHistory(null);
        setAiSuggestion('');
        setDailyProblems([]);
        setSolvedProblemIds(new Set());

        try {
            const [info, subs, history] = await Promise.all([
                fetchUserInfo(handle),
                fetchUserSubmissions(handle),
                fetchUserRatingHistory(handle),
            ]);
            
            setUserInfo(info);
            setSubmissions(subs);
            setRatingHistory(history);
            setIsLoading(false);
            localStorage.setItem('codeforcesHandle', handle);

            const solvedIds = new Set<string>();
            subs.forEach(sub => {
                if (sub.verdict === 'OK') {
                    const problemId = `${sub.problem.contestId}-${sub.problem.index}`;
                    solvedIds.add(problemId);
                }
            });
            setSolvedProblemIds(solvedIds);

            try {
                const processedStats = processUserStats(info, subs);
                const aiResponse: AIResponse = await getAISuggestions(processedStats);
                setAiSuggestion(aiResponse.analysis);
                setDailyProblems(aiResponse.dailyProblems || []);
            } catch (aiError) {
                 if (aiError instanceof Error) {
                    setAiSuggestion(`Error getting AI suggestions: ${aiError.message}`);
                 } else {
                    setAiSuggestion('An unknown error occurred while getting AI suggestions.');
                 }
                 setDailyProblems([]);
            } finally {
                setIsAILoading(false);
            }

        } catch (err) {
            if (err instanceof Error) {
                setError(`Failed to fetch data: ${err.message}. The Codeforces API might be down, the handle might be incorrect, or there could be a network issue (like CORS).`);
            } else {
                setError('An unknown error occurred.');
            }
            setIsLoading(false);
            setIsAILoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 font-sans p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
                <header className="text-center mb-8">
                    <div className="flex justify-center items-center gap-4 mb-2">
                        <CodeforcesIcon className="h-12 w-12" />
                        <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
                            Codeforces Stats & AI Coach
                        </h1>
                    </div>
                    <p className="text-lg text-gray-400">
                        Get your stats and personalized advice to climb the ranks.
                    </p>
                </header>

                <div className="max-w-2xl mx-auto mb-8 p-6 bg-gray-800 rounded-xl shadow-lg">
                    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4">
                        <input
                            type="text"
                            value={handle}
                            onChange={(e) => setHandle(e.target.value)}
                            placeholder="Enter Codeforces Handle..."
                            className="flex-grow bg-gray-700 text-white placeholder-gray-400 border-2 border-gray-600 focus:border-purple-500 focus:ring-0 rounded-md py-3 px-4 text-lg transition duration-200"
                        />
                        <button
                            type="submit"
                            disabled={isLoading || isAILoading}
                            className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-900 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-md text-lg transition duration-200 shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50"
                        >
                            {isLoading ? 'Fetching...' : 'Analyze'}
                        </button>
                    </form>
                </div>

                {error && (
                    <div className="max-w-4xl mx-auto bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-lg text-center" role="alert">
                        <p>{error}</p>
                    </div>
                )}
                
                {isLoading && <Loader message="Fetching User Data from Codeforces..." />}

                {!isLoading && userInfo && submissions && ratingHistory && (
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                        <StatsDisplay userInfo={userInfo} submissions={submissions} ratingHistory={ratingHistory} />
                        <div className="flex flex-col gap-8">
                            <DailyGoal problems={dailyProblems} isLoading={isAILoading} solvedProblemIds={solvedProblemIds} />
                            <AISuggestions suggestion={aiSuggestion} isLoading={isAILoading} />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default App;