const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    // Configuración del transportador de email
    this.transporter = nodemailer.createTransport({
      // Gmail SMTP
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER, // Tu email de Gmail
        pass: process.env.EMAIL_PASS  // Contraseña de aplicación de Gmail
      }
    });
    
    // También se puede configurar con otros proveedores como:
    // - Outlook/Hotmail
    // - SMTP personalizado
    // - SendGrid, etc.
  }

  async sendPasswordResetEmail(userEmail, userName, resetToken) {
    try {
      console.log('📧 Iniciando envío de email de reseteo');
      console.log('📧 Para:', userEmail);
      console.log('📧 Usuario:', userName);
      console.log('📧 Token:', resetToken.substring(0, 8) + '...');
      
      // URL del frontend donde el usuario podrá cambiar su contraseña
      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
      console.log('📧 URL de reseteo:', resetUrl);
      
      const mailOptions = {
        from: `"Sistema de PsicologIA - FAPSI UANL" <${process.env.EMAIL_USER}>`,
        to: userEmail,
        subject: '🔐 Recuperación de Contraseña - Sistema PsicologIA',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
            <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              
              <!-- Header -->
              <div style="text-align: center; margin-bottom: 30px;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); width: 80px; height: 80px; border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center;">
                  <span style="font-size: 40px;">🧠</span>
                </div>
                <h1 style="color: #333; margin: 0; font-size: 24px;">Sistema de PsicologIA</h1>
                <p style="color: #666; margin: 5px 0 0 0; font-size: 16px;">Facultad de Psicología UANL</p>
              </div>
              
              <!-- Content -->
              <div style="margin-bottom: 30px;">
                <h2 style="color: #333; font-size: 20px; margin-bottom: 15px;">Hola ${userName},</h2>
                <p style="color: #555; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                  Recibimos una solicitud para restablecer la contraseña de tu cuenta en el Sistema de PsicologIA.
                </p>
                <p style="color: #555; font-size: 16px; line-height: 1.6; margin-bottom: 25px;">
                  Para restablecer tu contraseña, haz clic en el siguiente botón:
                </p>
                
                <!-- Reset Button -->
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${resetUrl}" 
                     style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                            color: white; 
                            padding: 15px 30px; 
                            text-decoration: none; 
                            border-radius: 25px; 
                            font-weight: bold;
                            font-size: 16px;
                            display: inline-flex;
                            align-items: center;
                            justify-content: center;
                            box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
                            text-align: center;
                            white-space: nowrap;
                            gap: 8px;">
                    <span style="font-size: 16px; line-height: 1;">🔐</span>
                    <span style="font-size: 16px; line-height: 1;">Restablecer Contraseña</span>
                  </a>
                </div>
                
                <p style="color: #777; font-size: 14px; line-height: 1.6; margin-top: 25px;">
                  Si no puedes hacer clic en el botón, copia y pega el siguiente enlace en tu navegador:
                </p>
                <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 10px 0; word-break: break-all;">
                  <code style="color: #666; font-size: 14px;">${resetUrl}</code>
                </div>
              </div>
              
              <!-- Security Note -->
              <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; padding: 15px; margin: 25px 0;">
                <p style="margin: 0; color: #856404; font-size: 14px;">
                  ⚠️ <strong>Importante:</strong> Este enlace expirará en 1 hora por seguridad. 
                  Si no solicitaste este cambio, puedes ignorar este correo.
                </p>
              </div>
              
              <!-- Footer -->
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; text-align: center;">
                <p style="color: #999; font-size: 12px; margin: 0;">
                  © 2025 Facultad de Psicología UANL<br>
                  Sistema de PsicologIA - Asistente Inteligente para Estudiantes
                </p>
                <p style="color: #999; font-size: 11px; margin: 10px 0 0 0;">
                  Este es un correo automático, por favor no responder.
                </p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('✅ Email de reseteo enviado exitosamente:', result.messageId);
      return { success: true, messageId: result.messageId };
      
    } catch (error) {
      console.error('❌ Error enviando email de reseteo:', error);
      console.error('❌ Detalles del error:', error.message);
      return { success: false, error: error.message };
    }
  }

  // Método para verificar la conexión del email
  async verifyConnection() {
    try {
      await this.transporter.verify();
      console.log('✅ Conexión de email verificada correctamente');
      return true;
    } catch (error) {
      console.error('❌ Error verificando conexión de email:', error);
      return false;
    }
  }

  // Método para enviar email de confirmación de cambio de contraseña
  async sendPasswordChangedEmail(userEmail, userName) {
    try {
      const mailOptions = {
        from: `"Sistema de PsicologIA - FAPSI UANL" <${process.env.EMAIL_USER}>`,
        to: userEmail,
        subject: '✅ Contraseña Actualizada - Sistema PsicologIA',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
            <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              
              <!-- Header -->
              <div style="text-align: center; margin-bottom: 30px;">
                <div style="background: linear-gradient(135deg, #00b894 0%, #00a085 100%); width: 80px; height: 80px; border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center;">
                  <span style="font-size: 40px;">✅</span>
                </div>
                <h1 style="color: #333; margin: 0; font-size: 24px;">Contraseña Actualizada</h1>
                <p style="color: #666; margin: 5px 0 0 0; font-size: 16px;">Sistema de PsicologIA - FAPSI UANL</p>
              </div>
              
              <!-- Content -->
              <div style="margin-bottom: 30px;">
                <h2 style="color: #333; font-size: 20px; margin-bottom: 15px;">Hola ${userName},</h2>
                <p style="color: #555; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                  Tu contraseña ha sido actualizada exitosamente en el Sistema de PsicologIA.
                </p>
                <p style="color: #555; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                  Si no realizaste este cambio, contacta inmediatamente al administrador del sistema.
                </p>
                
                <!-- Login Button -->
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" 
                     style="background: linear-gradient(135deg, #00b894 0%, #00a085 100%); 
                            color: white; 
                            padding: 15px 30px; 
                            text-decoration: none; 
                            border-radius: 25px; 
                            font-weight: bold;
                            font-size: 16px;
                            display: inline-flex;
                            align-items: center;
                            justify-content: center;
                            box-shadow: 0 4px 15px rgba(0, 184, 148, 0.3);
                            text-align: center;
                            white-space: nowrap;
                            gap: 8px;">
                    <span style="font-size: 16px; line-height: 1;">🏠</span>
                    <span style="font-size: 16px; line-height: 1;">Ir al Sistema</span>
                  </a>
                </div>
              </div>
              
              <!-- Footer -->
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; text-align: center;">
                <p style="color: #999; font-size: 12px; margin: 0;">
                  © 2025 Facultad de Psicología UANL<br>
                  Sistema de PsicologIA - Asistente Inteligente para Estudiantes
                </p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('📧 Email de confirmación enviado:', result.messageId);
      return { success: true, messageId: result.messageId };
      
    } catch (error) {
      console.error('❌ Error enviando email de confirmación:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new EmailService();
