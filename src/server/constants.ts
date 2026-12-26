export interface DistrictCoord {
  name: string;
  state?: string;
  lat: number;
  lng: number;
}

export const KARNATAKA_DISTRICTS: DistrictCoord[] = [
  { name: 'Bengaluru Rural', lat: 13.2846, lng: 77.6078 },
  { name: 'Bengaluru Urban', lat: 12.9716, lng: 77.5946 },
  { name: 'Mandya', lat: 12.5218, lng: 76.8951 },
  { name: 'Mysuru', lat: 12.2958, lng: 76.6394 },
  { name: 'Kolar', lat: 13.1363, lng: 78.1292 },
  { name: 'Ramanagara', lat: 12.7159, lng: 77.2814 },
  { name: 'Chikkaballapur', lat: 13.4355, lng: 77.7315 },
  { name: 'Tumakuru', lat: 13.3379, lng: 77.1173 },
  { name: 'Davangere', lat: 14.4644, lng: 75.9218 },
  { name: 'Haveri', lat: 14.7951, lng: 75.3991 },
  { name: 'Dharwad', lat: 15.3647, lng: 75.124 },
  { name: 'Belagavi', lat: 15.8497, lng: 74.4977 },
  { name: 'Bagalkot', lat: 16.1691, lng: 75.6615 },
  { name: 'Raichur', lat: 16.212, lng: 77.3439 },
  { name: 'Ballari', lat: 15.1394, lng: 76.9214 },
  { name: 'Hassan', lat: 13.0033, lng: 76.1004 },
  { name: 'Shivamogga', lat: 13.9299, lng: 75.5681 },
];

export const INDIA_LOCATIONS: DistrictCoord[] = [
  { name: 'Bengaluru Rural', state: 'Karnataka', lat: 13.2846, lng: 77.6078 },
  { name: 'Mandya', state: 'Karnataka', lat: 12.5218, lng: 76.8951 },
  { name: 'Mysuru', state: 'Karnataka', lat: 12.2958, lng: 76.6394 },
  { name: 'Kolar', state: 'Karnataka', lat: 13.1363, lng: 78.1292 },
  { name: 'Belagavi', state: 'Karnataka', lat: 15.8497, lng: 74.4977 },
  { name: 'Raichur', state: 'Karnataka', lat: 16.212, lng: 77.3439 },
  { name: 'Tumakuru', state: 'Karnataka', lat: 13.3379, lng: 77.1173 },
  { name: 'Haveri', state: 'Karnataka', lat: 14.7951, lng: 75.3991 },
  { name: 'Ramanagara', state: 'Karnataka', lat: 12.7159, lng: 77.2814 },
  { name: 'Guntur', state: 'Andhra Pradesh', lat: 16.3067, lng: 80.4365 },
  { name: 'Kurnool', state: 'Andhra Pradesh', lat: 15.8281, lng: 78.0373 },
  { name: 'Anantapur', state: 'Andhra Pradesh', lat: 14.6819, lng: 77.6006 },
  { name: 'Warangal', state: 'Telangana', lat: 17.9689, lng: 79.5941 },
  { name: 'Nizamabad', state: 'Telangana', lat: 18.6725, lng: 78.0941 },
  { name: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558 },
  { name: 'Krishnagiri', state: 'Tamil Nadu', lat: 12.5186, lng: 78.2137 },
  { name: 'Erode', state: 'Tamil Nadu', lat: 11.341, lng: 77.7172 },
  { name: 'Thrissur', state: 'Kerala', lat: 10.5276, lng: 76.2144 },
  { name: 'Nashik', state: 'Maharashtra', lat: 19.9975, lng: 73.7898 },
  { name: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { name: 'Kolhapur', state: 'Maharashtra', lat: 16.705, lng: 74.2433 },
  { name: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882 },
  { name: 'Anand', state: 'Gujarat', lat: 22.5645, lng: 72.9289 },
  { name: 'Rajkot', state: 'Gujarat', lat: 22.3039, lng: 70.8022 },
  { name: 'Ludhiana', state: 'Punjab', lat: 30.901, lng: 75.8573 },
  { name: 'Amritsar', state: 'Punjab', lat: 31.634, lng: 74.8723 },
  { name: 'Karnal', state: 'Haryana', lat: 29.6857, lng: 76.9905 },
  { name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { name: 'Kota', state: 'Rajasthan', lat: 25.2138, lng: 75.8648 },
  { name: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  { name: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126 },
  { name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  { name: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lng: 82.9739 },
  { name: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376 },
  { name: 'Raipur', state: 'Chhattisgarh', lat: 21.2514, lng: 81.6296 },
  { name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  { name: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lng: 85.8245 },
  { name: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362 },
];

export const LOW_CONFIDENCE_MESSAGE =
  'Unable to identify the crop condition confidently. Please upload a clearer image or try another photograph.';

export function decodeWeatherCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code === 1 || code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Light Drizzle';
  if (code >= 61 && code <= 65) return 'Rainy';
  if (code >= 66 && code <= 67) return 'Freezing Rain';
  if (code >= 71 && code <= 77) return 'Snow / Hail';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Mild Conditions';
}

export function generateFarmingAdvisory(params: {
  temperature: number;
  humidity: number;
  rainProbability: number;
  windSpeed: number;
}): { headline: string; recommendations: string[] } {
  const recommendations: string[] = [];

  if (params.rainProbability >= 60) {
    recommendations.push(
      'Rain expected today; delay irrigation and avoid foliar spraying to prevent chemical wash-off.',
    );
  } else if (params.rainProbability >= 35) {
    recommendations.push(
      'Moderate chance of showers; check field drainage channels before applying fertilizers.',
    );
  } else {
    recommendations.push(
      'Low rain probability; suitable conditions for scheduled irrigation and weeding.',
    );
  }

  if (params.humidity >= 80) {
    recommendations.push(
      'High humidity raises fungal risk; monitor Rice, Tomato, and Ragi leaves closely for blast or blight.',
    );
  } else if (params.humidity <= 40) {
    recommendations.push(
      'Low humidity increases water loss; consider mulching Tomato and Sugarcane beds to hold moisture.',
    );
  }

  if (params.windSpeed >= 22) {
    recommendations.push(
      'Breezy conditions detected; postpone pesticide spraying to reduce spray drift.',
    );
  }

  if (params.temperature >= 34) {
    recommendations.push(
      'Warm afternoon ahead; irrigate during early morning or late evening hours for better absorption.',
    );
  } else if (params.temperature <= 18) {
    recommendations.push(
      'Cool weather favors late blight in Tomato and blast in Ragi; inspect lower leaves at sunrise.',
    );
  }

  const headline =
    params.rainProbability >= 60
      ? 'Delay irrigation — showers likely'
      : params.humidity >= 80
        ? 'High humidity — watch for fungal spots'
        : params.windSpeed >= 22
          ? 'Windy day — avoid foliar spraying'
          : 'Suitable conditions for regular fieldwork';

  return { headline, recommendations };
}

export function getDistrictCoords(district: string): DistrictCoord {
  const needle = district.trim().toLowerCase();
  const found =
    KARNATAKA_DISTRICTS.find((d) => d.name.toLowerCase() === needle) ??
    INDIA_LOCATIONS.find((d) => d.name.toLowerCase() === needle);
  return found ?? KARNATAKA_DISTRICTS[0];
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
