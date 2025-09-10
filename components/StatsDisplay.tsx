import React, { useMemo } from 'react';
import type { UserInfo, Submission, RatingChange } from '../types';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, LineChart, Line, CartesianGrid, ScatterChart, Scatter, ReferenceLine } from 'recharts';

interface StatsDisplayProps {
    userInfo: UserInfo;
    submissions: Submission[];
    ratingHistory: RatingChange[];
}

const VERDICT_COLORS: { [key: string]: string } = {
    'OK': '#22c55e',
    'WRONG_ANSWER': '#ef4444',
    'TIME_LIMIT_EXCEEDED': '#f97316',
    'MEMORY_LIMIT_EXCEEDED': '#eab308',
    'COMPILATION_ERROR': '#a855f7',
    'RUNTIME_ERROR': '#3b82f6',
    'OTHER': '#6b7280'
};

const getRankColor = (rank?: string): string => {
    if (!rank) return 'text-gray-400';
    const lRank = rank.toLowerCase();
    if (lRank.includes('legendary')) return 'text-red-500';
    if (lRank.includes('grandmaster')) return 'text-red-600';
    if (lRank.includes('master')) return 'text-orange-400';
    if (lRank.includes('candidate master')) return 'text-purple-500';
    if (lRank.includes('expert')) return 'text-blue-400';
    if (lRank.includes('specialist')) return 'text-cyan-400';
    if (lRank.includes('pupil')) return 'text-green-500';
    if (lRank.includes('newbie')) return 'text-gray-400';
    return 'text-gray-200';
};


const StatsDisplay: React.FC<StatsDisplayProps> = ({ userInfo, submissions, ratingHistory }) => {

    const { verdictData, tagData, problemRatingData } = useMemo(() => {
        const verdictCounts: { [key: string]: number } = {};
        submissions.forEach(sub => {
            const verdictKey = sub.verdict in VERDICT_COLORS ? sub.verdict : 'OTHER';
            verdictCounts[verdictKey] = (verdictCounts[verdictKey] || 0) + 1;
        });
        const verdictChartData = Object.entries(verdictCounts).map(([name, value]) => ({ name: name.replace(/_/g, ' '), value }));

        // For tags and ratings, we only want to count unique solved problems
        const uniqueSolvedProblems = new Map<string, Submission['problem']>();
        submissions.forEach(sub => {
            if (sub.verdict === 'OK') {
                const problemId = `${sub.problem.contestId}-${sub.problem.index}`;
                uniqueSolvedProblems.set(problemId, sub.problem);
            }
        });

        const tagCounts: { [key: string]: number } = {};
        const ratingCounts: { [band: number]: number } = {};

        uniqueSolvedProblems.forEach(problem => {
            problem.tags.forEach(tag => {
                tagCounts[tag] = (tagCounts[tag] || 0) + 1;
            });
            if (problem.rating) {
                const band = Math.floor(problem.rating / 200) * 200;
                ratingCounts[band] = (ratingCounts[band] || 0) + 1;
            }
        });

        const tagChartData = Object.entries(tagCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 15)
            .map(([name, value]) => ({ name, solves: value }))
            .reverse();
        
        const ratingChartData = Object.entries(ratingCounts)
            .map(([band, count]) => ({
                name: `${band}-${parseInt(band, 10) + 199}`,
                count,
            }))
            .sort((a, b) => parseInt(a.name.split('-')[0], 10) - parseInt(b.name.split('-')[0], 10));

        return { verdictData: verdictChartData, tagData: tagChartData, problemRatingData: ratingChartData };
    }, [submissions]);

    const contestHistoryData = useMemo(() => {
        if (!ratingHistory || ratingHistory.length === 0) return [];
        return ratingHistory.map(contest => ({
            name: `#${contest.contestId}`,
            rating: contest.newRating,
            contestName: contest.contestName,
        }));
    }, [ratingHistory]);

    const contestRatingChangeData = useMemo(() => {
        if (!ratingHistory || ratingHistory.length === 0) return [];
        return ratingHistory.map(contest => ({
            name: `#${contest.contestId}`,
            change: contest.newRating - contest.oldRating,
            contestName: contest.contestName,
        })).slice(-20); // Show last 20 contests for clarity
    }, [ratingHistory]);

    const contestScatterData = useMemo(() => {
        if (!ratingHistory) return [];
        return ratingHistory.map(contest => ({
            time: contest.ratingUpdateTimeSeconds * 1000,
            change: contest.newRating - contest.oldRating,
            contestName: contest.contestName,
        }));
    }, [ratingHistory]);

    const CustomScatterTooltip = ({ active, payload }: any) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload;
            const date = new Date(data.time).toLocaleDateString();
            const change = data.change;
            const sign = change >= 0 ? '+' : '';
            const color = change >= 0 ? 'text-green-400' : 'text-red-400';
    
            return (
                <div className="bg-gray-900 bg-opacity-90 p-3 rounded-md border border-gray-600 shadow-lg">
                    <p className="font-bold text-gray-200 text-sm mb-1">{data.contestName}</p>
                    <p className="text-xs text-gray-400">{date}</p>
                    <p className={`font-semibold text-sm ${color}`}>
                        Rating: {sign}{change}
                    </p>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="bg-gray-800 p-6 rounded-xl shadow-lg flex flex-col gap-6">
            <div className="flex items-center gap-4 border-b border-gray-700 pb-4">
                <img src={userInfo.avatar} alt={`${userInfo.handle}'s avatar`} className="w-20 h-20 rounded-full border-4 border-purple-500" />
                <div>
                    <h2 className="text-3xl font-bold">{userInfo.handle}</h2>
                    <p className={`text-xl font-semibold ${getRankColor(userInfo.rank)}`}>{userInfo.rank || 'Unrated'}</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-center">
                <div className="bg-gray-700 p-4 rounded-lg">
                    <p className="text-sm text-gray-400">Current Rating</p>
                    <p className="text-2xl font-bold text-purple-400">{userInfo.rating || 'N/A'}</p>
                </div>
                <div className="bg-gray-700 p-4 rounded-lg">
                    <p className="text-sm text-gray-400">Max Rating</p>
                    <p className="text-2xl font-bold text-cyan-400">{userInfo.maxRating || 'N/A'}</p>
                </div>
            </div>
            
            <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-xl font-semibold mb-4 text-center text-gray-200">Rating History</h3>
                {contestHistoryData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={contestHistoryData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <XAxis dataKey="name" stroke="#9ca3af" />
                            <YAxis stroke="#9ca3af" domain={['dataMin - 100', 'dataMax + 100']} allowDataOverflow />
                            <CartesianGrid strokeDasharray="3 3" stroke="#4b5563" />
                            <Tooltip 
                                contentStyle={{ backgroundColor: '#374151', border: 'none', borderRadius: '0.5rem' }}
                                labelFormatter={(label, payload) => payload?.[0]?.payload.contestName || label}
                            />
                            <Legend />
                            <Line type="monotone" dataKey="rating" stroke="#a78bfa" strokeWidth={2} activeDot={{ r: 8 }} name="Rating" />
                        </LineChart>
                    </ResponsiveContainer>
                ) : <p className="text-center text-gray-400">No contest history to display.</p>}
            </div>

            <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-xl font-semibold mb-4 text-center text-gray-200">Contest Performance (Last 20)</h3>
                {contestRatingChangeData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart 
                            data={contestRatingChangeData} 
                            margin={{ top: 5, right: 20, left: -20, bottom: 50 }}
                        >
                            <XAxis dataKey="name" stroke="#9ca3af" angle={-45} textAnchor="end" interval={0} />
                            <YAxis stroke="#9ca3af" allowDecimals={false} />
                            <CartesianGrid strokeDasharray="3 3" stroke="#4b5563" />
                            <Tooltip
                                cursor={{fill: 'rgba(139, 92, 246, 0.1)'}}
                                contentStyle={{ backgroundColor: '#374151', border: 'none', borderRadius: '0.5rem' }}
                                formatter={(value: number) => [value > 0 ? `+${value}` : value, 'Rating Change']}
                                labelFormatter={(label, payload) => payload?.[0]?.payload.contestName || label}
                            />
                            <Bar dataKey="change" name="Rating Change" barSize={20}>
                                {contestRatingChangeData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.change >= 0 ? '#22c55e' : '#ef4444'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                ) : <p className="text-center text-gray-400">No rating change data to display.</p>}
            </div>

            <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-xl font-semibold mb-4 text-center text-gray-200">Contest Rating Change Timeline</h3>
                {contestScatterData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                        <ScatterChart margin={{ top: 5, right: 20, bottom: 30, left: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#4b5563" />
                            <XAxis
                                type="number"
                                dataKey="time"
                                domain={['dataMin', 'dataMax']}
                                tickFormatter={(unixTime) => new Date(unixTime).toLocaleDateString('en-US', { year: '2-digit', month: 'short' })}
                                stroke="#9ca3af"
                                angle={-30}
                                textAnchor="end"
                                height={60}
                            />
                            <YAxis type="number" dataKey="change" stroke="#9ca3af" allowDecimals={false} />
                            <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomScatterTooltip />} />
                            <ReferenceLine y={0} stroke="#9ca3af" strokeWidth={1} />
                            <Scatter data={contestScatterData}>
                                {contestScatterData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.change >= 0 ? '#22c55e' : '#ef4444'} />
                                ))}
                            </Scatter>
                        </ScatterChart>
                    </ResponsiveContainer>
                ) : <p className="text-center text-gray-400">No contest history to display.</p>}
            </div>

            <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-xl font-semibold mb-4 text-center text-gray-200">Problem Rating Distribution (Solved)</h3>
                {problemRatingData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={problemRatingData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <XAxis dataKey="name" stroke="#9ca3af" />
                            <YAxis stroke="#9ca3af" allowDecimals={false} />
                            <CartesianGrid strokeDasharray="3 3" stroke="#4b5563" />
                            <Tooltip
                                cursor={{fill: 'rgba(34, 197, 94, 0.1)'}}
                                contentStyle={{ backgroundColor: '#374151', border: 'none', borderRadius: '0.5rem' }}
                                formatter={(value: number) => [value, 'Problems Solved']}
                            />
                            <Bar dataKey="count" fill="#22c55e" barSize={30} name="Problems Solved" />
                        </BarChart>
                    </ResponsiveContainer>
                ) : <p className="text-center text-gray-400">No solved problems with ratings to display.</p>}
            </div>

            <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-xl font-semibold mb-4 text-center text-gray-200">Submission Verdicts</h3>
                {verdictData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                        <Pie data={verdictData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                            {verdictData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={VERDICT_COLORS[entry.name.replace(/ /g, '_')] || VERDICT_COLORS.OTHER} />
                            ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#374151', border: 'none', borderRadius: '0.5rem' }} />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
                ) : <p className="text-center text-gray-400">No submission data to display.</p>}
            </div>

            <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-xl font-semibold mb-4 text-center text-gray-200">Top Solved Problem Tags</h3>
                 {tagData.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={tagData} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                        <XAxis type="number" stroke="#9ca3af" />
                        <YAxis type="category" dataKey="name" width={120} stroke="#9ca3af" tick={{ fill: '#d1d5db' }} />
                        <Tooltip cursor={{fill: 'rgba(139, 92, 246, 0.1)'}} contentStyle={{ backgroundColor: '#374151', border: 'none', borderRadius: '0.5rem' }} />
                        <Bar dataKey="solves" fill="#8b5cf6" barSize={20} />
                    </BarChart>
                </ResponsiveContainer>
                ) : <p className="text-center text-gray-400">No successful submissions to analyze tags.</p>}
            </div>

        </div>
    );
};

export default StatsDisplay;