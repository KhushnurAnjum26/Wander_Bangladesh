import * as S from './Recommendation.Service.js';
import { sendSuccess } from '../../Utils/ApiResponse.js';

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

export const restaurants = wrap(async (req, res) => sendSuccess(res, await S.recommendRestaurants(req.body)));
