import type { UserInfo, Submission, RatingChange } from '../types';

const API_BASE_URL = 'https://codeforces.com/api';

async function handleResponse<T,>(response: Response): Promise<T> {
    // Handle network-level errors where the response status is not 'ok' (e.g., 404, 503)
    if (!response.ok) {
        let errorMessage;
        if (response.status === 404) {
            errorMessage = `Request failed: The API endpoint was not found (404). This suggests a temporary issue with Codeforces' servers or a network routing problem`;
        } else if (response.status >= 500) {
            errorMessage = `Codeforces API is currently unavailable (server error ${response.status}). Please try again later`;
        } else {
            errorMessage = `Request to Codeforces API failed with network status ${response.status}`;
        }
        throw new Error(errorMessage);
    }

    const contentType = response.headers.get('content-type');
    // Handle cases where the API is up but returns an HTML error page instead of JSON
    if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Received an invalid response format from Codeforces. The API may be experiencing issues');
    }

    try {
        const data = await response.json();
        // Handle predictable API errors returned in a valid JSON response (e.g., user not found)
        if (data.status !== 'OK') {
            throw new Error(data.comment || 'Codeforces API returned a failure status');
        }
        return data.result;
    } catch (e) {
        // Handle cases where the response claims to be JSON but is malformed
        throw new Error('Failed to parse a response from the Codeforces API. The data may be corrupted');
    }
}


export const fetchUserInfo = async (handle: string): Promise<UserInfo> => {
    const response = await fetch(`${API_BASE_URL}/user.info?handles=${handle}`);
    const result = await handleResponse<UserInfo[]>(response);
    if (result.length === 0) {
        throw new Error('User not found.');
    }
    return result[0];
};

export const fetchUserSubmissions = async (handle: string): Promise<Submission[]> => {
    const response = await fetch(`${API_BASE_URL}/user.status?handle=${handle}&from=1&count=1000`);
    return handleResponse<Submission[]>(response);
};

export const fetchUserRatingHistory = async (handle: string): Promise<RatingChange[]> => {
    const response = await fetch(`${API_BASE_URL}/user.rating?handle=${handle}`);
    return handleResponse<RatingChange[]>(response);
};