import { createClient } from '@base44/sdk';
// import { getAccessToken } from '@base44/sdk/utils/auth-utils';

// Create a client with authentication required
export const base44 = createClient({
  appId: "69138c4e86748f534b71c7f6", 
  requiresAuth: true // Ensure authentication is required for all operations
});
