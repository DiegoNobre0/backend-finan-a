"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.daysInMonth = daysInMonth;
exports.normalizeCalendarDate = normalizeCalendarDate;
exports.addMonthsPreservingDay = addMonthsPreservingDay;
exports.makeDateInMonth = makeDateInMonth;
exports.getCompetenciaMes = getCompetenciaMes;
exports.parseMonthRange = parseMonthRange;
function daysInMonth(year, monthIndex0) {
    return new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
}
function normalizeCalendarDate(input) {
    if (typeof input === 'string') {
        const dateOnlyMatch = input.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (dateOnlyMatch) {
            const year = Number(dateOnlyMatch[1]);
            const month = Number(dateOnlyMatch[2]) - 1;
            const day = Number(dateOnlyMatch[3]);
            return new Date(Date.UTC(year, month, day, 12, 0, 0, 0));
        }
    }
    const parsed = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(parsed.getTime())) {
        throw new Error('Data inválida.');
    }
    return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate(), 12, 0, 0, 0));
}
function addMonthsPreservingDay(baseDate, monthsToAdd) {
    const startYear = baseDate.getUTCFullYear();
    const startMonth = baseDate.getUTCMonth();
    const desiredDay = baseDate.getUTCDate();
    const totalMonths = startYear * 12 + startMonth + monthsToAdd;
    const targetYear = Math.floor(totalMonths / 12);
    const targetMonth = totalMonths % 12;
    const maxDay = daysInMonth(targetYear, targetMonth);
    const clampedDay = Math.min(desiredDay, maxDay);
    return new Date(Date.UTC(targetYear, targetMonth, clampedDay, 12, 0, 0, 0));
}
function makeDateInMonth(year, monthIndex0, day) {
    const maxDay = daysInMonth(year, monthIndex0);
    const clampedDay = Math.min(Math.max(1, day), maxDay);
    return new Date(Date.UTC(year, monthIndex0, clampedDay, 12, 0, 0, 0));
}
function getCompetenciaMes(date) {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
}
function parseMonthRange(mes) {
    const match = mes.match(/^(\d{4})-(\d{2})$/);
    if (!match) {
        throw new Error('Mês de referência inválido. Use o formato YYYY-MM.');
    }
    const year = Number(match[1]);
    const monthIndex0 = Number(match[2]) - 1;
    if (monthIndex0 < 0 || monthIndex0 > 11) {
        throw new Error('Mês de referência inválido.');
    }
    const start = new Date(Date.UTC(year, monthIndex0, 1, 0, 0, 0, 0));
    const end = new Date(Date.UTC(year, monthIndex0, daysInMonth(year, monthIndex0), 23, 59, 59, 999));
    return { year, monthIndex0, start, end };
}
