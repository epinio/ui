import { createEpinioClient } from "./client";

interface LoginRequest {
    username: string;
    password: string;
}
    
export function authApi(epinioClient: ReturnType<typeof createEpinioClient>) {
    const authBasePath = '/api/v1/auth';

    return {
        login: async (request: LoginRequest) => {
            return await epinioClient.post(`${authBasePath}/login`, request);
        },
        logout: async () => {
            return await epinioClient.post(`${authBasePath}/logout`);
        },
    };
}