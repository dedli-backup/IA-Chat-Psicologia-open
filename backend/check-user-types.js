const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkUserTypes() {
  try {
    console.log('📋 Tipos de usuario en la base de datos:');
    
    const tiposUsuario = await prisma.tipoUsuario.findMany({
      include: {
        _count: {
          select: { usuarios: true }
        }
      }
    });
    
    tiposUsuario.forEach(tipo => {
      console.log(`${tipo.id}. ${tipo.nombre} - ${tipo.descripcion || 'Sin descripción'} (${tipo._count.usuarios} usuarios)`);
    });

    console.log('\n👥 Usuarios por tipo:');
    
    const usuarios = await prisma.usuario.findMany({
      include: {
        tipo_usuario: true
      },
      orderBy: {
        tipo_usuario_id: 'asc'
      }
    });

    usuarios.forEach(usuario => {
      console.log(`${usuario.nombre} (${usuario.email}) - Tipo: ${usuario.tipo_usuario.nombre}`);
    });

    console.log('\n🤖 Agentes disponibles:');
    
    const agentes = await prisma.agenteIA.findMany({
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        _count: {
          select: { asignaciones: true }
        }
      }
    });

    agentes.forEach(agente => {
      console.log(`${agente.id}. ${agente.nombre} - (${agente._count.asignaciones} asignaciones)`);
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUserTypes();


