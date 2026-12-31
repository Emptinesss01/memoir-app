import jwt from 'jsonwebtoken';

const tokenSecret = process.env.JWT_SECRET;

if (!tokenSecret || tokenSecret.length < 32) {
  throw new Error('JWT_SECRET must be set to a random value of at least 32 characters.');
}

export function signAccessToken(user) {
  return jwt.sign({ sub: user.id }, tokenSecret, { expiresIn: '7d' });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, tokenSecret);
}
