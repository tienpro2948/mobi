import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'ps_token';

export const saveToken = (token) => SecureStore.setItemAsync(TOKEN_KEY, token);
export const readToken = () => SecureStore.getItemAsync(TOKEN_KEY);
export const clearToken = () => SecureStore.deleteItemAsync(TOKEN_KEY);