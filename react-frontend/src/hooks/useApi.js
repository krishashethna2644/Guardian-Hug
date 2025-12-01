import { useState, useEffect } from 'react';

export const useApi = (apiCall, dependencies = []) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                setError(null);
                console.log('API call dependencies:', dependencies);
                const response = await apiCall();
                console.log('API response:', response);
                setData(response?.data || response);
            } catch (err) {
                console.error('API error:', err);
                setError(err.response?.data?.message || err.message || 'An error occurred');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, dependencies);

    const refetch = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await apiCall();
            setData(response?.data || response);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'An error occurred');
        } finally {
            setLoading(false);
        }
    };

    return { data, loading, error, refetch };
};

export const useApiMutation = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const mutate = async (apiCall) => {
        try {
            setLoading(true);
            setError(null);
            const response = await apiCall();
            console.log('Mutation response:', response);
            return response.data || response;
        } catch (err) {
            const errorMessage = err.response?.data?.message || err.message || 'An error occurred';
            setError(errorMessage);
            throw new Error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return { mutate, loading, error };
};