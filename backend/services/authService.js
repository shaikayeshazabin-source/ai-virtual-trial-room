import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export function signJwtToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function verifyJwtToken(token) {
  return jwt.verify(token, env.jwtSecret);
}
