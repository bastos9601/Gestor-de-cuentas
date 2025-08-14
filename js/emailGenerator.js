/**
 * Módulo para generar correos electrónicos a partir de una lista de usuarios
 */

// Elementos del DOM
const generateEmailsBtn = document.getElementById('generateEmailsBtn');
const copyEmailsBtn = document.getElementById('copyEmailsBtn');
const usernameList = document.getElementById('usernameList');
const emailResults = document.getElementById('emailResults');
const domainInput = document.getElementById('domain');
const emailFormat = document.getElementById('emailFormat');

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    // Cargar configuraciones guardadas si existen
    loadSavedSettings();
    
    // Configurar event listeners
    setupEventListeners();
});

// Configurar event listeners
function setupEventListeners() {
    // Generar correos
    generateEmailsBtn.addEventListener('click', generateEmails);
    
    // Copiar lista de correos
    copyEmailsBtn.addEventListener('click', copyEmailList);
    
    // Guardar configuración cuando cambia
    domainInput.addEventListener('change', saveSettings);
    emailFormat.addEventListener('change', saveSettings);
    usernameList.addEventListener('input', saveSettings);
}

// Generar correos electrónicos
function generateEmails() {
    const usernames = usernameList.value
        .split('\n')
        .map(u => u.trim())
        .filter(u => u.length > 0);
    
    if (usernames.length === 0) {
        showNotification('Por favor ingresa al menos un nombre de usuario', 'error');
        return;
    }
    
    const domain = domainInput.value.trim() || 'ejemplo.com';
    const format = emailFormat.value;
    
    const emails = usernames.map(username => {
        // Procesar el formato de nombre (puede ser "nombre apellido" o solo "usuario")
        const userParts = processUsername(username);
        
        // Reemplazar las variables en el formato
        let email = format
            .replace(/{user}/g, username.toLowerCase().replace(/\s+/g, '.'))
            .replace(/{user\.first}/g, userParts.first || '')
            .replace(/{user\.last}/g, userParts.last || '')
            .replace(/{user\.first\[0\]}/g, userParts.first ? userParts.first[0] : '')
            .replace(/{domain}/g, domain.toLowerCase())
            .replace(/[^\w.@-]/g, ''); // Eliminar caracteres no válidos
        
        // Asegurarse de que el correo no termine en punto
        email = email.replace(/\.+@/g, '@');
        
        return email;
    });
    
    // Mostrar resultados
    displayResults(emails);
    
    // Habilitar botón de copiar
    copyEmailsBtn.disabled = false;
    
    // Guardar configuración
    saveSettings();
}

// Procesar el nombre de usuario para extraer nombre y apellido
function processUsername(username) {
    const parts = username.trim().split(/\s+/);
    
    if (parts.length === 1) {
        return {
            first: parts[0].toLowerCase(),
            last: ''
        };
    }
    
    return {
        first: parts[0].toLowerCase(),
        last: parts.slice(1).join('.').toLowerCase()
    };
}

// Mostrar resultados en la interfaz
function displayResults(emails) {
    emailResults.innerHTML = `
        <div class="email-list">
            <div class="email-list-header">
                <span>Correos generados (${emails.length}):</span>
                <button class="btn btn-sm" onclick="document.getElementById('emailResults').classList.toggle('expanded')">
                    <i class="fas fa-expand"></i>
                </button>
            </div>
            <div class="email-list-content">
                ${emails.map(email => `<div class="email-item">${email}</div>`).join('')}
            </div>
        </div>
    `;
}

// Copiar lista de correos al portapapeles
async function copyEmailList() {
    const emails = Array.from(document.querySelectorAll('.email-item'))
        .map(el => el.textContent)
        .join('\n');
    
    try {
        await navigator.clipboard.writeText(emails);
        showNotification('¡Lista de correos copiada al portapapeles!', 'success');
    } catch (err) {
        console.error('Error al copiar al portapapeles:', err);
        showNotification('Error al copiar al portapapeles', 'error');
    }
}

// Guardar configuración
function saveSettings() {
    const settings = {
        domain: domainInput.value,
        format: emailFormat.value,
        usernameList: usernameList.value
    };
    
    localStorage.setItem('emailGeneratorSettings', JSON.stringify(settings));
}

// Cargar configuración guardada
function loadSavedSettings() {
    const saved = localStorage.getItem('emailGeneratorSettings');
    if (saved) {
        try {
            const settings = JSON.parse(saved);
            domainInput.value = settings.domain || 'gmail.com';
            emailFormat.value = settings.format || '{user}@{domain}';
            usernameList.value = settings.usernameList || '';
        } catch (e) {
            console.error('Error al cargar configuración:', e);
        }
    }
}

// Función para mostrar notificaciones (compatible con el resto de la aplicación)
function showNotification(message, type = 'info') {
    // Usar la función de notificación existente si está disponible
    if (window.showNotification) {
        window.showNotification(message, type);
        return;
    }
    
    // Implementación básica si no existe la función
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

// Hacer las funciones disponibles globalmente
window.generateEmails = generateEmails;
window.copyEmailList = copyEmailList;
