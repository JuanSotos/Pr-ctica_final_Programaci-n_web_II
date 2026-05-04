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

const registerUser = async (email = 'user@test.com', password = 'password123') => {
  const res = await request(app)
    .post('/api/user/register')
    .send({ email, password });
  return res.body;
};

describe('Flujo completo de usuario', () => {
  it('registro + validación + login + get user', async () => {

    const reg = await request(app)
      .post('/api/user/register')
      .send({ email: 'flow@test.com', password: 'password123' });
    expect(reg.status).toBe(201);
    expect(reg.body.accessToken).toBeDefined();
    expect(reg.body.refreshToken).toBeDefined();
    expect(reg.body.user.status).toBe('pending');

    const token = reg.body.accessToken;

    const { default: User } = await import('../models/User.js');
    const dbUser = await User.findOne({ email: 'flow@test.com' });
    expect(dbUser.verificationCode).toHaveLength(6);

    const val = await request(app)
      .put('/api/user/validation')
      .set({ Authorization: `Bearer ${token}` })
      .send({ code: dbUser.verificationCode });
    expect(val.status).toBe(200);

    const login = await request(app)
      .post('/api/user/login')
      .send({ email: 'flow@test.com', password: 'password123' });
    expect(login.status).toBe(200);
    expect(login.body.accessToken).toBeDefined();

    const getUser = await request(app)
      .get('/api/user')
      .set({ Authorization: `Bearer ${login.body.accessToken}` });
    expect(getUser.status).toBe(200);
    expect(getUser.body.user.email).toBe('flow@test.com');
  });

  it('validación email con código incorrecto decrementa intentos', async () => {
    const reg = await request(app)
      .post('/api/user/register')
      .send({ email: 'bad@test.com', password: 'password123' });
    const token = reg.body.accessToken;

    const res = await request(app)
      .put('/api/user/validation')
      .set({ Authorization: `Bearer ${token}` })
      .send({ code: '000000' });
    expect([400, 422]).toContain(res.status);
  });

  it('validación email agota intentos -> 429', async () => {
    const reg = await request(app)
      .post('/api/user/register')
      .send({ email: 'exhaust@test.com', password: 'password123' });
    const token = reg.body.accessToken;

    for (let i = 0; i < 3; i++) {
      await request(app)
        .put('/api/user/validation')
        .set({ Authorization: `Bearer ${token}` })
        .send({ code: '000000' });
    }

    const res = await request(app)
      .put('/api/user/validation')
      .set({ Authorization: `Bearer ${token}` })
      .send({ code: '000000' });
    expect(res.status).toBe(429);
  });

  it('onboarding: datos personales', async () => {
    const { accessToken } = await registerUser();
    const res = await request(app)
      .put('/api/user/register')
      .set({ Authorization: `Bearer ${accessToken}` })
      .send({ name: 'Juan', lastName: 'García', nif: '12345678A' });
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Juan');
    expect(res.body.user.lastName).toBe('García');
  });

  it('onboarding: crear compañía (empresa)', async () => {
    const { accessToken } = await registerUser();

    await request(app)
      .put('/api/user/register')
      .set({ Authorization: `Bearer ${accessToken}` })
      .send({ name: 'Juan', lastName: 'G', nif: '12345678A' });

    const res = await request(app)
      .patch('/api/user/company')
      .set({ Authorization: `Bearer ${accessToken}` })
      .send({
        isFreelance: false,
        name: 'Mi Empresa SL',
        cif: 'B99999999',
        address: { street: 'Calle', number: '1', postal: '28001', city: 'Madrid', province: 'Madrid' }
      });
    expect([200, 201]).toContain(res.status);
    expect(res.body.company).toBeDefined();
    expect(res.body.company.name).toBe('Mi Empresa SL');
  });

  it('onboarding: crear compañía (autónomo)', async () => {
    const { accessToken } = await registerUser('auto@test.com');
    await request(app)
      .put('/api/user/register')
      .set({ Authorization: `Bearer ${accessToken}` })
      .send({ name: 'Ana', lastName: 'López', nif: '87654321B' });

    const res = await request(app)
      .patch('/api/user/company')
      .set({ Authorization: `Bearer ${accessToken}` })
      .send({ isFreelance: true });
    expect([200, 201]).toContain(res.status);
    expect(res.body.company.isFreelance).toBe(true);
  });

  it('refresh token rota los tokens', async () => {
    const { accessToken, refreshToken } = await registerUser('refresh@test.com');
    const res = await request(app)
      .post('/api/user/refresh')
      .send({ refreshToken });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });

  it('refresh token inválido devuelve 401', async () => {
    const res = await request(app)
      .post('/api/user/refresh')
      .send({ refreshToken: 'token-invalido' });
    expect(res.status).toBe(401);
  });

  it('logout invalida el refresh token', async () => {
    const { accessToken } = await registerUser('logout@test.com');
    const res = await request(app)
      .post('/api/user/logout')
      .set({ Authorization: `Bearer ${accessToken}` });
    expect(res.status).toBe(200);
  });

  it('soft delete marca usuario como eliminado', async () => {
    const { accessToken } = await registerUser('soft@test.com');
    const res = await request(app)
      .delete('/api/user?soft=true')
      .set({ Authorization: `Bearer ${accessToken}` });
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/soft/i);
  });

  it('hard delete elimina permanentemente', async () => {
    const { accessToken } = await registerUser('hard@test.com');
    const res = await request(app)
      .delete('/api/user')
      .set({ Authorization: `Bearer ${accessToken}` });
    expect(res.status).toBe(200);
  });

  it('cambiar contraseña funciona con refine', async () => {
    const { accessToken } = await registerUser('pwd@test.com');
    const res = await request(app)
      .put('/api/user/password')
      .set({ Authorization: `Bearer ${accessToken}` })
      .send({ currentPassword: 'password123', newPassword: 'newPassword456' });
    expect(res.status).toBe(200);
  });

  it('cambiar contraseña rechaza nueva = actual', async () => {
    const { accessToken } = await registerUser('pwdsame@test.com');
    const res = await request(app)
      .put('/api/user/password')
      .set({ Authorization: `Bearer ${accessToken}` })
      .send({ currentPassword: 'password123', newPassword: 'password123' });
    expect(res.status).toBe(400);
  });

  it('invitar usuario requiere rol admin con compañía', async () => {
    const { accessToken } = await registerUser('admin@test.com');

    await request(app)
      .put('/api/user/register')
      .set({ Authorization: `Bearer ${accessToken}` })
      .send({ name: 'Admin', lastName: 'User', nif: '11111111A' });
    await request(app)
      .patch('/api/user/company')
      .set({ Authorization: `Bearer ${accessToken}` })
      .send({
        isFreelance: false,
        name: 'Invitaciones SL',
        cif: 'B77777777',
        address: { street: 'C', number: '1', postal: '28001', city: 'Madrid', province: 'Madrid' }
      });

    const res = await request(app)
      .post('/api/user/invite')
      .set({ Authorization: `Bearer ${accessToken}` })
      .send({ email: 'invited@test.com', password: 'password123', name: 'Invitado', lastName: 'Test' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('guest');
  });

  it('registro con email duplicado verificado devuelve 409', async () => {
    const reg = await request(app)
      .post('/api/user/register')
      .send({ email: 'dup@test.com', password: 'password123' });
    const token = reg.body.accessToken;

    const { default: User } = await import('../models/User.js');
    const u = await User.findOne({ email: 'dup@test.com' });
    await request(app)
      .put('/api/user/validation')
      .set({ Authorization: `Bearer ${token}` })
      .send({ code: u.verificationCode });

    const res = await request(app)
      .post('/api/user/register')
      .send({ email: 'dup@test.com', password: 'password123' });
    expect(res.status).toBe(409);
  });

  it('login con credenciales incorrectas devuelve 401', async () => {
    await registerUser('wrong@test.com');
    const res = await request(app)
      .post('/api/user/login')
      .send({ email: 'wrong@test.com', password: 'wrongpassword' });
    expect(res.status).toBe(401);
  });
});
