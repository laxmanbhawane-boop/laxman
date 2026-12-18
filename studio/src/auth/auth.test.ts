import { describe, expect, it } from 'vitest';
import { readContact } from './auth';

describe('sign-in contact', () => {
  it.each([
    ['98765 43210', { phone: '+919876543210' }],
    ['+91 98765-43210', { phone: '+919876543210' }],
    ['09876543210'.slice(1), { phone: '+919876543210' }],
    ['919876543210', { phone: '+919876543210' }],
    ['+14155550123', { phone: '+14155550123' }],
    [' Asha@Example.com ', { email: 'asha@example.com' }],
  ])('reads %s', (s, want) => expect(readContact(s)).toEqual(want));
  it.each(['12345', '5876543210', 'asha@', ''])('rejects %j', (s) => expect(readContact(s)).toBeNull());
});
