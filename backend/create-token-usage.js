const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    // Obtener algunos usuarios y agentes
    const usuarios = await prisma.usuario.findMany({ take: 2 });
    const agentes = await prisma.agenteIA.findMany({ take: 1 });
    
    if (usuarios.length === 0 || agentes.length === 0) {
      console.log('No hay usuarios o agentes para crear datos de prueba');
      return;
    }
    
    console.log(`Creando datos de uso de tokens para ${usuarios.length} usuarios...`);
    
    // Crear algunos registros de uso de tokens para diferentes fechas
    const fechas = [
      new Date(), // Hoy
      new Date(Date.now() - 24 * 60 * 60 * 1000), // Ayer
      new Date(Date.now() - 48 * 60 * 60 * 1000), // Anteayer
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Hace una semana
      new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // Hace 15 días
    ];
    
    for (const usuario of usuarios) {
      for (let i = 0; i < fechas.length; i++) {
        const tokenUso = await prisma.usoTokens.create({
          data: {
            usuario_id: usuario.id,
            agente_id: agentes[0].id,
            tokens_entrada: Math.floor(Math.random() * 500) + 100,
            tokens_salida: Math.floor(Math.random() * 1000) + 200,
            tokens_total: 0, // Se calculará después
            modelo_usado: 'gemini-2.5-flash',
            fecha_uso: fechas[i]
          }
        });
        
        // Actualizar tokens_total
        await prisma.usoTokens.update({
          where: { id: tokenUso.id },
          data: {
            tokens_total: tokenUso.tokens_entrada + tokenUso.tokens_salida
          }
        });
        
        console.log(`- Creado uso para ${usuario.nombre}: ${tokenUso.tokens_entrada + tokenUso.tokens_salida} tokens el ${fechas[i].toDateString()}`);
      }
    }
    
    console.log('Datos de prueba creados exitosamente!');
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
