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

const seed = async () => {
  const { token } = await createTestUser();
  const c = await request(app).post('/api/client').set(auth(token)).send({ name: 'Cli', cif: 'B12345678' });
  const p = await request(app).post('/api/project').set(auth(token)).send({
    name: 'Proj', projectCode: 'P001', client: c.body.client._id
  });
  return { token, clientId: c.body.client._id, projectId: p.body.project._id };
};

describe('DeliveryNote routes', () => {
  it('crea albaran de horas', async () => {
    const { token, clientId, projectId } = await seed();
    const res = await request(app).post('/api/deliverynote').set(auth(token)).send({
      client: clientId, project: projectId, format: 'hours', hours: 8, description: 'Trabajo realizado'
    });
    expect(res.status).toBe(201);
    expect(res.body.deliveryNote.format).toBe('hours');
    expect(res.body.deliveryNote.hours).toBe(8);
  });

  it('crea albaran de horas con varios trabajadores', async () => {
    const { token, clientId, projectId } = await seed();
    const res = await request(app).post('/api/deliverynote').set(auth(token)).send({
      client: clientId, project: projectId, format: 'hours',
      workers: [{ name: 'Juan', hours: 4 }, { name: 'Ana', hours: 3 }]
    });
    expect(res.status).toBe(201);
    expect(res.body.deliveryNote.workers.length).toBe(2);
  });

  it('crea albaran de material', async () => {
    const { token, clientId, projectId } = await seed();
    const res = await request(app).post('/api/deliverynote').set(auth(token)).send({
      client: clientId, project: projectId, format: 'material',
      material: 'Cemento', quantity: 10, unit: 'sacos'
    });
    expect(res.status).toBe(201);
    expect(res.body.deliveryNote.material).toBe('Cemento');
  });

  it('rechaza horas sin hours ni workers', async () => {
    const { token, clientId, projectId } = await seed();
    const res = await request(app).post('/api/deliverynote').set(auth(token)).send({
      client: clientId, project: projectId, format: 'hours'
    });
    expect(res.status).toBe(400);
  });

  it('rechaza material sin campos requeridos', async () => {
    const { token, clientId, projectId } = await seed();
    const res = await request(app).post('/api/deliverynote').set(auth(token)).send({
      client: clientId, project: projectId, format: 'material'
    });
    expect(res.status).toBe(400);
  });

  it('rechaza proyecto inexistente', async () => {
    const { token, clientId } = await seed();
    const res = await request(app).post('/api/deliverynote').set(auth(token)).send({
      client: clientId, project: '507f1f77bcf86cd799439011', format: 'hours', hours: 1
    });
    expect(res.status).toBe(404);
  });

  it('lista con filtros por formato', async () => {
    const { token, clientId, projectId } = await seed();
    await request(app).post('/api/deliverynote').set(auth(token)).send({
      client: clientId, project: projectId, format: 'hours', hours: 4
    });
    await request(app).post('/api/deliverynote').set(auth(token)).send({
      client: clientId, project: projectId, format: 'material', material: 'M', quantity: 1, unit: 'u'
    });
    const res = await request(app).get('/api/deliverynote?format=hours').set(auth(token));
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].format).toBe('hours');
  });

  it('lista con paginacion', async () => {
    const { token, clientId, projectId } = await seed();
    for (let i = 0; i < 3; i++) {
      await request(app).post('/api/deliverynote').set(auth(token)).send({
        client: clientId, project: projectId, format: 'hours', hours: i + 1
      });
    }
    const res = await request(app).get('/api/deliverynote?page=1&limit=2').set(auth(token));
    expect(res.body.data.length).toBe(2);
    expect(res.body.totalItems).toBe(3);
  });

  it('obtiene un albaran con populate', async () => {
    const { token, clientId, projectId } = await seed();
    const c = await request(app).post('/api/deliverynote').set(auth(token)).send({
      client: clientId, project: projectId, format: 'hours', hours: 5
    });
    const res = await request(app).get(`/api/deliverynote/${c.body.deliveryNote._id}`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.deliveryNote.client.name).toBe('Cli');
    expect(res.body.deliveryNote.project.name).toBe('Proj');
  });

  it('descarga PDF', async () => {
    const { token, clientId, projectId } = await seed();
    const created = await request(app).post('/api/deliverynote').set(auth(token)).send({
      client: clientId, project: projectId, format: 'hours', hours: 2
    });
    const res = await request(app).get(`/api/deliverynote/pdf/${created.body.deliveryNote._id}`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/pdf/);
  });

  it('borra albaran', async () => {
    const { token, clientId, projectId } = await seed();
    const c = await request(app).post('/api/deliverynote').set(auth(token)).send({
      client: clientId, project: projectId, format: 'hours', hours: 1
    });
    const res = await request(app).delete(`/api/deliverynote/${c.body.deliveryNote._id}`).set(auth(token));
    expect(res.status).toBe(200);
    const get = await request(app).get(`/api/deliverynote/${c.body.deliveryNote._id}`).set(auth(token));
    expect(get.status).toBe(404);
  });

  it('soft delete: documento sigue en BD con deleted: true', async () => {
    const { token, clientId, projectId } = await seed();
    const created = await request(app).post('/api/deliverynote').set(auth(token)).send({
      client: clientId, project: projectId, format: 'hours', hours: 3
    });
    const id = created.body.deliveryNote._id;

    const del = await request(app).delete(`/api/deliverynote/${id}`).set(auth(token));
    expect(del.status).toBe(200);

    const list = await request(app).get('/api/deliverynote').set(auth(token));
    const found = list.body.data.find(n => n._id === id);
    expect(found).toBeUndefined();

    const { default: DeliveryNote } = await import('../models/DeliveryNote.js');
    const doc = await DeliveryNote.findById(id);
    expect(doc).not.toBeNull();
    expect(doc.deleted).toBe(true);
  });
});
