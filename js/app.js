import { 
    getAccounts, 
    saveAccount, 
    updateAccount, 
    deleteAccount, 
    searchAccounts, 
    getPlatformIcon, 
    getPlatformName,
    getPlatforms,
    addCustomPlatform
} from './storage.js';

// Elementos del DOM
const accountForm = document.getElementById('accountForm');
const platformSelect = document.getElementById('platform');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const notesTextarea = document.getElementById('notes');
const accountsList = document.getElementById('accountsList');
const searchInput = document.getElementById('searchInput');
const filterPlatform = document.getElementById('filterPlatform');
const togglePassword = document.querySelector('.toggle-password');
const generatePasswordBtn = document.getElementById('generatePassword');
const addPlatformBtn = document.getElementById('addPlatformBtn');
const newPlatformInput = document.getElementById('newPlatformInput');

// Elementos de las pestañas
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// Estado de la aplicación
let isEditing = false;
let currentEditId = null;

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    loadPlatforms();
    loadAccounts();
    setupEventListeners();
    
    // Mostrar la primera pestaña por defecto
    showTab('add-account');
});

// Mostrar una pestaña específica
function showTab(tabId) {
    // Ocultar todos los contenidos de pestañas
    tabContents.forEach(content => {
        content.classList.remove('active');
    });
    
    // Desactivar todos los botones de pestaña
    tabButtons.forEach(button => {
        button.classList.remove('active');
    });
    
    // Mostrar el contenido de la pestaña seleccionada
    const selectedTab = document.getElementById(tabId);
    if (selectedTab) {
        selectedTab.classList.add('active');
    }
    
    // Activar el botón de la pestaña seleccionada
    const activeButton = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
    if (activeButton) {
        activeButton.classList.add('active');
    }
}

// Configurar event listeners
function setupEventListeners() {
    // Navegación entre pestañas
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.getAttribute('data-tab');
            showTab(tabId);
        });
    });
    
    // Envío del formulario
    accountForm.addEventListener('submit', handleFormSubmit);
    
    // Búsqueda y filtrado
    searchInput.addEventListener('input', debounce(loadAccounts, 300));
    filterPlatform.addEventListener('change', loadAccounts);
    
    // Mostrar/ocultar contraseña
    togglePassword.addEventListener('click', togglePasswordVisibility);
    
    // Generar contraseña segura
    generatePasswordBtn.addEventListener('click', generateAndSetPassword);
    
    // Manejar selección de plataforma
    platformSelect.addEventListener('change', handlePlatformSelect);
    
    // Agregar nueva plataforma
    addPlatformBtn.addEventListener('click', addNewPlatform);
    newPlatformInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addNewPlatform();
        }
    });
}

// Manejar selección de plataforma
function handlePlatformSelect(e) {
    const selectedValue = e.target.value;
    const newPlatformContainer = document.getElementById('newPlatformContainer');
    
    if (selectedValue === 'new') {
        newPlatformContainer.style.display = 'flex';
        newPlatformInput.focus();
        platformSelect.value = '';
    } else {
        newPlatformContainer.style.display = 'none';
        newPlatformInput.value = '';
    }
}

// Agregar nueva plataforma
function addNewPlatform() {
    const platformName = newPlatformInput.value.trim();
    
    if (!platformName) {
        showNotification('Por favor ingresa un nombre para la plataforma', 'error');
        return;
    }
    
    try {
        const newPlatform = addCustomPlatform(platformName);
        loadPlatforms();
        platformSelect.value = newPlatform.id;
        document.getElementById('newPlatformContainer').style.display = 'none';
        newPlatformInput.value = '';
        showNotification(`¡Plataforma "${platformName}" agregada correctamente!`, 'success');
    } catch (error) {
        console.error('Error al agregar plataforma:', error);
        showNotification(error.message || 'Error al agregar la plataforma', 'error');
    }
}

// Manejar el envío del formulario
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const accountData = {
        platform: platformSelect.value,
        email: emailInput.value.trim(),
        password: passwordInput.value,
        notes: notesTextarea.value.trim()
    };
    
    try {
        if (isEditing && currentEditId) {
            await updateAccount(currentEditId, accountData);
            showNotification('¡Cuenta actualizada correctamente!', 'success');
        } else {
            await saveAccount(accountData);
            showNotification('¡Cuenta guardada correctamente!', 'success');
        }
        
        resetForm();
        loadAccounts();
    } catch (error) {
        console.error('Error al guardar la cuenta:', error);
        showNotification('Error al guardar la cuenta', 'error');
    }
}

// Cargar y mostrar las cuentas
function loadAccounts() {
    const searchTerm = searchInput.value.trim();
    const platform = filterPlatform.value;
    
    const accounts = searchAccounts(searchTerm, platform);
    
    if (accounts.length === 0) {
        accountsList.innerHTML = '<p class="no-accounts">No se encontraron cuentas que coincidan con la búsqueda</p>';
        return;
    }
    
    accountsList.innerHTML = accounts.map(account => createAccountCard(account)).join('');
    
    // Agregar event listeners a los botones
    document.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', () => editAccount(btn.dataset.id));
    });
    
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', () => confirmDelete(btn.dataset.id));
    });
    
    document.querySelectorAll('.btn-copy').forEach(btn => {
        btn.addEventListener('click', () => copyToClipboard(btn.dataset.value, btn.dataset.type));
    });
}

// Crear tarjeta de cuenta
function createAccountCard(account) {
    const platformName = getPlatformName(account.platform);
    const platformIcon = getPlatformIcon(account.platform);
    
    return `
        <div class="account-card">
            <div class="platform-icon ${'platform-' + account.platform}">
                <i class="${platformIcon}"></i>
                <span>${platformName}</span>
            </div>
            
            <div class="account-details">
                <p>
                    <strong>Usuario/Email:</strong>
                    <span>${account.email}</span>
                    <button class="btn btn-sm btn-copy" data-value="${account.email}" data-type="email" 
                            title="Copiar email">
                        <i class="far fa-copy"></i>
                    </button>
                </p>
                
                <p>
                    <strong>Contraseña:</strong>
                    <span class="password-field" data-password="${account.password}">••••••••</span>
                    <button class="btn btn-sm btn-copy" data-value="${account.password}" data-type="password" 
                            title="Copiar contraseña">
                        <i class="far fa-copy"></i>
                    </button>
                    <button class="btn btn-sm toggle-password-btn" title="Mostrar/ocultar contraseña">
                        <i class="far fa-eye"></i>
                    </button>
                </p>
                
                ${account.notes ? `
                    <p class="notes">
                        <strong>Notas:</strong>
                        <span>${account.notes}</span>
                    </p>
                ` : ''}
                
                <p class="text-muted">
                    <small>Actualizado: ${formatDate(account.updatedAt)}</small>
                </p>
            </div>
            
            <div class="account-actions">
                <button class="btn btn-sm btn-edit" data-id="${account.id}">
                    <i class="fas fa-edit"></i> Editar
                </button>
                <button class="btn btn-sm btn-delete" data-id="${account.id}">
                    <i class="fas fa-trash-alt"></i> Eliminar
                </button>
            </div>
        </div>
    `;
}

// Editar cuenta
function editAccount(id) {
    const accounts = getAccounts();
    const account = accounts.find(acc => acc.id === id);
    
    if (!account) return;
    
    isEditing = true;
    currentEditId = id;
    
    // Llenar el formulario con los datos de la cuenta
    platformSelect.value = account.platform;
    emailInput.value = account.email;
    passwordInput.value = account.password;
    notesTextarea.value = account.notes || '';
    
    // Cambiar el texto del botón
    const submitBtn = accountForm.querySelector('button[type="submit"]');
    submitBtn.innerHTML = '<i class="fas fa-save"></i> Actualizar Cuenta';
    
    // Desplazarse al formulario
    accountForm.scrollIntoView({ behavior: 'smooth' });
}

// Confirmar eliminación de cuenta
function confirmDelete(id) {
    if (confirm('¿Estás seguro de que deseas eliminar esta cuenta? Esta acción no se puede deshacer.')) {
        const success = deleteAccount(id);
        
        if (success) {
            showNotification('Cuenta eliminada correctamente', 'success');
            loadAccounts();
        } else {
            showNotification('Error al eliminar la cuenta', 'error');
        }
    }
}

// Copiar texto al portapapeles
async function copyToClipboard(text, type) {
    try {
        await navigator.clipboard.writeText(text);
        showNotification(`${type === 'email' ? 'Email' : 'Contraseña'} copiada al portapapeles`, 'success');
    } catch (err) {
        console.error('Error al copiar al portapapeles:', err);
        showNotification('Error al copiar al portapapeles', 'error');
    }
}

// Generar una contraseña segura
function generateSecurePassword(length = 16) {
    const charset = {
        lowercase: 'abcdefghijklmnopqrstuvwxyz',
        uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        numbers: '0123456789',
        symbols: '!@#$%^&*()_+~`|}{[]\\:;?><,./-='
    };
    
    // Asegurar al menos un carácter de cada tipo
    let password = [
        getRandomChar(charset.lowercase),
        getRandomChar(charset.uppercase),
        getRandomChar(charset.numbers),
        getRandomChar(charset.symbols)
    ];
    
    // Completar el resto de la contraseña
    const allChars = Object.values(charset).join('');
    for (let i = password.length; i < length; i++) {
        password.push(getRandomChar(allChars));
    }
    
    // Mezclar los caracteres
    return shuffleArray(password).join('');
}

// Obtener un carácter aleatorio de un conjunto
function getRandomChar(charset) {
    return charset[Math.floor(Math.random() * charset.length)];
}

// Mezclar un array (algoritmo Fisher-Yates)
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// Generar y establecer una contraseña segura
function generateAndSetPassword() {
    const password = generateSecurePassword();
    passwordInput.value = password;
    
    // Mostrar feedback visual
    showPasswordFeedback('¡Contraseña generada!');
    
    // Copiar automáticamente al portapapeles
    copyToClipboard(password, 'Contraseña copiada al portapapeles');
}

// Mostrar feedback visual para la contraseña
function showPasswordFeedback(message) {
    // Eliminar tooltips existentes
    const existingTooltip = document.querySelector('.password-feedback');
    if (existingTooltip) {
        existingTooltip.remove();
    }
    
    // Crear y mostrar el tooltip
    const tooltip = document.createElement('div');
    tooltip.className = 'password-feedback copied-tooltip';
    tooltip.textContent = message;
    
    // Posicionar el tooltip
    const container = passwordInput.parentElement;
    container.style.position = 'relative';
    container.appendChild(tooltip);
    
    // Eliminar el tooltip después de la animación
    setTimeout(() => {
        tooltip.remove();
    }, 2500);
}

// Mostrar/ocultar contraseña
function togglePasswordVisibility() {
    const type = passwordInput.type === 'password' ? 'text' : 'password';
    const icon = togglePassword.querySelector('i');
    
    passwordInput.type = type;
    
    // Cambiar el ícono
    if (type === 'password') {
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
        togglePassword.setAttribute('aria-label', 'Mostrar contraseña');
    } else {
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
        togglePassword.setAttribute('aria-label', 'Ocultar contraseña');
    }
}

// Reiniciar el formulario
function resetForm() {
    accountForm.reset();
    isEditing = false;
    currentEditId = null;
    
    const submitBtn = accountForm.querySelector('button[type="submit"]');
    submitBtn.innerHTML = '<i class="fas fa-save"></i> Guardar Cuenta';
}

// Mostrar notificación
function showNotification(message, type = 'info') {
    // Implementación básica - puedes mejorarla con una librería de notificaciones
    alert(`${type === 'error' ? '❌' : '✅'} ${message}`);
}

// Formatear fecha
function formatDate(dateString) {
    const options = { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return new Date(dateString).toLocaleDateString('es-ES', options);
}

// Función para debounce
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Delegación de eventos para los botones de mostrar/ocultar contraseña en las tarjetas
document.addEventListener('click', (e) => {
    if (e.target.closest('.toggle-password-btn')) {
        const btn = e.target.closest('.toggle-password-btn');
        const passwordField = btn.parentElement.querySelector('.password-field');
        const isHidden = passwordField.textContent === '••••••••';
        
        if (isHidden) {
            passwordField.textContent = passwordField.dataset.password;
            btn.innerHTML = '<i class="far fa-eye-slash"></i>';
        } else {
            passwordField.textContent = '••••••••';
            btn.innerHTML = '<i class="far fa-eye"></i>';
        }
    }
});

// Cargar plataformas en los selectores
function loadPlatforms() {
    const platforms = getPlatforms();
    
    // Limpiar y llenar el selector de plataformas
    platformSelect.innerHTML = `
        <option value="">Selecciona una plataforma</option>
        ${platforms.map(platform => 
            `<option value="${platform.id}">${platform.name}</option>`
        ).join('')}
        <option value="new">+ Agregar nueva plataforma</option>
    `;
    
    // Limpiar y llenar el filtro de plataformas
    filterPlatform.innerHTML = `
        <option value="">Todas las plataformas</option>
        ${platforms.map(platform => 
            `<option value="${platform.id}">${platform.name}</option>`
        ).join('')}
    `;
}
