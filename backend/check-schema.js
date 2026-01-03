const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkSchema() {
  try {
    console.log('🔍 Verificando estructura de base de datos...\n');
    
    // Verificar tablas existentes
    const tables = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `;
    console.log('📊 Tablas existentes:');
    tables.forEach(table => console.log(`  - ${table.table_name}`));
    console.log('');

    // Verificar columnas de usuarios
    const usuariosColumns = await prisma.$queryRaw`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'usuarios'
      ORDER BY ordinal_position
    `;
    console.log('👤 Columnas en tabla usuarios:');
    usuariosColumns.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
    });
    console.log('');

    // Verificar columnas de dependencias
    try {
      const dependenciasColumns = await prisma.$queryRaw`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns 
        WHERE table_name = 'dependencias'
        ORDER BY ordinal_position
      `;
      console.log('🏢 Columnas en tabla dependencias:');
      dependenciasColumns.forEach(col => {
        console.log(`  - ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
      });
    } catch (error) {
      console.log('❌ Tabla dependencias no existe');
    }
    console.log('');

    // Verificar foreign keys
    const foreignKeys = await prisma.$queryRaw`
      SELECT 
        tc.constraint_name, 
        tc.table_name, 
        kcu.column_name, 
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name 
      FROM 
        information_schema.table_constraints AS tc 
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
      WHERE constraint_type = 'FOREIGN KEY' AND tc.table_name = 'usuarios'
    `;
    console.log('🔗 Foreign keys en tabla usuarios:');
    if (foreignKeys.length > 0) {
      foreignKeys.forEach(fk => {
        console.log(`  - ${fk.column_name} → ${fk.foreign_table_name}.${fk.foreign_column_name}`);
      });
    } else {
      console.log('  - No hay foreign keys');
    }

    // Probar una consulta simple
    console.log('\n🧪 Probando consulta de usuario...');
    const userCount = await prisma.usuario.count();
    console.log(`✅ Total de usuarios: ${userCount}`);

    const depCount = await prisma.dependencia.count();
    console.log(`✅ Total de dependencias: ${depCount}`);

  } catch (error) {
    console.error('❌ Error verificando schema:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkSchema();