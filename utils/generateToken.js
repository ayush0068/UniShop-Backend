const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'unishop_super_secret_jwt_key_2024_change_in_production';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '30d';

const generateToken = (id) => {
  return jwt.sign({ id }, JWT_SECRET, { expiresIn: JWT_EXPIRE });
};

module.exports = generateToken;
