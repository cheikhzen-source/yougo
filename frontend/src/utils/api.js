import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API_URL = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API_URL,
});

// Intercepteur pour ajouter le token JWT
export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

// API Auth
export const sendOTP = (phone) => api.post('/auth/send-otp', { phone });
export const verifyOTP = (phone, otp, user_type, name) => 
  api.post('/auth/verify-otp', { phone, otp, user_type, name });

// API Users
export const getCurrentUser = () => api.get('/users/me');
export const updateDriverStatus = (status) => api.put('/users/driver-status', { status });

// API Rides
export const createRide = (rideData) => api.post('/rides', rideData);
export const getAvailableRides = () => api.get('/rides/available');
export const getMyRides = () => api.get('/rides/my-rides');
export const getRide = (rideId) => api.get(`/rides/${rideId}`);
export const acceptRide = (rideId) => api.post(`/rides/${rideId}/accept`);
export const updateRide = (rideId, updateData) => api.put(`/rides/${rideId}`, updateData);

// API Ratings
export const createRating = (ratingData) => api.post('/ratings', ratingData);
export const getRideRatings = (rideId) => api.get(`/ratings/ride/${rideId}`);

// API Payments
export const estimatePrice = (pickup, dropoff) => 
  api.post('/payments/estimate', pickup, dropoff);