import { CONFIG } from './constants.js';

async function fetchAPI(endpoint, options = {}) {
    try {
        const response = await fetch(`${CONFIG.API_BASE_URL}${endpoint}`, options);
        const data = await response.json();
        
        if (!response.ok) throw new Error(data.detail || data.message || "Lỗi máy chủ");
        return data;
    } catch (error) {
        console.error(`[API Error] tại ${endpoint}:`, error);
        throw error; 
    }
}

export const API = {
    getStandings: () => fetchAPI("/standings/"),
    getMatches: () => fetchAPI("/matches/"),
    getSports: () => fetchAPI("/sports-list/"),
};