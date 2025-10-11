import { Allocation } from '../types/allocation';
import { getApiUrl, getApiKey } from '../services/syncService'; 
import * as Application from 'expo-application';

const getDeviceId = async () => {
    return Application.getAndroidId() || 'default-device-id';
};

const handleApiResponse = async (response: Response) => {
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Failed to parse error response' }));
        throw new Error(errorData.message || `API Error: ${response.statusText}`);
    }
    return response.json();
};

export const getAllocations = async (): Promise<Allocation[]> => {
    const apiUrl = await getApiUrl();
    const apiKey = await getApiKey();
    const deviceId = await getDeviceId();

    const response = await fetch(`${apiUrl}/allocations?deviceId=${deviceId}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
    });

    const result = await handleApiResponse(response);
    return result.data;
};

export const saveAllocation = async (allocation: Partial<Allocation>): Promise<{ success: boolean; id: string }> => {
    const apiUrl = await getApiUrl();
    const apiKey = await getApiKey();
    const deviceId = await getDeviceId();
    
    const isUpdate = !!allocation.id;
    const url = isUpdate ? `${apiUrl}/allocations/${allocation.id}?deviceId=${deviceId}` : `${apiUrl}/allocations?deviceId=${deviceId}`;
    const method = isUpdate ? 'PUT' : 'POST';

    const response = await fetch(url, {
        method: method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify(allocation),
    });

    return handleApiResponse(response);
};

export const deleteAllocation = async (id: string): Promise<{ success: boolean }> => {
    const apiUrl = await getApiUrl();
    const apiKey = await getApiKey();
    const deviceId = await getDeviceId();

    const response = await fetch(`${apiUrl}/allocations/${id}?deviceId=${deviceId}`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
    });

    return handleApiResponse(response);
};
