/**
 * Módulo de almacenamiento para el gestor de cuentas de streaming
 * Utiliza localStorage para persistir los datos
 */

const STORAGE_KEY = 'streamAccounts';
const PLATFORMS_KEY = 'customPlatforms';

// Plataformas por defecto
const DEFAULT_PLATFORMS = [
    { id: 'disney', name: 'Disney+' },
    { id: 'prime', name: 'Prime Video' },
    { id: 'vix', name: 'ViX' },
    { id: 'netflix', name: 'Netflix' },
    { id: 'hbo', name: 'HBO Max' },
    { id: 'otro', name: 'Otra plataforma' }
];

/**
 * Obtiene todas las plataformas (por defecto + personalizadas)
 * @returns {Array} Lista de plataformas
 */
export const getPlatforms = () => {
    const customPlatforms = JSON.parse(localStorage.getItem(PLATFORMS_KEY) || '[]');
    return [...DEFAULT_PLATFORMS, ...customPlatforms];
};

/**
 * Agrega una nueva plataforma personalizada
 * @param {string} name - Nombre de la plataforma
 * @returns {Object} La plataforma creada
 */
export const addCustomPlatform = (name) => {
    if (!name || name.trim() === '') {
        throw new Error('El nombre de la plataforma no puede estar vacío');
    }
    
    const customPlatforms = JSON.parse(localStorage.getItem(PLATFORMS_KEY) || '[]');
    const newPlatform = {
        id: `custom_${Date.now()}`,
        name: name.trim(),
        isCustom: true
    };
    
    customPlatforms.push(newPlatform);
    localStorage.setItem(PLATFORMS_KEY, JSON.stringify(customPlatforms));
    return newPlatform;
};

/**
 * Elimina una plataforma personalizada
 * @param {string} id - ID de la plataforma a eliminar
 * @returns {boolean} true si se eliminó correctamente
 */
export const removeCustomPlatform = (id) => {
    if (!id.startsWith('custom_')) {
        throw new Error('No se pueden eliminar plataformas predeterminadas');
    }
    
    const customPlatforms = JSON.parse(localStorage.getItem(PLATFORMS_KEY) || '[]');
    const initialLength = customPlatforms.length;
    const filteredPlatforms = customPlatforms.filter(p => p.id !== id);
    
    if (filteredPlatforms.length === initialLength) return false;
    
    localStorage.setItem(PLATFORMS_KEY, JSON.stringify(filteredPlatforms));
    return true;
};

/**
 * Obtiene la información de una plataforma por su ID
 * @param {string} id - ID de la plataforma
 * @returns {Object|null} La plataforma o null si no se encuentra
 */
export const getPlatformById = (id) => {
    const allPlatforms = getPlatforms();
    return allPlatforms.find(p => p.id === id) || null;
};

/**
 * Obtiene todas las cuentas guardadas
 * @returns {Array} Lista de cuentas
 */
export const getAccounts = () => {
    const accounts = localStorage.getItem(STORAGE_KEY);
    return accounts ? JSON.parse(accounts) : [];
};

/**
 * Guarda una nueva cuenta
 * @param {Object} accountData - Datos de la cuenta a guardar
 * @returns {Object} La cuenta guardada con ID generado
 */
export const saveAccount = (accountData) => {
    const accounts = getAccounts();
    const newAccount = {
        id: Date.now().toString(),
        ...accountData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    accounts.push(newAccount);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
    return newAccount;
};

/**
 * Actualiza una cuenta existente
 * @param {string} id - ID de la cuenta a actualizar
 * @param {Object} updates - Campos a actualizar
 * @returns {Object|null} La cuenta actualizada o null si no se encontró
 */
export const updateAccount = (id, updates) => {
    const accounts = getAccounts();
    const index = accounts.findIndex(acc => acc.id === id);
    
    if (index === -1) return null;
    
    const updatedAccount = {
        ...accounts[index],
        ...updates,
        updatedAt: new Date().toISOString()
    };
    
    accounts[index] = updatedAccount;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
    return updatedAccount;
};

/**
 * Elimina una cuenta
 * @param {string} id - ID de la cuenta a eliminar
 * @returns {boolean} true si se eliminó correctamente, false si no se encontró
 */
export const deleteAccount = (id) => {
    const accounts = getAccounts();
    const initialLength = accounts.length;
    const filteredAccounts = accounts.filter(acc => acc.id !== id);
    
    if (filteredAccounts.length === initialLength) return false;
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filteredAccounts));
    return true;
};

/**
 * Busca cuentas por término de búsqueda
 * @param {string} searchTerm - Término de búsqueda
 * @param {string} platform - Plataforma para filtrar (opcional)
 * @returns {Array} Lista de cuentas que coinciden con la búsqueda
 */
export const searchAccounts = (searchTerm = '', platform = '') => {
    const accounts = getAccounts();
    const searchLower = searchTerm.toLowerCase();
    
    return accounts.filter(account => {
        const matchesSearch = !searchTerm || 
            account.email.toLowerCase().includes(searchLower) ||
            (account.notes && account.notes.toLowerCase().includes(searchLower));
            
        const matchesPlatform = !platform || account.platform === platform;
        
        return matchesSearch && matchesPlatform;
    });
};

/**
 * Obtiene los íconos de las plataformas
 * @param {string} platformId - ID de la plataforma
 * @returns {string} Clase del ícono de Font Awesome
 */
export const getPlatformIcon = (platformId) => {
    const platform = getPlatformById(platformId);
    if (!platform) return 'fas fa-film';
    
    const icons = {
        disney: 'fab fa-disney',
        prime: 'fab fa-amazon',
        vix: 'fas fa-tv',
        netflix: 'fab fa-netflix',
        hbo: 'fas fa-h-square',
        default: 'fas fa-film'
    };
    
    return platform.isCustom ? 'fas fa-plus-circle' : (icons[platform.id] || icons.default);
};

/**
 * Obtiene el nombre legible de la plataforma
 * @param {string} platformId - ID de la plataforma
 * @returns {string} Nombre legible de la plataforma
 */
export const getPlatformName = (platformId) => {
    const platform = getPlatformById(platformId);
    return platform ? platform.name : platformId;
};
