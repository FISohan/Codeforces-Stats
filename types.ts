
export interface User {
    handle: string;
    rating?: number;
    maxRating?: number;
    rank?: string;
    maxRank?: string;
    avatar: string;
    titlePhoto: string;
}

export interface UserInfo extends User {
    contribution: number;
    friendOfCount: number;
    lastOnlineTimeSeconds: number;
    registrationTimeSeconds: number;
}

export interface Problem {
    contestId: number;
    index: string;
    name: string;
    type: string;
    points: number;
    rating?: number;
    tags: string[];
}

export interface Member {
    handle: string;
}

export interface Party {
    contestId: number;
    members: Member[];
    participantType: string;
    ghost: boolean;
    room?: number;
    startTimeSeconds: number;
}

export interface Submission {
    id: number;
    contestId: number;
    creationTimeSeconds: number;
    relativeTimeSeconds: number;
    problem: Problem;
    author: Party;
    programmingLanguage: string;
    verdict: 'FAILED' | 'OK' | 'PARTIAL' | 'COMPILATION_ERROR' | 'RUNTIME_ERROR' | 'WRONG_ANSWER' | 'PRESENTATION_ERROR' | 'TIME_LIMIT_EXCEEDED' | 'MEMORY_LIMIT_EXCEEDED' | 'IDLENESS_LIMIT_EXCEEDED' | 'SECURITY_VIOLATED' | 'CRASHED' | 'INPUT_PREPARATION_CRASHED' | 'CHALLENGED' | 'SKIPPED' | 'TESTING' | 'REJECTED';
    testset: string;
    passedTestCount: number;
    timeConsumedMillis: number;
    memoryConsumedBytes: number;
}

export interface RatingChange {
    contestId: number;
    contestName: string;
    handle: string;
    rank: number;
    ratingUpdateTimeSeconds: number;
    oldRating: number;
    newRating: number;
}

export interface ProcessedStats {
    handle: string;
    rating?: number;
    maxRating?: number;
    rank?: string;
    verdicts: { [key: string]: number };
    topTags: string[];
}

export interface ProblemSuggestion {
    name: string;
    rating: number;
    tags: string[];
    url: string;
}

export interface AIResponse {
    analysis: string;
    dailyProblems: ProblemSuggestion[];
}