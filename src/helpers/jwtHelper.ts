import jwt, { JwtPayload, Secret, SignOptions } from "jsonwebtoken";

const createToken = (
  payload: Record<string, unknown>,
  secret: Secret,
  expireTime: SignOptions["expiresIn"],
): string => {
  const options: SignOptions = {
    expiresIn: expireTime,
  };

  return jwt.sign(payload, secret, options);
};

const createResetToken = (
  payload: Record<string, unknown>,
  secret: Secret,
  expireTime: SignOptions["expiresIn"],
): string => {
  const options: SignOptions = {
    algorithm: "HS256",
    expiresIn: expireTime,
  };

  return jwt.sign(payload, secret, options);
};

const verifyToken = (token: string, secret: Secret): JwtPayload => {
  return jwt.verify(token, secret) as JwtPayload;
};

export const jwtHelpers = {
  createToken,
  verifyToken,
  createResetToken,
};
