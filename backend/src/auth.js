import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { forbidden, unauthorized } from './errors.js';

export function signToken(user) {
  return jwt.sign({ username: user.username, name: user.name, role: user.role }, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: '1h',
    algorithm: 'HS256',
  });
}

export function requireRole(role) {
  return (req, _res, next) => {
    const [scheme, token] = (req.get('authorization') ?? '').split(' ');
    if (scheme.toLowerCase() !== 'bearer' || !token) throw unauthorized('Please log in first');

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    } catch {
      throw unauthorized('Your session is invalid or has expired');
    }
    if (payload.role !== role) throw forbidden(`Only ${role} accounts can do this`);

    req.user = { id: Number(payload.sub), username: payload.username, role: payload.role };
    next();
  };
}
