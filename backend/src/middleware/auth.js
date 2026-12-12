import jwt from 'jsonwebtoken';
import CompanyUser from '../models/CompanyUser.js';
import { hasPermission } from '../config/permissions.js';

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication token required.' });
    }
    const token = header.slice(7);
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ message: 'Server JWT_SECRET is not configured.' });
    }
    const decoded = jwt.verify(token, secret);
    const user = await CompanyUser.findById(decoded.userId).select('-passwordHash -otpCode -resetToken');
    if (!user || user.status !== 'Active') {
      return res.status(401).json({ message: 'User session invalid or inactive.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
}

export function requirePermission(permissionKey) {
  return (req, res, next) => {
    if (!req.user || !hasPermission(req.user.role, permissionKey)) {
      return res.status(403).json({
        message: `Forbidden: Role "${req.user?.role || 'Unknown'}" lacks "${permissionKey}" permission.`,
      });
    }
    next();
  };
}
