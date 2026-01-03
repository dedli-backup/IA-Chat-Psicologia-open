const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Creando datos iniciales...');

  try {
    // Crear tipos de usuario
    const tipoAdmin = await prisma.tipoUsuario.upsert({
      where: { nombre: 'admin' },
      update: {},
      create: {
        nombre: 'admin',
        descripcion: 'Administrador del sistema',
        puede_crear_usuarios: true,
      },
    });

    const tipoAlumno = await prisma.tipoUsuario.upsert({
      where: { nombre: 'alumno' },
      update: {},
      create: {
        nombre: 'alumno',
        descripcion: 'Estudiante de psicología',
        puede_crear_usuarios: false,
      },
    });

    const tipoMaestro = await prisma.tipoUsuario.upsert({
      where: { nombre: 'maestro' },
      update: {},
      create: {
        nombre: 'maestro',
        descripcion: 'Profesor/Maestro de psicología',
        puede_crear_usuarios: false,
      },
    });

    const tipoCliente = await prisma.tipoUsuario.upsert({
      where: { nombre: 'cliente' },
      update: {},
      create: {
        nombre: 'cliente',
        descripcion: 'Cliente externo',
        puede_crear_usuarios: false,
      },
    });

    console.log('✅ Tipos de usuario creados');

    // Crear TODAS las facultades UANL
    const facultadesUANL = [
      {
        nombre: 'Facultad de Agronomía',
        descripcion: 'Facultad de Ciencias Agropecuarias y producción sostenible',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Arquitectura',
        descripcion: 'Facultad de Arquitectura, Diseño y Urbanismo', // Corregido
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Artes Escénicas',
        descripcion: 'Facultad de Teatro, Danza y Artes Escénicas',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Artes Visuales',
        descripcion: 'Facultad de Artes Plásticas y Visuales',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Ciencias Biológicas',
        descripcion: 'Facultad de Biología y Ciencias de la Vida',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Ciencias de la Comunicación',
        descripcion: 'Facultad de Comunicación, Periodismo y Medios',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Ciencias de la Tierra',
        descripcion: 'Facultad de Geología y Ciencias Ambientales',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Ciencias Físico Matemáticas',
        descripcion: 'Facultad de Física, Matemáticas y Ciencias Exactas',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Ciencias Forestales',
        descripcion: 'Facultad de Ingeniería Forestal y Manejo de Recursos Naturales',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Ciencias Políticas y Relaciones Internacionales',
        descripcion: 'Facultad de Ciencias Políticas, Gobierno y Relaciones Internacionales',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Ciencias Químicas',
        descripcion: 'Facultad de Química y Ciencias Químicas',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Contaduría Pública y Administración',
        descripcion: 'Facultad de Contaduría, Administración y Finanzas',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Derecho y Criminología',
        descripcion: 'Facultad de Ciencias Jurídicas y Criminología',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Economía',
        descripcion: 'Facultad de Ciencias Económicas y Desarrollo',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Enfermería',
        descripcion: 'Facultad de Enfermería y Ciencias de la Salud',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Filosofía y Letras',
        descripcion: 'Facultad de Humanidades, Filosofía y Literatura',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Ingeniería Civil',
        descripcion: 'Facultad de Ingeniería Civil y Construcción',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Ingeniería Mecánica y Eléctrica',
        descripcion: 'Facultad de Ingeniería Mecánica, Eléctrica y Mecatrónica',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Medicina',
        descripcion: 'Facultad de Ciencias Médicas y de la Salud',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Medicina Veterinaria y Zootecnia',
        descripcion: 'Facultad de Medicina Veterinaria y Ciencias Pecuarias',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Música',
        descripcion: 'Facultad de Música y Artes Sonoras',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Odontología',
        descripcion: 'Facultad de Ciencias Odontológicas', // Corregido: descripcion en lugar de descripción
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Organización Deportiva',
        descripcion: 'Facultad de Ciencias del Deporte y Actividad Física', // Corregido
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Psicología',
        descripcion: 'Facultad de Psicología y Ciencias del Comportamiento Humano',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Salud Pública y Nutrición',
        descripcion: 'Facultad de Salud Pública, Nutrición y Ciencias Alimentarias',
        tipo: 'facultad'
      },
      {
        nombre: 'Facultad de Trabajo Social y Desarrollo Humano',
        descripcion: 'Facultad de Trabajo Social y Desarrollo Comunitario',
        tipo: 'facultad'
      }
    ];

    const dependenciasCreadas = {};
    console.log('🏢 Creando facultades UANL...');
    
    for (const facultad of facultadesUANL) {
      try {
        const dependencia = await prisma.dependencia.upsert({
          where: { nombre: facultad.nombre },
          update: {},
          create: facultad,
        });
        dependenciasCreadas[facultad.nombre] = dependencia;
        console.log(`   ✅ ${facultad.nombre}`);
      } catch (error) {
        console.error(`   ❌ Error creando ${facultad.nombre}:`, error.message);
      }
    }

    console.log(`✅ ${Object.keys(dependenciasCreadas).length} facultades creadas`);

    // Crear usuario admin
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const admin = await prisma.usuario.upsert({
      where: { email: 'admin@psicologia.edu' },
      update: {},
      create: {
        nombre: 'Administrador Principal',
        email: 'admin@psicologia.edu',
        password: hashedPassword,
        tipo_usuario_id: tipoAdmin.id,
        dependencia_id: dependenciasCreadas['Facultad de Psicología']?.id,
      },
    });

    console.log('✅ Usuario admin creado');

    // Crear algunos usuarios de ejemplo
    const usuarioEjemplos = [
      {
        nombre: 'Dr. José Luis Ramírez',
        email: 'jose.ramirez@psicologia.edu',
        password: await bcrypt.hash('maestro123', 10),
        tipo_usuario_id: tipoMaestro.id,
        dependencia_id: dependenciasCreadas['Facultad de Psicología']?.id,
      },
      {
        nombre: 'Andrea Sofía González',
        email: 'andrea.gonzalez@psicologia.edu',
        password: await bcrypt.hash('alumno123', 10),
        tipo_usuario_id: tipoAlumno.id,
        dependencia_id: dependenciasCreadas['Facultad de Psicología']?.id,
      },
      {
        nombre: 'Dra. María Elena Rodríguez',
        email: 'maria.rodriguez@medicina.uanl.mx',
        password: await bcrypt.hash('maestro123', 10),
        tipo_usuario_id: tipoMaestro.id,
        dependencia_id: dependenciasCreadas['Facultad de Medicina']?.id,
      },
      {
        nombre: 'Ing. Carlos Alberto Morales',
        email: 'carlos.morales@fime.uanl.mx',
        password: await bcrypt.hash('maestro123', 10),
        tipo_usuario_id: tipoMaestro.id,
        dependencia_id: dependenciasCreadas['Facultad de Ingeniería Mecánica y Eléctrica']?.id,
      },
      {
        nombre: 'Lic. Ana Patricia Herrera',
        email: 'ana.herrera@facpya.uanl.mx',
        password: await bcrypt.hash('cliente123', 10),
        tipo_usuario_id: tipoCliente.id,
        dependencia_id: dependenciasCreadas['Facultad de Contaduría Pública y Administración']?.id,
      }
    ];

    console.log('👤 Creando usuarios de ejemplo...');
    for (const usuario of usuarioEjemplos) {
      try {
        await prisma.usuario.upsert({
          where: { email: usuario.email },
          update: {},
          create: usuario,
        });
        console.log(`   ✅ ${usuario.nombre} (${usuario.email})`);
      } catch (error) {
        console.error(`   ❌ Error creando usuario ${usuario.email}:`, error.message);
      }
    }

    console.log('\n✅ Datos iniciales creados exitosamente:');
    console.log('📊 Tipos de usuario:', { 
      admin: tipoAdmin.nombre, 
      alumno: tipoAlumno.nombre, 
      maestro: tipoMaestro.nombre, 
      cliente: tipoCliente.nombre 
    });
    console.log('🏢 Facultades UANL creadas:', Object.keys(dependenciasCreadas).length);
    console.log('👤 Usuarios creados:', usuarioEjemplos.length + 1);
    console.log('\n🔑 Credenciales de acceso:');
    console.log('👑 ADMIN:');
    console.log('   📧 Email: admin@psicologia.edu');
    console.log('   🔑 Password: admin123');
    console.log('\n👨‍🏫 MAESTROS:');
    console.log('   📧 Email: jose.ramirez@psicologia.edu');
    console.log('   🔑 Password: maestro123');
    console.log('\n👩‍🎓 ALUMNOS:');
    console.log('   📧 Email: andrea.gonzalez@psicologia.edu');
    console.log('   🔑 Password: alumno123');

  } catch (error) {
    console.error('❌ Error general en seed:', error);
    throw error;
  }
}

main()
  .then(async () => {
    console.log('🎉 Seed completado exitosamente');
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Error en seed:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
