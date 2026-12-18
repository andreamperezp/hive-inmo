import axios from 'axios';

class ClientService {
    constructor() {
        this.backendUrl = process.env.BACKEND_URL || 'http://localhost:3000';
        this.securityToken = process.env.BACKEND_SECURITY_KEY || 'chat-access-2024';
    }

    /**
     * Validar que el cliente existe y tiene permisos para crear anuncios
     */
    async validateClient(clientId) {
        try {
            const response = await axios.get(
                `${this.backendUrl}/api/v1/users/get-users-chat`,
                {
                    params: {
                        security: this.securityToken,
                        id: clientId
                    },
                    timeout: 5000
                }
            );

            const responseData = response.data;
            const user = responseData.user || responseData;
            
            if (!user || !user.id) {
                throw new Error('Client not found');
            }

            // Validar que el usuario tiene rol válido
            const validRoles = ['empresa', 'parque_industrial', 'persona', 'super_admin'];
            const userRole = user.role?.key || user.role;
            
            if (!validRoles.includes(userRole)) {
                throw new Error('Client not authorized');
            }

            return {
                id: user.id,
                email: user.email,
                firstName: user.name || user.firstName,
                role: userRole,
                isValid: true
            };
        } catch (error) {
            if (error.response?.status === 404) {
                throw new Error('Client not found');
            }
            if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
                throw new Error('Backend service unavailable');
            }
            throw new Error(`Client validation failed: ${error.message}`);
        }
    }
}

export default new ClientService();