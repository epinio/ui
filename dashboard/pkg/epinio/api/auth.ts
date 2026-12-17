import { createEpinioClient } from "./client";

interface LoginRequest {
    username: string;
    password: string;
}

interface AuthToken {
    token: string
}
    
export function authApi(epinioClient: ReturnType<typeof createEpinioClient>) {
    const authBasePath = '/api/v1';

    return {
        login: async (request: LoginRequest) => {
            return await epinioClient.post(`${authBasePath}/auth/login`, request);
        },
        logout: async () => {
            return await epinioClient.post(`${authBasePath}/auth/logout`);
        },
        getAuthToken: async (): Promise<AuthToken> => {
            return await epinioClient.post(`${authBasePath}/authtoken`);
        }
    };
}