import request from 'supertest';
import { setupTestDB, teardownTestDB, clearTestDB } from './setup.js';

process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret';
process.env.JWT_ACCESS_EXPIRES = '1h';
process.env.JWT_REFRESH_EXPIRES = '7d';

let app;

beforeAll(async () => {
  await setupTestDB();
  ({ default: app } = await import('../app.js'));
});

afterAll(async () => {
  await teardownTestDB();
});

beforeEach(async () => {
  await clearTestDB();
});

describe('GET /health', () => {
  it('responde 200 con status ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body).toHaveProperty('uptime');
    expect(res.body).toHaveProperty('db');
  });
});

describe('POST /api/user/register', () => {
  it('crea un usuario con email y password validos', async () => {
    const res = await request(app)
      .post('/api/user/register')
      .send({ email: 'nuevo@test.com', password: 'password123' });
    expect([200, 201]).toContain(res.status);
  });

  it('rechaza datos invalidos', async () => {
    const res = await request(app)
      .post('/api/user/register')
      .send({ email: 'no-es-email', password: '123' });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/user/login', () => {
  it('rechaza credenciales invalidas', async () => {
    const res = await request(app)
      .post('/api/user/login')
      .send({ email: 'nadie@test.com', password: 'lo-que-sea' });
    expect([400, 401]).toContain(res.status);
  });
});

describe('Rutas protegidas', () => {
  it('GET /api/client sin token devuelve 401', async () => {
    const res = await request(app).get('/api/client');
    expect(res.status).toBe(401);
  });

  it('GET /api/project sin token devuelve 401', async () => {
    const res = await request(app).get('/api/project');
    expect(res.status).toBe(401);
  });

  it('GET /api/deliverynote sin token devuelve 401', async () => {
    const res = await request(app).get('/api/deliverynote');
    expect(res.status).toBe(401);
  });
});
