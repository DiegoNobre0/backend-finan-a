"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAuthContext = getAuthContext;
const AppError_1 = require("../errors/AppError");
function getAuthContext(request) {
    if (!request.auth) {
        throw new AppError_1.AppError('Não autorizado.', 401);
    }
    return request.auth;
}
