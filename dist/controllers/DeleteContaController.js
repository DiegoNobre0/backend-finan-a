"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeleteContaController = void 0;
const DeleteContaService_1 = require("../services/DeleteContaService");
class DeleteContaController {
    handle(request, reply) {
        return __awaiter(this, void 0, void 0, function* () {
            const { id } = request.params; // Usando request.params
            const deleteContaController = new DeleteContaService_1.DeleteContaService();
            try {
                const result = yield deleteContaController.execute({ id });
                reply.send(result);
            }
            catch (error) {
                reply.status(400).send({ error: error.message }); // Retornar erro adequado
            }
        });
    }
}
exports.DeleteContaController = DeleteContaController;
