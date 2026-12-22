import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { validateRegister, validateLogin } from '../utils/validators.js';

const SALT_ROUNDS = 12;

const createToken = (userId) =>
  jwt.sign({ sub: userId.toString() }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, password } = validateRegister(req.body);

  if (await User.exists({ email })) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, passwordHash });

  res.status(201).json({ token: createToken(user._id), user });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = validateLogin(req.body);

  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = user && (await bcrypt.compare(password, user.passwordHash));

  // Same message for both cases, so attackers cannot discover which emails exist.
  if (!passwordMatches) throw new ApiError(401, 'Incorrect email or password');

  res.json({ token: createToken(user._id), user });
}

// GET /api/auth/me  (protected)
export async function getMe(req, res) {
  res.json({ user: req.user });
}
