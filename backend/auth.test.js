const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('./server');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

let mongoServer;

// --- Test Setup ---
beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

// --- Test Teardown ---
afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

// --- Cleanup After Each Test ---
afterEach(async () => {
  await User.deleteMany({});
});

// ====================================================================
// === TEST SUITE FOR REGISTRATION (/api/auth/register)             ===
// ====================================================================
describe('POST /api/auth/register', () => {

  // --- Basis Path Tests (Existing) ---

  test('[Path 1] should register a new user successfully with valid data', async () => {
    const res = await request(app).post('/api/auth/register').send({
        name: 'Test User', email: 'test.user@example.com', password: 'Password123!', role: 'patient', dateOfBirth: '2000-01-01',
    });
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('token');
  });

  test('[Path 2] should return a 400 error for invalid password', async () => {
    const res = await request(app).post('/api/auth/register').send({
        name: 'Test User', email: 'test.user2@example.com', password: 'weak', role: 'patient', dateOfBirth: '2000-01-01',
    });
    expect(res.statusCode).toEqual(400);
    expect(res.body.errors).toContain(
      'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    );
  });

  test('[Path 3] should return a 400 error if the email is already in use', async () => {
    await new User({ name: 'Existing User', email: 'existing.user@example.com', password: 'SomePassword123!', role: 'patient' }).save();
    const res = await request(app).post('/api/auth/register').send({
        name: 'Another User', email: 'existing.user@example.com', password: 'Password123!', role: 'doctor', specialization: 'Cardiology', licenseNumber: 'DOC456'
    });
    expect(res.statusCode).toEqual(400);
    expect(res.body.errors).toContain('User with this email already exists');
  });

  test('should return a 400 error if name is missing', async () => {
    const res = await request(app).post('/api/auth/register').send({
        email: 'noname@example.com', password: 'Password123!', role: 'patient', dateOfBirth: '2000-01-01',
    });
    expect(res.statusCode).toEqual(400);
    expect(res.body.errors).toContain('Name is required');
  });

  test('should return a 400 error if a doctor registers without a specialization', async () => {
    const res = await request(app).post('/api/auth/register').send({
        name: 'Doctor Test', email: 'doctortest@example.com', password: 'Password123!', role: 'doctor', licenseNumber: 'DOC789'
    });
    expect(res.statusCode).toEqual(400);
    expect(res.body.errors).toContain('Specialization is required for doctors.');
  });

  // --- NEW WHITE-BOX TEST CASES ---

  test('[White-Box] should correctly register a patient while ignoring unnecessary doctor fields', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Patient With Extra Data',
        email: 'patient.extra@example.com',
        password: 'Password123!',
        role: 'patient',
        dateOfBirth: '1990-02-15',
        specialization: 'This should be ignored', // Extra, irrelevant field
        licenseNumber: 'This should also be ignored' // Extra, irrelevant field
      });
    
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('token');

    // Verify in the database that the extra fields were NOT saved
    const user = await User.findOne({ email: 'patient.extra@example.com' });
    expect(user.specialization).toBeUndefined();
    expect(user.licenseNumber).toBeUndefined();
    expect(user.dateOfBirth).toBeDefined();
  });

  test('[White-Box] should correctly register a doctor while ignoring unnecessary patient fields', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Doctor With Extra Data',
        email: 'doctor.extra@example.com',
        password: 'Password123!',
        role: 'doctor',
        specialization: 'Neurology',
        licenseNumber: 'DOC-NEURO-123',
        dateOfBirth: '1985-11-20' // Extra, irrelevant field
      });
    
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('token');

    // Verify in the database that the extra field was NOT saved
    const user = await User.findOne({ email: 'doctor.extra@example.com' });
    expect(user.dateOfBirth).toBeUndefined();
    expect(user.specialization).toBe('Neurology');
    expect(user.licenseNumber).toBe('DOC-NEURO-123');
  });

  test('[White-Box] should fail registration for a password that is just below the 8-character boundary', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Boundary Test User',
        email: 'boundary.user@example.com',
        password: 'Pass12!', // 7 characters, but complex
        role: 'patient',
        dateOfBirth: '2000-01-01',
      });

    expect(res.statusCode).toEqual(400);
    expect(res.body.errors[0]).toContain('Password must be at least 8 characters long');
  });
});


// ================================================================
// === TEST SUITE FOR LOGIN (/api/auth/login)                     ===
// ================================================================
describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash('GoodPassword123!', 10);
    await new User({ name: 'Login User', email: 'login.user@test.com', password: hashedPassword, role: 'patient' }).save();
  });

  test('should log in an existing user with correct credentials and return a token', async () => {
    const res = await request(app).post('/api/auth/login').send({
        email: 'login.user@test.com', password: 'GoodPassword123!',
    });
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('token');
  });

  test('should return a 400 error for an existing user with the wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({
        email: 'login.user@test.com', password: 'WRONGPassword!',
    });
    expect(res.statusCode).toEqual(400);
    expect(res.body.msg).toBe('Invalid Credentials');
  });

  test('should return a 400 error if the user does not exist', async () => {
    const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@test.com', password: 'AnyPassword123!',
    });
    expect(res.statusCode).toEqual(400);
    expect(res.body.msg).toBe('Invalid Credentials');
  });
});

