import request from 'supertest';
import { setupTestDB, teardownTestDB, clearTestDB, createTestUser } from './setup.js';

process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret';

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

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const createClient = async (token, cif = 'B12345678', name = 'Cli') => {
  const r = await request(app).post('/api/client').set(auth(token)).send({ name, cif });
  return r.body.client._id;
};

describe('Project routes', () => {
  it('crea un proyecto vinculado a un cliente', async () => {
    const { token } = await createTestUser();
    const clientId = await createClient(token);
    const res = await request(app)
      .post('/api/project')
      .set(auth(token))
      .send({ name: 'Reforma', projectCode: 'P001', client: clientId });
    expect(res.status).toBe(201);
    expect(res.body.project.name).toBe('Reforma');
  });

  it('rechaza projectCode duplicado', async () => {
    const { token } = await createTestUser();
    const clientId = await createClient(token);
    await request(app).post('/api/project').set(auth(token)).send({ name: 'A', projectCode: 'DUP', client: clientId });
    const res = await request(app).post('/api/project').set(auth(token)).send({ name: 'B', projectCode: 'DUP', client: clientId });
    expect(res.status).toBe(409);
  });

  it('rechaza cliente inexistente', async () => {
    const { token } = await createTestUser();
    const res = await request(app)
      .post('/api/project')
      .set(auth(token))
      .send({ name: 'X', projectCode: 'P002', client: '507f1f77bcf86cd799439011' });
    expect(res.status).toBe(404);
  });

  it('rechaza body invalido', async () => {
    const { token } = await createTestUser();
    const clientId = await createClient(token);
    const res = await request(app)
      .post('/api/project')
      .set(auth(token))
      .send({ projectCode: 'P003', client: clientId });
    expect(res.status).toBe(400);
  });

  it('lista con paginacion', async () => {
    const { token } = await createTestUser();
    const clientId = await createClient(token);
    for (let i = 0; i < 3; i++) {
      await request(app).post('/api/project').set(auth(token)).send({ name: `P${i}`, projectCode: `P00${i}`, client: clientId });
    }
    const res = await request(app).get('/api/project?page=1&limit=2').set(auth(token));
    expect(res.body.data.length).toBe(2);
    expect(res.body.totalItems).toBe(3);
  });

  it('filtra por client', async () => {
    const { token } = await createTestUser();
    const c1 = await createClient(token, 'B11111111', 'A');
    const c2 = await createClient(token, 'B22222222', 'B');
    await request(app).post('/api/project').set(auth(token)).send({ name: 'P1', projectCode: 'P1', client: c1 });
    await request(app).post('/api/project').set(auth(token)).send({ name: 'P2', projectCode: 'P2', client: c2 });
    const res = await request(app).get(`/api/project?client=${c1}`).set(auth(token));
    expect(res.body.data.length).toBe(1);
  });

  it('obtiene un proyecto', async () => {
    const { token } = await createTestUser();
    const clientId = await createClient(token);
    const p = await request(app).post('/api/project').set(auth(token)).send({ name: 'P', projectCode: 'P9', client: clientId });
    const res = await request(app).get(`/api/project/${p.body.project._id}`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.project.client.name).toBe('Cli');
  });

  it('actualiza un proyecto', async () => {
    const { token } = await createTestUser();
    const clientId = await createClient(token);
    const p = await request(app).post('/api/project').set(auth(token)).send({ name: 'Old', projectCode: 'P10', client: clientId });
    const res = await request(app).put(`/api/project/${p.body.project._id}`).set(auth(token)).send({ name: 'New' });
    expect(res.status).toBe(200);
    expect(res.body.project.name).toBe('New');
  });

  it('soft delete + restore', async () => {
    const { token } = await createTestUser();
    const clientId = await createClient(token);
    const p = await request(app).post('/api/project').set(auth(token)).send({ name: 'P', projectCode: 'P11', client: clientId });
    const id = p.body.project._id;
    await request(app).delete(`/api/project/${id}?soft=true`).set(auth(token));
    const arch = await request(app).get('/api/project/archived').set(auth(token));
    expect(arch.body.data.length).toBe(1);
    const r = await request(app).patch(`/api/project/${id}/restore`).set(auth(token));
    expect(r.status).toBe(200);
  });

  it('hard delete', async () => {
    const { token } = await createTestUser();
    const clientId = await createClient(token);
    const p = await request(app).post('/api/project').set(auth(token)).send({ name: 'P', projectCode: 'P12', client: clientId });
    const del = await request(app).delete(`/api/project/${p.body.project._id}`).set(auth(token));
    expect(del.status).toBe(200);
  });
});
