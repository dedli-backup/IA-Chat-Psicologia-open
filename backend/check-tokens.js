const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    // Obtener tipos de usuario
    const tipos = await prisma.tipoUsuario.findMany();
    console.log('Tipos de usuario existentes:');
    tipos.forEach(tipo => console.log(`- ID: ${tipo.id}, Nombre: ${tipo.nombre}`));
    
    // Verificar si hay límites existentes
    const limites = await prisma.limiteTokens.findMany({
      include: { tipo_usuario: true }
    });
    console.log('\nLímites existentes:');
    if (limites.length === 0) {
      console.log('No hay límites configurados');
      
      // Crear límites por defecto para cada tipo de usuario
      console.log('\nCreando límites por defecto...');
      for (const tipo of tipos) {
        const limite = await prisma.limiteTokens.create({
          data: {
            tipo_usuario_id: tipo.id,
            limite_diario: tipo.nombre === 'admin' ? 50000 : 10000,
            limite_semanal: tipo.nombre === 'admin' ? 300000 : 50000,
            limite_mensual: tipo.nombre === 'admin' ? 1000000 : 200000
          }
        });
        console.log(`- Creado límite para ${tipo.nombre}: ${limite.limite_diario}/${limite.limite_semanal}/${limite.limite_mensual}`);
      }
    } else {
      limites.forEach(limite => console.log(`- ${limite.tipo_usuario.nombre}: ${limite.limite_diario}/${limite.limite_semanal}/${limite.limite_mensual}`));
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
