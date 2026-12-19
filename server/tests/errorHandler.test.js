const errorHandler = require('../src/middleware/errorHandler');

const run = (err) => {
  const res = {
    statusCode: null,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
  errorHandler(err, {}, res, () => {});
  return res;
};

describe('errorHandler', () => {
  const originalEnv = process.env.NODE_ENV;
  afterEach(() => { process.env.NODE_ENV = originalEnv; });

  it('maps duplicate key errors to 409', () => {
    const res = run({ code: 11000, keyValue: { email: 'a@b.com' }, message: 'dup' });
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toMatch(/email/);
  });

  it('maps Mongoose validation errors to 400', () => {
    const res = run({
      name: 'ValidationError',
      errors: { name: { message: 'Name is required' } },
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Name is required');
  });

  it('maps cast errors to 400', () => {
    const res = run({ name: 'CastError', path: '_id', value: 'abc', message: 'x' });
    expect(res.statusCode).toBe(400);
  });

  it('maps JWT errors to 401', () => {
    const res = run({ name: 'JsonWebTokenError', message: 'jwt malformed' });
    expect(res.statusCode).toBe(401);
  });

  it('hides internal messages for 500 errors in production', () => {
    process.env.NODE_ENV = 'production';
    const res = run(new Error('secret db detail'));
    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe('Internal Server Error');
    expect(res.body.stack).toBeUndefined();
  });

  it('shows the message and stack outside production', () => {
    process.env.NODE_ENV = 'development';
    const res = run(new Error('boom'));
    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe('boom');
    expect(res.body.stack).toBeDefined();
  });
});