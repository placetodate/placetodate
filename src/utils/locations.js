// Static fallback list
export const COUNTRIES = {
    "Israel": [
        "Tel Aviv", "Jerusalem", "Haifa", "Rishon LeTsiyon", "Petah Tikva",
        "Ashdod", "Netanya", "Beersheba", "Holon", "Bnei Brak",
        "Ramat Gan", "Rehovot", "Bat Yam", "Herzliya", "Kfar Saba"
    ],
    "United States": [
        "New York", "Los Angeles", "Chicago", "Houston", "Phoenix",
        "Philadelphia", "San Antonio", "San Diego", "Dallas", "San Jose",
        "Austin", "Jacksonville", "San Francisco", "Columbus", "Fort Worth",
        "Indianapolis", "Charlotte", "Seattle", "Denver", "Washington"
    ],
    "United Kingdom": [
        "London", "Birmingham", "Manchester", "Glasgow", "Leeds",
        "Liverpool", "Newcastle", "Sheffield", "Bristol", "Nottingham",
        "Southampton", "Portsmouth"
    ],
    "France": [
        "Paris", "Marseille", "Lyon", "Toulouse", "Nice",
        "Nantes", "Montpellier", "Strasbourg", "Bordeaux", "Lille"
    ],
    "Germany": [
        "Berlin", "Hamburg", "Munich", "Cologne", "Frankfurt",
        "Stuttgart", "Düsseldorf", "Leipzig", "Dortmund", "Essen"
    ],
    "Canada": [
        "Toronto", "Montreal", "Vancouver", "Calgary", "Edmonton",
        "Ottawa", "Winnipeg", "Quebec City", "Hamilton", "Kitchener"
    ],
    "Australia": [
        "Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide",
        "Gold Coast", "Canberra", "Newcastle", "Wollongong", "Geelong"
    ],
    "Japan": [
        "Tokyo", "Yokohama", "Osaka", "Nagoya", "Sapporo",
        "Fukuoka", "Kobe", "Kyoto", "Saitama", "Hiroshima"
    ],
    "Italy": [
        "Rome", "Milan", "Naples", "Turin", "Palermo",
        "Genoa", "Bologna", "Florence", "Bari", "Catania"
    ],
    "Spain": [
        "Madrid", "Barcelona", "Valencia", "Seville", "Zaragoza",
        "Málaga", "Murcia", "Palma", "Las Palmas", "Bilbao"
    ]
};

// Simplified Timezone mapping for common test cases
const TIMEZONE_MAP = {
    'Asia/Jerusalem': 'Israel',
    'America/New_York': 'United States',
    'America/Los_Angeles': 'United States',
    'America/Chicago': 'United States',
    'Europe/London': 'United Kingdom',
    'Europe/Paris': 'France',
    'Europe/Berlin': 'Germany',
    'America/Toronto': 'Canada',
    'Australia/Sydney': 'Australia',
    'Asia/Tokyo': 'Japan',
    'Europe/Rome': 'Italy',
    'Europe/Madrid': 'Spain'
};

export const detectUserCountry = () => {
    try {
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        // Direct map check
        if (TIMEZONE_MAP[timeZone]) return TIMEZONE_MAP[timeZone];

        // Heuristic fallback
        if (timeZone.startsWith('Asia/Jerusalem')) return 'Israel';
        if (timeZone.startsWith('America/')) return 'United States';
        if (timeZone.startsWith('Europe/London')) return 'United Kingdom';

        return '';
    } catch (e) {
        console.error("Error detecting country:", e);
        return '';
    }
};

const CITY_API_URL = "https://countriesnow.space/api/v0.1/countries/cities";

export const fetchCities = async (country) => {
    try {
        const response = await fetch(CITY_API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ country: country })
        });

        const data = await response.json();
        if (data.error || !data.data) {
            throw new Error(data.msg || "Failed to fetch cities");
        }

        return data.data; // Returns array of strings
    } catch (error) {
        console.warn(`API fetch failed for ${country}, falling back to static list.`, error);
        return COUNTRIES[country] || [];
    }
};
