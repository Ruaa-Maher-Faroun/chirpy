import {  BadRequestError,  UnauthorizedError,  ForbiddenError,  NotFoundError,} from "./errors.js";
import express, { Request, Response, NextFunction } from "express";
import { config } from "./config.js";
import postgres from "postgres";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import {  refreshTokens,chirps, UserResponse, users } from "./db/schema.js";
import { db } from "./db/index.js";
import { eq } from "drizzle-orm";
import { asc } from "drizzle-orm";
import {
  checkPasswordHash,
  makeJWT,hashPassword,
  makeRefreshToken,getBearerToken,
   validateJWT,
} from "./auth.js";
// import { checkPasswordHash } from "./auth.js";

import { getAPIKey } from "./auth.js";

const migrationClient = postgres(config.db.dbURL, { max: 1 });
await migrate(drizzle(migrationClient), config.db.migrationConfig);
const app = express();
const PORT = 8080;

type LoginResponse = {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  email: string;
    isChirpyRed: boolean;
  token: string;
  refreshToken: string;
};





const handlerGetChirps = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let authorId = "";
    const authorIdQuery = req.query.authorId;

    if (typeof authorIdQuery === "string") {
      authorId = authorIdQuery;
    }

    let result;

    if (authorId) {
      result = await db.select().from(chirps).where(eq(chirps.userId, authorId));
    } else {
      result = await db.select().from(chirps);
    }

    let sort = "asc";
    const sortQuery = req.query.sort;

    if (typeof sortQuery === "string") {
      sort = sortQuery;
    }

    result.sort((a, b) => {
      if (sort === "desc") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }

      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};








const handlerReadiness = (_req: Request, res: Response): void => {
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.send("OK");
};

const handlerMetrics = (_req: Request, res: Response): void => {
  res.set("Content-Type", "text/html; charset=utf-8");
res.send(`
<html>
  <body>
    <h1>Welcome, Chirpy Admin</h1>
    <p>Chirpy has been visited ${config.api.fileserverHits} times!</p>
  </body>
</html>
`);
};

const handlerReset = async (_req: Request, res: Response,next:NextFunction): Promise<void> => {
  try{
    if(config.api.platform !== "dev"){
        throw new ForbiddenError("Forbidden");
    }
    await db.delete(users);
    config.api.fileserverHits = 0;
    res.set("Content-Type", "text/plain; charset=utf-8");
    res.send("Hits: 0");
  }catch(err){
    next(err);
  }
};
// const handlerValidate = (req: Request, res: Response, next: NextFunction): void => {
//  try {
//     const body = req.body?.body;

//   if (!body || typeof body !== "string") {
//     throw new BadRequestError("Something went wrong");

//   }

//   if (body.length > 140) {
//         throw new BadRequestError("Chirp is too long. Max length is 140");
//     }

//   const profane = new Set(["kerfuffle", "sharbert", "fornax"]);


//   const result = body.split(" ").map(word => profane.has(word.toLowerCase()) ? "****" : word).join(" ");
  

//   res.status(200).json({
//     cleanedBody: result,
//   });
//    } catch (err) {
//     next(err);
//   }
// };

const middlewareLogResponses = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  res.on("finish", () => {
    if (res.statusCode !== 200) {
      console.log(`[NON-OK] ${req.method} ${req.url} - Status: ${res.statusCode}`);
    }
  });

  next();
};

const middlewareMetricsInc = (
  _req: Request,
  _res: Response,
  next: NextFunction
): void => {
  config.api.fileserverHits++;
  next();
};

const handlerCreateChirp = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = getBearerToken(req);
    const userId = validateJWT(token, config.api.jwtSecret);

    const { body } = req.body;

    if (!body || typeof body !== "string") {
      throw new BadRequestError("Something went wrong");
    }

    if (body.length > 140) {
      throw new BadRequestError("Chirp is too long. Max length is 140");
    }

    const profane = new Set(["kerfuffle", "sharbert", "fornax"]);

    const cleanedBody = body
      .split(" ")
      .map((word: string) => (profane.has(word.toLowerCase()) ? "****" : word))
      .join(" ");

    const result = await db
      .insert(chirps)
      .values({
        body: cleanedBody,
        userId,
      })
      .returning();

    res.status(201).json(result[0]);
  } catch (err) {
    next(err);
  }
};
const handlerCreateUser = async (req:Request,res:Response,next:NextFunction): Promise<void> =>{
    try{
        const { email,password } = req.body;
        if( !email || typeof email !== "string"){
            throw new BadRequestError("Email is required");
        }
        
        if(!password || typeof password  !== "string") {
            throw new BadRequestError("Password is required");
        }

        const hashedPassword = await hashPassword(password);
        const result = await db.insert(users).values({
            email,
            hashedPassword,
        }).returning();
        const user = result[0];
        const responseBody : UserResponse = {
            id: user.id,
            email: user.email,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
            isChirpyRed:user.isChirpyRed
            
            };
        res.status(201).json(responseBody);
    }catch(err){
        next(err);
    }
}

const handlerLogin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || typeof email !== "string") {
      throw new UnauthorizedError("incorrect email or password");
    }

    if (!password || typeof password !== "string") {
      throw new UnauthorizedError("incorrect email or password");
    }

    const result = await db
      .select()
      .from(users)
      .where(eq(users.email, email));

    if (result.length === 0) {
      throw new UnauthorizedError("incorrect email or password");
    }

    const user = result[0];

    const passwordsMatch = await checkPasswordHash(
      password,
      user.hashedPassword
    );

    if (!passwordsMatch) {
      throw new UnauthorizedError("incorrect email or password");
    }

    const token = makeJWT(user.id, 3600, config.api.jwtSecret);
    const refreshToken = makeRefreshToken();

    const expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);

    await db.insert(refreshTokens).values({
      token: refreshToken,
      userId: user.id,
      expiresAt,
      revokedAt: null,
    });

    const responseBody: LoginResponse = {
      id: user.id,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      email: user.email,
      isChirpyRed: user.isChirpyRed,
      token,
      refreshToken,
    };

    res.status(200).json(responseBody);
  } catch (err) {
    next(err);
  }
};
const handlerRefresh = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const refreshToken = getBearerToken(req);

    const result = await db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.token, refreshToken));

    if (result.length === 0) {
      throw new UnauthorizedError("invalid refresh token");
    }

    const storedToken = result[0];
    const now = new Date();

    if (storedToken.revokedAt !== null) {
      throw new UnauthorizedError("invalid refresh token");
    }

    if (storedToken.expiresAt < now) {
      throw new UnauthorizedError("invalid refresh token");
    }

    const token = makeJWT(
      storedToken.userId,
      3600,
      config.api.jwtSecret
    );

    res.status(200).json({ token });
  } catch (err) {
    next(err);
  }
};
const handlerGetChirp = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const chirpId = req.params.chirpId as string;

    const result = await db
      .select()
      .from(chirps)
      .where(eq(chirps.id, chirpId));

    if (result.length === 0) {
      throw new NotFoundError("Chirp not found");
    }

    res.status(200).json(result[0]);
  } catch (err) {
    next(err);
  }
};
const handlerRevoke = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const refreshToken = getBearerToken(req);
    const now = new Date();

    await db
      .update(refreshTokens)
      .set({
        revokedAt: now,
        updatedAt: now,
      })
      .where(eq(refreshTokens.token, refreshToken));

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};


const handlerUpdateUser = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = getBearerToken(req);
    const userId = validateJWT(token, config.api.jwtSecret);

    const { email, password } = req.body;

    if (!email || typeof email !== "string") {
      throw new BadRequestError("Email is required");
    }

    if (!password || typeof password !== "string") {
      throw new BadRequestError("Password is required");
    }

    const hashedPassword = await hashPassword(password);

    const result = await db
      .update(users)
      .set({
        email,
        hashedPassword,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    const user = result[0];

    const responseBody: UserResponse = {
      id: user.id,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      email: user.email,
        isChirpyRed: user.isChirpyRed,

    };

    res.status(200).json(responseBody);
  } catch (err) {
    next(err);
  }
};

const handlerDeleteChirp = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = getBearerToken(req);
    const userId = validateJWT(token, config.api.jwtSecret);
    const chirpId = req.params.chirpId as string;

    const result = await db
      .select()
      .from(chirps)
      .where(eq(chirps.id, chirpId));

    if (result.length === 0) {
      res.status(404).send();
      return;
    }

    const chirp = result[0];

    if (chirp.userId !== userId) {
      res.status(403).send();
      return;
    }

    await db.delete(chirps).where(eq(chirps.id, chirpId));

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

const handlerPolkaWebhook = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const apiKey = getAPIKey(req);

    if (apiKey !== config.api.polkaKey) {
      res.status(401).send();
      return;
    }

    const { event, data } = req.body;

    if (event !== "user.upgraded") {
      res.status(204).send();
      return;
    }

    const userId = data.userId;

    const result = await db
      .update(users)
      .set({
        isChirpyRed: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    if (result.length === 0) {
      res.status(404).send();
      return;
    }

    res.status(204).send();
  } catch (err) {
    res.status(401).send();
  }
};

app.use(express.json());

app.use(middlewareLogResponses);

app.get("/api/healthz", handlerReadiness);
app.get("/admin/metrics", handlerMetrics);
app.post("/admin/reset", handlerReset);
// app.post("/api/validate_chirp", handlerValidate);
app.post("/api/users", handlerCreateUser);
app.post("/api/login", handlerLogin);
app.post("/api/chirps", handlerCreateChirp);
app.get("/api/chirps/:chirpId", handlerGetChirp);
app.delete("/api/chirps/:chirpId", handlerDeleteChirp);
app.get("/api/chirps", handlerGetChirps);
app.post("/api/refresh", handlerRefresh);
app.post("/api/revoke", handlerRevoke);
app.put("/api/users", handlerUpdateUser);
app.post("/api/polka/webhooks", handlerPolkaWebhook);

app.use("/app", middlewareMetricsInc, express.static("./src/app"));


const middlewareErrorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.log(err);

  if (err instanceof BadRequestError) {
    res.status(400).json({ error: err.message });
    return;
  }

  if (err instanceof UnauthorizedError) {
    res.status(401).json({ error: err.message });
    return;
  }

  if (err instanceof ForbiddenError) {
    res.status(403).json({ error: err.message });
    return;
  }

  if (err instanceof NotFoundError) {
    res.status(404).json({ error: err.message });
    return;
  }

  res.status(500).json({
    error: "Internal Server Error",
  });
};

app.use(middlewareErrorHandler);



app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server is running at http://0.0.0.0:${PORT}`);
});