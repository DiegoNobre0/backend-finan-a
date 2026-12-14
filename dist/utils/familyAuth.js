"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertFamilyAccess = assertFamilyAccess;
exports.formatBRL = formatBRL;
const AppError_1 = require("../errors/AppError");
function assertFamilyAccess(entity, familyId, notFoundMessage = 'Registro não encontrado.') {
    if (!entity) {
        throw new AppError_1.AppError(notFoundMessage, 404);
    }
    if (entity.familyId !== familyId) {
        throw new AppError_1.AppError('Não autorizado.', 403);
    }
}
function formatBRL(value) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    }).format(value);
}
