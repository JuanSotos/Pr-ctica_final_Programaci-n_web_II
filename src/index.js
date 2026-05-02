import http from 'node:http';
import mongoose from 'mongoose';
import app from './app.js';
import config from './config/index.js';

const httpServer = http.createServer(app);

const start = async () => {
  try {
    if (!config.mongoUri) throw new Error('MONGODB_URI no esta definida');
    await mongoose.connect(config.mongoUri);
    console.log('Conectado a MongoDB');

    httpServer.listen(config.port, () => {
      console.log(`Servidor en http://localhost:${config.port}`);
      console.log(`Swagger en http://localhost:${config.port}/api-docs`);
    });
  } catch (error) {
    console.error('Error al iniciar:', error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`${signal} recibido, cerrando...`);
  httpServer.close(async () => {
    await mongoose.disconnect();
    console.log('Recursos cerrados');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start();
