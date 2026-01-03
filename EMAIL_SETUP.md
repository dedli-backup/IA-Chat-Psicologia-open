# 📧 Configuración de Email para Reseteo de Contraseñas

Este documento explica cómo configurar el sistema de envío de emails para el reseteo automático de contraseñas.

## 🔧 Configuración Requerida

### 1. Variables de Entorno

Agrega las siguientes variables a tu archivo `.env` en el backend:

```bash
# Email Configuration for Password Reset
EMAIL_USER="tu_gmail@gmail.com"
EMAIL_PASS="tu_contraseña_de_aplicación"
FRONTEND_URL="http://localhost:3000"
```

### 2. Configuración de Gmail (Recomendado)

Para usar Gmail como proveedor de correo:

1. **Habilita la verificación en 2 pasos** en tu cuenta de Google
2. **Genera una contraseña de aplicación**:
   - Ve a tu cuenta de Google → Seguridad
   - En "Iniciar sesión en Google", selecciona "Contraseñas de aplicaciones"
   - Selecciona "Correo" y "Otro (nombre personalizado)"
   - Escribe "Sistema PsicologIA" como nombre
   - Usa la contraseña generada en `EMAIL_PASS`

### 3. Configuración Alternativa (SMTP personalizado)

Si prefieres usar otro proveedor, modifica el archivo `backend/utils/emailService.js`:

```javascript
// Ejemplo para Outlook/Hotmail
this.transporter = nodemailer.createTransport({
  service: 'hotmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Ejemplo para SMTP personalizado
this.transporter = nodemailer.createTransport({
  host: 'smtp.tudominio.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});
```

## 📋 Proveedores de Email Compatibles

- **Gmail** (Recomendado) - `service: 'gmail'`
- **Outlook/Hotmail** - `service: 'hotmail'`
- **Yahoo** - `service: 'yahoo'`
- **Cualquier SMTP** - Configuración manual

## 🧪 Prueba la Configuración

Para verificar que el sistema de email funciona correctamente:

1. Inicia el servidor backend
2. Ve al frontend y haz clic en "¿Se te olvidó la contraseña?"
3. Ingresa un email válido de usuario
4. Verifica que el correo llegue correctamente

## 🔍 Solución de Problemas

### Error: "Invalid login"
- Verifica que tienes la verificación en 2 pasos habilitada
- Asegúrate de usar una contraseña de aplicación, no tu contraseña normal

### Error: "Connection timeout"
- Verifica tu conexión a internet
- Algunos firewalls bloquean el puerto 587

### No llega el correo
- Revisa la carpeta de spam/correo no deseado
- Verifica que el email del usuario esté correcto en la base de datos

## 📨 Personalización de Emails

Los templates de email se encuentran en `backend/utils/emailService.js`:

- **sendPasswordResetEmail()** - Email con el enlace de reseteo
- **sendPasswordChangedEmail()** - Email de confirmación de cambio

Puedes personalizar:
- Colores y estilos CSS
- Texto y mensajes
- Logo y branding
- Estructura HTML

## 🔐 Seguridad

- Los tokens expiran en 1 hora
- Los tokens se invalidan después de ser usados
- Se envía confirmación por email después del cambio
- Los tokens antiguos se marcan como usados automáticamente

---

**Nota**: Mantén tus credenciales de email seguras y nunca las commits al repositorio.
