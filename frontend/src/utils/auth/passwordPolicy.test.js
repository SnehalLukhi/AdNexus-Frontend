import { validatePassword } from './passwordPolicy';

describe('validatePassword requireSpecial option', () => {
  test('default still requires a special character', () => {
    const r = validatePassword('Abcdef12');
    expect(r.valid).toBe(false);
    expect(r.errors).toContain('Include at least one special character (!@#$%^&*).');
  });

  test('requireSpecial: false accepts letters + numbers', () => {
    const r = validatePassword('Abcdef12', { requireSpecial: false });
    expect(r).toEqual({ valid: true, errors: [] });
  });

  test('requireSpecial: false keeps the other rules', () => {
    const opts = { requireSpecial: false, username: 'alice' };
    expect(validatePassword('Abc12', opts).valid).toBe(false); // too short
    expect(validatePassword('abcdef12', opts).valid).toBe(false); // no uppercase
    expect(validatePassword('ABCDEF12', opts).valid).toBe(false); // no lowercase
    expect(validatePassword('Abcdefgh', opts).valid).toBe(false); // no number
    expect(validatePassword('Aaaa1234', opts).valid).toBe(false); // repeated chars
    expect(validatePassword('Alice1234', opts).valid).toBe(false); // contains username
    expect(validatePassword('Abcdef12!', opts).valid).toBe(true); // special still allowed
  });
});
