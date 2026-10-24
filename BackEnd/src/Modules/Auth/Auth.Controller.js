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
export const me = (req, res) => sendSuccess(res, AuthService.getMe(req.user));