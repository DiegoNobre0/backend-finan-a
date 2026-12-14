import { AppError } from '../errors/AppError';

export function assertFamilyAccess(
  entity: { familyId: string } | null | undefined,
  familyId: string,
  notFoundMessage = 'Registro não encontrado.'
): void {
  if (!entity) {
    throw new AppError(notFoundMessage, 404);
  }
  if (entity.familyId !== familyId) {
    throw new AppError('Não autorizado.', 403);
  }
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}
