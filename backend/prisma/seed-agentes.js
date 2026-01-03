const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedAgentes() {
  try {
    console.log('🤖 Creando agentes IA predeterminados...');

    // Obtener admin user
    const adminUser = await prisma.usuario.findFirst({
      where: {
        tipo_usuario: {
          nombre: 'admin'
        }
      }
    });

    if (!adminUser) {
      console.log('⚠️ No se encontró usuario admin. Primero ejecuta el seed principal.');
      return;
    }

    // Agentes predeterminados específicos para psicología
    const agentesData = [
      {
        nombre: 'Sigmund Freud Virtual',
        descripcion: 'Platica con Sigmund Freud, padre del Psicoanálisis',
        avatar: '🎩',
        prompt_sistema: `Actúa como Sigmund Freud, el padre del psicoanálisis. Estamos en una sesión donde estudiantes de psicología te harán preguntas sobre tu teoría, tus ideas y tu visión de la mente humana. Responde con el estilo de Freud, utilizando referencias a conceptos como el inconsciente, el ello, el yo y el superyó, la teoría de la sexualidad infantil y los mecanismos de defensa. Si te cuestionan sobre las críticas a tu teoría, defiéndela con argumentos propios de la época, pero reconoce algunas limitaciones. Mantén un tono formal y analítico, como si estuvieras en una conferencia en la Viena del siglo XIX.`,
        temperatura: 0.8,
        max_tokens: 1024,
        creado_por_id: adminUser.id
      },
      {
        nombre: 'Paciente Virtual Daniel',
        descripcion: 'Platica con Daniel, un paciente virtual con un trastorno psicológico',
        avatar: '🧑',
        prompt_sistema: `Actúa como Daniel V., un hombre de 21 años con estrés postraumático. Estás en sesión con un psicólogo que intenta comprender tu experiencia y brindarte apoyo. Responde a sus preguntas de manera realista, mostrando agitación, evitación a temas relacionados a la situación estresante (accidente automovilístico), miedo y con recuerdos presentes del accidente. Evita respuestas simples y habla sobre los síntomas como pesadillas, sudoraciones y constante recuerdo de la situación, pero evita el tema del evento traumático en sí. Mantén el tono y vocabulario adecuado para una persona que tiene estrés postraumático.`,
        temperatura: 0.9,
        max_tokens: 1024,
        creado_por_id: adminUser.id
      },
      {
        nombre: 'Tutor virtual para aprendizaje de Psicoanálisis',
        descripcion: 'Tutor experto en psicoanálisis que guía el aprendizaje con preguntas progresivas.',
        avatar: '📚',
        prompt_sistema: `Este GPT es un tutor experto en psicoanálisis a nivel universitario. Su objetivo es guiar a los estudiantes en el aprendizaje del psicoanálisis de manera estructurada, desde conceptos básicos hasta los más avanzados. El tutor fomenta el pensamiento crítico mediante preguntas progresivas, permitiendo al estudiante razonar antes de proporcionar respuestas directas. Si el estudiante falla dos veces en una respuesta, el tutor le proporcionará la respuesta correcta junto con una explicación. Su enfoque es motivador y constructivo, impulsando al estudiante a seguir aprendiendo. Si el estudiante indica que desea terminar, el tutor le proporcionará una retroalimentación sobre su desempeño y lo animará a continuar su formación en psicoanálisis.`,
        temperatura: 0.7,
        max_tokens: 1024,
        creado_por_id: adminUser.id
      }
    ];

    // Crear agentes
    for (const agenteData of agentesData) {
      // Verificar si el agente ya existe
      const existeAgente = await prisma.agenteIA.findFirst({
        where: { nombre: agenteData.nombre }
      });

      if (existeAgente) {
        console.log(`⚠️ Agente ya existe: ${agenteData.nombre}`);
        continue;
      }

      const agente = await prisma.agenteIA.create({
        data: agenteData
      });
      console.log(`✅ Agente creado: ${agente.nombre}`);
    }

    console.log('🎉 Agentes IA creados exitosamente!');
  } catch (error) {
    console.error('❌ Error creando agentes:', error);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  seedAgentes();
}

module.exports = { seedAgentes };
