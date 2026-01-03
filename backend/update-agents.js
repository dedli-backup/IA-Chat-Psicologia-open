const { PrismaClient } = require('@prisma/client');

async function updateExistingAgents() {
  const prisma = new PrismaClient();
  
  try {
    // First, get all agents to see current state
    const agents = await prisma.agenteIA.findMany({
      select: { id: true, nombre: true, modelo: true }
    });
    
    console.log('Current agents:', agents);
    
    // Update all agents to ensure they have the default model
    const result = await prisma.agenteIA.updateMany({
      data: {
        modelo: 'gemini-2.0-flash-exp'
      }
    });
    
    console.log(`Updated ${result.count} agents with default model`);
    
    // Show updated agents
    const updatedAgents = await prisma.agenteIA.findMany({
      select: { id: true, nombre: true, modelo: true }
    });
    
    console.log('Updated agents:', updatedAgents);
    
  } catch (error) {
    console.error('Error updating agents:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateExistingAgents();
