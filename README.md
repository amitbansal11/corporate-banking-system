# Corporate Banking Starter

Training demo with React/Vite and Java 21 Spring Boot. Uses in-memory data, no real banking integration or authentication.

## Run backend
Requires Java 21 and Maven 3.9+.
```bash
cd backend
mvn spring-boot:run
```
Backend: http://localhost:8080/api

## Run frontend
Requires Node.js 20.19+ or 22.12+.
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

## Demo
Select Maker User to submit a transfer. Switch to Checker User to approve/reject it. The backend rejects self-approval. Accounts and transfers reset on restart. All amounts are synthetic and no money is moved.

## Next steps
Replace the in-memory store with MySQL/JPA, add real authentication/authorization, tenant scoping, audit history, idempotency persistence and split payment/approval/account domains into independently deployable services. Do not use this demo for real payments.
