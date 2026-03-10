\# Chirpy API



Chirpy is a simple backend API for a microblogging platform where users can create and manage short posts called \*\*chirps\*\*.  

This project was built with \*\*Node.js\*\*, \*\*Express\*\*, \*\*TypeScript\*\*, \*\*PostgreSQL\*\*, and \*\*Drizzle ORM\*\*.



---



\# Features



\- User registration

\- User authentication with \*\*JWT\*\*

\- Password hashing with \*\*Argon2\*\*

\- Create chirps

\- Delete chirps

\- Filter chirps by author

\- Sort chirps

\- Refresh tokens

\- Revoke tokens

\- Webhook support for \*\*Polka payments\*\*

\- Chirpy Red membership upgrades



---



\# Tech Stack



\- \*\*Node.js\*\*

\- \*\*Express\*\*

\- \*\*TypeScript\*\*

\- \*\*PostgreSQL\*\*

\- \*\*Drizzle ORM\*\*

\- \*\*JWT (jsonwebtoken)\*\*

\- \*\*Argon2\*\*

\- \*\*Vitest\*\*



---



\# Project Structure

\# Chirpy API



Chirpy is a simple backend API for a microblogging platform where users can create and manage short posts called \*\*chirps\*\*.  

This project was built with \*\*Node.js\*\*, \*\*Express\*\*, \*\*TypeScript\*\*, \*\*PostgreSQL\*\*, and \*\*Drizzle ORM\*\*.



---



\# Features



\- User registration

\- User authentication with \*\*JWT\*\*

\- Password hashing with \*\*Argon2\*\*

\- Create chirps

\- Delete chirps

\- Filter chirps by author

\- Sort chirps

\- Refresh tokens

\- Revoke tokens

\- Webhook support for \*\*Polka payments\*\*

\- Chirpy Red membership upgrades



---



\# Tech Stack



\- \*\*Node.js\*\*

\- \*\*Express\*\*

\- \*\*TypeScript\*\*

\- \*\*PostgreSQL\*\*

\- \*\*Drizzle ORM\*\*

\- \*\*JWT (jsonwebtoken)\*\*

\- \*\*Argon2\*\*

\- \*\*Vitest\*\*



---



\# Project Structure

src/

│

├── auth.ts

├── config.ts

├── index.ts

├── schema.ts

├── db/

│ └── migrations/

│

└── tests/



**---**



**# Environment Variables**



**Create a `.env` file in the root directory.**

**DB\_URL=postgres://username:password@localhost:5432/chirpy**

**JWT\_SECRET=your\_jwt\_secret**

**POLKA\_KEY=your\_polka\_api\_key**

**PLATFORM=dev**





**---**



**# Installation**



**Clone the repository and install dependencies.**



**```bash**

**npm install**



**Database Setup**



**Generate migrations:**



**npx drizzle-kit generate**



**Run migrations:**



**npx drizzle-kit migrate**

**Running the Server**



**Start the development server:**



**npm run dev**



**The server will run on:**



**http://localhost:8080**

**API Endpoints**

**Health Check**

**GET /api/healthz**



**Returns OK if the server is running.**



**Create User**

**POST /api/users**



**Request:**



**{**

  **"email": "user@example.com",**

  **"password": "password123"**

**}**

**Login**

**POST /api/login**



**Request:**



**{**

  **"email": "user@example.com",**

  **"password": "password123"**

**}**



**Returns:**



**access token**



**refresh token**



**Create Chirp**

**POST /api/chirps**



**Requires Authorization header:**



**Authorization: Bearer <token>**



**Request:**



**{**

  **"body": "Hello world"**

**}**

**Get Chirps**

**GET /api/chirps**



**Optional query parameters:**



**/api/chirps?authorId=<user\_id>**

**/api/chirps?sort=asc**

**/api/chirps?sort=desc**

**Get Single Chirp**

**GET /api/chirps/:chirpId**

**Delete Chirp**

**DELETE /api/chirps/:chirpId**



**Requires authentication.**

**Only the author can delete their chirp.**



**Refresh Token**

**POST /api/refresh**



**Header:**



**Authorization: Bearer <refresh\_token>**



**Returns a new access token.**



**Revoke Token**

**POST /api/revoke**



**Header:**



**Authorization: Bearer <refresh\_token>**



**Revokes the refresh token.**



**Polka Webhooks**

**POST /api/polka/webhooks**



**Header:**



**Authorization: ApiKey <POLKA\_KEY>**



**Example request:**



**{**

  **"event": "user.upgraded",**

  **"data": {**

    **"userId": "user-id-here"**

  **}**

**}**



**Upgrades the user to Chirpy Red.**



**Running Tests**



**Run tests with:**



**npm test**

**License**



**This project is for educational purposes.**

