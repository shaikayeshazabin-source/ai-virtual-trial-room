import User from '../models/User.js';
import { signJwtToken } from '../services/authService.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, location, stylePreferences } = req.body;
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const user = await User.create({
    name,
    email,
    password,
    role: 'member',
    location,
    stylePreferences: stylePreferences?.length ? stylePreferences : ['Minimalist Tailoring'],
  });

  const token = signJwtToken(user);
  res.status(201).json({
    success: true,
    token,
    user: user.toSafeJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact support.');
  }

  const token = signJwtToken(user);
  res.status(200).json({
    success: true,
    token,
    user: user.toSafeJSON(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});
