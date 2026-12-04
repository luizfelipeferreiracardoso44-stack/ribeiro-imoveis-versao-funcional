import type { Request, Response, NextFunction } from "express";

export function exigirPermissao(permissaoNecessaria: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const usuario = req.usuario;
    if (!usuario) return res.status(401).json({ message: "Usuário não autenticado." });
    if (!usuario.permissions.includes(permissaoNecessaria)) {
      return res.status(403).json({ message: "Você não possui permissão para acessar este recurso." });
    }
    return next();
  };
}
