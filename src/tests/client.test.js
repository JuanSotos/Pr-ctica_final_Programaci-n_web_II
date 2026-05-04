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

describe('Client routes', () => {
  it('crea un cliente', async () => {
    const { token } = await createTestUser();
    const res = await request(app)
      .post('/api/client')
      .set(auth(token))
      .send({ name: 'Cliente SA', cif: 'B12345678', email: 'cli@test.com' });
    expect(res.status).toBe(201);
    expect(res.body.client.name).toBe('Cliente SA');
  });

  it('rechaza datos invalidos al crear', async () => {
    const { token } = await createTestUser();
    const res = await request(app)
      .post('/api/client')
      .set(auth(token))
      .send({ name: '', cif: 'X' });
    expect(res.status).toBe(400);
  });

  it('rechaza CIF duplicado en la misma compania', async () => {
    const { token } = await createTestUser();
    await request(app).post('/api/client').set(auth(token)).send({ name: 'A', cif: 'B11111111' });
    const res = await request(app).post('/api/client').set(auth(token)).send({ name: 'B', cif: 'B11111111' });
    expect(res.status).toBe(409);
  });

  it('lista con paginacion', async () => {
    const { token } = await createTestUser();
    for (let i = 0; i < 3; i++) {
      await request(app).post('/api/client').set(auth(token)).send({ name: `C${i}`, cif: `B0000000${i}` });
    }
    const res = await request(app).get('/api/client?page=1&limit=2').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
    expect(res.body.totalItems).toBe(3);
    expect(res.body.totalPages).toBe(2);
    expect(res.body.currentPage).toBe(1);
  });

  it('filtra por nombre', async () => {
    const { token } = await createTestUser();
    await request(app).post('/api/client').set(auth(token)).send({ name: 'Garcia SA', cif: 'B22222222' });
    await request(app).post('/api/client').set(auth(token)).send({ name: 'Otro', cif: 'B33333333' });
    const res = await request(app).get('/api/client?name=Garcia').set(auth(token));
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].name).toBe('Garcia SA');
  });

  it('obtiene un cliente concreto', async () => {
    const { token } = await createTestUser();
    const created = await request(app).post('/api/client').set(auth(token)).send({ name: 'X', cif: 'B40000000' });
    const res = await request(app).get(`/api/client/${created.body.client._id}`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.client._id).toBe(created.body.client._id);
  });

  it('actualiza un cliente', async () => {
    const { token } = await createTestUser();
    const created = await request(app).post('/api/client').set(auth(token)).send({ name: 'Old', cif: 'B44444444' });
    const res = await request(app).put(`/api/client/${created.body.client._id}`).set(auth(token)).send({ name: 'New' });
    expect(res.status).toBe(200);
    expect(res.body.client.name).toBe('New');
  });

  it('soft delete + listar archivados + restaurar', async () => {
    const { token } = await createTestUser();
    const c = await request(app).post('/api/client').set(auth(token)).send({ name: 'Tmp', cif: 'B55555555' });
    const id = c.body.client._id;

    const del = await request(app).delete(`/api/client/${id}?soft=true`).set(auth(token));
    expect(del.status).toBe(200);

    const get1 = await request(app).get(`/api/client/${id}`).set(auth(token));
    expect(get1.status).toBe(404);

    const arch = await request(app).get('/api/client/archived').set(auth(token));
    expect(arch.body.data.length).toBe(1);

    const restored = await request(app).patch(`/api/client/${id}/restore`).set(auth(token));
    expect(restored.status).toBe(200);
    expect(restored.body.client.deleted).toBe(false);
  });

  it('hard delete elimina definitivamente', async () => {
    const { token } = await createTestUser();
    const c = await request(app).post('/api/client').set(auth(token)).send({ name: 'Tmp', cif: 'B66666666' });
    const del = await request(app).delete(`/api/client/${c.body.client._id}`).set(auth(token));
    expect(del.status).toBe(200);
    const get = await request(app).get(`/api/client/${c.body.client._id}`).set(auth(token));
    expect(get.status).toBe(404);
  });

  it('devuelve 404 al obtener cliente inexistente', async () => {
    const { token } = await createTestUser();
    const res = await request(app).get('/api/client/507f1f77bcf86cd799439011').set(auth(token));
    expect(res.status).toBe(404);
  });
});
