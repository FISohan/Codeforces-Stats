import React from 'react';
import type { ProblemSuggestion } from '../types';
import Loader from './Loader';
import { TargetIcon, CheckCircleIcon } from './icons';

interface DailyGoalProps {
    problems: ProblemSuggestion[];
    isLoading: boolean;
    solvedProblemIds: Set<string>;
}

const getRatingColor = (rating: number): string => {
    if (rating >= 2400) return 'text-red-500';
    if (rating >= 2100) return 'text-orange-400';
    if (rating >= 1900) return 'text-purple-400';
    if (rating >= 1600) return 'text-blue-400';
    if (rating >= 1400) return 'text-cyan-400';
    if (rating >= 1200) return 'text-green-400';
    return 'text-gray-400';
};

const getProblemIdFromUrl = (url: string): string | null => {
    const match = url.match(/problemset\/problem\/(\d+)\/(\w+)/) || url.match(/contest\/(\d+)\/problem\/(\w+)/);
    if (match && match[1] && match[2]) {
        return `${match[1]}-${match[2]}`;
    }
    return null;
};

const DailyGoal: React.FC<DailyGoalProps> = ({ problems, isLoading, solvedProblemIds }) => {
    return (
        <div className="bg-gray-800 p-6 rounded-xl shadow-lg">
            <div className="flex items-center gap-3 border-b border-gray-700 pb-4 mb-4">
                <TargetIcon className="h-8 w-8 text-cyan-400" />
                <h2 className="text-2xl font-bold text-gray-100">Your Daily Challenge</h2>
            </div>

            {isLoading && <Loader message="Generating daily problems..." />}
            
            {!isLoading && problems.length > 0 && (
                <div className="space-y-4">
                    {problems.map((problem, index) => {
                        const problemId = getProblemIdFromUrl(problem.url);
                        const isSolved = problemId ? solvedProblemIds.has(problemId) : false;

                        return (
                            <a 
                                href={problem.url} 
                                key={index}
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="block bg-gray-700 hover:bg-gray-600 p-4 rounded-lg transition-all duration-200"
                            >
                                <div className="flex justify-between items-start">
                                    <p className="text-lg font-semibold text-gray-200 flex-1 pr-4 flex items-center gap-2">
                                        {isSolved && <CheckCircleIcon className="h-5 w-5 text-green-500 flex-shrink-0" />}
                                        <span>{problem.name}</span>
                                    </p>
                                    <p className={`text-lg font-bold ${getRatingColor(problem.rating)}`}>{problem.rating}</p>
                                </div>
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {problem.tags.map(tag => (
                                        <span key={tag} className="bg-gray-600 text-gray-300 text-xs font-medium px-2.5 py-1 rounded-full">
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </a>
                        );
                    })}
                </div>
            )}

            {!isLoading && problems.length === 0 && (
                <div className="text-center py-10 text-gray-400">
                    <p>Your personalized daily problems will appear here.</p>
                </div>
            )}
        </div>
    );
};

export default DailyGoal;