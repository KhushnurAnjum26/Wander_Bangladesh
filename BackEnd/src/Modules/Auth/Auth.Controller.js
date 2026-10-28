import * as AuthService from './Auth.Service.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

export const register = async (req, res, next) => {
  try { sendSuccess(res, await AuthService.registerUser(req.body), 'Registered', 201); }
  catch (err) { next(err); }
};

export const login = async (req, res, next) => {
  try { sendSuccess(res, await AuthService.loginUser(req.body), 'Logged in'); }
  catch (err) { next(err); }
};

// Tokens are stateless, so logging out means the frontend forgets the token; this endpoint just confirms it.
export const logout = (req, res) => sendSuccess(res, null, 'Logged out');

export const me = (req, res) => sendSuccess(res, AuthService.getMe(req.user));

export const changePassword = async (req, res, next) => {
  try { await AuthService.changePassword(req.user._id, req.body); sendSuccess(res, null, 'Password changed'); }
  catch (err) { next(err); }
};

export const updateProfile = async (req, res, next) => {
  try { sendSuccess(res, await AuthService.updateProfile(req.user._id, req.body), 'Profile updated'); }
  catch (err) { next(err); }
};
